/*
 * ==========================================================================
 * Discord Embed Generator — Components V2: сборка payload
 * Черновик блоков -> компоненты Discord (Container type 17) и статистика по лимитам.
 * ==========================================================================
 */

// ------------------------------------------------------------------
// Components V2: сборка payload'а
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Черновик V2 -> массив компонентов Discord (контейнер + блоки)
     */
    buildV2Components() {
        const blocks = (state.v2.blocks || [])
            .map(block => this.v2BlockToComponent(block))
            .filter(Boolean);

        // Временная метка — отдельный Text Display с markdown <t:…>
        const timestamp = this.v2TimestampMarkdown();
        if (timestamp) blocks.push({ type: 10, content: `-# ${timestamp}` });

        if (blocks.length === 0) return [];

        // Без контейнера блоки идут компонентами верхнего уровня
        if (!state.v2.useContainer) {
            return blocks.slice(0, CONFIG.componentsV2.maxTopLevel);
        }

        const container = { type: 17, components: blocks };
        const accent = this.colorToInteger(state.v2.accentColor);
        if (accent !== null) container.accent_color = accent;

        return [container];
    },

    /**
     * Один блок -> компонент (типы 10 / 9 / 12 / 14)
     */
    v2BlockToComponent(block) {
        if (!block) return null;

        const content = (block.content || '').trim();
        const maxText = CONFIG.componentsV2.maxTextLength;

        if (block.type === 'text') {
            return content ? { type: 10, content: content.slice(0, maxText) } : null;
        }

        if (block.type === 'section') {
            if (!content) return null;

            const thumbnail = (block.thumbnail || '').trim();
            // Section требует accessory, поэтому без миниатюры отправляем обычный текст
            if (!thumbnail) return { type: 10, content: content.slice(0, maxText) };

            return {
                type: 9,
                components: [{ type: 10, content: content.slice(0, maxText) }],
                accessory: { type: 11, media: { url: thumbnail } }
            };
        }

        if (block.type === 'separator') {
            return {
                type: 14,
                divider: block.divider !== false,
                spacing: block.largeSpacing ? 2 : 1
            };
        }

        if (block.type === 'gallery') {
            const items = (block.items || [])
                .filter(item => (item.url || '').trim())
                .slice(0, CONFIG.componentsV2.maxGalleryItems)
                .map(item => {
                    const mediaItem = { media: { url: item.url.trim() } };
                    const description = (item.description || '').trim();
                    if (description) {
                        mediaItem.description = description.slice(0, CONFIG.componentsV2.maxGalleryDescription);
                    }
                    return mediaItem;
                });

            return items.length > 0 ? { type: 12, items } : null;
        }

        if (block.type === 'buttons') {
            const buttons = (block.items || [])
                .map(item => ({
                    label: (item.label || '').trim().slice(0, CONFIG.componentsV2.maxButtonLabel),
                    url: (item.url || '').trim()
                }))
                // Discord отклонит url длиннее 512 символов — такую кнопку не отправляем
                .filter(item => item.label && item.url && item.url.length <= CONFIG.componentsV2.maxButtonUrl)
                .slice(0, CONFIG.componentsV2.maxButtonsPerRow)
                .map(item => ({ type: 2, style: 5, label: item.label, url: item.url }));

            // Action Row без валидных кнопок Discord не примет
            return buttons.length > 0 ? { type: 1, components: buttons } : null;
        }

        if (block.type === 'file') {
            const name = (block.fileName || '').trim();
            if (!name) return null;

            const component = { type: 13, file: { url: `attachment://${name}` } };
            if (block.spoiler) component.spoiler = true;
            return component;
        }

        return null;
    },

    /**
     * Статистика по компонентам: всего, верхний уровень, символы текста
     */
    v2Stats(components) {
        const stats = {
            total: 0,
            topLevel: Array.isArray(components) ? components.length : 0,
            characters: 0
        };

        const walk = list => {
            (list || []).forEach(component => {
                if (!component || typeof component !== 'object') return;

                stats.total += 1;
                if (Number(component.type) === 10) {
                    stats.characters += String(component.content || '').length;
                }
                if (Array.isArray(component.components)) walk(component.components);
            });
        };

        walk(components);
        return stats;
    }
});
