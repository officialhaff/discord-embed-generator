/*
 * ==========================================================================
 * Discord Embed Generator — Components V2: редактор блоков
 * Переключатель формата, блоки (Text Display, Section, Gallery, Buttons, File, Separator), счётчики и акцент.
 * ==========================================================================
 */

// ------------------------------------------------------------------
// Components V2: переключение режима и редактор блоков
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Обработчики переключателя формата сообщения
     */
    setupModeSwitcher() {
        elements.modeButtons.forEach(button => {
            button.addEventListener('click', () => this.setMode(button.getAttribute('data-mode')));
        });
    },

    /**
     * Переключение legacy embeds <-> Components V2
     */
    setMode(mode, force = false) {
        const next = mode === 'v2' ? 'v2' : 'embed';
        if (next === state.mode && !force) return;

        // Не теряем то, что набрано в блоках V2
        if (state.mode === 'v2' && !force) this.syncV2BlocksFromDom();

        state.mode = next;

        elements.modeButtons.forEach(button => {
            button.classList.toggle('active', button.getAttribute('data-mode') === next);
        });
        if (elements.legacyForm) elements.legacyForm.hidden = next !== 'embed';
        if (elements.v2Form) elements.v2Form.hidden = next !== 'v2';
        this.updateModeHint();

        if (next === 'v2') {
            // Первый вход в режим: конвертируем текущие embeds или показываем демо
            this.autoFillV2();
        }

        // Демо в открытой вкладке могло остаться на прежнем языке
        this.refreshDemoLanguage();

        this.updateJson();
        this.updatePreview();
    },

    /**
     * Обработчики редактора Components V2
     */
    setupV2Editor() {
        if (!elements.v2Blocks) return;

        elements.v2AddText.addEventListener('click', () => this.addV2Block('text'));
        elements.v2AddSection.addEventListener('click', () => this.addV2Block('section'));
        elements.v2AddGallery.addEventListener('click', () => this.addV2Block('gallery'));
        elements.v2AddButtons.addEventListener('click', () => this.addV2Block('buttons'));
        elements.v2AddFile.addEventListener('click', () => this.addV2Block('file'));
        elements.v2AddSeparator.addEventListener('click', () => this.addV2Block('separator'));
        if (elements.v2Convert) {
            elements.v2Convert.addEventListener('click', () => this.convertEmbedsToV2());
        }
        if (elements.convertV2ToEmbedsButton) {
            elements.convertV2ToEmbedsButton.addEventListener('click', () => this.convertV2ToEmbeds());
        }

        elements.v2UseContainer.addEventListener('change', () => {
            state.v2.useContainer = elements.v2UseContainer.checked;
            this.updateJson();
            this.updatePreview();
        });

        elements.v2Timestamp.addEventListener('change', () => {
            state.v2.timestampOn = elements.v2Timestamp.checked;
            if (state.v2.timestampOn && !state.v2.timestamp) {
                state.v2.timestamp = new Date().toISOString();
            }

            this.renderV2Blocks();
            this.updateJson();
            this.updatePreview();
        });

        elements.v2TimestampFormat.addEventListener('change', () => {
            state.v2.timestampFormat = elements.v2TimestampFormat.value;
            this.renderV2Blocks();
            this.updateJson();
            this.updatePreview();
        });

        elements.v2AccentColor.addEventListener('input', () => this.handleAccentColorInput());
        elements.v2AccentPreview.addEventListener('click', () => this.openAccentColorPicker());

        // Ввод в блоках: обновляем черновик и предпросмотр, не перерисовывая DOM
        elements.v2Blocks.addEventListener('input', event => {
            const blockElement = event.target.closest('.v2-block');
            if (!blockElement) return;
            this.syncV2BlockFromElement(blockElement);
            this.refreshV2BlockMeta(blockElement);
            this.updateV2Counter();
            this.updateJson();
            this.updatePreview();
        });

        elements.v2Blocks.addEventListener('change', event => {
            const blockElement = event.target.closest('.v2-block');
            if (!blockElement) return;
            this.syncV2BlockFromElement(blockElement);
            this.updateJson();
            this.updatePreview();
        });

        // Drag & drop: перетаскивание блока за ручку ⠿
        elements.v2Blocks.addEventListener('dragstart', event => {
            const handle = event.target.closest('.v2-drag-handle');
            if (!handle) {
                event.preventDefault();
                return;
            }

            const blockElement = handle.closest('.v2-block');
            if (!blockElement) return;

            state.v2.dragId = Number(blockElement.getAttribute('data-block-id'));
            blockElement.classList.add('dragging');

            if (event.dataTransfer) {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', String(state.v2.dragId));
            }
        });

        elements.v2Blocks.addEventListener('dragover', event => {
            if (!state.v2.dragId) return;

            const blockElement = event.target.closest('.v2-block');
            if (!blockElement) return;

            event.preventDefault();

            const rect = blockElement.getBoundingClientRect();
            const after = (event.clientY - rect.top) > (rect.height / 2);

            elements.v2Blocks.querySelectorAll('.v2-block').forEach(element => {
                element.classList.remove('drag-over-top', 'drag-over-bottom');
            });
            blockElement.classList.add(after ? 'drag-over-bottom' : 'drag-over-top');

            state.v2.dropTarget = {
                id: Number(blockElement.getAttribute('data-block-id')),
                after
            };
        });

        elements.v2Blocks.addEventListener('drop', event => {
            const target = state.v2.dropTarget;
            if (!state.v2.dragId || !target) return;

            event.preventDefault();
            this.moveV2BlockTo(state.v2.dragId, target.id, target.after);
            this.clearV2DragState();
        });

        elements.v2Blocks.addEventListener('dragend', () => this.clearV2DragState());

        elements.v2Blocks.addEventListener('click', event => {
            const blockElement = event.target.closest('.v2-block');
            if (!blockElement) return;

            const id = Number(blockElement.getAttribute('data-block-id'));

            if (event.target.closest('.v2-remove')) {
                this.removeV2Block(id);
                return;
            }
            if (event.target.closest('.v2-move-up')) {
                this.moveV2Block(id, -1);
                return;
            }
            if (event.target.closest('.v2-move-down')) {
                this.moveV2Block(id, 1);
                return;
            }
            if (event.target.closest('.v2-add-image')) {
                this.addV2GalleryItem(id);
                return;
            }
            if (event.target.closest('.v2-add-button')) {
                this.addV2ButtonItem(id);
                return;
            }
            if (event.target.closest('.remove-gallery-item')) {
                const row = event.target.closest('.v2-gallery-item');
                const index = Array.from(blockElement.querySelectorAll('.v2-gallery-item')).indexOf(row);
                this.removeV2GalleryItem(id, index);
                return;
            }
            if (event.target.closest('.remove-button-item')) {
                const row = event.target.closest('.v2-buttons-item');
                const index = Array.from(blockElement.querySelectorAll('.v2-buttons-item')).indexOf(row);
                this.removeV2ButtonItem(id, index);
            }
        });

        // Стартовое состояние: один пустой текстовый блок
        if (state.v2.blocks.length === 0) {
            state.v2.blocks.push(this.createV2Block('text'));
        }
        this.renderV2Blocks();
    }
});

// ------------------------------------------------------------------
// Components V2: блоки черновика
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Новый блок черновика (id уникален в пределах сессии)
     */
    createV2Block(type = 'text') {
        state.v2.blockCount = (state.v2.blockCount || 0) + 1;
        const id = state.v2.blockCount;

        if (type === 'section') return { id, type: 'section', content: '', thumbnail: '' };
        if (type === 'gallery') return { id, type: 'gallery', items: [{ url: '', description: '' }] };
        if (type === 'buttons') return { id, type: 'buttons', items: [{ label: '', url: '' }] };
        if (type === 'file') return { id, type: 'file', fileName: '', spoiler: false };
        if (type === 'separator') return { id, type: 'separator', divider: true, largeSpacing: false };
        return { id, type: 'text', content: '' };
    },

    /**
     * Добавление блока
     */
    addV2Block(type) {
        if (state.v2.blocks.length >= CONFIG.componentsV2.maxComponents) {
            this.showToast(this.t('toast.maxComponents', { n: CONFIG.componentsV2.maxComponents }), 'error');
            return;
        }

        this.syncV2BlocksFromDom();
        state.v2.exampleLoaded = true;
        state.v2.pristine = false;
        state.v2.blocks.push(this.createV2Block(type));
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    removeV2Block(id) {
        this.syncV2BlocksFromDom();
        state.v2.pristine = false;
        state.v2.blocks = state.v2.blocks.filter(block => block.id !== id);
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    moveV2Block(id, delta) {
        this.syncV2BlocksFromDom();
        const index = state.v2.blocks.findIndex(block => block.id === id);
        const target = index + delta;
        if (index < 0 || target < 0 || target >= state.v2.blocks.length) return;

        const [block] = state.v2.blocks.splice(index, 1);
        state.v2.blocks.splice(target, 0, block);
        state.v2.pristine = false;
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    addV2GalleryItem(id) {
        this.syncV2BlocksFromDom();
        const block = state.v2.blocks.find(item => item.id === id);
        if (!block || block.type !== 'gallery') return;

        if ((block.items || []).length >= CONFIG.componentsV2.maxGalleryItems) {
            this.showToast(this.t('toast.maxGallery', { n: CONFIG.componentsV2.maxGalleryItems }), 'error');
            return;
        }

        block.items.push({ url: '', description: '' });
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    removeV2GalleryItem(id, index) {
        this.syncV2BlocksFromDom();
        const block = state.v2.blocks.find(item => item.id === id);
        if (!block || block.type !== 'gallery' || !Number.isInteger(index) || index < 0) return;

        block.items.splice(index, 1);
        if (block.items.length === 0) block.items.push({ url: '', description: '' });
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    addV2ButtonItem(id) {
        this.syncV2BlocksFromDom();
        const block = state.v2.blocks.find(item => item.id === id);
        if (!block || block.type !== 'buttons') return;

        if ((block.items || []).length >= CONFIG.componentsV2.maxButtonsPerRow) {
            this.showToast(this.t('toast.maxButtons', { n: CONFIG.componentsV2.maxButtonsPerRow }), 'error');
            return;
        }

        block.items.push({ label: '', url: '' });
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    removeV2ButtonItem(id, index) {
        this.syncV2BlocksFromDom();
        const block = state.v2.blocks.find(item => item.id === id);
        if (!block || block.type !== 'buttons' || !Number.isInteger(index) || index < 0) return;

        block.items.splice(index, 1);
        if (block.items.length === 0) block.items.push({ label: '', url: '' });
        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * DOM блока -> черновик
     */
    syncV2BlockFromElement(blockElement) {
        state.v2.pristine = false;

        const id = Number(blockElement.getAttribute('data-block-id'));
        const block = state.v2.blocks.find(item => item.id === id);
        if (!block) return;

        if (block.type === 'text' || block.type === 'section') {
            const textarea = blockElement.querySelector('.v2-text');
            if (textarea) block.content = textarea.value;
            const thumbnail = blockElement.querySelector('.v2-thumbnail-url');
            if (thumbnail) block.thumbnail = thumbnail.value;
        }

        if (block.type === 'separator') {
            const divider = blockElement.querySelector('.v2-divider');
            const spacing = blockElement.querySelector('.v2-large-spacing');
            if (divider) block.divider = divider.checked;
            if (spacing) block.largeSpacing = spacing.checked;
        }

        if (block.type === 'gallery') {
            block.items = Array.from(blockElement.querySelectorAll('.v2-gallery-item')).map(row => {
                const urlInput = row.querySelector('.v2-gallery-url');
                const descriptionInput = row.querySelector('.v2-gallery-description');
                return {
                    url: urlInput ? urlInput.value : '',
                    description: descriptionInput ? descriptionInput.value : ''
                };
            });
        }

        if (block.type === 'buttons') {
            block.items = Array.from(blockElement.querySelectorAll('.v2-buttons-item')).map(row => {
                const labelInput = row.querySelector('.v2-button-label');
                const urlInput = row.querySelector('.v2-button-url');
                return {
                    label: labelInput ? labelInput.value : '',
                    url: urlInput ? urlInput.value : ''
                };
            });
        }

        if (block.type === 'file') {
            const nameInput = blockElement.querySelector('.v2-file-name');
            const spoilerInput = blockElement.querySelector('.v2-file-spoiler');
            if (nameInput) block.fileName = nameInput.value;
            if (spoilerInput) block.spoiler = spoilerInput.checked;
        }
    },

    syncV2BlocksFromDom() {
        if (!elements.v2Blocks) return;
        elements.v2Blocks.querySelectorAll('.v2-block').forEach(blockElement => {
            this.syncV2BlockFromElement(blockElement);
        });
    }
});

// ------------------------------------------------------------------
// Components V2: отрисовка формы блоков
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Полная перерисовка списка блоков из черновика
     */
    renderV2Blocks() {
        if (!elements.v2Blocks) return;

        elements.v2Blocks.innerHTML = state.v2.blocks.map(block => this.v2BlockHtml(block)).join('');
        if (elements.v2Empty) elements.v2Empty.hidden = state.v2.blocks.length > 0;
        if (elements.v2UseContainer) elements.v2UseContainer.checked = state.v2.useContainer;
        if (elements.v2AccentColor) elements.v2AccentColor.value = state.v2.accentColor;
        if (elements.v2AccentPreview) {
            elements.v2AccentPreview.style.backgroundColor = state.v2.accentColor;
            elements.v2AccentPreview.classList.toggle('no-color', !state.v2.accentColor);
        }

        if (elements.v2Timestamp) elements.v2Timestamp.checked = state.v2.timestampOn;
        if (elements.v2TimestampOptions) elements.v2TimestampOptions.hidden = !state.v2.timestampOn;
        if (elements.v2TimestampFormat) elements.v2TimestampFormat.value = state.v2.timestampFormat || 'f';
        if (elements.v2TimestampPreview) {
            elements.v2TimestampPreview.textContent = state.v2.timestampOn
                ? this.t('v2.timestampPreview', { value: this.formatTimestamp(new Date(state.v2.timestamp), state.v2.timestampFormat) })
                : '';
        }

        this.updateV2Counter();
    },

    /**
     * HTML одного блока формы
     */
    v2BlockHtml(block) {
        const titles = {
            text: this.t('block.text'),
            section: this.t('block.section'),
            gallery: this.t('block.gallery'),
            buttons: this.t('block.buttons'),
            file: this.t('block.file'),
            separator: this.t('block.separator')
        };
        const title = titles[block.type] || this.t('block.component');

        let html = `<div class="v2-block" data-block-id="${block.id}" data-type="${block.type}">`;
        html += `<div class="v2-block-header">`;
        html += `<span class="v2-drag-handle" draggable="true" title="${this.escapeHtml(this.t('block.drag'))}">⠿</span>`;
        html += `<span class="v2-block-title">${this.escapeHtml(title)}</span>`;
        html += `<div class="v2-block-actions">`;
        html += `<button type="button" class="secondary v2-move-up" title="${this.escapeHtml(this.t('block.moveUp'))}">↑</button>`;
        html += `<button type="button" class="secondary v2-move-down" title="${this.escapeHtml(this.t('block.moveDown'))}">↓</button>`;
        html += `<button type="button" class="secondary v2-remove">${this.t('embeds.remove')}</button>`;
        html += `</div></div>`;

        if (block.type === 'text' || block.type === 'section') {
            const content = block.content || '';
            html += `<div class="form-group">`;
            html += `<label>${this.t('block.content')}</label>`;
            html += `<textarea class="v2-text" maxlength="${CONFIG.componentsV2.maxTextLength}" placeholder="${this.escapeHtml(this.t('block.contentPlaceholder'))}">${this.escapeHtml(content)}</textarea>`;
            html += `<div class="char-counter"><span class="v2-text-counter">${content.length}</span> / ${CONFIG.componentsV2.maxTextLength}</div>`;
            html += `</div>`;

            if (block.type === 'section') {
                html += `<div class="form-group">`;
                html += `<label>${this.t('block.thumbnail')}</label>`;
                html += `<input type="text" class="v2-thumbnail-url" placeholder="https://example.com/thumb.png" value="${this.escapeHtml(block.thumbnail || '')}">`;
                html += `<p class="form-hint">${this.t('block.thumbnailHint')}</p>`;
                html += `</div>`;
            }
        }

        if (block.type === 'separator') {
            const dividerChecked = block.divider === false ? '' : ' checked';
            const spacingChecked = block.largeSpacing ? ' checked' : '';
            html += `<div class="inline-checkbox"><input type="checkbox" class="v2-divider" id="v2Divider${block.id}"${dividerChecked}><label for="v2Divider${block.id}">${this.t('block.divider')}</label></div>`;
            html += `<div class="inline-checkbox"><input type="checkbox" class="v2-large-spacing" id="v2Spacing${block.id}"${spacingChecked}><label for="v2Spacing${block.id}">${this.t('block.largeSpacing')}</label></div>`;
        }

        if (block.type === 'gallery') {
            const items = block.items || [];
            html += `<div class="v2-gallery-list">`;
            items.forEach((item, index) => {
                html += `<div class="v2-gallery-item">`;
                html += `<input type="text" class="v2-gallery-url" placeholder="${this.escapeHtml(this.t('block.imageUrl', { n: index + 1 }))}" value="${this.escapeHtml(item.url || '')}">`;
                html += `<input type="text" class="v2-gallery-description" maxlength="${CONFIG.componentsV2.maxGalleryDescription}" placeholder="${this.escapeHtml(this.t('block.alt'))}" value="${this.escapeHtml(item.description || '')}">`;
                html += `<button type="button" class="secondary remove-gallery-item">${this.t('embeds.remove')}</button>`;
                html += `</div>`;
            });
            html += `</div>`;
            html += `<div class="fields-meta"><span class="v2-gallery-counter">${this.t('block.imagesCounter', { n: items.length, max: CONFIG.componentsV2.maxGalleryItems })}</span></div>`;
            html += `<button type="button" class="secondary v2-add-image">${this.t('block.addImage')}</button>`;
            html += `<p class="form-hint">${this.t('block.galleryVideoHint')}</p>`;
        }

        if (block.type === 'buttons') {
            const items = block.items || [];
            const maxUrl = CONFIG.componentsV2.maxButtonUrl;
            html += `<div class="v2-buttons-list">`;
            items.forEach((item, index) => {
                const url = item.url || '';
                const overLimit = url.length > maxUrl;
                html += `<div class="v2-buttons-item">`;
                html += `<input type="text" class="v2-button-label" maxlength="${CONFIG.componentsV2.maxButtonLabel}" placeholder="${this.escapeHtml(this.t('block.label', { n: index + 1 }))}" value="${this.escapeHtml(item.label || '')}">`;
                html += `<input type="text" class="v2-button-url${overLimit ? ' over-limit' : ''}" placeholder="https://example.com" value="${this.escapeHtml(url)}"${overLimit ? ' aria-invalid="true"' : ''}>`;
                html += `<span class="v2-url-counter${overLimit ? ' limit-reached' : ''}"${url ? '' : ' hidden'}>${url.length} / ${maxUrl}</span>`;
                html += `<button type="button" class="secondary remove-button-item">${this.t('embeds.remove')}</button>`;
                html += `</div>`;
            });
            html += `</div>`;
            html += `<div class="fields-meta"><span class="v2-buttons-counter">${this.t('block.buttonsCounter', { n: items.length, max: CONFIG.componentsV2.maxButtonsPerRow })}</span></div>`;
            html += `<button type="button" class="secondary v2-add-button">${this.t('block.addButton')}</button>`;
            html += `<p class="form-hint">${this.t('block.buttonsHint', { max: maxUrl })}</p>`;
        }

        if (block.type === 'file') {
            const spoilerId = `v2FileSpoiler${block.id}`;
            html += `<div class="v2-file-item">`;
            html += `<input type="text" class="v2-file-name" list="v2FileOptions" placeholder="${this.escapeHtml(this.t('block.filePlaceholder'))}" value="${this.escapeHtml(block.fileName || '')}">`;
            html += `<div class="inline-checkbox"><input type="checkbox" class="v2-file-spoiler" id="${spoilerId}"${block.spoiler ? ' checked' : ''}><label for="${spoilerId}">${this.t('block.spoiler')}</label></div>`;
            html += `</div>`;
            html += `<p class="form-hint">${this.t('block.fileHint')}</p>`;
        }

        html += `</div>`;
        return html;
    }
});

// ------------------------------------------------------------------
// Components V2: счётчики, цвет контейнера, сброс и пример
// ------------------------------------------------------------------
Object.assign(App, {
    /**
     * Счётчики внутри блока после ввода
     */
    refreshV2BlockMeta(blockElement) {
        const textarea = blockElement.querySelector('.v2-text');
        const textCounter = blockElement.querySelector('.v2-text-counter');
        if (textarea && textCounter) {
            textCounter.textContent = String(textarea.value.length);
            textCounter.classList.toggle('limit-reached', textarea.value.length >= CONFIG.componentsV2.maxTextLength);
        }

        const galleryCounter = blockElement.querySelector('.v2-gallery-counter');
        if (galleryCounter) {
            const count = blockElement.querySelectorAll('.v2-gallery-item').length;
            galleryCounter.textContent = this.t('block.imagesCounter', { n: count, max: CONFIG.componentsV2.maxGalleryItems });
        }

        const buttonsCounter = blockElement.querySelector('.v2-buttons-counter');
        if (buttonsCounter) {
            const count = blockElement.querySelectorAll('.v2-buttons-item').length;
            buttonsCounter.textContent = this.t('block.buttonsCounter', { n: count, max: CONFIG.componentsV2.maxButtonsPerRow });
        }

        // URL кнопок: длина, счётчик и подсветка превышения лимита Discord (512)
        const maxUrl = CONFIG.componentsV2.maxButtonUrl;
        blockElement.querySelectorAll('.v2-buttons-item').forEach(row => {
            const input = row.querySelector('.v2-button-url');
            const counter = row.querySelector('.v2-url-counter');
            if (!input || !counter) return;

            const length = input.value.length;
            const overLimit = length > maxUrl;

            counter.textContent = `${length} / ${maxUrl}`;
            counter.hidden = length === 0;
            counter.classList.toggle('limit-reached', overLimit);
            input.classList.toggle('over-limit', overLimit);
            if (overLimit) input.setAttribute('aria-invalid', 'true');
            else input.removeAttribute('aria-invalid');
        });
    },

    /**
     * Общий счётчик компонентов V2
     */
    updateV2Counter() {
        if (!elements.v2Counter) return;

        const stats = this.v2Stats(this.buildV2Components());
        elements.v2Counter.textContent = this.t('v2.counter', { n: stats.total, max: CONFIG.componentsV2.maxComponents });
        elements.v2Counter.classList.toggle('limit-reached', stats.total >= CONFIG.componentsV2.maxComponents);
    },

    handleAccentColorInput() {
        const value = elements.v2AccentColor.value.trim();

        if (!value) {
            state.v2.accentColor = '';
            // Сбрасываем и inline-цвет, иначе перечёркнутый квадрат (.no-color) не покажется
            elements.v2AccentPreview.style.backgroundColor = '';
            elements.v2AccentPreview.classList.add('no-color');
            this.updateJson();
            this.updatePreview();
            return;
        }

        if (!this.isValidHexColor(value)) return;

        state.v2.accentColor = value;
        elements.v2AccentPreview.style.backgroundColor = value;
        elements.v2AccentPreview.classList.remove('no-color');
        this.updateJson();
        this.updatePreview();
    },

    openAccentColorPicker() {
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = state.v2.accentColor || CONFIG.componentsV2.defaultAccentColor;

        colorInput.addEventListener('input', () => {
            state.v2.accentColor = colorInput.value;
            elements.v2AccentColor.value = colorInput.value;
            elements.v2AccentPreview.style.backgroundColor = colorInput.value;
            this.updateJson();
            this.updatePreview();
        });

        colorInput.click();
    },

    /**
     * Сброс черновика V2 (кнопка Clear All)
     */
    resetV2Editor() {
        state.v2.useContainer = true;
        state.v2.accentColor = CONFIG.componentsV2.defaultAccentColor;
        state.v2.blocks = [this.createV2Block('text')];
        state.v2.pristine = true;
        state.v2.timestampOn = false;
        state.v2.timestamp = '';
        state.v2.timestampFormat = 'f';
        // После явной очистки шаблон не подставляем
        state.v2.exampleLoaded = true;
        this.renderV2Blocks();
    },

    /**
     * Пример Components V2
     */
    loadV2Example(notify = true) {
        const example = this.exampleV2Data();

        state.v2.useContainer = true;
        state.v2.accentColor = example.accentColor;
        state.v2.blocks = (example.blocks || []).map(source => this.makeBlock(source.type, source));
        state.v2.exampleLoaded = true;
        state.v2.pristine = false;

        this.renderV2Blocks();
        this.updateJson();
        this.updatePreview();

        // Отпечаток демо: пока редактор совпадает с ним, смена языка
        // перерисует пример V2 на другом языке
        this.markDemoLoaded();

        if (notify) this.showToast(this.t('toast.v2Example'));
    }
});
