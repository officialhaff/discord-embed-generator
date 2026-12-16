/*
 * ==========================================================================
 * Discord Embed Generator — Components V2: импорт и конвертация
 * Импорт V2-payload, drag & drop блоков, конвертеры Embeds V1 <-> Components V2.
 * ==========================================================================
 */

// ------------------------------------------------------------------
// Components V2: импорт payload'а в редактор
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Импорт поддерживаемого подмножества Components V2 -> блоки редактора
     */
    parseV2Payload(payload) {
        const result = {
            useContainer: false,
            accentColor: CONFIG.componentsV2.defaultAccentColor,
            blocks: [],
            skipped: 0
        };

        const topLevel = Array.isArray(payload.components) ? payload.components : [];
        const container = topLevel.find(component => component && Number(component.type) === 17);

        if (container) {
            result.useContainer = true;
            const accent = this.normalizeColor(container.accent_color);
            if (accent) result.accentColor = accent;
        }

        const roots = container ? (container.components || []) : topLevel;

        roots.forEach(component => {
            if (!component || typeof component !== 'object') return;

            const type = Number(component.type);

            if (type === 10) {
                const block = this.createV2Block('text');
                block.content = typeof component.content === 'string' ? component.content : '';
                result.blocks.push(block);
                return;
            }

            if (type === 9) {
                const block = this.createV2Block('section');
                const firstText = (component.components || []).find(child => Number(child.type) === 10);
                block.content = (firstText && typeof firstText.content === 'string') ? firstText.content : '';

                const accessory = component.accessory || {};
                if (Number(accessory.type) === 11) {
                    block.thumbnail = this.getImageUrl(accessory.media);
                }

                result.blocks.push(block);
                return;
            }

            if (type === 12) {
                const block = this.createV2Block('gallery');
                block.items = (component.items || []).map(item => ({
                    url: this.getImageUrl(item && item.media),
                    description: (item && typeof item.description === 'string') ? item.description : ''
                }));
                if (block.items.length === 0) block.items.push({ url: '', description: '' });
                result.blocks.push(block);
                return;
            }

            if (type === 14) {
                const block = this.createV2Block('separator');
                block.divider = component.divider !== false;
                block.largeSpacing = Number(component.spacing) === 2;
                result.blocks.push(block);
                return;
            }

            if (type === 1) {
                const children = (component.components || []).filter(child => Number(child.type) === 2);
                const linkButtons = children
                    .filter(child => Number(child.style) === 5 && typeof child.url === 'string' && child.url.trim())
                    .map(child => ({
                        label: typeof child.label === 'string' ? child.label : '',
                        url: child.url
                    }));

                if (linkButtons.length > 0) {
                    const block = this.createV2Block('buttons');
                    block.items = linkButtons.slice(0, CONFIG.componentsV2.maxButtonsPerRow);
                    result.blocks.push(block);
                } else {
                    result.skipped += 1;
                }

                result.skipped += children.length - linkButtons.length;
                return;
            }

            if (type === 13) {
                const block = this.createV2Block('file');
                const url = this.getImageUrl(component.file);
                block.fileName = url ? url.replace(/^attachment:\/\//, '') : '';
                block.spoiler = Boolean(component.spoiler);
                result.blocks.push(block);
                return;
            }

            // Селекты и не-ссылочные кнопки редактор пока не умеет
            result.skipped += 1;
        });

        // Наша временная метка (последний Text Display вида "-# <t:…:f>") -> обратно в переключатель
        const lastBlock = result.blocks[result.blocks.length - 1];
        if (lastBlock && lastBlock.type === 'text') {
            const timestampMatch = /^-#\s*<t:(\d+):([fFtTdDR])>$/.exec((lastBlock.content || '').trim());
            if (timestampMatch) {
                result.blocks.pop();
                result.timestamp = new Date(Number(timestampMatch[1]) * 1000).toISOString();
                result.timestampFormat = timestampMatch[2];
            }
        }

        return result;
    },

    /**
     * Применение импортированного V2-payload'а
     */
    applyV2Import(result) {
        // Импортированный payload — это уже не демо-пример
        state.userEdited = true;

        state.v2.useContainer = result.useContainer;
        state.v2.accentColor = result.accentColor;
        state.v2.blocks = result.blocks;
        state.v2.exampleLoaded = true;
        // Импортированные блоки нельзя перетирать авто-заполнением
        state.v2.pristine = false;
        state.v2.timestampOn = Boolean(result.timestamp);
        state.v2.timestamp = result.timestamp || '';
        state.v2.timestampFormat = result.timestampFormat || 'f';

        this.setMode('v2', true);
        // setMode мог не тронуть DOM, если режим уже v2 — перерисовываем блоки явно
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    }
});

// ------------------------------------------------------------------
// Components V2: утилиты и drag & drop
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Блок из готовых данных (пример, конвертер, импорт)
     */
    makeBlock(type, data = {}) {
        const block = this.createV2Block(type);

        if (block.type === 'gallery') {
            const items = (data.items || []).filter(item => item && (item.url || '').trim());
            block.items = items.length > 0 ? items : [{ url: '', description: '' }];
        } else if (block.type === 'separator') {
            block.divider = data.divider !== false;
            block.largeSpacing = Boolean(data.largeSpacing);
        } else if (block.type === 'buttons') {
            const items = (data.items || []).filter(item => item && (item.label || '').trim());
            block.items = items.length > 0 ? items : [{ label: '', url: '' }];
        } else if (block.type === 'file') {
            block.fileName = data.fileName || '';
            block.spoiler = Boolean(data.spoiler);
        } else {
            block.content = data.content || '';
            block.thumbnail = data.thumbnail || '';
        }

        return block;
    },

    /**
     * Первый вход в V2: конвертация текущих embeds или демо-пример
     */
    autoFillV2() {
        // Первый вход в режим: показываем шаблон Components V2.
        // Конвертация Embeds — только по кнопке/плашке, чтобы не перетирать шаблон.
        if (state.v2.pristine && !state.v2.exampleLoaded) {
            this.loadV2Example(false);
            return;
        }

        this.renderV2Blocks();
    },

    /**
     * Markdown временной метки Discord для текущего значения
     */
    v2TimestampMarkdown() {
        if (!state.v2.timestampOn || !state.v2.timestamp) return '';

        const time = new Date(state.v2.timestamp).getTime();
        if (!Number.isFinite(time)) return '';

        const unix = Math.floor(time / 1000);
        return `<t:${unix}:${state.v2.timestampFormat || 'f'}>`;
    },

    /**
     * Локальное отображение timestamp-стиля Discord
     */
    formatTimestamp(date, style) {
        const value = date instanceof Date ? date : new Date(date);
        if (isNaN(value.getTime())) return '';

        const dateShort = value.toLocaleDateString(this.locale(), { year: 'numeric', month: 'long', day: 'numeric' });
        const timeShort = value.toLocaleTimeString(this.locale(), { hour: '2-digit', minute: '2-digit' });

        switch (style) {
            case 't':
                return value.toLocaleTimeString(this.locale(), { hour: '2-digit', minute: '2-digit' });
            case 'T':
                return value.toLocaleTimeString(this.locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            case 'd':
                return value.toLocaleDateString(this.locale(), { year: 'numeric', month: '2-digit', day: '2-digit' });
            case 'D':
                return dateShort;
            case 'F':
                return `${value.toLocaleDateString(this.locale(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}, ${timeShort}`;
            case 'R':
                return this.relativeTime(value);
            default:
                return `${dateShort}, ${timeShort}`;
        }
    },

    relativeTime(date) {
        const diff = date.getTime() - Date.now();
        const abs = Math.abs(diff);
        const units = [
            [31536000000, 'year'],
            [2592000000, 'month'],
            [604800000, 'week'],
            [86400000, 'day'],
            [3600000, 'hour'],
            [60000, 'minute']
        ];

        for (let index = 0; index < units.length; index += 1) {
            const [ms, unit] = units[index];
            if (abs >= ms) {
                return new Intl.RelativeTimeFormat(this.locale(), { numeric: 'auto' })
                    .format(Math.round(diff / ms), unit);
            }
        }

        return this.t('time.justNow');
    },

    /**
     * В черновике нет ничего, что попало бы в payload
     */
    v2IsEmpty() {
        if (!state.v2.blocks || state.v2.blocks.length === 0) return true;
        return state.v2.blocks.every(block => this.v2BlockToComponent(block) === null);
    },

    clearV2DragState() {
        state.v2.dragId = null;
        state.v2.dropTarget = null;

        if (!elements.v2Blocks) return;
        elements.v2Blocks.querySelectorAll('.v2-block').forEach(element => {
            element.classList.remove('dragging', 'drag-over-top', 'drag-over-bottom');
        });
    },

    /**
     * Перестановка блока при drag & drop
     */
    moveV2BlockTo(dragId, targetId, after) {
        if (dragId === targetId) return;

        this.syncV2BlocksFromDom();

        const from = state.v2.blocks.findIndex(block => block.id === dragId);
        if (from < 0) return;

        const [block] = state.v2.blocks.splice(from, 1);

        let to = state.v2.blocks.findIndex(item => item.id === targetId);
        if (to < 0) to = state.v2.blocks.length;
        if (after) to += 1;

        state.v2.blocks.splice(to, 0, block);
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Данные legacy-вкладки (то, что не попадает в V2-payload)
     */
    legacyPayload() {
        this.syncActiveEmbedFromForm();

        const content = elements.contentInput ? elements.contentInput.value.trim() : '';
        const embeds = (state.embeds || [])
            .map(draft => this.draftToEmbed(draft))
            .filter(Boolean);

        return { content, embeds };
    },

    /**
     * Отпечаток legacy-данных без timestamp (у него всегда новое значение)
     */
    legacySignature(legacy) {
        const source = legacy || this.legacyPayload();
        const embeds = (source.embeds || []).map(embed => {
            const copy = Object.assign({}, embed);
            delete copy.timestamp;
            return copy;
        });

        return JSON.stringify({ content: source.content || '', embeds });
    }
});

// ------------------------------------------------------------------
// Components V2: конвертер "текущий embed -> Container"
// ------------------------------------------------------------------
Object.assign(App, {
    convertEmbedsToV2(notify = true) {
        this.syncActiveEmbedFromForm();

        const legacy = this.legacyPayload();
        const content = legacy.content;
        const embeds = legacy.embeds;

        if (!content && embeds.length === 0) {
            this.showToast(this.t('toast.nothingToConvert'), 'error');
            return;
        }

        const blocks = [];

        // Message Text тоже переносим — первым Text Display, иначе текст потеряется
        if (content) {
            blocks.push(this.makeBlock('text', { content }));
        }

        embeds.forEach((embed, index) => {
            const author = embed.author || {};

            if (author.name) {
                const name = author.url ? `[${author.name}](${author.url})` : author.name;
                blocks.push(this.makeBlock('text', { content: `-# ${name}` }));
            }

            const titleLine = embed.title
                ? (embed.url ? `## [${embed.title}](${embed.url})` : `## ${embed.title}`)
                : '';
            const body = [titleLine, embed.description || ''].filter(Boolean).join('\n');
            const thumbnail = this.getImageUrl(embed.thumbnail);

            if (body) {
                blocks.push(this.makeBlock(thumbnail ? 'section' : 'text', { content: body, thumbnail }));
            }

            (embed.fields || []).forEach(field => {
                blocks.push(this.makeBlock('text', { content: `**${field.name}**\n${field.value}` }));
            });

            const image = this.getImageUrl(embed.image);
            if (image) {
                blocks.push(this.makeBlock('gallery', { items: [{ url: image, description: '' }] }));
            }

            const footerBits = [];
            if (embed.footer && embed.footer.text) footerBits.push(embed.footer.text);
            if (embed.timestamp) {
                const date = new Date(embed.timestamp);
                if (!isNaN(date.getTime())) footerBits.push(date.toLocaleString(this.locale()));
            }
            if (footerBits.length > 0) {
                blocks.push(this.makeBlock('text', { content: `-# ${footerBits.join(' • ')}` }));
            }

            if (index < embeds.length - 1) {
                blocks.push(this.makeBlock('separator', { divider: true, largeSpacing: true }));
            }
        });

        if (blocks.length === 0) {
            this.showToast(this.t('toast.nothingToConvert2'), 'error');
            return;
        }

        state.v2.useContainer = true;
        // Если у первого эмбеда нет цвета — не навязываем акцент контейнеру
        state.v2.accentColor = (embeds[0] && this.normalizeColor(embeds[0].color)) || '';
        state.v2.blocks = blocks;
        state.v2.exampleLoaded = true;
        state.v2.pristine = false;
        state.v2.legacySnapshot = this.legacySignature();

        // force: setMode перерисует блоки, JSON и превью даже если режим уже V2
        this.setMode('v2', true);

        if (notify) {
            const parts = [];
            if (content) parts.push(this.t('toast.converted.text'));
            if (embeds.length > 0) parts.push(this.tp('toast.converted.embeds', embeds.length));
            this.showToast(this.t('toast.converted', { parts: parts.join(this.t('common.and')) }));
        }
    }
});

// ------------------------------------------------------------------
// Components V2: конвертер "Components V2 -> Embeds V1"
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Сборка черновиков Embeds V1 из блоков Components V2.
     * Возвращает { drafts, notes }: notes — что перенесено и что потеряно,
     * чтобы показать пользователю честное предупреждение в поп-апе.
     */
    buildEmbedsFromV2() {
        this.syncV2BlocksFromDom();

        // Кнопка находится во вкладке Embeds, поэтому state.mode === 'embed' и
        // collectPayload() вернул бы legacy-payload без components.
        // Компоненты V2 собираем напрямую из черновика блоков.
        const components = this.buildV2Components();
        const payload = { flags: CONFIG.componentsV2.flag, components };
        const parsed = this.parseV2Payload(payload);
        const container = components.find(component => component && Number(component.type) === 17);
        const accent = container ? (this.normalizeColor(container.accent_color) || '') : '';
        const limits = CONFIG.limits;

        const notes = {
            buttons: 0,
            separators: 0,
            images: 0,
            droppedImages: 0,
            thumbnailAttached: false,
            droppedThumbnails: 0,
            files: 0,
            timestamp: false,
            truncated: 0,
            droppedEmbeds: 0,
            skipped: parsed.skipped || 0
        };

        const drafts = [];
        const galleryImages = [];
        let lastDraft = null;

        const newDraft = () => {
            const draft = this.createEmptyDraft();
            // Акцентный цвет контейнера -> цвет эмбеда (пустой = без цвета)
            draft.color = accent;
            drafts.push(draft);
            lastDraft = draft;
            return draft;
        };

        parsed.blocks.forEach(block => {
            // Text Display и Section -> отдельный эмбед с description
            if (block.type === 'text' || block.type === 'section') {
                const content = (block.content || '').trim();
                const thumbnail = block.type === 'section' ? (block.thumbnail || '').trim() : '';

                if (!content && !thumbnail) return;

                const draft = newDraft();
                draft.description = content;

                if (thumbnail) {
                    if (!notes.thumbnailAttached) {
                        draft.thumbnail = thumbnail;
                        notes.thumbnailAttached = true;
                    } else {
                        notes.droppedThumbnails += 1;
                    }
                }
                return;
            }

            // Сепаратор -> большой отступ между предложениями (два переноса)
            if (block.type === 'separator') {
                notes.separators += 1;
                if (lastDraft && lastDraft.description && !lastDraft.description.endsWith('\n\n')) {
                    lastDraft.description += '\n\n';
                }
                return;
            }

            // Фото из галерей: в эмбед попадёт только первое (лимит Discord)
            if (block.type === 'gallery') {
                (block.items || []).forEach(item => {
                    const url = ((item && item.url) || '').trim();
                    if (url) galleryImages.push(url);
                });
                return;
            }

            // Кнопки-ссылки -> markdown-ссылки [Текст](url)
            if (block.type === 'buttons') {
                const links = (block.items || [])
                    .filter(item => item && (item.label || '').trim() && (item.url || '').trim())
                    .map(item => `[${item.label.trim()}](${item.url.trim()})`);

                if (links.length === 0) return;

                notes.buttons += links.length;

                const draft = lastDraft || newDraft();
                const text = links.join('\n');
                const gap = draft.description && !draft.description.endsWith('\n') ? '\n' : '';
                draft.description = draft.description ? `${draft.description}${gap}${text}` : text;
                return;
            }

            // File-компоненты в Embeds V1 не переносятся
            if (block.type === 'file') {
                notes.files += 1;
            }
        });

        if (galleryImages.length > 0) {
            notes.images = galleryImages.length;
            notes.droppedImages = galleryImages.length - 1;

            const target = drafts[0] || newDraft();
            target.image = galleryImages[0];
        }

        // Метка времени V2 (Text Display <t:…>) -> timestamp первого эмбеда
        if (parsed.timestamp && drafts[0]) {
            drafts[0].timestampOn = true;
            drafts[0].timestamp = parsed.timestamp;
            notes.timestamp = true;
        }

        // Лимит Discord: не больше 10 эмбедов в сообщении
        if (drafts.length > CONFIG.maxEmbeds) {
            notes.droppedEmbeds = drafts.length - CONFIG.maxEmbeds;
            drafts.length = CONFIG.maxEmbeds;
        }

        // Лимит Discord: 4096 символов в description эмбеда
        drafts.forEach(draft => {
            if ((draft.description || '').length > limits.description) {
                draft.description = draft.description.slice(0, limits.description);
                notes.truncated += 1;
            }
        });

        return { drafts, notes };
    }
});

Object.assign(App, {
    /**
     * HTML предупреждающего поп-апа: что преобразуется, что теряется, лимиты.
     * Список преобразуемых элементов выводится жёлтым (.modal-list).
     */
    v2ToEmbedsWarningHtml(notes) {
        const items = [this.t('v2toembeds.text')];

        if (notes.buttons > 0) items.push(this.t('v2toembeds.buttons', { n: notes.buttons }));
        if (notes.separators > 0) items.push(this.t('v2toembeds.separators', { n: notes.separators }));

        if (notes.images === 1) {
            items.push(this.t('v2toembeds.image'));
        } else if (notes.images > 1) {
            items.push(this.t('v2toembeds.imageMany', { n: notes.images, dropped: notes.droppedImages }));
        }

        if (notes.droppedThumbnails > 0) {
            items.push(this.t('v2toembeds.thumbnailDropped', { n: notes.droppedThumbnails }));
        } else if (notes.thumbnailAttached) {
            items.push(this.t('v2toembeds.thumbnail'));
        }

        if (notes.files > 0) items.push(this.t('v2toembeds.files', { n: notes.files }));
        if (notes.timestamp) items.push(this.t('v2toembeds.timestamp'));
        if (notes.truncated > 0) {
            items.push(this.t('v2toembeds.truncated', { n: notes.truncated, max: CONFIG.limits.description }));
        }
        if (notes.droppedEmbeds > 0) {
            items.push(this.t('v2toembeds.embedsDropped', { n: notes.droppedEmbeds, max: CONFIG.maxEmbeds }));
        }
        if (notes.skipped > 0) items.push(this.t('v2toembeds.skipped', { n: notes.skipped }));

        const list = items
            .map(item => `<li>${this.escapeHtml(item)}</li>`)
            .join('');

        return `<p>${this.escapeHtml(this.t('v2toembeds.intro'))}</p>`
            + `<ul class="modal-list">${list}</ul>`
            + `<p class="modal-note">${this.escapeHtml(this.t('v2toembeds.inaccuracy'))}</p>`
            + `<p class="modal-note">${this.escapeHtml(this.t('v2toembeds.limits'))}</p>`;
    },

    /**
     * Кнопка "Преобразовать V2 → Embeds": строит план и показывает поп-ап
     */
    convertV2ToEmbeds() {
        const plan = this.buildEmbedsFromV2();
        if (!plan || plan.drafts.length === 0) {
            this.showToast(this.t('toast.nothingToConvertV2'), 'error');
            return;
        }

        this.openConfirm({
            title: this.t('v2toembeds.title'),
            html: this.v2ToEmbedsWarningHtml(plan.notes),
            okLabel: this.t('v2toembeds.ok'),
            onConfirm: () => this.applyV2ToEmbedsConversion(plan)
        });
    },

    /**
     * Применение плана конвертации: эмбеды заменяют вкладку Embeds
     */
    applyV2ToEmbedsConversion(plan) {
        state.userEdited = true;
        state.v2.pristine = false;

        this.setMode('embed', true);

        // Embeds V1 заменяют текущие эмбеды и текст сообщения
        if (elements.contentInput) elements.contentInput.value = '';
        // Components V2 не поддерживает опрос — в Embeds V1 его тоже не переносим
        if (elements.pollEnabled) {
            elements.pollEnabled.checked = false;
            elements.pollFields.hidden = true;
        }
        state.embeds = plan.drafts;
        state.activeEmbed = 0;
        state.fieldCount = 0;

        this.loadEmbedIntoForm(0);

        // Вкладка Embeds теперь повторяет V2 — плашка "преобразовать в V2" не нужна
        state.v2.legacySnapshot = this.legacySignature();

        this.updateContentCounter();
        this.updateFieldsCounter();
        this.updateJson();
        this.updatePreview();

        this.showToast(this.t('toast.convertedToEmbeds', {
            embeds: this.tp('toast.converted.embeds', plan.drafts.length)
        }));
    }
});
