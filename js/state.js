/*
 * ==========================================================================
 * Discord Embed Generator — состояние приложения и кэш DOM
 * state (черновики, режим, тема), elements (getElementById один раз), inputFields.
 * ==========================================================================
 */

// Состояние приложения
const state = {
    // Черновики эмбедов: форма всегда редактирует выбранный (state.activeEmbed)
    embeds: [],
    activeEmbed: 0,
    // Счётчики для уникальных id полей и строк ответов опроса
    fieldCount: 0,
    answerCount: 0,
    // Цвет выбранного эмбеда (дублируется в state.embeds[state.activeEmbed].color)
    selectedColor: '#3498db',
    activeTab: 'preview',
    // Формат сообщения: 'embed' (классические embeds) или 'v2' (Components V2)
    mode: 'embed',
    // Черновик Components V2: контейнер + блоки (переживает переключение режима)
    v2: {
        useContainer: true,
        accentColor: '#5865f2',
        blocks: [],
        blockCount: 0,
        // Пример подставляется автоматически при первом входе в режим V2
        exampleLoaded: false,
        // true, пока редактор V2 не трогали: только тогда работает авто-заполнение
        pristine: true,
        // Подпись legacy-данных на момент конвертации (чтобы не повторять предупреждение)
        legacySnapshot: null,
        // Временная метка: в V2 это markdown <t:…> в Text Display
        timestampOn: false,
        timestamp: '',
        timestampFormat: 'f',
        // Состояние drag & drop
        dragId: null,
        dropTarget: null
    },
    // Действие, которое выполнится после подтверждения в модальном окне
    confirmAction: null,

    // Язык интерфейса: 'ru' по умолчанию, выбор хранится в localStorage
    lang: DEFAULT_LANGUAGE,
    // true, как только пользователь что-то изменил: тогда смена языка
    // не перезаписывает содержимое редактора демо-сообщением
    userEdited: false,
    // Отпечатки демо-примеров по режимам: пока содержимое редактора
    // совпадает с отпечатком, смена языка перезагружает демо
    demoSignatures: { embed: null, v2: null },

    isDarkMode: true // По умолчанию темная тема
};

// Инициализация DOM элементов
const elements = {
    jsonOutput: document.getElementById('jsonOutput'),
    copyButton: document.getElementById('copyJson'),
    clearButton: document.getElementById('clearAll'),
    expandButton: document.getElementById('expandAll'),
    collapseButton: document.getElementById('collapseAll'),
    loadExampleButton: document.getElementById('loadExample'),
    addFieldButton: document.getElementById('addField'),
    fieldsContainer: document.getElementById('fieldsContainer'),
    fieldsCounter: document.getElementById('fieldsCounter'),
    contentInput: document.getElementById('content'),
    contentCounter: document.getElementById('contentCounter'),
    colorInput: document.getElementById('color'),
    colorPreview: document.getElementById('colorPreview'),
    colorPalette: document.getElementById('colorPalette'),
    embedPreview: document.getElementById('embedPreview'),
    messageTextPreview: document.getElementById('messageTextPreview'),
    discordPreview: document.getElementById('discordPreview'),
    jsonTab: document.getElementById('jsonTab'),
    previewTab: document.getElementById('previewTab'),
    importTab: document.getElementById('importTab'),
    tabButtons: document.querySelectorAll('.preview-tab'),
    importInput: document.getElementById('importInput'),
    importMessage: document.getElementById('importMessage'),
    importButton: document.getElementById('importJson'),
    formatImportButton: document.getElementById('formatImport'),
    clearImportButton: document.getElementById('clearImport'),
    importFile: document.getElementById('importFile'),
    importDropzone: document.getElementById('importDropzone'),
    embedTabs: document.getElementById('embedTabs'),
    addEmbedButton: document.getElementById('addEmbed'),
    duplicateEmbedButton: document.getElementById('duplicateEmbed'),
    removeEmbedButton: document.getElementById('removeEmbed'),
    convertV2ToEmbedsButton: document.getElementById('convertV2ToEmbeds'),
    embedsCounter: document.getElementById('embedsCounter'),
    previewSummary: document.getElementById('previewSummary'),
    messageTimePreview: document.getElementById('messageTimePreview'),
    jsonNotice: document.getElementById('jsonNotice'),
    pollEnabled: document.getElementById('pollEnabled'),
    pollFields: document.getElementById('pollFields'),
    pollQuestion: document.getElementById('pollQuestion'),
    pollQuestionCounter: document.getElementById('pollQuestionCounter'),
    pollAnswersContainer: document.getElementById('pollAnswersContainer'),
    addPollAnswerButton: document.getElementById('addPollAnswer'),
    pollAnswersCounter: document.getElementById('pollAnswersCounter'),
    pollDuration: document.getElementById('pollDuration'),
    pollMultiselect: document.getElementById('pollMultiselect'),
    toast: document.getElementById('toast'),
    // Режим сообщения и редактор Components V2
    modeSwitcher: document.getElementById('modeSwitcher'),
    modeButtons: document.querySelectorAll('.mode-button'),
    modeHint: document.getElementById('modeHint'),
    legacyForm: document.getElementById('legacyForm'),
    v2Form: document.getElementById('v2Form'),
    v2Blocks: document.getElementById('v2Blocks'),
    v2Empty: document.getElementById('v2Empty'),
    v2Counter: document.getElementById('v2Counter'),
    v2UseContainer: document.getElementById('v2UseContainer'),
    v2AccentColor: document.getElementById('v2AccentColor'),
    v2AccentPreview: document.getElementById('v2AccentPreview'),
    v2AddText: document.getElementById('v2AddText'),
    v2AddSection: document.getElementById('v2AddSection'),
    v2AddGallery: document.getElementById('v2AddGallery'),
    v2AddButtons: document.getElementById('v2AddButtons'),
    v2Convert: document.getElementById('v2Convert'),
    v2AddFile: document.getElementById('v2AddFile'),
    v2FileOptions: document.getElementById('v2FileOptions'),
    v2Timestamp: document.getElementById('v2Timestamp'),
    v2TimestampOptions: document.getElementById('v2TimestampOptions'),
    v2TimestampFormat: document.getElementById('v2TimestampFormat'),
    v2TimestampPreview: document.getElementById('v2TimestampPreview'),
    v2LegacyBanner: document.getElementById('v2LegacyBanner'),
    v2LegacyBannerHint: document.getElementById('v2LegacyBannerHint'),
    v2BannerConvert: document.getElementById('v2BannerConvert'),
    v2BannerDismiss: document.getElementById('v2BannerDismiss'),
    webhookUrl: document.getElementById('webhookUrl'),
    webhookFiles: document.getElementById('webhookFiles'),
    webhookFilesPicker: document.getElementById('webhookFilesPicker'),
    webhookFilesLabel: document.getElementById('webhookFilesLabel'),
    sendWebhook: document.getElementById('sendWebhook'),
    webhookStatus: document.getElementById('webhookStatus'),
    mobileTabs: document.getElementById('mobileTabs'),
    mobileTabButtons: document.querySelectorAll('.mobile-tab'),
    messageLink: document.getElementById('messageLink'),
    loadMessage: document.getElementById('loadMessage'),
    messageStatus: document.getElementById('messageStatus'),
    confirmModal: document.getElementById('confirmModal'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmText: document.getElementById('confirmText'),
    confirmOk: document.getElementById('confirmOk'),
    confirmCancel: document.getElementById('confirmCancel'),
    v2AddSeparator: document.getElementById('v2AddSeparator'),
    guideToggle: document.getElementById('guideToggle'),
    guidePanel: document.getElementById('guidePanel'),
    guideClose: document.getElementById('guideClose'),
    guideBody: document.getElementById('guideBody'),
    guideDragHandle: document.getElementById('guideDragHandle'),
    guideOnboarding: document.getElementById('guideOnboarding'),
    guideOnboardingBackdrop: document.getElementById('guideOnboardingBackdrop'),
    guideOnboardingRing: document.getElementById('guideOnboardingRing'),

    langSwitch: document.getElementById('langSwitch'),
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    themeText: document.getElementById('themeText')
};

// Все поля ввода
const inputFields = [
    'content',
    'authorName', 'authorIcon', 'authorUrl',
    'title', 'titleUrl', 'description',
    'imageUrl', 'thumbnailUrl',
    'footerText', 'footerIcon'
];
