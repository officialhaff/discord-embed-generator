/*
 * ==========================================================================
 * Discord Embed Generator — Components V2: предпросмотр и подсказки
 * HTML компонентов для предпросмотра + предупреждения над панелью JSON.
 * ==========================================================================
 */

// ------------------------------------------------------------------
// Components V2: предпросмотр и мини-разметка
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Предпросмотр Components V2
     */
    updateV2Preview() {
        const payload = this.collectPayload();
        const components = payload.components || [];

        // В V2 обычного текста сообщения нет — он живёт в Text Display
        elements.messageTextPreview.textContent = '';

        const blocks = components
            .map(component => this.buildComponentHtml(component))
            .filter(Boolean);

        elements.embedPreview.innerHTML = blocks.length > 0
            ? blocks.join('')
            : `<p class="preview-empty">${this.t('preview.emptyV2')}</p>`;

        this.applyAccentColors(elements.embedPreview);

        this.updatePreviewSummary(payload);
    },

    /**
     * Компонент -> HTML (контейнер, текст, секция, галерея, сепаратор)
     */
    buildComponentHtml(component) {
        if (!component || typeof component !== 'object') return '';

        const type = Number(component.type);

        if (type === 17) {
            const color = this.normalizeColor(component.accent_color) || CONFIG.componentsV2.defaultAccentColor;
            const children = (component.components || [])
                .map(child => this.buildComponentHtml(child))
                .filter(Boolean)
                .join('');

            return `<div class="discord-v2-container" data-accent="${this.escapeHtml(color)}">${children}</div>`;
        }

        if (type === 10) {
            return `<div class="discord-v2-text">${this.renderDiscordMarkdown(component.content)}</div>`;
        }

        if (type === 9) {
            const texts = (component.components || [])
                .map(child => this.buildComponentHtml(child))
                .filter(Boolean)
                .join('');

            return `<div class="discord-v2-section"><div class="discord-v2-section-text">${texts}</div>${this.buildV2AccessoryHtml(component.accessory)}</div>`;
        }

        if (type === 11) {
            return this.buildV2AccessoryHtml(component);
        }

        if (type === 12) {
            // В медиагалерее Discord поддерживает и изображения, и видео
            const media = (component.items || []).map(item => {
                const url = this.getImageUrl(item && item.media);
                if (!url) return '';

                const alt = (item && item.description) ? item.description : '';
                return this.buildMediaPreviewHtml(url, { alt: alt });
            }).filter(Boolean);

            if (media.length === 0) return '';

            return this.buildV2GalleryHtml(media);
        }

        if (type === 14) {
            if (component.divider === false) return '';

            const large = Number(component.spacing) === 2;
            return `<hr class="discord-v2-separator${large ? ' large' : ''}">`;
        }

        if (type === 1) {
            const buttons = (component.components || [])
                .map(button => this.buildV2ButtonHtml(button))
                .filter(Boolean);

            return buttons.length > 0 ? `<div class="discord-v2-action-row">${buttons.join('')}</div>` : '';
        }

        if (type === 13) {
            const url = this.getImageUrl(component.file);
            const name = url ? url.replace(/^attachment:\/\//, '') : 'attachment';
            const spoiler = component.spoiler ? ` <span class="discord-v2-subtext">${this.t('block.spoilerLower')}</span>` : '';
            return `<div class="discord-v2-file">📎 <span class="discord-v2-file-name">${this.escapeHtml(name)}</span>${spoiler}</div>`;
        }

        return '';
    },

    /**
     * Media Gallery -> HTML по раскладке Discord.
     *
     * Клиент Discord берёт первые 10 вложений и раскладывает их сеткой в
     * зависимости от количества (размеры — от ширины 600px):
     *  1        — одно вложение в натуральном размере (до 600×350, без обрезки);
     *  2        — две квадратные плитки (298×298) в ряд;
     *  3        — большая плитка слева (397×350) и две (198×173) в столбик справа;
     *  4        — сетка 2×2 из плиток 298×173;
     *  5, 8     — сверху ряд из двух плиток, снизу квадратная сетка 3×N (197×197);
     *  7, 10    — сверху одна широкая плитка (600×350, но не выше 280px),
     *             снизу квадратная сетка 3×N;
     *  6, 9     — только квадратная сетка 3×2 / 3×3.
     * В плитках фото заполняют ячейку (object-fit: cover), как в Discord.
     */
    buildV2GalleryHtml(media) {
        const items = media.slice(0, CONFIG.componentsV2.maxGalleryItems);
        const count = items.length;
        const item = html => `<div class="discord-v2-gallery-item">${html}</div>`;
        const grid = list => `<div class="gallery-grid">${list.map(item).join('')}</div>`;

        if (count === 1) {
            return `<div class="discord-v2-gallery gallery-single">${item(items[0])}</div>`;
        }

        if (count === 2) {
            return `<div class="discord-v2-gallery gallery-pair">${items.map(item).join('')}</div>`;
        }

        if (count === 3) {
            return `<div class="discord-v2-gallery gallery-three">`
                + `<div class="discord-v2-gallery-item">${items[0]}</div>`
                + `<div class="gallery-duo">${items.slice(1).map(item).join('')}</div>`
                + `</div>`;
        }

        if (count === 4) {
            return `<div class="discord-v2-gallery gallery-2x2">${items.map(item).join('')}</div>`;
        }

        // 5–10: сверху остаток от деления на 3 (1 широкая плитка или 2 в ряд),
        // снизу — квадратная сетка по три в строке
        const topCount = count % 3;
        const tail = topCount === 0 ? items : items.slice(topCount);
        const parts = [];

        if (topCount === 1) {
            parts.push(`<div class="gallery-mosaic">${item(items[0])}</div>`);
        } else if (topCount === 2) {
            parts.push(`<div class="gallery-pair">${items.slice(0, 2).map(item).join('')}</div>`);
        }

        parts.push(grid(tail));

        return `<div class="discord-v2-gallery">${parts.join('')}</div>`;
    },

    /**
     * Аксессуар секции (в MVP — только миниатюра)
     */
    buildV2AccessoryHtml(accessory) {
        if (!accessory || typeof accessory !== 'object') return '';
        if (Number(accessory.type) !== 11) return '';

        const url = this.getImageUrl(accessory.media);
        return url
            ? `<img src="${this.escapeHtml(url)}" class="discord-v2-thumbnail" alt="" onerror="this.style.display='none'">`
            : '';
    },

    /**
     * Ссылочная кнопка в предпросмотре (Discord рисует style 5 серой)
     */
    buildV2ButtonHtml(button) {
        if (!button || Number(button.type) !== 2) return '';

        const label = this.escapeHtml(button.label || '');
        if (!button.label) return '';

        const isLink = Number(button.style) === 5;
        return `<span class="discord-v2-button${isLink ? ' link' : ''}">${label}</span>`;
    },
});

// ------------------------------------------------------------------
// Components V2: подсказки над JSON
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Подсказки над JSON для режима Components V2
     */
    updateV2JsonNotice(payload) {
        const messages = [];
        let type = '';
        const components = payload.components || [];

        if (components.length === 0) {
            messages.push(this.t('notice.v2.empty'));
            type = 'warn';
        } else {
            const stats = this.v2Stats(components);

            if (stats.total > CONFIG.componentsV2.maxComponents) {
                messages.push(this.t('notice.v2.tooMany', { n: stats.total, max: CONFIG.componentsV2.maxComponents }));
                type = 'warn';
            }
            if (stats.topLevel > CONFIG.componentsV2.maxTopLevel) {
                messages.push(this.t('notice.v2.tooManyTop', { n: stats.topLevel, max: CONFIG.componentsV2.maxTopLevel }));
                type = 'warn';
            }
            if (stats.characters > CONFIG.componentsV2.maxTextChars) {
                messages.push(this.t('notice.v2.tooMuchText', { n: stats.characters, max: CONFIG.componentsV2.maxTextChars }));
                type = 'warn';
            }

            const sectionsWithoutThumbnail = (state.v2.blocks || []).filter(block =>
                block.type === 'section' && (block.content || '').trim() && !(block.thumbnail || '').trim()
            ).length;

            if (sectionsWithoutThumbnail > 0) {
                messages.push(this.t('notice.v2.sections', { n: sectionsWithoutThumbnail }));
                type = 'warn';
            }

            const brokenButtons = (state.v2.blocks || []).reduce((total, block) => {
                if (block.type !== 'buttons') return total;
                return total + (block.items || []).filter(item => (item.label || '').trim() && !(item.url || '').trim()).length;
            }, 0);

            if (brokenButtons > 0) {
                messages.push(this.t('notice.v2.buttons', { n: brokenButtons }));
                type = 'warn';
            }

            const longUrlButtons = (state.v2.blocks || []).reduce((total, block) => {
                if (block.type !== 'buttons') return total;
                return total + (block.items || []).filter(item =>
                    (item.url || '').trim().length > CONFIG.componentsV2.maxButtonUrl
                ).length;
            }, 0);

            if (longUrlButtons > 0) {
                messages.push(this.t('notice.v2.buttonUrl', { n: longUrlButtons, max: CONFIG.componentsV2.maxButtonUrl }));
                type = 'warn';
            }

            const overflowButtons = (state.v2.blocks || []).filter(block =>
                block.type === 'buttons' && (block.items || []).length > CONFIG.componentsV2.maxButtonsPerRow
            ).length;

            if (overflowButtons > 0) {
                messages.push(this.t('notice.v2.overflow', { n: overflowButtons, max: CONFIG.componentsV2.maxButtonsPerRow }));
                type = 'warn';
            }

            const fileBlocks = (state.v2.blocks || []).filter(block => block.type === 'file' && (block.fileName || '').trim());
            const pickedNames = this.pickedFileNames();

            if (fileBlocks.length > 0 && pickedNames.length === 0) {
                messages.push(this.t('notice.v2.filesMissing', { n: fileBlocks.length }));
                type = 'warn';
            } else if (fileBlocks.length > 0) {
                const missing = fileBlocks.filter(block => pickedNames.indexOf((block.fileName || '').trim()) === -1).length;
                if (missing > 0) {
                    messages.push(this.t('notice.v2.fileNames', { n: missing }));
                    type = 'warn';
                }
            }

            if (pickedNames.length > 0 && fileBlocks.length === 0) {
                const referencesAttachment = JSON.stringify(components).indexOf('attachment://') !== -1;
                if (!referencesAttachment) {
                    messages.push(this.t('notice.v2.filesUnused'));
                    type = 'warn';
                }
            }
        }

        if (elements.pollEnabled && elements.pollEnabled.checked) {
            messages.push(this.t('notice.v2.poll'));
            type = 'warn';
        }

        // Данные из вкладки Embeds в V2 не отправляются — предупреждаем,
        // но не повторяем это сразу после конвертации (legacySnapshot)
        const legacy = this.legacyPayload();
        this.updateV2Banner(legacy);
        if (this.legacySignature(legacy) !== state.v2.legacySnapshot) {
            if (legacy.content) {
                messages.push(this.t('notice.v2.legacyContent'));
                type = 'warn';
            }
            if (legacy.embeds.length > 0) {
                messages.push(this.t('notice.v2.legacyEmbeds', { n: legacy.embeds.length }));
                type = 'warn';
            }
        }

        elements.jsonNotice.textContent = messages.join(' ');
        elements.jsonNotice.className = 'payload-notice' + (type ? ` ${type}` : '');
    },

    /**
     * Похож ли JSON на сообщение Components V2 (флаг 1 << 15 или v2-компоненты)
     */
    isV2Payload(data) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) return false;

        if ((Number(data.flags) & CONFIG.componentsV2.flag) === CONFIG.componentsV2.flag) return true;

        const v2Types = [17, 9, 10, 12, 13, 14];
        return Array.isArray(data.components)
            && data.components.some(component => component && v2Types.includes(Number(component.type)));
    }
});
