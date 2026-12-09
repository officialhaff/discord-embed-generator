/*
 * ==========================================================================
 * Discord Embed Generator — App: markdown Discord
 * Мини-разметка Discord: заголовки, -#, **, *, __, ~~, ||, `code`, ```block```, цитаты, списки, ссылки, упоминания.
 * ==========================================================================
 */

Object.assign(App, {
    /**
     * Мини-разметка Discord для Text Display: заголовки, -#, **, *, `, ссылки
     */
    renderDiscordMarkdown(text) {
        const value = typeof text === 'string' ? text : '';
        const lines = value.split('\n');

        let html = '';
        let paragraph = [];
        let quote = [];
        let quoteMode = false;
        let inCode = false;
        let codeLines = [];

        const flushParagraph = () => {
            if (paragraph.length === 0) return;
            html += `<div class="discord-v2-paragraph">${paragraph.join('<br>')}</div>`;
            paragraph = [];
        };

        const flushQuote = () => {
            if (quote.length === 0) return;
            html += `<div class="discord-v2-quote">${quote.join('<br>')}</div>`;
            quote = [];
        };

        const flushCode = () => {
            html += `<pre class="discord-v2-pre"><code>${this.escapeHtml(codeLines.join('\n'))}</code></pre>`;
            codeLines = [];
        };

        lines.forEach(line => {
            if (inCode) {
                if (/^```\s*$/.test(line)) {
                            inCode = false;
                            flushCode();
                        } else {
                            codeLines.push(line);
                        }
                        return;
                    }

                    if (/^```[\w-]*\s*$/.test(line)) {
                flushParagraph();
                flushQuote();
                inCode = true;
                return;
            }

            if (quoteMode) {
                quote.push(this.renderInlineMarkdown(line));
                return;
            }

            // >>> — цитата до конца сообщения
            const quoteBlock = /^>>>\s?(.*)$/.exec(line);
            if (quoteBlock) {
                flushParagraph();
                flushQuote();
                quoteMode = true;
                quote.push(this.renderInlineMarkdown(quoteBlock[1]));
                return;
            }

            const quoteMatch = /^>\s?(.*)$/.exec(line);
            if (quoteMatch) {
                flushParagraph();
                quote.push(this.renderInlineMarkdown(quoteMatch[1]));
                return;
            }

            flushQuote();

            if (/^###\s+/.test(line)) {
                flushParagraph();
                html += `<div class="discord-v2-heading-3">${this.renderInlineMarkdown(line.slice(4))}</div>`;
                return;
            }

            if (/^##\s+/.test(line)) {
                flushParagraph();
                html += `<div class="discord-v2-heading-2">${this.renderInlineMarkdown(line.slice(3))}</div>`;
                return;
            }

            if (/^#\s+/.test(line)) {
                flushParagraph();
                html += `<div class="discord-v2-heading-1">${this.renderInlineMarkdown(line.slice(2))}</div>`;
                return;
            }

            if (/^-#\s+/.test(line)) {
                flushParagraph();
                html += `<div class="discord-v2-subtext">${this.renderInlineMarkdown(line.slice(3))}</div>`;
                return;
            }

            const bullet = /^[-*+]\s+(.*)$/.exec(line);
            if (bullet) {
                flushParagraph();
                html += `<div class="discord-v2-li"><span class="discord-v2-li-marker">•</span><span>${this.renderInlineMarkdown(bullet[1])}</span></div>`;
                return;
            }

            const numbered = /^(\d{1,2})\.\s+(.*)$/.exec(line);
            if (numbered) {
                flushParagraph();
                html += `<div class="discord-v2-li"><span class="discord-v2-li-marker">${numbered[1]}.</span><span>${this.renderInlineMarkdown(numbered[2])}</span></div>`;
                return;
            }

            paragraph.push(this.renderInlineMarkdown(line));
        });

        if (inCode) flushCode();

        flushParagraph();
        flushQuote();

        return html;
    },

    /**
     * Текст с переносами строк → HTML с инлайн-разметкой
     * (для описания эмбеда и значений полей)
     */
    renderTextWithLineBreaks(value) {
        const text = typeof value === 'string' ? value : '';
        return text.split('\n').map(line => this.renderInlineMarkdown(line)).join('<br>');
    },

    /**
     * Инлайн-разметка Discord: код, жирный, курсив, зачёркнутый, подчёркнутый,
     * спойлер, ссылки, упоминания, кастомные эмодзи и таймстампы
     */
    renderInlineMarkdown(line) {
        const stashed = [];
        const restore = value => value.replace(/\u0002(\d+)\u0002/g, (match, index) => stashed[Number(index)] || '');

        // Экранированные символы (\*) остаются текстом
        let text = String(line).replace(/\\([*_~`|>#-])/g, (match, char) => {
                    stashed.push(this.escapeHtml(char));
                    return `\u0002${stashed.length - 1}\u0002`;
                });

                text = this.escapeHtml(text);

                // Инлайн-код прячем, чтобы внутри не срабатывала разметка
                text = text.replace(/`([^`]+)`/g, (match, code) => {
            stashed.push(`<code class="discord-v2-code">${code}</code>`);
            return `\u0002${stashed.length - 1}\u0002`;
        });

        text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
        text = text.replace(/(^|[^\w])___([^_\n]+)___(?![\w])/g, '$1<strong><em>$2</em></strong>');
        text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        text = text.replace(/~~([^~]+)~~/g, '<span class="discord-v2-strike">$1</span>');
        text = text.replace(/(^|[^\w])__([^_\n]+)__(?![\w])/g, '$1<span class="discord-v2-underline">$2</span>');
        text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        text = text.replace(/(^|[^\w])_([^_\n]+)_(?![\w])/g, '$1<em>$2</em>');
        text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a class="discord-v2-link" href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

        // Таймстампы, эмодзи и упоминания (текст уже экранирован)
        text = text.replace(/&lt;t:(\d+)(?::([fFtTdDR]))?&gt;/g, (match, unix, style) => {
            const formatted = this.formatTimestamp(new Date(Number(unix) * 1000), style || 'f');
            return `<span class="discord-v2-timestamp">${this.escapeHtml(formatted)}</span>`;
        });

        text = text.replace(/&lt;a:([\w~]+):(\d+)&gt;/g, (match, name, id) =>
            `<img class="discord-v2-emoji" src="https://cdn.discordapp.com/emojis/${encodeURIComponent(id)}.gif" alt=":${this.escapeHtml(name)}:" onerror="this.style.display='none'">`
        );

        text = text.replace(/&lt;:([\w~]+):(\d+)&gt;/g, (match, name, id) =>
            `<img class="discord-v2-emoji" src="https://cdn.discordapp.com/emojis/${encodeURIComponent(id)}.png" alt=":${this.escapeHtml(name)}:" onerror="this.style.display='none'">`
        );

        text = text.replace(/&lt;@&amp;(\d+)&gt;/g, (match, id) =>
            `<span class="discord-v2-mention role" title="@&amp;${id}">${this.t('mention.role')}</span>`
        );

        text = text.replace(/&lt;@!?(\d+)&gt;/g, (match, id) =>
            `<span class="discord-v2-mention user" title="@${id}">${this.t('mention.user')}</span>`
        );

        text = text.replace(/&lt;#(\d+)&gt;/g, (match, id) =>
            `<span class="discord-v2-mention channel" title="#${id}">${this.t('mention.channel')}</span>`
        );

        // Спойлер последним, чтобы внутри работала разметка
        text = text.replace(/\|\|([^|]+)\|\|/g, '<span class="discord-v2-spoiler">$1</span>');

        return restore(text);
    }
});
