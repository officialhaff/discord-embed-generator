/*
 * ==========================================================================
 * Discord Embed Generator — App: счётчики, пример и импорт JSON
 * Лимиты полей, загрузка примера, импорт JSON, тосты, сворачивание всех секций.
 * ==========================================================================
 */

Object.assign(App, {
    /**
     * Копирование JSON в буфер обмена
     */
    copyJsonToClipboard() {
        const jsonText = elements.jsonOutput.textContent;
        navigator.clipboard.writeText(jsonText).then(() => {
            // Временное изменение текста кнопки
            const originalText = elements.copyButton.textContent;
            elements.copyButton.textContent = this.t('json.copied');
            setTimeout(() => {
                elements.copyButton.textContent = originalText;
            }, 2000);
        });
    },

    /**
     * Очистка всех полей: один пустой эмбед и выключенный опрос
     */
    clearAllFields() {
        inputFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) field.value = '';
        });

        document.getElementById('timestamp').checked = false;

        this.resetV2Editor();

        // Остаётся ровно один пустой черновик
        state.embeds = [this.createEmptyDraft()];
        state.fieldCount = 0;
        this.loadEmbedIntoForm(0);

        // Опрос выключаем и очищаем
        elements.pollEnabled.checked = false;
        elements.pollFields.hidden = true;
        elements.pollQuestion.value = '';
        elements.pollMultiselect.checked = false;
        elements.pollDuration.value = String(CONFIG.poll.defaultDuration);
        this.resetPollAnswers();

        // После явной очистки демо-пример не возвращаем при смене языка
        state.userEdited = true;

        this.updateContentCounter();
        this.updateFieldsCounter();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Обновление счётчика символов обычного текста сообщения
     */
    updateContentCounter() {
        if (!elements.contentCounter) return;
        const length = elements.contentInput.value.length;
        elements.contentCounter.textContent = String(length);
        elements.contentCounter.classList.toggle('limit-reached', length > CONFIG.limits.content);
    },

    /**
     * Обновление счётчика field'ов и состояния кнопки добавления
     */
    updateFieldsCounter() {
        if (!elements.fieldsCounter) return;
        const count = elements.fieldsContainer.querySelectorAll('.field-group').length;
        elements.fieldsCounter.textContent = this.t('fields.counter', { n: count, max: CONFIG.maxFields });
        elements.fieldsCounter.classList.toggle('limit-reached', count >= CONFIG.maxFields);

        if (elements.addFieldButton) {
            elements.addFieldButton.disabled = count >= CONFIG.maxFields;
        }
    },

    /**
     * Загрузка демонстрационного примера
     */
    loadExample(notify = true) {
        // Пример — это демо-содержимое: при смене языка его можно перезагрузить
        state.userEdited = false;

        if (state.mode === 'v2') {
            this.loadV2Example(notify);
            return;
        }

        const example = this.exampleData();
        const sources = (Array.isArray(example.embeds) ? example.embeds : [example.embed])
            .filter(source => source && typeof source === 'object')
            .slice(0, CONFIG.maxEmbeds);

        elements.contentInput.value = this.limitText(example.content, CONFIG.limits.content);

        const drafts = sources.map(source => this.draftFromImport(source));
        state.embeds = drafts.length > 0 ? drafts : [this.createEmptyDraft()];
        state.fieldCount = 0;

        // В примере показываем включённую метку времени у первого эмбеда
        state.embeds[0].timestampOn = true;

        this.loadEmbedIntoForm(0);
        this.loadPollFromData(example.poll || null);

        this.updateContentCounter();
        this.updateFieldsCounter();
        this.updateJson();
        this.updatePreview();

        if (notify) {
            this.showToast(this.t('toast.example'));
        }

        // Отпечаток демо: пока редактор совпадает с ним, смена языка
        // перерисует пример на другом языке
        this.markDemoLoaded();
    },

    /**
     * Загрузка JSON из файла (выбор файла или drag & drop)
     */
    loadImportFile(file) {
        if (!file) return;

        if (file.size > CONFIG.maxImportFileSize) {
            this.setImportMessage(this.t('import.err.tooLarge', { kb: Math.round(CONFIG.maxImportFileSize / 1024) }), 'error');
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            const text = String(reader.result || '').trim();
            if (!text) {
                this.setImportMessage(this.t('import.err.fileEmpty', { name: file.name || this.t('import.fileFallback') }), 'error');
                return;
            }

            // Кладём содержимое файла в поле ввода и сразу импортируем
            elements.importInput.value = text;
            this.importJson();
        };

        reader.onerror = () => {
            this.setImportMessage(this.t('import.err.readFile', { name: file.name || this.t('import.theFile') }), 'error');
        };

        reader.readAsText(file, 'utf-8');
    },

    /**
     * Импорт JSON: webhook payload, объект эмбеда или массив эмбедов
     */
    importJson() {
        const raw = elements.importInput.value.trim();
        if (!raw) {
            this.setImportMessage(this.t('import.err.empty'), 'error');
            return;
        }

        let data;
        try {
            data = JSON.parse(raw);
        } catch (error) {
            this.setImportMessage(this.t('import.err.invalid', { message: error.message }), 'error');
            return;
        }

        // Components V2 payload: раскладываем поддерживаемые компоненты обратно в блоки
        if (this.isV2Payload(data)) {
            const v2Result = this.parseV2Payload(data);
            if (v2Result.blocks.length === 0) {
                this.setImportMessage(this.t('import.err.v2NoComponents'), 'error');
                return;
            }

            this.applyV2Import(v2Result);
            const skippedNote = v2Result.skipped > 0 ? this.t('import.skipped', { n: v2Result.skipped }) : '';
            this.setImportMessage(this.t('import.ok.v2', { n: v2Result.blocks.length, skipped: skippedNote }), 'success');
            this.showToast(this.t('toast.v2Imported'));
            this.switchTab('preview');
            return;
        }

        const parsed = this.parseImportData(data);
        if (!parsed.content && parsed.embeds.length === 0 && !parsed.poll) {
            this.setImportMessage(this.t('import.err.noContent'), 'error');
            return;
        }

        this.applyImportedData(parsed);
        const embedCount = parsed.embeds.length;
        this.setImportMessage(this.t('import.ok.plain', { embeds: embedCount > 0 ? this.tp('import.ok.embeds', embedCount) : '' }), 'success');
        this.showToast(this.t('toast.imported'));
        this.switchTab('preview');
    },

    /**
     * Приведение импортированных данных к виду { content, embeds, poll }
     */
    parseImportData(data) {
        const empty = { content: '', embeds: [], poll: null };
        const isEmbed = value => value && typeof value === 'object' && !Array.isArray(value);

        if (Array.isArray(data)) {
            if (data.length === 0) return empty;

            // Массив payload'ов / сообщений — берём первый
            const first = data[0];
            if (isEmbed(first) && (Array.isArray(first.embeds) || typeof first.content === 'string' || first.poll)) {
                return this.parseImportData(first);
            }

            // Массив эмбедов
            return {
                content: '',
                embeds: data.filter(isEmbed).slice(0, CONFIG.maxEmbeds),
                poll: null
            };
        }

        if (!isEmbed(data)) return empty;

        // Webhook payload / объект сообщения
        if (Array.isArray(data.embeds) || typeof data.content === 'string' || data.poll) {
            return {
                content: typeof data.content === 'string' ? data.content : '',
                embeds: Array.isArray(data.embeds) ? data.embeds.filter(isEmbed).slice(0, CONFIG.maxEmbeds) : [],
                poll: isEmbed(data.poll) ? data.poll : null
            };
        }

        // Одиночный объект эмбеда
        return { content: '', embeds: [data], poll: null };
    },

    /**
     * Заполнение формы импортированными данными
     */
    applyImportedData(parsed) {
        // Импортированные данные — это уже не демо-пример
        state.userEdited = true;

        const data = parsed || { content: '', embeds: [], poll: null };
        const limits = CONFIG.limits;

        elements.contentInput.value = this.limitText(data.content, limits.content);

        const drafts = (data.embeds || []).slice(0, CONFIG.maxEmbeds).map(embed => this.draftFromImport(embed));
        state.embeds = drafts.length > 0 ? drafts : [this.createEmptyDraft()];
        state.fieldCount = 0;

        this.loadEmbedIntoForm(0);
        this.loadPollFromData(data.poll);

        this.updateContentCounter();
        this.updateFieldsCounter();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Импортированный эмбед -> черновик формы
     */
    draftFromImport(source) {
        const embed = (source && typeof source === 'object') ? source : {};
        const author = (embed.author && typeof embed.author === 'object') ? embed.author : {};
        const footer = (embed.footer && typeof embed.footer === 'object') ? embed.footer : {};
        const limits = CONFIG.limits;
        const draft = this.createEmptyDraft();

        draft.author = {
            name: this.limitText(author.name, limits.authorName),
            icon: this.limitText(this.pickValue(author.icon_url, author.iconURL, author.icon), limits.content),
            url: this.limitText(author.url, limits.content)
        };
        draft.title = this.limitText(embed.title, limits.title);
        draft.titleUrl = this.limitText(embed.url, limits.content);
        draft.description = this.limitText(embed.description, limits.description);
        draft.image = this.limitText(this.getImageUrl(embed.image), limits.content);
        draft.thumbnail = this.limitText(this.getImageUrl(embed.thumbnail), limits.content);
        draft.footer = {
            text: this.limitText(footer.text, limits.footerText),
            icon: this.limitText(this.pickValue(footer.icon_url, footer.iconURL, footer.icon), limits.content)
        };
        draft.color = this.normalizeColor(embed.color) || '';

        // Timestamp (Discord требует ISO-8601, поэтому приводим значение к нему)
        if (embed.timestamp) {
            const date = new Date(embed.timestamp);
            if (!isNaN(date.getTime())) {
                draft.timestampOn = true;
                draft.timestamp = date.toISOString();
            }
        }

        draft.fields = (Array.isArray(embed.fields) ? embed.fields : [])
            .filter(field => field && typeof field === 'object')
            .slice(0, CONFIG.maxFields)
            .map(field => ({
                name: this.limitText(field.name, limits.fieldName),
                value: this.limitText(field.value, limits.fieldValue),
                inline: Boolean(field.inline)
            }));

        return draft;
    },

    /**
     * Строка не длиннее лимита (всё остальное — пустая строка)
     */
    limitText(value, max) {
        return typeof value === 'string' ? value.slice(0, max) : '';
    },

    /**
     * Форматирование JSON во вкладке импорта
     */
    formatImportJson() {
        const raw = elements.importInput.value.trim();
        if (!raw) {
            this.setImportMessage(this.t('import.err.formatEmpty'), 'error');
            return;
        }

        try {
            const formatted = JSON.stringify(JSON.parse(raw), null, 2);
            elements.importInput.value = formatted;
            this.setImportMessage(this.t('import.ok.formatted'), 'success');
        } catch (error) {
            this.setImportMessage(this.t('import.err.invalid', { message: error.message }), 'error');
        }
    },

    /**
     * Сообщение во вкладке импорта
     */
    setImportMessage(message, type) {
        if (!elements.importMessage) return;
        elements.importMessage.textContent = message;
        elements.importMessage.className = 'import-message';
        if (message) {
            elements.importMessage.classList.add(type === 'error' ? 'error' : 'success');
        }
    },

    /**
     * Всплывающее уведомление
     */
    showToast(message, type = 'success') {
        if (!elements.toast) return;
        elements.toast.textContent = message;
        elements.toast.className = type === 'error' ? 'toast error visible' : 'toast visible';

        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            elements.toast.classList.remove('visible');
        }, 2500);
    },

    /**
     * Развернуть все секции
     */
    expandAll() {
        document.querySelectorAll('.collapsible').forEach(item => {
            item.classList.add('active');
        });
    },

    /**
     * Свернуть все секции
     */
    collapseAll() {
        document.querySelectorAll('.collapsible').forEach(item => {
            item.classList.remove('active');
        });
    }
});
