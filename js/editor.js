/*
 * ==========================================================================
 * Discord Embed Generator — App: модель редактора Embeds V1
 * payload, черновики эмбедов, чипсы, поля и опрос — вся работа с состоянием формы.
 * ==========================================================================
 */

Object.assign(App, {
    /**
     * Сбор payload'а для вебхука: { content, embeds, poll }
     */
    collectPayload() {
        this.syncActiveEmbedFromForm();

        // Components V2: content, embeds и poll отключены — только flags + components
        if (state.mode === 'v2') {
            const payloadV2 = { flags: CONFIG.componentsV2.flag };
            const components = this.buildV2Components();
            if (components.length > 0) payloadV2.components = components;
            return payloadV2;
        }

        const payload = {};

        const content = elements.contentInput.value.trim();
        if (content) payload.content = content;

        const embeds = state.embeds
            .slice(0, CONFIG.maxEmbeds)
            .map(draft => this.draftToEmbed(draft))
            .filter(Boolean);
        if (embeds.length > 0) payload.embeds = embeds;

        const poll = this.collectPoll();
        if (poll) payload.poll = poll;

        return payload;
    },

    /**
     * Черновик из формы -> объект эмбеда Discord API (null, если эмбед пустой)
     */
    draftToEmbed(draft) {
        if (!draft) return null;

        const embed = {};

        // Author
        const author = draft.author || {};
        const authorData = {};
        if ((author.name || '').trim()) authorData.name = author.name.trim();
        if ((author.icon || '').trim()) authorData.icon_url = author.icon.trim();
        if ((author.url || '').trim()) authorData.url = author.url.trim();
        if (Object.keys(authorData).length > 0) embed.author = authorData;

        // Body
        if ((draft.title || '').trim()) embed.title = draft.title.trim();
        if ((draft.titleUrl || '').trim()) embed.url = draft.titleUrl.trim();
        if ((draft.description || '').trim()) embed.description = draft.description;

        // Fields
        const fields = (draft.fields || [])
            .filter(field => (field.name || '').trim() && (field.value || '').trim())
            .slice(0, CONFIG.maxFields)
            .map(field => ({
                name: field.name.trim(),
                value: field.value,
                inline: Boolean(field.inline)
            }));
        if (fields.length > 0) embed.fields = fields;

        // Images
        if ((draft.image || '').trim()) embed.image = { url: draft.image.trim() };
        if ((draft.thumbnail || '').trim()) embed.thumbnail = { url: draft.thumbnail.trim() };

        // Footer
        const footer = draft.footer || {};
        const footerText = (footer.text || '').trim();
        const footerIcon = (footer.icon || '').trim();
        if (footerText || footerIcon) {
            embed.footer = {};
            if (footerText) embed.footer.text = footerText;
            if (footerIcon) embed.footer.icon_url = footerIcon;
        }

        // Если кроме цвета и времени ничего нет — эмбед не создаём
        if (Object.keys(embed).length === 0) return null;

        // Additional Options: если цвет не задан — поле color не отправляем
        const color = this.colorToInteger(draft.color);
        if (color !== null) embed.color = color;

        if (draft.timestampOn) {
            embed.timestamp = draft.timestamp || new Date().toISOString();
        }

        return embed;
    },

    /**
     * Пустой черновик эмбеда
     */
    createEmptyDraft() {
        return {
            author: { name: '', icon: '', url: '' },
            title: '',
            titleUrl: '',
            description: '',
            fields: [],
            image: '',
            thumbnail: '',
            footer: { text: '', icon: '' },
            color: CONFIG.defaultColors[0],
            timestampOn: false,
            timestamp: ''
        };
    },

    /**
     * Черновик выбранного эмбеда
     */
    activeDraft() {
        return state.embeds[state.activeEmbed] || null;
    },

    /**
     * Сохраняет значения формы в черновик выбранного эмбеда
     */
    syncActiveEmbedFromForm() {
        const draft = this.activeDraft();
        if (!draft) return;

        const value = id => {
            const field = document.getElementById(id);
            return field ? field.value : '';
        };

        draft.author = {
            name: value('authorName'),
            icon: value('authorIcon'),
            url: value('authorUrl')
        };
        draft.title = value('title');
        draft.titleUrl = value('titleUrl');
        draft.description = value('description');
        draft.image = value('imageUrl');
        draft.thumbnail = value('thumbnailUrl');
        draft.footer = {
            text: value('footerText'),
            icon: value('footerIcon')
        };
        const colorValue = elements.colorInput ? elements.colorInput.value.trim() : '';
        if (!colorValue) draft.color = '';
        else if (this.isValidHexColor(colorValue)) draft.color = colorValue;
        draft.timestampOn = document.getElementById('timestamp').checked;
        if (!draft.timestampOn) draft.timestamp = '';
        draft.fields = this.readFieldsFromDom();
    },

    /**
     * Показывает черновик эмбеда в форме
     */
    loadEmbedIntoForm(index) {
        if (state.embeds.length === 0) state.embeds.push(this.createEmptyDraft());
        state.activeEmbed = Math.min(Math.max(0, Number(index) || 0), state.embeds.length - 1);

        const draft = this.activeDraft();
        const author = draft.author || {};
        const footer = draft.footer || {};

        document.getElementById('authorName').value = author.name || '';
        document.getElementById('authorIcon').value = author.icon || '';
        document.getElementById('authorUrl').value = author.url || '';
        document.getElementById('title').value = draft.title || '';
        document.getElementById('titleUrl').value = draft.titleUrl || '';
        document.getElementById('description').value = draft.description || '';
        document.getElementById('imageUrl').value = draft.image || '';
        document.getElementById('thumbnailUrl').value = draft.thumbnail || '';
        document.getElementById('footerText').value = footer.text || '';
        document.getElementById('footerIcon').value = footer.icon || '';

        this.setColor(draft.color || '', { persist: false });
        document.getElementById('timestamp').checked = Boolean(draft.timestampOn);

        this.renderFieldsIntoDom(draft.fields || []);
        this.updateFieldsCounter();
        this.renderEmbedChips();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Отрисовка списка чипов эмбедов
     */
    renderEmbedChips() {
        if (!elements.embedTabs) return;

        elements.embedTabs.innerHTML = '';

        state.embeds.forEach((draft, index) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'embed-chip' + (index === state.activeEmbed ? ' active' : '');
            chip.setAttribute('data-index', String(index));
            chip.textContent = this.embedChipLabel(draft, index);
            elements.embedTabs.appendChild(chip);
        });

        if (elements.embedsCounter) {
            elements.embedsCounter.textContent = this.t('embeds.counter', { n: state.embeds.length, max: CONFIG.maxEmbeds });
        }
        if (elements.addEmbedButton) elements.addEmbedButton.disabled = state.embeds.length >= CONFIG.maxEmbeds;
        if (elements.duplicateEmbedButton) elements.duplicateEmbedButton.disabled = state.embeds.length >= CONFIG.maxEmbeds;
        if (elements.removeEmbedButton) elements.removeEmbedButton.disabled = state.embeds.length <= 1;
    },

    /**
     * Подпись чипа: номер + заголовок эмбеда, если он есть
     */
    embedChipLabel(draft, index) {
        const title = (draft && draft.title ? draft.title : '').trim();
        const shortTitle = title.length > 18 ? `${title.slice(0, 18)}…` : title;
        return shortTitle ? this.t('embeds.chipTitle', { n: index + 1, title: shortTitle }) : this.t('embeds.chip', { n: index + 1 });
    },

    /**
     * Обновление подписей чипов после правки заголовка
     */
    updateEmbedChipLabels() {
        this.syncActiveEmbedFromForm();
        if (!elements.embedTabs) return;

        elements.embedTabs.querySelectorAll('.embed-chip').forEach(chip => {
            const index = Number(chip.getAttribute('data-index'));
            chip.textContent = this.embedChipLabel(state.embeds[index], index);
        });
    },

    /**
     * Переключение на другой эмбед (черновик сохраняется)
     */
    switchEmbed(index) {
        if (!Number.isInteger(index) || index < 0 || index >= state.embeds.length) return;
        if (index === state.activeEmbed) return;

        this.syncActiveEmbedFromForm();
        this.loadEmbedIntoForm(index);
    },

    /**
     * Новый пустой эмбед
     */
    addEmbed() {
        if (state.embeds.length >= CONFIG.maxEmbeds) {
            this.showToast(this.t('toast.maxEmbeds', { n: CONFIG.maxEmbeds }), 'error');
            return;
        }

        this.syncActiveEmbedFromForm();
        state.embeds.push(this.createEmptyDraft());
        this.loadEmbedIntoForm(state.embeds.length - 1);
    },

    /**
     * Дублирование выбранного эмбеда
     */
    duplicateEmbed() {
        if (state.embeds.length >= CONFIG.maxEmbeds) {
            this.showToast(this.t('toast.maxEmbeds', { n: CONFIG.maxEmbeds }), 'error');
            return;
        }

        this.syncActiveEmbedFromForm();
        const source = this.activeDraft();
        if (!source) return;

        const copy = JSON.parse(JSON.stringify(source));
        // Уникальный id не нужен, но не копируем импортированную метку времени как есть
        copy.timestamp = '';
        state.embeds.splice(state.activeEmbed + 1, 0, copy);
        this.loadEmbedIntoForm(state.activeEmbed + 1);
    },

    /**
     * Удаление выбранного эмбеда (хотя бы один должен остаться)
     */
    removeEmbed() {
        if (state.embeds.length <= 1) {
            this.showToast(this.t('toast.keepOne'), 'error');
            return;
        }

        state.embeds.splice(state.activeEmbed, 1);
        this.loadEmbedIntoForm(Math.min(state.activeEmbed, state.embeds.length - 1));
    },

    /**
     * Добавление нового поля (в выбранный эмбед)
     */
    addField() {
        const existingCount = elements.fieldsContainer.querySelectorAll('.field-group').length;
        if (existingCount >= CONFIG.maxFields) {
            this.showToast(this.t('toast.maxFields', { n: CONFIG.maxFields }), 'error');
            this.updateFieldsCounter();
            return;
        }

        this.appendFieldRow();
        this.updateFieldsCounter();
        this.updateJson();
        this.updatePreview();

        // Прокручиваем список полей к только что добавленному
        elements.fieldsContainer.scrollTop = elements.fieldsContainer.scrollHeight;
    },

    /**
     * DOM-строка поля; значения берутся из черновика
     */
    appendFieldRow(field = {}) {
        state.fieldCount++;
        const fieldId = `field-${state.fieldCount}`;
        const label = elements.fieldsContainer.querySelectorAll('.field-group').length + 1;

        const fieldHTML = `
            <div class="field-group" id="${fieldId}">
                <div class="field-header">
                    <h3>${this.t('field.title', { n: label })}</h3>
                    <button class="remove-field secondary" data-field="${fieldId}">${this.t('field.remove')}</button>
                </div>
                <div class="form-group">
                    <label for="fieldName${state.fieldCount}">${this.t('field.name')}</label>
                    <input type="text" class="field-name" id="fieldName${state.fieldCount}" placeholder="${this.escapeHtml(this.t('field.namePlaceholder'))}">
                </div>
                <div class="form-group">
                    <label for="fieldValue${state.fieldCount}">${this.t('field.value')}</label>
                    <textarea class="field-value" id="fieldValue${state.fieldCount}" placeholder="${this.escapeHtml(this.t('field.valuePlaceholder'))}"></textarea>
                </div>
                <div class="inline-checkbox">
                    <input type="checkbox" class="field-inline" id="fieldInline${state.fieldCount}">
                    <label for="fieldInline${state.fieldCount}">${this.t('field.inline')}</label>
                </div>
            </div>
        `;

        elements.fieldsContainer.insertAdjacentHTML('beforeend', fieldHTML);

        const group = document.getElementById(fieldId);
        group.querySelector('.field-name').value = field.name || '';
        group.querySelector('.field-value').value = field.value || '';
        group.querySelector('.field-inline').checked = Boolean(field.inline);
    },

    /**
     * Поля из DOM -> массив черновика
     */
    readFieldsFromDom() {
        const fields = [];

        elements.fieldsContainer.querySelectorAll('.field-group').forEach(fieldElement => {
            fields.push({
                name: fieldElement.querySelector('.field-name').value,
                value: fieldElement.querySelector('.field-value').value,
                inline: fieldElement.querySelector('.field-inline').checked
            });
        });

        return fields;
    },

    /**
     * Полная перерисовка полей из черновика (при смене эмбеда)
     */
    renderFieldsIntoDom(fields) {
        elements.fieldsContainer.innerHTML = '';
        (fields || []).slice(0, CONFIG.maxFields).forEach(field => this.appendFieldRow(field));
    },

    /**
     * Перенумерация заголовков полей после удаления
     */
    renumberFields() {
        elements.fieldsContainer.querySelectorAll('.field-group').forEach((group, index) => {
            const header = group.querySelector('.field-header h3');
            if (header) header.textContent = this.t('field.title', { n: index + 1 });
        });
    },

    /**
     * Сбор опроса в формате Poll Create Request (null, если опрос выключен/не заполнен)
     */
    collectPoll() {
        if (!elements.pollEnabled.checked) return null;

        const question = elements.pollQuestion.value.trim();
        if (!question) return null;

        const answers = this.readPollAnswers().filter(answer => answer.text);
        if (answers.length < CONFIG.poll.minAnswers) return null;

        const duration = Math.round(Number(elements.pollDuration.value));
        if (!Number.isFinite(duration) || duration < CONFIG.poll.minDuration || duration > CONFIG.poll.maxDuration) {
            return null;
        }

        return {
            question: { text: question.slice(0, CONFIG.poll.maxQuestionLength) },
            answers: answers.slice(0, CONFIG.poll.maxAnswers).map(answer => {
                const pollMedia = { text: answer.text.slice(0, CONFIG.poll.maxAnswerLength) };
                const emoji = this.parsePollEmoji(answer.emoji);
                if (emoji) pollMedia.emoji = emoji;
                return { poll_media: pollMedia };
            }),
            duration,
            allow_multiselect: elements.pollMultiselect.checked,
            layout_type: CONFIG.poll.layoutType
        };
    },

    /**
     * Ответы из формы
     */
    readPollAnswers() {
        return Array.from(elements.pollAnswersContainer.querySelectorAll('.poll-answer')).map(row => ({
            emoji: row.querySelector('.poll-answer-emoji').value.trim(),
            text: row.querySelector('.poll-answer-text').value.trim()
        }));
    },

    /**
     * Эмодзи в виде текста -> объект Discord (кастомный <:name:id> или юникод)
     */
    parsePollEmoji(value) {
        if (!value) return null;

        const custom = value.match(/^<(a?):(\w+):(\d+)>$/);
        if (custom) {
            const emoji = { id: custom[3], name: custom[2] };
            if (custom[1]) emoji.animated = true;
            return emoji;
        }

        if (/^\d{15,25}$/.test(value)) return { id: value, name: 'emoji' };

        return { name: value };
    },

    /**
     * Объект эмодзи Discord -> текст для поля ввода
     */
    emojiToString(emoji) {
        if (!emoji || typeof emoji !== 'object') return '';
        if (emoji.id) {
            const name = emoji.name || 'emoji';
            return emoji.animated ? `<a:${name}:${emoji.id}>` : `<:${name}:${emoji.id}>`;
        }
        return emoji.name || '';
    },

    /**
     * Новая строка ответа опроса
     */
    appendPollAnswerRow(answer = {}) {
        state.answerCount++;

        const row = document.createElement('div');
        row.className = 'poll-answer';

        const emojiInput = document.createElement('input');
        emojiInput.type = 'text';
        emojiInput.className = 'poll-answer-emoji';
        emojiInput.maxLength = 32;
        emojiInput.placeholder = '😀';
        emojiInput.setAttribute('aria-label', this.t('poll.answerEmojiAria'));
        emojiInput.value = answer.emoji || '';

        const textInput = document.createElement('input');
        textInput.type = 'text';
        textInput.className = 'poll-answer-text';
        textInput.maxLength = CONFIG.poll.maxAnswerLength;
        textInput.placeholder = this.t('poll.answerPlaceholder', { n: elements.pollAnswersContainer.children.length + 1 });
        textInput.value = answer.text || '';

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove-answer secondary';
        remove.textContent = '×';
        remove.setAttribute('aria-label', this.t('poll.removeAnswerAria'));

        row.append(emojiInput, textInput, remove);
        elements.pollAnswersContainer.appendChild(row);
    },

    /**
     * Сброс формы опроса к двум пустым ответам
     */
    resetPollAnswers() {
        elements.pollAnswersContainer.innerHTML = '';
        state.answerCount = 0;

        for (let i = 0; i < CONFIG.poll.minAnswers; i++) {
            this.appendPollAnswerRow();
        }

        this.updatePollCounters();
    },

    /**
     * Добавление ответа опроса
     */
    addPollAnswer() {
        const count = elements.pollAnswersContainer.querySelectorAll('.poll-answer').length;
        if (count >= CONFIG.poll.maxAnswers) {
            this.showToast(this.t('toast.maxAnswers', { n: CONFIG.poll.maxAnswers }), 'error');
            return;
        }

        this.appendPollAnswerRow();
        this.updatePollCounters();
        this.updateJson();
        this.updatePreview();
    },

    /**
     * Счётчики вопроса/ответов и состояние кнопки добавления
     */
    updatePollCounters() {
        const rows = elements.pollAnswersContainer.querySelectorAll('.poll-answer');

        if (elements.pollAnswersCounter) {
            elements.pollAnswersCounter.textContent = this.t('poll.answersCounter', { n: rows.length, max: CONFIG.poll.maxAnswers });
        }
        if (elements.addPollAnswerButton) {
            elements.addPollAnswerButton.disabled = rows.length >= CONFIG.poll.maxAnswers;
        }
        if (elements.pollQuestionCounter) {
            const length = elements.pollQuestion.value.length;
            elements.pollQuestionCounter.textContent = String(length);
            elements.pollQuestionCounter.classList.toggle('limit-reached', length >= CONFIG.poll.maxQuestionLength);
        }
    },

    /**
     * Заполнение формы опроса импортированными данными
     */
    loadPollFromData(poll) {
        const data = (poll && typeof poll === 'object') ? poll : null;
        const question = data && data.question && typeof data.question.text === 'string' ? data.question.text : '';

        elements.pollEnabled.checked = Boolean(data && question);
        elements.pollFields.hidden = !elements.pollEnabled.checked;
        elements.pollQuestion.value = question.slice(0, CONFIG.poll.maxQuestionLength);
        elements.pollMultiselect.checked = Boolean(data && data.allow_multiselect);

        const duration = data && Number(data.duration) > 0 ? Number(data.duration) : CONFIG.poll.defaultDuration;
        elements.pollDuration.value = String(Math.min(Math.max(Math.round(duration), CONFIG.poll.minDuration), CONFIG.poll.maxDuration));

        elements.pollAnswersContainer.innerHTML = '';
        state.answerCount = 0;

        const answers = (data && Array.isArray(data.answers) ? data.answers : []).slice(0, CONFIG.poll.maxAnswers);
        answers.forEach(answer => {
            const media = (answer && answer.poll_media) || {};
            this.appendPollAnswerRow({
                text: typeof media.text === 'string' ? media.text.slice(0, CONFIG.poll.maxAnswerLength) : '',
                emoji: this.emojiToString(media.emoji)
            });
        });

        while (elements.pollAnswersContainer.children.length < CONFIG.poll.minAnswers) {
            this.appendPollAnswerRow();
        }

        this.updatePollCounters();
    },
});
