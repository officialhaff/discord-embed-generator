/*
 * ==========================================================================
 * Discord Embed Generator — App: локализация в рантайме
 * Объявление объекта App + все методы перевода интерфейса и переключения языка.
 * ==========================================================================
 */

// Основные функции приложения
const App = {
    // ------------------------------------------------------------------
    // Локализация: словарь, подстановка значений и переключение языка
    // ------------------------------------------------------------------

    /**
     * Текущий язык интерфейса: 'ru' или 'en'
     */
    lang() {
        return I18N[state.lang] ? state.lang : DEFAULT_LANGUAGE;
    },

    /**
     * Сохранённый язык из localStorage (иначе язык по умолчанию)
     */
    savedLanguage() {
        const saved = localStorage.getItem('language');
        return I18N[saved] ? saved : DEFAULT_LANGUAGE;
    },

    /**
     * Локаль для форматирования дат и чисел
     */
    locale() {
        return this.lang() === 'ru' ? 'ru-RU' : 'en-US';
    },

    /**
     * Шаблон из словаря: текущий язык, затем английский, затем сам ключ
     */
    dict(key) {
        const table = I18N[this.lang()] || {};
        if (table[key] !== undefined) return table[key];
        if (I18N.en[key] !== undefined) return I18N.en[key];
        return key;
    },

    /**
     * Подстановка {name} в шаблон
     */
    fill(template, params) {
        return String(template).replace(/\{(\w+)\}/g, (match, name) => (
            params && Object.prototype.hasOwnProperty.call(params, name)
                ? String(params[name])
                : match
        ));
    },

    /**
     * Перевод по ключу: t('embeds.counter', { n: 2, max: 10 })
     */
    t(key, params) {
        return this.fill(this.dict(key), params || {});
    },

    /**
     * Форма множественного числа: '{n} эмбед|{n} эмбеда|{n} эмбедов'
     */
    pluralForm(count, forms) {
        if (this.lang() === 'ru') {
            const abs = Math.abs(count);
            const mod10 = abs % 10;
            const mod100 = abs % 100;
            if (mod10 === 1 && mod100 !== 11) return forms[0];
            if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1] || forms[0];
            return forms[2] || forms[1] || forms[0];
        }
        return count === 1 ? forms[0] : (forms[1] || forms[0]);
    },

    /**
     * Перевод с числом: tp('preview.summary.embeds', 3)
     */
    tp(key, count, params) {
        const forms = String(this.dict(key)).split('|');
        return this.fill(this.pluralForm(count, forms), Object.assign({ n: count }, params || {}));
    },

    /**
     * Демо-сообщение для текущего языка
     */
    exampleData() {
        return (this.lang() === 'ru' && CONFIG.exampleRu) ? CONFIG.exampleRu : CONFIG.example;
    },

    /**
     * Демо-сообщение Components V2 для текущего языка
     */
    exampleV2Data() {
        return (this.lang() === 'ru' && CONFIG.exampleV2Ru) ? CONFIG.exampleV2Ru : CONFIG.exampleV2;
    },

    /**
     * Отпечаток содержимого редактора без изменчивых частей (времени).
     * Пока он совпадает с отпечатком демо-примера, в редакторе лежит
     * именно демо, и смену языка можно отрисовать заново.
     */
    contentSignature() {
        if (state.mode === 'v2') {
            return JSON.stringify({
                mode: 'v2',
                container: state.v2.useContainer,
                accent: state.v2.accentColor,
                timestampOn: state.v2.timestampOn,
                blocks: (state.v2.blocks || []).map(block => {
                    const copy = Object.assign({}, block);
                    delete copy.id;
                    return copy;
                })
            });
        }

        const legacy = this.legacyPayload();
        const poll = this.collectPoll();

        return JSON.stringify({
            mode: 'embed',
            content: legacy.content,
            // legacySignature() выбрасывает изменчивую метку времени эмбеда
            embeds: JSON.parse(this.legacySignature(legacy)).embeds,
            poll: poll || null,
            timestamps: (state.embeds || []).map(draft => Boolean(draft.timestampOn))
        });
    },

    /**
     * Запоминаем, что в текущем режиме загружен именно демо-пример,
     * и на каком языке он отрисован
     */
    markDemoLoaded() {
        state.demoSignatures[state.mode] = {
            lang: this.lang(),
            signature: this.contentSignature()
        };
    },

    /**
     * Перерисовка демо-примера на текущем языке, если его не меняли.
     * Вызывается при смене языка и при возврате в другую вкладку режима,
     * чтобы демо всегда было на том же языке, что и интерфейс.
     */
    refreshDemoLanguage() {
        const demo = state.demoSignatures[state.mode];

        if (!demo) {
            if (!state.userEdited) this.loadExample(false);
            return;
        }

        if (demo.lang === this.lang()) return;
        if (this.contentSignature() !== demo.signature) return;

        this.loadExample(false);
    },

    /**
     * Обработчики переключателя языка ENG/RU
     */
    setupLanguageSwitcher() {
        if (elements.langSwitch) {
            elements.langSwitch.addEventListener('click', event => {
                const button = event.target.closest('.lang-option');
                if (!button) return;
                this.applyLanguage(button.getAttribute('data-lang'));
            });
        }

        // Любая правка помечает демо-сообщение как изменённое: после этого
        // смена языка не перезаписывает содержимое редактора
        document.addEventListener('input', () => { state.userEdited = true; }, true);
        document.addEventListener('change', () => { state.userEdited = true; }, true);
        // Клики по кнопкам, которые меняют содержимое редактора, помечают
        // его как изменённый (сам текст ловится событиями input/change).
        // Просто клик по форме или предпросмотру правкой не считается
        const contentActions = '.embed-manager-actions > button, #addField, .remove-field, '
            + '#addPollAnswer, .remove-answer, .color-option, #v2AddText, #v2AddSection, #v2AddGallery, '
            + '#v2AddButtons, #v2AddFile, #v2AddSeparator, #v2Convert, .v2-remove, .v2-move-up, '
            + '.v2-move-down, .v2-add-image, .remove-gallery-item, .v2-add-button, .remove-button-item, '
            + '#v2BannerConvert, #importJson, #formatImport, #clearImport, #clearAll, #loadMessage';

        document.addEventListener('click', event => {
            if (!event.target.closest) return;
            if (event.target.closest(contentActions)) state.userEdited = true;
        }, true);
    },

    /**
     * Применение языка: статичный текст, подписи-атрибуты и динамические блоки
     */
    applyLanguage(lang, { persist = true, reloadDemo = true } = {}) {
        const next = I18N[lang] ? lang : DEFAULT_LANGUAGE;
        state.lang = next;
        document.documentElement.lang = next;
        if (persist) localStorage.setItem('language', next);

        // Статичный текст интерфейса
        document.querySelectorAll('[data-i18n]').forEach(element => {
            element.textContent = this.t(element.getAttribute('data-i18n'));
        });

        // Подписи в атрибутах: placeholder, title, aria-label
        [
            ['data-i18n-placeholder', 'placeholder'],
            ['data-i18n-title', 'title'],
            ['data-i18n-aria-label', 'aria-label']
        ].forEach(pair => {
            document.querySelectorAll('[' + pair[0] + ']').forEach(element => {
                element.setAttribute(pair[1], this.t(element.getAttribute(pair[0])));
            });
        });

        this.updateLanguageSwitch();
        this.updateThemeLabel();
        this.updateModeHint();
        this.refreshFileOptions();
        this.renderGuide();
        this.positionGuideOnboarding();
        this.updateMessageTime();
        this.renderEmbedChips();

        // Поля эмбеда и ответы опроса перерисовываем: подписи живут в их разметке
        this.syncActiveEmbedFromForm();
        this.renderFieldsIntoDom(this.readFieldsFromDom());
        this.updateFieldsCounter();
        this.refreshPollAnswerRows();
        this.updatePollCounters();

        // Блоки Components V2: названия, подсказки, плейсхолдеры.
        // syncV2BlockFromElement() сбрасывает state.v2.pristine, поэтому
        // состояние «редактор ещё не тронут» сохраняем и возвращаем назад —
        // иначе при первом входе в режим V2 демо-пример не подставится
        const v2Pristine = state.v2.pristine;
        const v2ExampleLoaded = state.v2.exampleLoaded;
        this.syncV2BlocksFromDom();
        this.renderV2Blocks();
        state.v2.pristine = v2Pristine;
        state.v2.exampleLoaded = v2ExampleLoaded;

        // Демо-сообщение перерисовываем, если в редакторе всё ещё лежит
        // демо-пример другого языка (сравнение по отпечатку содержимого,
        // а не по флагу «кликали ли куда-то»)
        if (reloadDemo) {
            this.refreshDemoLanguage();
        }

        this.updateMessageLinkUi();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Подсветка активного языка в переключателе
     */
    updateLanguageSwitch() {
        if (!elements.langSwitch) return;
        elements.langSwitch.querySelectorAll('.lang-option').forEach(button => {
            const active = button.getAttribute('data-lang') === this.lang();
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    },

    /**
     * Подпись кнопки темы на текущем языке
     */
    updateThemeLabel() {
        if (elements.themeIcon) elements.themeIcon.textContent = state.isDarkMode ? '☀️' : '🌙';
        if (elements.themeText) {
            elements.themeText.textContent = this.t(state.isDarkMode ? 'theme.light' : 'theme.dark');
        }
    },

    /**
     * Подсказка над формами (зависит от режима и языка)
     */
    updateModeHint() {
        if (!elements.modeHint) return;
        elements.modeHint.textContent = this.t(state.mode === 'v2' ? 'mode.hint.v2' : 'mode.hint.embed');
    },

    /**
     * Перерисовка строк ответов опроса с подписями текущего языка
     */
    refreshPollAnswerRows() {
        if (!elements.pollAnswersContainer) return;
        const answers = this.readPollAnswers();
        elements.pollAnswersContainer.innerHTML = '';
        state.answerCount = 0;

        answers.forEach(answer => this.appendPollAnswerRow(answer));
        while (elements.pollAnswersContainer.children.length < CONFIG.poll.minAnswers) {
            this.appendPollAnswerRow();
        }
    },
};
