/*
 * ==========================================================================
 * Discord Embed Generator — Components V2: импорт и конвертация
 * Импорт V2-payload, drag & drop блоков, конвертер «текущий embed -> Container».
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
