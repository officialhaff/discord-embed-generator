/*
 * ==========================================================================
 * Discord Embed Generator — App: JSON и предпросмотр Embeds V1
 * Сборка JSON-панели, HTML эмбеда и опроса, служебные хелперы цвета и значения.
 * ==========================================================================
 */

Object.assign(App, {
    /**
     * Обновление JSON предпросмотра (payload для вебхука)
     */
    updateJson() {
        const payload = this.collectPayload();
        elements.jsonOutput.textContent = JSON.stringify(payload, null, 2);
        this.updateJsonNotice(payload);
    },

    /**
     * Подсказка над JSON: пустой payload или незавершённый опрос
     */
    updateJsonNotice(payload) {
        if (state.mode === 'v2') {
            this.updateV2JsonNotice(payload);
            return;
        }


        if (!elements.jsonNotice) return;

        let message = '';
        let type = '';

        if (elements.pollEnabled.checked && !payload.poll) {
            const question = elements.pollQuestion.value.trim();
            const answers = this.readPollAnswers().filter(answer => answer.text).length;
            const duration = Math.round(Number(elements.pollDuration.value));
            const durationOk = Number.isFinite(duration)
                && duration >= CONFIG.poll.minDuration
                && duration <= CONFIG.poll.maxDuration;

            if (!question) {
                message = this.t('notice.poll.question');
            } else if (answers < CONFIG.poll.minAnswers) {
                message = this.t('notice.poll.answers', { n: answers, min: CONFIG.poll.minAnswers });
            } else if (!durationOk) {
                message = this.t('notice.poll.duration', { min: CONFIG.poll.minDuration, max: CONFIG.poll.maxDuration });
            }

            type = 'warn';
        } else if (!payload.content && !payload.embeds && !payload.poll) {
            message = this.t('notice.nothing');
            type = 'warn';
        }

        elements.jsonNotice.textContent = message;
        elements.jsonNotice.className = 'payload-notice' + (type ? ` ${type}` : '');
    },

    /**
     * Обновление предпросмотра сообщения, всех эмбедов и опроса
     */
    updatePreview() {
        // В V2 карточка сообщения шире: контейнер — это тело сообщения, а не эмбед
        if (elements.discordPreview) {
            elements.discordPreview.classList.toggle('v2-mode', state.mode === 'v2');
        }

        if (state.mode === 'v2') {
            this.updateV2Preview();
            return;
        }


        const payload = this.collectPayload();

        // Обычный текст сообщения (с markdown: заголовки, списки, цитаты и т. д.)
        elements.messageTextPreview.innerHTML = this.renderDiscordMarkdown(payload.content || '');

        const blocks = [];
        (payload.embeds || []).forEach(embed => blocks.push(this.buildEmbedHtml(embed)));
        if (payload.poll) blocks.push(this.buildPollHtml(payload.poll));

        elements.embedPreview.innerHTML = blocks.length > 0
            ? blocks.join('')
            : `<p class="preview-empty">${this.t('preview.empty')}</p>`;

        this.applyAccentColors(elements.embedPreview);

        this.updatePreviewSummary(payload);
    },

    /**
     * Применение акцентных цветов (полоса слева) из data-accent.
     * В разметке нет inline-стилей — цвет ставим уже после вставки HTML.
     */
    applyAccentColors(root) {
        if (!root) return;

        root.querySelectorAll('[data-accent]').forEach(node => {
            const color = node.getAttribute('data-accent');
            if (color) node.style.borderLeftColor = color;
        });
    },

    /**
     * Сводка над предпросмотром: сколько эмбедов и есть ли опрос
     */
    updatePreviewSummary(payload) {
        if (state.mode === 'v2') {
            const count = this.v2Stats(payload.components || []).total;
            elements.previewSummary.textContent = count > 0
                ? `— ${this.tp('preview.v2count', count)}`
                : '';
            return;
        }


        if (!elements.previewSummary) return;

        const parts = [];
        const embeds = (payload.embeds || []).length;
        if (embeds > 0) parts.push(this.tp('preview.summary.embeds', embeds));
        if (payload.poll) parts.push(this.t('preview.summary.poll'));

        elements.previewSummary.textContent = parts.length > 0 ? `— ${parts.join(' · ')}` : '';
    },

    /**
     * HTML-предпросмотр опроса
     */
    buildPollHtml(poll) {
        if (!poll || !poll.question) return '';

        let html = `<div class="discord-poll">`;
        html += `<div class="discord-poll-question">${this.escapeHtml(poll.question.text || '')}</div>`;
        html += `<div class="discord-poll-answers">`;

        (poll.answers || []).forEach(answer => {
            const media = answer.poll_media || {};
            html += `<div class="discord-poll-answer">`;
            html += this.emojiPreviewHtml(media.emoji);
            html += `<span class="discord-poll-answer-text">${this.escapeHtml(media.text || '')}</span>`;
            html += `</div>`;
        });

        html += `</div>`;
        html += `<div class="discord-poll-meta">`;
        html += `<span>${this.t(poll.allow_multiselect ? 'poll.multiSelect' : 'poll.singleSelect')}</span>`;
        html += `<span>·</span><span>${this.escapeHtml(this.t('poll.hours', { n: poll.duration || CONFIG.poll.defaultDuration }))}</span>`;
        html += `<span>·</span><span>${this.tp('poll.answers', (poll.answers || []).length)}</span>`;
        html += `</div></div>`;

        return html;
    },

    /**
     * Эмодзи ответа: кастомные показываем картинкой, юникод — текстом
     */
    emojiPreviewHtml(emoji) {
        if (!emoji) return '';

        if (emoji.id) {
            const src = `https://cdn.discordapp.com/emojis/${encodeURIComponent(emoji.id)}.png`;
            return `<img src="${this.escapeHtml(src)}" class="discord-poll-answer-emoji" alt="" onerror="this.style.display='none'">`;
        }

        return emoji.name ? `<span class="discord-poll-answer-emoji">${this.escapeHtml(emoji.name)}</span>` : '';
    },

    /**
     * HTML-предпросмотр одного эмбеда
     */
    buildEmbedHtml(embed) {
        const color = this.normalizeColor(embed.color) || '#4f545c';
        // Цвет полосы берём из data-accent и применяем после вставки HTML —
        // так в разметке предпросмотра нет inline-стилей
        let embedHTML = `<div class="discord-embed" data-accent="${this.escapeHtml(color)}">`;

        // Миниатюра: в Discord она прижата к правому верхнему углу эмбеда.
        // Поэтому вставляем её первой — иначе при длинном описании float
        // «уезжает» вниз и сжимает поля, ломая предпросмотр.
        const thumbnailUrl = this.getImageUrl(embed.thumbnail);
        if (thumbnailUrl) {
            embedHTML += `<img src="${this.escapeHtml(thumbnailUrl)}" class="discord-embed-thumbnail" alt="" onerror="this.style.display='none'">`;
        }

        // Автор
        if (embed.author && embed.author.name) {
            const authorIcon = this.pickValue(embed.author.icon_url, embed.author.iconURL, embed.author.icon);
            embedHTML += `<div class="discord-embed-author">`;
            if (authorIcon) {
                embedHTML += `<img src="${this.escapeHtml(authorIcon)}" class="discord-embed-author-icon" alt="" onerror="this.style.display='none'">`;
            }
            const authorName = this.escapeHtml(embed.author.name);
            if (embed.author.url) {
                embedHTML += `<a href="${this.escapeHtml(embed.author.url)}" class="discord-embed-author-name" target="_blank" rel="noopener noreferrer">${authorName}</a>`;
            } else {
                embedHTML += `<span class="discord-embed-author-name">${authorName}</span>`;
            }
            embedHTML += `</div>`;
        }

        // Заголовок
        if (embed.title) {
            const title = this.escapeHtml(embed.title);
            if (embed.url) {
                embedHTML += `<a href="${this.escapeHtml(embed.url)}" class="discord-embed-title" target="_blank" rel="noopener noreferrer">${title}</a>`;
            } else {
                embedHTML += `<div class="discord-embed-title">${title}</div>`;
            }
        }

        // Описание
        if (embed.description) {
            embedHTML += `<div class="discord-embed-description">${this.renderTextWithLineBreaks(embed.description)}</div>`;
        }

        // Поля: inline-поля собираем в строки, как это делает Discord
        if (Array.isArray(embed.fields) && embed.fields.length > 0) {
            embedHTML += `<div class="discord-embed-fields">`;

            let inlineRow = [];
            const flushInlineRow = () => {
                if (inlineRow.length === 0) return;
                embedHTML += `<div class="discord-embed-field-row">${inlineRow.join('')}</div>`;
                inlineRow = [];
            };

            embed.fields.forEach(field => {
                const fieldHTML = `
                            <div class="discord-embed-field${field.inline ? ' inline' : ''}">
                                <div class="discord-embed-field-name">${this.renderInlineMarkdown(field.name)}</div>
                                <div class="discord-embed-field-value">${this.renderTextWithLineBreaks(field.value)}</div>
                            </div>
                        `;

                if (field.inline) {
                    inlineRow.push(fieldHTML);
                } else {
                    flushInlineRow();
                    embedHTML += fieldHTML;
                }
            });

            flushInlineRow();
            embedHTML += `</div>`;
        }

        // Изображение или видео: Discord проигрывает mp4/webm/mov, если они лежат в поле image
        const imageUrl = this.getImageUrl(embed.image);
        if (imageUrl) {
            embedHTML += `<div class="discord-embed-image">${this.buildMediaPreviewHtml(imageUrl)}</div>`;
        }

        // Футер и временная метка
        const footer = embed.footer || {};
        const footerIcon = this.pickValue(footer.icon_url, footer.iconURL, footer.icon);
        if (footer.text || footerIcon || embed.timestamp) {
            embedHTML += `<div class="discord-embed-footer">`;
            if (footerIcon) {
                embedHTML += `<img src="${this.escapeHtml(footerIcon)}" class="discord-embed-footer-icon" alt="" onerror="this.style.display='none'">`;
            }
            if (footer.text) {
                embedHTML += `<span class="discord-embed-footer-text">${this.escapeHtml(footer.text)}</span>`;
            }
            if (embed.timestamp) {
                const date = new Date(embed.timestamp);
                if (!isNaN(date.getTime())) {
                    embedHTML += `<span class="discord-embed-timestamp">${this.escapeHtml(date.toLocaleString(this.locale()))}</span>`;
                }
            }
            embedHTML += `</div>`;
        }

        embedHTML += `</div>`;

        return embedHTML;
    },

    /**
     * Получение URL изображения из строки или объекта { url }
     */
    getImageUrl(image) {
        if (!image) return '';
        if (typeof image === 'string') return image;
        return this.pickValue(image.url, image.proxy_url);
    },

    /**
     * Видео, которое Discord умеет проигрывать в эмбедах и медиагалерее
     */
    isVideoUrl(url) {
        if (!url) return false;
        const clean = String(url).trim().split(/[?#]/)[0];
        return /\.(mp4|webm|mov|m4v)$/i.test(clean);
    },

    /**
     * HTML медиа для предпросмотра: <video> для видео, <img> для картинок
     */
    buildMediaPreviewHtml(url, options = {}) {
        const src = this.escapeHtml(url);
        const className = options.className ? ` class="${this.escapeHtml(options.className)}"` : '';
        const alt = options.alt ? ` alt="${this.escapeHtml(options.alt)}"` : ' alt=""';
        const onError = `onerror="this.style.display='none'"`;

        if (this.isVideoUrl(url)) {
            return `<video${className} src="${src}" controls playsinline preload="metadata" ${onError}></video>`;
        }

        return `<img${className} src="${src}"${alt} ${onError}>`;
    },

    /**
     * Первое непустое значение из переданных
     */
    pickValue(...values) {
        const found = values.find(value => (typeof value === 'string' ? value.trim() !== '' : value !== null && value !== undefined));
        return found === undefined ? '' : found;
    },

    /**
     * Экранирование HTML для безопасного вывода в предпросмотре
     */
    escapeHtml(value) {
        return String(value === null || value === undefined ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    /**
     * HEX -> целое число (формат цвета в Discord API)
     */
    colorToInteger(color) {
        if (!this.isValidHexColor(color)) return null;
        let hex = color.replace('#', '');
        if (hex.length === 3) {
            hex = hex.split('').map(char => char + char).join('');
        }
        return parseInt(hex, 16);
    },

    /**
     * Любое значение цвета (int, HEX, число строкой) -> HEX
     */
    normalizeColor(value) {
        if (typeof value === 'number' && Number.isFinite(value)) {
            const clamped = Math.max(0, Math.min(0xFFFFFF, Math.trunc(value)));
            return `#${clamped.toString(16).padStart(6, '0')}`;
        }

        if (typeof value === 'string') {
            const trimmed = value.trim();
            if (this.isValidHexColor(trimmed)) return trimmed.toLowerCase();
            if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toLowerCase()}`;
            if (/^\d+$/.test(trimmed)) return this.normalizeColor(parseInt(trimmed, 10));
        }

        return null;
    },
});
