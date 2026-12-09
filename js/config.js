/*
 * ==========================================================================
 * Discord Embed Generator — конфигурация и шаблоны примеров
 * CONFIG: лимиты Discord, палитра по умолчанию, шаблоны примера для Embeds V1 и Components V2.
 * ==========================================================================
 */

// Конфигурация приложения
const CONFIG = {
    // Лимит Discord: не больше 25 field'ов в одном эмбеде
    maxFields: 25,
    // Лимит Discord: не больше 10 эмбедов в одном сообщении
    maxEmbeds: 10,
    // Лимиты Poll Create Request
    poll: {
        minAnswers: 2,
        maxAnswers: 10,
        maxQuestionLength: 300,
        maxAnswerLength: 55,
        minDuration: 1,
        maxDuration: 768,
        defaultDuration: 24,
        layoutType: 1
    },
    // Лимиты символов Discord (используются в подсказках и при импорте)
    limits: {
        content: 2000,
        title: 256,
        description: 4096,
        fieldName: 256,
        fieldValue: 1024,
        footerText: 2048,
        authorName: 256
    },
    // Максимальный размер JSON-файла для импорта (1 MB)
    maxImportFileSize: 1024 * 1024,
    // Discord: до 10 вложений в одном сообщении
    maxAttachments: 10,
    defaultColors: [
        '#3498db', '#e74c3c', '#2ecc71', '#f39c12', 
        '#9b59b6', '#1abc9c', '#34495e', '#e67e22',
        '#d35400', '#c0392b', '#16a085', '#27ae60',
        '#2980b9', '#8e44ad', '#2c3e50', '#f1c40f'
    ],
    // Components V2 (флаг IS_COMPONENTS_V2 = 1 << 15)
    componentsV2: {
        flag: 32768,
        // Discord: до 40 компонентов в сообщении, до 10 на верхнем уровне
        maxComponents: 40,
        maxTopLevel: 10,
        // Суммарный лимит символов во всех Text Display
        maxTextChars: 4000,
        maxTextLength: 4000,
        maxGalleryItems: 10,
        maxGalleryDescription: 1024,
        // Action Row: не больше 5 кнопок в строке
        maxButtonsPerRow: 5,
        maxButtonLabel: 80,
        // Discord: url кнопки-ссылки — не длиннее 512 символов
        maxButtonUrl: 512,
        defaultAccentColor: '#5865f2'
    },
    // Пример Components V2 (загружается кнопкой "Load Example" в режиме V2)
    exampleV2: {
        accentColor: '#5865f2',
        blocks: [
            {
                type: 'text',
                content: [
                    '# Components V2 · Markdown',
                    '## Secondary heading',
                    '### Third level heading',
                    '-# Subtext — smaller and dimmer',
                    '',
                    '**bold** · *italic* · ***bold italic*** · __underline__ · ~~strikethrough~~ · ||spoiler|| · `inline code`',
                    '',
                    '> Block quote',
                    '> second line of the same quote',
                    '',
                    '- bullet list item',
                    '- another bullet',
                    '1. numbered item',
                    '2. second numbered item',
                    '',
                    '```json',
                    '{',
                    '  "flags": 32768,',
                    '  "components": [...]',
                    '}',
                    '```',
                    '',
                    '[Link to the docs](https://discord.com/developers/docs/components/reference) · <t:1773212345:R> · <@123456789012345678> · <#123456789012345678> · <:wave:123456789012345678>',
                    'Escaped \\*asterisks\\* stay literal'
                ].join('\n')
            },
            {
                type: 'section',
                content: '### Section\nText on the left, thumbnail on the right — a layout a classic embed cannot do.',
                thumbnail: 'https://cdn.discordapp.com/embed/avatars/1.png'
            },
            { type: 'separator', divider: true, largeSpacing: true },
            {
                type: 'gallery',
                items: [
                    { url: 'https://cdn.discordapp.com/embed/avatars/2.png', description: 'Media Gallery holds 1-10 images' },
                    { url: 'https://cdn.discordapp.com/embed/avatars/3.png', description: '' }
                ]
            },
            {
                type: 'buttons',
                items: [
                    { label: 'Discord docs', url: 'https://discord.com/developers/docs/components/reference' },
                    { label: 'Component Reference', url: 'https://discord.com/developers/docs/components/overview' }
                ]
            },
            { type: 'text', content: '-# Footer-ish subtext via markdown' }
        ]
    },

    // Демонстрационный пример (загружается при старте и по кнопке "Load Example")
    example: {
        content: [
            '👋 **Hello!** This example message shows everything Embeds V1 can do.',
            '',
            'Message text supports **bold**, *italic*, ***bold italic***, __underline__, ~~strikethrough~~, ||spoiler||, `inline code` and [links](https://discord.com/developers/docs/resources/message).',
            '> Quotes work here as well, and so do lists:',
            '- first list item',
            '- second list item',
            'Ping a user <@123456789012345678> or mention a channel <#123456789012345678> — both render as highlighted chips.',
            '-# Small subtext, like this line'
        ].join('\n'),
        embeds: [
            {
                author: {
                    name: 'Discord Embed Generator',
                    icon_url: 'https://cdn.discordapp.com/embed/avatars/0.png',
                    url: 'https://discord.com/developers/docs/resources/message#embed-object'
                },
                title: 'Everything an embed supports',
                url: 'https://discord.com/developers/docs/resources/message#embed-object',
                description: '**Author** with icon and link, **title** with a link, **description** with markdown, **fields**, **thumbnail**, **image**, **footer** with icon, **colour** and a **timestamp**.\n\n*The timestamp is switched on in “Additional Options”.*',
                color: '#5865f2',
                fields: [
                    { name: 'Inline field', value: '**bold** ✅', inline: true },
                    { name: 'Second inline', value: '*italic*', inline: true },
                    { name: 'Third inline', value: '__underline__', inline: true },
                    { name: 'Full-width field', value: '`inline: false` takes the whole row; inline fields are grouped up to three per row, just like Discord.', inline: false },
                    { name: 'Colour', value: '#5865f2 → `5793266` in JSON', inline: true },
                    { name: 'Mentions', value: '<@123456789012345678> <#123456789012345678> <@&123456789012345678>', inline: true },
                    { name: 'Footer', value: 'Text, icon and a live timestamp', inline: true }
                ],
                thumbnail: { url: 'https://cdn.discordapp.com/embed/avatars/1.png' },
                image: { url: 'https://cdn.discordapp.com/embed/avatars/3.png' },
                footer: {
                    text: 'Discord Embed Generator · footer text',
                    icon_url: 'https://cdn.discordapp.com/embed/avatars/2.png'
                }
            },
            {
                title: 'Second embed — up to 10 per message',
                description: 'Embeds are shown in order, so this is #2. Add, duplicate or remove them with the chips above — each keeps its own draft, colour and timestamp.',
                color: '#eb459e',
                fields: [
                    { name: 'Tip', value: 'Switch between embeds without losing anything you typed.', inline: false }
                ]
            }
        ],
        poll: {
            question: { text: 'Which feature should we add next?' },
            answers: [
                { poll_media: { text: 'Saved templates', emoji: { name: '💾' } } },
                { poll_media: { text: 'More markdown', emoji: { name: '📝' } } },
                { poll_media: { text: 'Custom emoji', emoji: { name: '🎨' } } },
                { poll_media: { text: 'Nothing, it is perfect', emoji: { name: '✅' } } }
            ],
            duration: 24,
            allow_multiselect: true
        }
    }
};

// ------------------------------------------------------------------
// Русские версии демо-сообщений (тот же пример, но на русском).
// Английские оригиналы остаются в CONFIG.example / CONFIG.exampleV2.
// ------------------------------------------------------------------

CONFIG.exampleRu = {
    content: [
        '👋 **Привет!** Это демонстрационное сообщение показывает всё, что умеют Embeds V1.',
        '',
        'Текст сообщения поддерживает **жирный**, *курсив*, ***жирный курсив***, __подчёркнутый__, ~~зачёркнутый~~, ||спойлер||, `встроенный код` и [ссылки](https://discord.com/developers/docs/resources/message).',
        '> Цитаты тоже работают, как и списки:',
        '- первый пункт списка',
        '- второй пункт списка',
        'Упомянуть пользователя <@123456789012345678> или канал <#123456789012345678> — оба отрисуются подсвеченными плашками.',
        '-# Мелкий подтекст, вот такой строкой'
    ].join('\n'),
    embeds: [
        {
            author: {
                name: 'Discord Embed Generator',
                icon_url: 'https://cdn.discordapp.com/embed/avatars/0.png',
                url: 'https://discord.com/developers/docs/resources/message#embed-object'
            },
            title: 'Всё, что умеет эмбед',
            url: 'https://discord.com/developers/docs/resources/message#embed-object',
            description: '**Автор** с иконкой и ссылкой, **заголовок** со ссылкой, **описание** с markdown, **поля**, **миниатюра**, **изображение**, **подвал** с иконкой, **цвет** и **метка времени**.\n\n*Метка времени включается в «Дополнительных параметрах».*',
            color: '#5865f2',
            fields: [
                { name: 'Inline-поле', value: '**жирный** ✅', inline: true },
                { name: 'Второе inline', value: '*курсив*', inline: true },
                { name: 'Третье inline', value: '__подчёркнутый__', inline: true },
                { name: 'Поле во всю ширину', value: '`inline: false` занимает всю строку; inline-поля группируются до трёх в ряд, как в Discord.', inline: false },
                { name: 'Цвет', value: '#5865f2 → `5793266` в JSON', inline: true },
                { name: 'Упоминания', value: '<@123456789012345678> <#123456789012345678> <@&123456789012345678>', inline: true },
                { name: 'Подвал', value: 'Текст, иконка и живая метка времени', inline: true }
            ],
            thumbnail: { url: 'https://cdn.discordapp.com/embed/avatars/1.png' },
            image: { url: 'https://cdn.discordapp.com/embed/avatars/3.png' },
            footer: {
                text: 'Discord Embed Generator · текст подвала',
                icon_url: 'https://cdn.discordapp.com/embed/avatars/2.png'
            }
        },
        {
            title: 'Второй эмбед — до 10 в сообщении',
            description: 'Эмбеды показываются по порядку, так что это №2. Добавляйте, дублируйте и удаляйте их чипами выше — у каждого свой черновик, цвет и метка времени.',
            color: '#eb459e',
            fields: [
                { name: 'Совет', value: 'Переключайтесь между эмбедами, не теряя набранное.', inline: false }
            ]
        }
    ],
    poll: {
        question: { text: 'Какую функцию добавить следующей?' },
        answers: [
            { poll_media: { text: 'Сохранённые шаблоны', emoji: { name: '💾' } } },
            { poll_media: { text: 'Больше markdown', emoji: { name: '📝' } } },
            { poll_media: { text: 'Свои эмодзи', emoji: { name: '🎨' } } },
            { poll_media: { text: 'Ничего, всё идеально', emoji: { name: '✅' } } }
        ],
        duration: 24,
        allow_multiselect: true
    }
};

CONFIG.exampleV2Ru = {
    accentColor: '#5865f2',
    blocks: [
        {
            type: 'text',
            content: [
                '# Components V2 · Markdown',
                '## Подзаголовок',
                '### Заголовок третьего уровня',
                '-# Подтекст — мельче и тусклее',
                '',
                '**жирный** · *курсив* · ***жирный курсив*** · __подчёркнутый__ · ~~зачёркнутый~~ · ||спойлер|| · `встроенный код`',
                '',
                '> Цитата',
                '> вторая строка той же цитаты',
                '',
                '- пункт списка',
                '- ещё один пункт',
                '1. нумерованный пункт',
                '2. второй нумерованный пункт',
                '',
                '```json',
                '{',
                '  "flags": 32768,',
                '  "components": [...]',
                '}',
                '```',
                '',
                '[Ссылка на документацию](https://discord.com/developers/docs/components/reference) · <t:1773212345:R> · <@123456789012345678> · <#123456789012345678> · <:wave:123456789012345678>',
                'Экранированные \\*звёздочки\\* остаются текстом'
            ].join('\n')
        },
        {
            type: 'section',
            content: '### Секция\nТекст слева, миниатюра справа — так классический эмбед не умеет.',
            thumbnail: 'https://cdn.discordapp.com/embed/avatars/1.png'
        },
        { type: 'separator', divider: true, largeSpacing: true },
        {
            type: 'gallery',
            items: [
                { url: 'https://cdn.discordapp.com/embed/avatars/2.png', description: 'В медиагалерее от 1 до 10 изображений' },
                { url: 'https://cdn.discordapp.com/embed/avatars/3.png', description: '' }
            ]
        },
        {
            type: 'buttons',
            items: [
                { label: 'Документация Discord', url: 'https://discord.com/developers/docs/components/reference' },
                { label: 'Справочник компонентов', url: 'https://discord.com/developers/docs/components/overview' }
            ]
        },
        { type: 'text', content: '-# Подобие подвала через markdown' }
    ]
};
