/*
 * ==========================================================================
 * Discord Embed Generator — App: инициализация и общий UI
 * init, тема, общая подписка на события, сворачиваемые секции, вкладки, палитра цвета.
 * ==========================================================================
 */

Object.assign(App, {
    /**
     * Инициализация приложения
     */
    init() {
        // Язык нужен до первой отрисовки: от него зависят все подписи
        state.lang = this.savedLanguage();
        this.forceDarkTheme(); // Принудительно включаем темную тему
        this.setupLanguageSwitcher();
        this.setupEventListeners();
        this.setupColorPalette();
        this.setupTabs();
        this.setupEmbedManager();
        this.setupPoll();
        this.setupModeSwitcher();
        this.setupV2Editor();
        this.setupWebhookSender();
        this.setupMobileTabs();
        this.setupMessageLink();
        this.setupConfirmModal();
        this.setupGuide();

        // Первичная отрисовка подписей на выбранном языке
        this.applyLanguage(state.lang, { persist: false, reloadDemo: false });

        this.loadExample(false); // Демонстрационный пример, чтобы сразу был виден внешний вид эмбеда
        this.updateMessageTime();
        // Время демо-сообщения — локальное время пользователя, обновляем раз в минуту
        setInterval(() => this.updateMessageTime(), 60000);
    },

    /**
     * Локальное время пользователя в шапке демо-сообщения
     */
    updateMessageTime() {
        if (!elements.messageTimePreview) return;
        const time = new Date().toLocaleTimeString(this.locale(), { hour: '2-digit', minute: '2-digit' });
        elements.messageTimePreview.textContent = this.t('preview.today', { time });
    },

    /**
     * Принудительное включение темной темы
     */
    forceDarkTheme() {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        state.isDarkMode = true;
        elements.themeIcon.textContent = '☀️';
        this.updateThemeLabel();
        localStorage.setItem('theme', 'dark');
    },

    /**
     * Включение темной темы
     */
    enableDarkTheme() {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        state.isDarkMode = true;
        elements.themeIcon.textContent = '☀️';
        this.updateThemeLabel();
        localStorage.setItem('theme', 'dark');
    },

    /**
     * Включение светлой темы
     */
    enableLightTheme() {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        state.isDarkMode = false;
        elements.themeIcon.textContent = '🌙';
        this.updateThemeLabel();
        localStorage.setItem('theme', 'light');
    },

    /**
     * Переключение темы
     */
    toggleTheme() {
        if (state.isDarkMode) {
            this.enableLightTheme();
        } else {
            this.enableDarkTheme();
        }
    },

    /**
     * Настройка обработчиков событий
     */
    setupEventListeners() {
        // Обработчики для полей ввода
        inputFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('input', () => {
                    if (fieldId === 'content') {
                        this.updateContentCounter();
                    }
                    this.updateJson();
                    this.updatePreview();
                    this.updateEmbedChipLabels();
                });
            }
        });

        // Обработчики для специальных элементов
        document.getElementById('timestamp').addEventListener('change', event => {
            const draft = this.activeDraft();
            if (draft) {
                draft.timestampOn = event.target.checked;
                // Пользователь сам управляет меткой времени — сбрасываем импортированную
                if (!draft.timestampOn) draft.timestamp = '';
            }
            this.updateJson();
            this.updatePreview();
        });
        elements.colorInput.addEventListener('input', this.handleColorInput.bind(this));
        elements.colorPreview.addEventListener('click', this.openColorPicker.bind(this));

        // Обработчики для кнопок
        elements.copyButton.addEventListener('click', this.copyJsonToClipboard.bind(this));
        elements.clearButton.addEventListener('click', this.requestClearAll.bind(this));
        elements.loadExampleButton.addEventListener('click', this.requestLoadExample.bind(this));
        elements.expandButton.addEventListener('click', this.expandAll.bind(this));
        elements.collapseButton.addEventListener('click', this.collapseAll.bind(this));
        elements.addFieldButton.addEventListener('click', () => this.addField());

        // Поля эмбеда: делегированные обработчики (строки перерисовываются при смене эмбеда)
        elements.fieldsContainer.addEventListener('input', () => {
            this.updateJson();
            this.updatePreview();
        });
        elements.fieldsContainer.addEventListener('change', () => {
            this.updateJson();
            this.updatePreview();
        });
        elements.fieldsContainer.addEventListener('click', event => {
            const button = event.target.closest('.remove-field');
            if (!button) return;

            const group = button.closest('.field-group');
            if (group) group.remove();
            this.renumberFields();
            this.updateFieldsCounter();
            this.updateJson();
            this.updatePreview();
        });

        elements.themeToggle.addEventListener('click', this.toggleTheme.bind(this));

        // Обработчики импорта JSON
        elements.importButton.addEventListener('click', () => this.importJson());
        elements.formatImportButton.addEventListener('click', () => this.formatImportJson());
        elements.clearImportButton.addEventListener('click', () => {
            elements.importInput.value = '';
            this.setImportMessage('', '');
        });

        // Загрузка JSON-файла (выбор файла или drag & drop)
        if (elements.importFile) {
            elements.importFile.addEventListener('change', () => {
                const file = elements.importFile.files && elements.importFile.files[0];
                if (file) this.loadImportFile(file);
                // Сбрасываем input, чтобы можно было выбрать тот же файл повторно
                elements.importFile.value = '';
            });
        }

        if (elements.importDropzone) {
            ['dragenter', 'dragover'].forEach(eventName => {
                elements.importDropzone.addEventListener(eventName, event => {
                    event.preventDefault();
                    elements.importDropzone.classList.add('dragging');
                });
            });

            ['dragleave', 'dragend', 'drop'].forEach(eventName => {
                elements.importDropzone.addEventListener(eventName, event => {
                    event.preventDefault();
                    elements.importDropzone.classList.remove('dragging');
                });
            });

            elements.importDropzone.addEventListener('drop', event => {
                const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
                if (file) this.loadImportFile(file);
            });
        }

        // Обработчики для сворачиваемых секций
        this.setupCollapsibles();
    },

    /**
     * Обработчики менеджера эмбедов (Discord принимает до 10 эмбедов)
     */
    setupEmbedManager() {
        elements.addEmbedButton.addEventListener('click', () => this.addEmbed());
        elements.duplicateEmbedButton.addEventListener('click', () => this.duplicateEmbed());
        elements.removeEmbedButton.addEventListener('click', () => this.removeEmbed());

        elements.embedTabs.addEventListener('click', event => {
            const chip = event.target.closest('.embed-chip');
            if (!chip) return;
            this.switchEmbed(Number(chip.getAttribute('data-index')));
        });
    },

    /**
     * Обработчики секции опроса
     */
    setupPoll() {
        elements.pollEnabled.addEventListener('change', () => {
            elements.pollFields.hidden = !elements.pollEnabled.checked;
            this.updateJson();
            this.updatePreview();
        });

        elements.pollQuestion.addEventListener('input', () => {
            this.updatePollCounters();
            this.updateJson();
            this.updatePreview();
        });

        elements.pollAnswersContainer.addEventListener('input', () => {
            this.updatePollCounters();
            this.updateJson();
            this.updatePreview();
        });

        elements.pollAnswersContainer.addEventListener('click', event => {
            const button = event.target.closest('.remove-answer');
            if (!button) return;

            if (elements.pollAnswersContainer.children.length <= CONFIG.poll.minAnswers) {
                this.showToast(this.t('toast.minAnswers', { n: CONFIG.poll.minAnswers }), 'error');
                return;
            }

            button.closest('.poll-answer').remove();
            this.updatePollCounters();
            this.updateJson();
            this.updatePreview();
        });

        elements.addPollAnswerButton.addEventListener('click', () => this.addPollAnswer());

        elements.pollDuration.addEventListener('input', () => {
            this.updateJson();
            this.updatePreview();
        });

        elements.pollMultiselect.addEventListener('change', () => {
            this.updateJson();
            this.updatePreview();
        });

        // Стартовое состояние: опрос выключен, две пустые строки ответов
        this.resetPollAnswers();
    },

    /**
     * Подготовка сворачиваемых секций.
     * Контент оборачивается во внутренний блок, чтобы CSS мог анимировать
     * высоту от 0 до auto (grid-template-rows): без «магического» max-height
     * закрытие не запаздывает, а контент не обрезается.
     */
    setupCollapsibles() {
        document.querySelectorAll('.collapsible-content').forEach(content => {
            if (content.querySelector(':scope > .collapsible-inner')) return;

            const inner = document.createElement('div');
            inner.className = 'collapsible-inner';
            while (content.firstChild) {
                inner.appendChild(content.firstChild);
            }
            content.appendChild(inner);
        });

        document.querySelectorAll('.collapsible').forEach(header => {
            header.addEventListener('click', () => this.toggleSection(header));
        });
    },

    /**
     * Переключение состояния секции по клику на её заголовок
     */
    toggleSection(header) {
        header.classList.toggle('active');
    },

    /**
     * Настройка палитры цветов
     */
    setupColorPalette() {
        CONFIG.defaultColors.forEach(color => {
            const colorOption = document.createElement('div');
            colorOption.className = 'color-option';
            colorOption.style.backgroundColor = color;
            colorOption.setAttribute('data-color', color);
            
            if (color === state.selectedColor) {
                colorOption.classList.add('selected');
            }
            
            colorOption.addEventListener('click', () => {
                this.selectColor(color);
            });
            
            elements.colorPalette.appendChild(colorOption);
        });
    },

    /**
     * Настройка вкладок предпросмотра
     */
    setupTabs() {
        elements.tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tab = button.getAttribute('data-tab');
                this.switchTab(tab);
            });
        });
    },

    /**
     * Переключение между вкладками
     */
    switchTab(tab) {
        state.activeTab = tab;
        
        // Обновляем активные кнопки
        elements.tabButtons.forEach(button => {
            button.classList.toggle('active', button.getAttribute('data-tab') === tab);
        });
        
        // Обновляем активные вкладки
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tab}Tab`);
        });
    },

    /**
     * Применение цвета к форме, палитре и текущему черновику эмбеда
     */
    setColor(color, { persist = true } = {}) {
        // Пустая строка = «цвет не задан», как у эмбедов без поля color
        const valid = this.isValidHexColor(color) ? color : '';
        state.selectedColor = valid;
        elements.colorInput.value = valid;
        elements.colorPreview.style.backgroundColor = valid;
        elements.colorPreview.classList.toggle('no-color', !valid);

        // Обновляем выделение в палитре
        document.querySelectorAll('.color-option').forEach(option => {
            option.classList.toggle('selected', Boolean(valid) && option.getAttribute('data-color') === valid);
        });

        if (persist) {
            const draft = this.activeDraft();
            if (draft) draft.color = valid;
        }
    },

    /**
     * Выбор цвета из палитры
     */
    selectColor(color) {
        this.setColor(color);
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Обработка ввода цвета
     */
    handleColorInput() {
        const color = elements.colorInput.value.trim();

        // Пустое поле — снимаем цвет у эмбеда
        if (!color) {
            this.setColor('', { persist: true });
            this.updateJson();
            this.updatePreview();
            return;
        }

        if (this.isValidHexColor(color)) {
            this.setColor(color);
            this.updateJson();
            this.updatePreview();
        }
    },

    /**
     * Открытие нативного выбора цвета
     */
    openColorPicker() {
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = state.selectedColor || CONFIG.defaultColors[0];
        
        colorInput.addEventListener('input', () => {
            this.selectColor(colorInput.value);
        });
        
        colorInput.click();
    },

    /**
     * Проверка валидности HEX цвета
     */
    isValidHexColor(color) {
        return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
    },
});
