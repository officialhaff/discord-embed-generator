/*
 * ==========================================================================
 * Discord Embed Generator — вебхук, message link и диалоги
 * Отправка в вебхук, мобильные вкладки, загрузка сообщения по ссылке, модалка подтверждения, старт приложения.
 * ==========================================================================
 */

// ------------------------------------------------------------------
// Вебхук: панель отправки и плашка конвертации
// ------------------------------------------------------------------
Object.assign(App, {
    setupWebhookSender() {
        if (elements.sendWebhook) {
            elements.sendWebhook.addEventListener('click', () => this.sendToWebhook());
        }

        if (elements.webhookFiles) {
            elements.webhookFiles.addEventListener('change', () => {
                this.refreshFileOptions();
                this.updateJson();
                this.updatePreview();
            });
        }

        if (elements.v2BannerConvert) {
            elements.v2BannerConvert.addEventListener('click', () => this.convertEmbedsToV2());
        }

        if (elements.v2BannerDismiss) {
            elements.v2BannerDismiss.addEventListener('click', () => {
                state.v2.legacySnapshot = this.legacySignature();
                this.updateJson();
            });
        }

        this.refreshFileOptions();
    },

    pickedFiles() {
        if (!elements.webhookFiles || !elements.webhookFiles.files) return [];
        return Array.from(elements.webhookFiles.files);
    },

    pickedFileNames() {
        return this.pickedFiles().map(file => file.name);
    },

    /**
     * datalist с именами выбранных файлов (подсказки в блоке File)
     */
    refreshFileOptions() {
        if (!elements.v2FileOptions) return;

        const files = this.pickedFiles();

        elements.v2FileOptions.innerHTML = files
            .map(file => `<option value="${this.escapeHtml(file.name)}"></option>`)
            .join('');

        if (elements.webhookFilesLabel) {
            elements.webhookFilesLabel.textContent = files.length > 0
                ? this.t('webhook.filesCount', { n: files.length })
                : this.t('webhook.files');
        }
        if (elements.webhookFilesPicker) {
            elements.webhookFilesPicker.classList.toggle('has-files', files.length > 0);
        }
    },

    setWebhookStatus(message, type) {
        if (!elements.webhookStatus) return;

        elements.webhookStatus.textContent = message || '';
        elements.webhookStatus.className = 'webhook-status' + (type ? ` ${type}` : '');
    },

    /**
     * Плашка "Convert Embeds V1 -> Components V2?"
     */
    updateV2Banner(legacy) {
        if (!elements.v2LegacyBanner) return;

        const data = legacy || this.legacyPayload();
        const count = data.embeds.length;
        const hasLegacy = count > 0 || Boolean(data.content);
        const changed = this.legacySignature(data) !== state.v2.legacySnapshot;

        elements.v2LegacyBanner.hidden = !hasLegacy || !changed;

        if (elements.v2LegacyBannerHint) {
            elements.v2LegacyBannerHint.textContent = count > 0
                ? this.t(count === 1 ? 'v2.banner.hintOne' : 'v2.banner.hintMany', { n: count })
                : this.t('v2.banner.hintText');
        }
    }
});

// ------------------------------------------------------------------
// Вебхук: отправка payload'а (JSON или multipart с files[n])
// ------------------------------------------------------------------
Object.assign(App, {
    async sendToWebhook() {
        const webhook = this.parseWebhookUrl(elements.webhookUrl ? elements.webhookUrl.value : '');

        if (!webhook) {
            this.setWebhookStatus(elements.webhookUrl && elements.webhookUrl.value.trim()
                ? this.t('webhook.err.invalidUrl')
                : this.t('webhook.err.noUrl'), 'error');
            return;
        }

        const linkRaw = elements.messageLink ? elements.messageLink.value.trim() : '';
        const link = this.parseMessageLink(linkRaw);

        if (linkRaw && !link) {
            this.setWebhookStatus(this.t('webhook.err.invalidLink'), 'error');
            return;
        }

        let payload = this.collectPayload();
        const components = payload.components || [];
        const empty = state.mode === 'v2'
            ? components.length === 0
            : Object.keys(payload).length === 0;

        if (empty) {
            this.setWebhookStatus(this.t('webhook.err.empty'), 'error');
            return;
        }

        const files = this.pickedFiles();
        if (files.length > CONFIG.maxAttachments) {
            this.setWebhookStatus(this.t('webhook.err.files', { n: files.length, max: CONFIG.maxAttachments }), 'error');
            return;
        }

        // При редактировании Discord требует обнулить content/embeds, если включается IS_COMPONENTS_V2
        if (link && state.mode === 'v2') {
            payload = Object.assign({}, payload, { content: null, embeds: null });
        }

        const query = state.mode === 'v2' ? 'with_components=true' : '';
        const path = link ? `${webhook.base}/messages/${link.messageId}` : webhook.base;
        const endpoint = query ? `${path}?${query}` : path;
        const method = link ? 'PATCH' : 'POST';

        if (elements.sendWebhook) {
            elements.sendWebhook.disabled = true;
            elements.sendWebhook.textContent = this.t(link ? 'webhook.editing' : 'webhook.sending');
        }
        this.setWebhookStatus(this.t(link ? 'webhook.editing' : 'webhook.sending'));

        try {
            let response;

            if (files.length > 0) {
                const form = new FormData();
                form.append('payload_json', JSON.stringify(payload));
                files.forEach((file, index) => form.append(`files[${index}]`, file, file.name));

                // Content-Type не выставляем: браузер сам добавит boundary
                response = await fetch(endpoint, { method: method, body: form });
            } else {
                response = await fetch(endpoint, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }

            if (response.ok) {
                if (link) {
                    this.setWebhookStatus(this.t('webhook.ok.edited', { id: link.messageId, status: response.status }), 'ok');
                    this.showToast(this.t('toast.updated'));
                } else {
                    const sent = files.length > 0 ? this.t('webhook.ok.files', { n: files.length }) : '';
                    this.setWebhookStatus(this.t('webhook.ok.sent', { files: sent, status: response.status }), 'ok');
                    this.showToast(this.t('toast.sent'));
                }
                return;
            }

            let detail = '';
            try {
                const data = await response.json();
                if (data && (data.message || data.error)) {
                    detail = `${data.message || data.error}${data.code ? ` (code ${data.code})` : ''}`;
                }
            } catch (error) {
                detail = '';
            }

            if (response.status === 429) {
                this.setWebhookStatus(this.t('webhook.err.rate'), 'error');
            } else if (link && response.status === 404) {
                this.setWebhookStatus(this.t('webhook.err.notFound'), 'error');
            } else if ([401, 403, 404].indexOf(response.status) !== -1) {
                this.setWebhookStatus(this.t('webhook.err.rejected', { status: response.status }), 'error');
            } else {
                this.setWebhookStatus(this.t('webhook.err.discord', { status: response.status, detail: detail ? `: ${detail}` : '' }), 'error');
            }
        } catch (error) {
            this.setWebhookStatus(this.t('webhook.err.request', { message: error.message }), 'error');
        } finally {
            if (elements.sendWebhook) {
                elements.sendWebhook.disabled = false;
                elements.sendWebhook.textContent = this.primaryActionLabel();
            }
        }
    }
});

// ------------------------------------------------------------------
// Мобильная раскладка: Editor / Preview
// ------------------------------------------------------------------
Object.assign(App, {
    setupMobileTabs() {
        if (!elements.mobileTabs) return;

        elements.mobileTabs.addEventListener('click', event => {
            const button = event.target.closest('.mobile-tab');
            if (!button) return;
            this.setMobileView(button.getAttribute('data-view'));
        });

        this.setMobileView(document.body.getAttribute('data-view') || 'editor');
    },

    /**
     * Переключение панели на мобильных (на десктопе обе видны всегда)
     */
    setMobileView(view) {
        const next = view === 'preview' ? 'preview' : 'editor';
        document.body.setAttribute('data-view', next);

        if (!elements.mobileTabButtons) return;
        elements.mobileTabButtons.forEach(button => {
            button.classList.toggle('active', button.getAttribute('data-view') === next);
        });
    }
});

// ------------------------------------------------------------------
// Message Link: разбор ссылок, состояние и подписи
// ------------------------------------------------------------------
Object.assign(App, {
    setupMessageLink() {
        if (!elements.messageLink) return;

        elements.messageLink.addEventListener('input', () => this.updateMessageLinkUi());
        elements.messageLink.addEventListener('change', () => this.updateMessageLinkUi());

        if (elements.loadMessage) {
            elements.loadMessage.addEventListener('click', () => this.requestLoadMessage());
        }

        this.updateMessageLinkUi();
    },

    /**
     * https://discord.com/channels/<guild>/<channel>/<message> -> id
     */
    parseMessageLink(value) {
        const match = String(value || '').trim()
            .match(/^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/channels\/(\d+)\/(\d+)\/(\d+)\/?$/i);

        return match
            ? { guildId: match[1], channelId: match[2], messageId: match[3] }
            : null;
    },

    /**
     * https://discord.com/api/webhooks/<id>/<token> -> id, token, base
     * Принимает также /api/v10/…, ?wait=true, хвостовой слэш,
     * токены с точками и Slack-совместимый суффикс /slack.
     */
    parseWebhookUrl(value) {
        const cleaned = String(value || '')
            .trim()
            .split('#')[0]
            .split('?')[0]
            .replace(/\/+$/, '')
            .replace(/\/slack$/i, '');

        const match = cleaned.match(
            /^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/(\d+)\/([A-Za-z0-9._-]+)$/i
        );

        if (!match) return null;

        return {
            id: match[1],
            token: match[2],
            base: `https://discord.com/api/webhooks/${match[1]}/${match[2]}`
        };
    },

    /**
     * Кнопка отправки превращается в Edit, когда задана ссылка на сообщение
     */
    primaryActionLabel() {
        return this.parseMessageLink(elements.messageLink ? elements.messageLink.value : '') ? this.t('webhook.edit') : this.t('webhook.send');
    },

    updateMessageLinkUi() {
        const raw = elements.messageLink ? elements.messageLink.value.trim() : '';
        const link = this.parseMessageLink(raw);

        if (elements.sendWebhook) {
            elements.sendWebhook.textContent = this.primaryActionLabel();
        }

        if (!raw) {
            this.setMessageStatus('');
        } else if (!link) {
            this.setMessageStatus(this.t('msg.err.invalid'), 'error');
        } else {
            this.setMessageStatus(this.t('msg.ok.target', { id: link.messageId }), 'ok');
        }
    },

    setMessageStatus(message, type) {
        if (!elements.messageStatus) return;

        elements.messageStatus.textContent = message || '';
        elements.messageStatus.className = 'webhook-status' + (type ? ` ${type}` : '');
    }
});

// ------------------------------------------------------------------
// Message Link: загрузка сообщения из Discord
// ------------------------------------------------------------------
Object.assign(App, {
    async loadMessageFromLink(target) {
        const resolved = target || this.resolveLoadTarget();
        if (!resolved) return;

        const link = resolved.link;
        const webhook = resolved.webhook;

        this.setMessageStatus(this.t('msg.loading'));
        if (elements.loadMessage) elements.loadMessage.disabled = true;

        try {
            const response = await fetch(`${webhook.base}/messages/${link.messageId}`);

            if (!response.ok) {
                if (response.status === 404) {
                    this.setMessageStatus(
                        this.t('msg.err.notFound', { id: link.messageId, webhook: webhook.id }),
                        'error'
                    );
                } else {
                    this.setMessageStatus(this.t('msg.err.discord', { status: response.status }), 'error');
                }
                return;
            }

            const data = await response.json();
            const loaded = this.applyLoadedMessage(data);

            if (loaded) {
                const kind = this.t(state.mode === 'v2' ? 'msg.kind.v2' : 'msg.kind.legacy');
                this.setMessageStatus(this.t('msg.ok.loaded', { kind: kind, id: link.messageId }), 'ok');
                this.showToast(this.t(state.mode === 'v2' ? 'toast.v2Loaded' : 'toast.msgLoaded'));
                // Сразу показываем результат в правой панели
                this.switchTab('preview');
            } else {
                this.setMessageStatus(this.t('msg.err.nothing'), 'error');
            }
        } catch (error) {
            this.setMessageStatus(this.t('msg.err.request', { message: error.message }), 'error');
        } finally {
            if (elements.loadMessage) elements.loadMessage.disabled = false;
        }
    },

    /**
     * Сообщение из Discord -> редактор (V2 или legacy)
     */
    applyLoadedMessage(data) {
        if (this.isV2Payload(data)) {
            const result = this.parseV2Payload(data);
            if (result.blocks.length === 0) return false;

            this.applyV2Import(result);
            // legacy-вкладка тут ни при чём — предупреждение про неё не нужно
            state.v2.legacySnapshot = this.legacySignature();
            this.updateJson();
            this.updatePreview();
            return true;
        }

        const parsed = this.parseImportData(data);
        if (!parsed.content && parsed.embeds.length === 0 && !parsed.poll) return false;

        // Полностью заменяем черновик, чтобы старый пример не смешивался с загруженным
        this.setMode('embed');
        state.embeds = [this.createEmptyDraft()];
        state.activeEmbed = 0;
        state.fieldCount = 0;
        elements.contentInput.value = '';
        if (elements.pollEnabled) {
            elements.pollEnabled.checked = false;
            elements.pollFields.hidden = true;
        }

        this.applyImportedData(parsed);
        this.updateJson();
        this.updatePreview();
        return true;
    }
});

// ------------------------------------------------------------------
// Подтверждение замены содержимого редактора
// ------------------------------------------------------------------
Object.assign(App, {
    setupConfirmModal() {
        if (!elements.confirmModal) return;

        elements.confirmCancel.addEventListener('click', () => this.closeConfirm());

        elements.confirmOk.addEventListener('click', () => {
            const action = state.confirmAction;
            this.closeConfirm();
            if (typeof action === 'function') action();
        });

        // Клик по затемнённому фону закрывает окно
        elements.confirmModal.addEventListener('click', event => {
            if (event.target === elements.confirmModal) this.closeConfirm();
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !elements.confirmModal.hidden) this.closeConfirm();
        });
    },

    openConfirm({ title, text, html, okLabel, onConfirm }) {
        if (!elements.confirmModal) {
            if (typeof onConfirm === 'function') onConfirm();
            return;
        }

        state.confirmAction = onConfirm;
        if (title) elements.confirmTitle.textContent = title;
        if (html !== undefined && html !== null) {
            elements.confirmText.innerHTML = html;
        } else if (text) {
            elements.confirmText.textContent = text;
        } else {
            elements.confirmText.textContent = '';
        }
        if (okLabel) elements.confirmOk.textContent = okLabel;

        elements.confirmModal.hidden = false;
        document.body.classList.add('modal-open');
        elements.confirmOk.focus();
    },

    closeConfirm() {
        if (!elements.confirmModal) return;

        state.confirmAction = null;
        elements.confirmModal.hidden = true;
        document.body.classList.remove('modal-open');
    },

    /**
     * Есть ли в редакторе данные, которые Load затрёт
     */
    hasEditorContent() {
        if (state.mode === 'v2') {
            if (!this.v2IsEmpty()) return true;

            return (state.v2.blocks || []).some(block => {
                if (block.type === 'text' || block.type === 'section') {
                    return Boolean((block.content || '').trim() || (block.thumbnail || '').trim());
                }
                if (block.type === 'gallery') {
                    return (block.items || []).some(item => (item.url || '').trim());
                }
                if (block.type === 'buttons') {
                    return (block.items || []).some(item => (item.label || '').trim() || (item.url || '').trim());
                }
                if (block.type === 'file') {
                    return Boolean((block.fileName || '').trim());
                }
                return false;
            });
        }

        const legacy = this.legacyPayload();
        if (legacy.content || legacy.embeds.length > 0) return true;

        return Boolean(elements.pollEnabled && elements.pollEnabled.checked);
    },

    /**
     * Проверка ссылки и вебхука до вопроса — чтобы не спрашивать подтверждение зря
     */
    resolveLoadTarget() {
        const raw = elements.messageLink ? elements.messageLink.value.trim() : '';
        const link = this.parseMessageLink(raw);

        if (!link) {
            this.setMessageStatus(raw
                ? this.t('msg.err.invalid')
                : this.t('msg.err.paste'), 'error');
            return null;
        }

        const webhookRaw = elements.webhookUrl ? elements.webhookUrl.value.trim() : '';
        const webhook = this.parseWebhookUrl(webhookRaw);

        if (!webhookRaw) {
            this.setMessageStatus(this.t('msg.err.webhookFirst'), 'error');
            return null;
        }

        if (!webhook) {
            this.setMessageStatus(this.t('msg.err.webhookInvalid'), 'error');
            return null;
        }

        return { link, webhook };
    },

    /**
     * Клик по Clear All: удаляем только после подтверждения
     */
    requestClearAll() {
        if (!this.hasEditorContent()) {
            this.clearAllFields();
            return;
        }

        this.openConfirm({
            title: this.t('confirm.clear.title'),
            text: this.t('confirm.clear.text'),
            okLabel: this.t('confirm.clear.ok'),
            onConfirm: () => {
                this.clearAllFields();
                this.showToast(this.t('toast.cleared'));
            }
        });
    },

    /**
     * Клик по Load Example: заменяем содержимое только после подтверждения
     */
    requestLoadExample() {
        if (!this.hasEditorContent()) {
            this.loadExample();
            return;
        }

        this.openConfirm({
            title: this.t('confirm.example.title'),
            text: this.t('confirm.example.text'),
            okLabel: this.t('confirm.example.ok'),
            onConfirm: () => this.loadExample()
        });
    },

    /**
     * Клик по Load: если редактор не пуст — сначала спрашиваем подтверждение
     */
    async requestLoadMessage() {
        const target = this.resolveLoadTarget();
        if (!target) return;

        if (!this.hasEditorContent()) {
            await this.loadMessageFromLink(target);
            return;
        }

        this.openConfirm({
            title: this.t('confirm.replace.title'),
            text: this.t('confirm.replace.text'),
            okLabel: this.t('confirm.ok'),
            onConfirm: () => this.loadMessageFromLink(target)
        });
    }
});

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
