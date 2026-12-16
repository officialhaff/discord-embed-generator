/*
 * ==========================================================================
 * Discord Embed Generator — памятка (гайд) по возможностям генератора
 * Плавающий поп-ап: открывается в любом режиме (V1 и V2), не блокирует
 * редактор и превью, перетаскивается за заголовок.
 * ==========================================================================
 */

// Ключ sessionStorage: затемнение показывается один раз за сессию,
// поэтому обновление страницы его уже не повторяет
const GUIDE_ONBOARDING_KEY = 'guideOnboardingSeen';

// Тексты памятки: ключ — код языка
const GUIDE_CONTENT = {
    ru: `<section class="guide-section">
    <h3>Быстрый старт</h3>
    <ul>
        <li><b>Слева</b> — редактор сообщения, <b>справа</b> — вкладки «Предпросмотр Discord», «JSON» и «Импорт JSON».</li>
        <li><b>Формат сообщения:</b> «Эмбеды (legacy)» — классические эмбеды, «Components V2» — конструктор блоков. Черновики режимов хранятся отдельно и не теряются при переключении.</li>
        <li><b>Верхняя панель:</b> «Загрузить пример», «Очистить всё», «Развернуть всё» / «Свернуть всё», переключатель темы и языка (ENG / RU).</li>
        <li><b>Отправка в вебхук:</b> вставьте URL вебхука и нажмите «Отправить». Кнопка «Файлы» прикрепляет вложения — они уходят как <code>files[n]</code>.</li>
        <li><b>Ссылка на сообщение:</b> вставьте ссылку на сообщение своего вебхука — «Загрузить» прочитает его в редактор, а «Отправить» превратится в «Изменить».</li>
        <li><b>JSON:</b> готовый payload для POST на вебхук, кнопка «Копировать JSON» и подсказки о лимитах и ошибках.</li>
        <li><b>Импорт JSON:</b> вставьте payload вебхука, эмбед, массив эмбедов или payload Components V2 — форма заполнится автоматически (файл до 1 МБ).</li>
    </ul>
</section>

<section class="guide-section">
    <h3>Embeds V1 — поля и возможности</h3>
    <ul>
        <li><b>Менеджер эмбедов:</b> до 10 эмбедов в сообщении. Чипсы переключают эмбеды; кнопки «+ Добавить эмбед», «Дублировать», «Удалить». У каждого эмбеда свой черновик, цвет и метка времени.</li>
        <li><b>Текст сообщения (Content):</b> обычный текст вне эмбеда, до 2000 символов; может отправляться и без эмбеда.</li>
        <li><b>Автор:</b> имя (256), URL иконки и URL ссылки.</li>
        <li><b>Основное:</b> заголовок (256), URL заголовка и описание (4096). Поддерживается markdown.</li>
        <li><b>Поля:</b> до 25 полей — имя (256), значение (1024) и флажок «В строку». Inline-поля выстраиваются до трёх в ряд, обычные занимают всю ширину.</li>
        <li><b>Изображения:</b> <code>image</code> (большое изображение; поддерживаются также видео MP4 / WebM / MOV — они проигрываются в превью) и <code>thumbnail</code> (миниатюра справа сверху).</li>
        <li><b>Подвал:</b> текст (2048), URL иконки и переключатель «Использовать текущее время» — добавляет <code>timestamp</code> ISO-8601 к выбранному эмбеду.</li>
        <li><b>Цвет:</b> HEX-поле и палитра из 16 цветов. Пустое поле — <code>color</code> не отправляется, превью рисует серую полосу.</li>
        <li><b>Опрос:</b> вопрос (300), 2–10 ответов по 55 символов с эмодзи (юникод, <code>&lt;:name:id&gt;</code> или ID), длительность 1–768 часов и режим «Разрешить несколько ответов». Неполный опрос не отправляется и подсвечивается предупреждением.</li>
    </ul>
    <table class="guide-table">
        <thead><tr><th>Лимит Discord</th><th>Значение</th></tr></thead>
        <tbody>
            <tr><td>Эмбедов в сообщении</td><td>10</td></tr>
            <tr><td>Текст сообщения</td><td>2000 символов</td></tr>
            <tr><td>Заголовок / имя автора</td><td>256 символов</td></tr>
            <tr><td>Описание</td><td>4096 символов</td></tr>
            <tr><td>Поля</td><td>25; имя 256, значение 1024</td></tr>
            <tr><td>Подвал</td><td>2048 символов</td></tr>
            <tr><td>Вложения</td><td>до 10 файлов на сообщение</td></tr>
            <tr><td>Опрос</td><td>вопрос 300; 2–10 ответов по 55; 1–768 часов</td></tr>
        </tbody>
    </table>
</section>

<section class="guide-section">
    <h3>Components V2 — блоки и функции</h3>
    <p>Payload отправляется с <code>flags: 32768</code> (IS_COMPONENTS_V2): Discord игнорирует <code>content</code>, <code>embeds</code>, <code>poll</code> и стикеры. Лимиты: 40 компонентов всего, 10 верхнего уровня и 4000 символов текста во всех Text Display.</p>
    <ul>
        <li><b>Контейнер (тип 17):</b> карточка с акцентным цветом <code>accent_color</code> — аналог эмбеда. Переключатель «Обернуть блоки в контейнер»; можно отправлять блоки и компонентами верхнего уровня.</li>
        <li><b>Text Display:</b> текст с полным markdown (см. раздел ниже).</li>
        <li><b>Секция:</b> текст и миниатюра-аксессуар. Секция без миниатюры отправляется как обычный Text Display и подсвечивается предупреждением.</li>
        <li><b>Медиагалерея:</b> от 1 до 10 изображений или видео с alt-текстом. Раскладка повторяет клиент Discord: 1 — во всю ширину, 2 — две плитки, 3 — большая и две, 4 — сетка 2×2, 5–10 — верхняя плитка и сетка 3×N. Одиночное фото показывается целиком (до 600×350), в плитках заполняет ячейку.</li>
        <li><b>Кнопки-ссылки:</b> Action Row до 5 кнопок (style 5, только URL): надпись до 80 символов, URL до 512. Кнопки без URL и с слишком длинным URL не отправляются.</li>
        <li><b>Файл:</b> ссылка <code>attachment://имя</code> на загруженный файл и флаг «Спойлер». Выберите файл в верхней панели — без него Discord отклонит сообщение.</li>
        <li><b>Разделитель:</b> линия-разделитель; линию можно скрыть, а отступ сделать большим.</li>
        <li><b>Метка времени:</b> переключатель «Добавить метку времени» в панели контейнера добавляет <code>&lt;t:unix:стиль&gt;</code> (стили f, F, t, T, d, D, R).</li>
        <li><b>Порядок блоков:</b> перетаскивание за ручку ⠿ или кнопки ↑ / ↓; удаление кнопкой «Удалить». Счётчики показывают компоненты, символы, изображения и кнопки.</li>
        <li><b>Вебхук:</b> в режиме V2 адрес автоматически получает <code>?with_components=true</code>, иначе Discord проигнорирует компоненты.</li>
    </ul>
    <h4>Конвертеры V1 ⇄ V2</h4>
    <ul>
        <li><b>Embeds → V2:</b> текст сообщения → Text Display; автор → <code>-#</code>; заголовок → <code>## [title](url)</code>; описание с миниатюрой → Section; поля → <code>**Имя**</code> и значение; изображение → галерея; подвал и время → <code>-#</code>; цвет → акцент контейнера.</li>
        <li><b>V2 → Embeds:</b> каждый Text Display или секция → отдельный эмбед с <code>description</code> и цветом контейнера; кнопки-ссылки → markdown <code>[Текст](url)</code>; разделитель → двойной перенос; берутся только первое фото галереи (<code>image</code>) и первая миниатюра (<code>thumbnail</code>); File-компоненты не переносятся; описания обрезаются до 4096 символов, эмбеды — до 10. Перед конвертацией показывается предупреждение со списком потерь.</li>
    </ul>
</section>

<section class="guide-section">
    <h3>Markdown-разметка Discord</h3>
    <p>Markdown работает в тексте сообщения, описаниях и полях эмбедов (в Discord) и полностью — в Text Display Components V2.</p>
    <table class="guide-table">
        <thead><tr><th>Синтаксис</th><th>Что делает</th></tr></thead>
        <tbody>
            <tr><td><code># Заголовок</code></td><td>Заголовок 1-го уровня (V2, 24px)</td></tr>
            <tr><td><code>## Заголовок</code></td><td>Заголовок 2-го уровня (20px)</td></tr>
            <tr><td><code>### Заголовок</code></td><td>Заголовок 3-го уровня (16px)</td></tr>
            <tr><td><code>-# Мелкий текст</code></td><td>Subtext — уменьшенный серый текст</td></tr>
            <tr><td><code>**жирный**</code></td><td>Жирный текст</td></tr>
            <tr><td><code>*курсив*</code> или <code>_курсив_</code></td><td>Курсив</td></tr>
            <tr><td><code>***жирный курсив***</code></td><td>Жирный курсив</td></tr>
            <tr><td><code>__подчёркнутый__</code></td><td>Подчёркнутый текст</td></tr>
            <tr><td><code>~~зачёркнутый~~</code></td><td>Зачёркнутый текст</td></tr>
            <tr><td><code>||спойлер||</code></td><td>Спойлер — скрыт до клика</td></tr>
            <tr><td><code>&#96;код&#96;</code></td><td>Встроенный код</td></tr>
            <tr><td><code>&#96;&#96;&#96;js … &#96;&#96;&#96;</code></td><td>Блок кода с подсветкой языка</td></tr>
            <tr><td><code>&gt; цитата</code></td><td>Цитата</td></tr>
            <tr><td><code>- пункт</code>, <code>1. пункт</code></td><td>Маркированный и нумерованный списки</td></tr>
            <tr><td><code>[текст](https://…)</code></td><td>Ссылка; в эмбеде также кликабельный заголовок</td></tr>
            <tr><td><code>&lt;@123…&gt;</code>, <code>&lt;@&amp;123…&gt;</code>, <code>&lt;#123…&gt;</code></td><td>Упоминание пользователя, роли или канала</td></tr>
            <tr><td><code>&lt;:name:id&gt;</code>, <code>&lt;a:name:id&gt;</code></td><td>Кастомный (анимированный) эмодзи</td></tr>
            <tr><td><code>&lt;t:unix:f&gt;</code></td><td>Метка времени; стили f, F, t, T, d, D, R (R — относительное время)</td></tr>
            <tr><td><code>&#92;*текст&#92;*</code></td><td>Экранирование символов markdown</td></tr>
        </tbody>
    </table>
</section>

<section class="guide-section">
    <h3>Полезно знать</h3>
    <ul>
        <li>Предпросмотр повторяет клиент Discord, но остаётся приближением: Discord может иначе переносить строки и обрезать пробелы.</li>
        <li>Конвертация V1 ⇄ V2 неполная — форматы устроены по-разному; перед конвертацией V2 → Embeds показывается список ограничений.</li>
        <li>Импорт JSON понимает оба формата; неподдерживаемые компоненты V2 (селекты, не-ссылочные кнопки) пропускаются и подсчитываются.</li>
        <li>Цвет в JSON — целое число (HEX → int): например, <code>#5865f2</code> → <code>5793266</code>; пустой цвет в payload не попадает.</li>
        <li>Вложения (до 10) прикрепляются в верхней панели; в Components V2 они видны только через File или Media Gallery со ссылкой <code>attachment://имя</code>.</li>
    </ul>
</section>
`,
    en: `<section class="guide-section">
    <h3>Quick start</h3>
    <ul>
        <li><b>Left</b> — the message editor, <b>right</b> — the “Discord Preview”, “JSON” and “Import JSON” tabs.</li>
        <li><b>Message format:</b> “Embeds (legacy)” — classic embeds, “Components V2” — the block builder. Both drafts live in memory and are never lost when switching.</li>
        <li><b>Top bar:</b> “Load Example”, “Clear All”, “Expand All” / “Collapse All”, theme and interface language (ENG / RU).</li>
        <li><b>Send to webhook:</b> paste a webhook URL and press “Send”. The “Files” picker attaches files — they are sent as <code>files[n]</code>.</li>
        <li><b>Message link:</b> paste a link to a message sent by your webhook — “Load” reads it into the editor and “Send” becomes “Edit”.</li>
        <li><b>JSON:</b> the ready-to-post payload, a “Copy JSON” button and hints about limits and errors.</li>
        <li><b>Import JSON:</b> paste a webhook payload, an embed, an array of embeds or a Components V2 payload — the form is filled automatically (file size up to 1 MB).</li>
    </ul>
</section>

<section class="guide-section">
    <h3>Embeds V1 — fields and features</h3>
    <ul>
        <li><b>Embed manager:</b> up to 10 embeds per message. Chips switch embeds; “+ Add Embed”, “Duplicate” and “Remove” manage them. Every embed keeps its own draft, colour and timestamp.</li>
        <li><b>Message Text (Content):</b> plain text outside an embed, up to 2000 characters; it can be sent without an embed too.</li>
        <li><b>Author:</b> name (256), icon URL and link URL.</li>
        <li><b>Body:</b> title (256), title URL and description (4096). Markdown is supported.</li>
        <li><b>Fields:</b> up to 25 fields — name (256), value (1024) and the “Inline” checkbox. Inline fields are grouped up to three per row, regular fields take the full width.</li>
        <li><b>Images:</b> <code>image</code> (large image; MP4 / WebM / MOV videos work too and play in the preview) and <code>thumbnail</code> (small image in the top-right corner).</li>
        <li><b>Footer:</b> text (2048), icon URL and the “Use current timestamp” switch — adds an ISO-8601 <code>timestamp</code> to the selected embed.</li>
        <li><b>Colour:</b> HEX input and a 16-colour palette. An empty field means <code>color</code> is not sent and the preview shows a grey bar.</li>
        <li><b>Poll:</b> question (300), 2–10 answers up to 55 characters with an emoji (unicode, <code>&lt;:name:id&gt;</code> or an ID), duration 1–768 hours and “Allow multiple answers”. An incomplete poll is not sent and is flagged by a notice.</li>
    </ul>
    <table class="guide-table">
        <thead><tr><th>Discord limit</th><th>Value</th></tr></thead>
        <tbody>
            <tr><td>Embeds per message</td><td>10</td></tr>
            <tr><td>Message content</td><td>2000 characters</td></tr>
            <tr><td>Title / author name</td><td>256 characters</td></tr>
            <tr><td>Description</td><td>4096 characters</td></tr>
            <tr><td>Fields</td><td>25; name 256, value 1024</td></tr>
            <tr><td>Footer</td><td>2048 characters</td></tr>
            <tr><td>Attachments</td><td>up to 10 files per message</td></tr>
            <tr><td>Poll</td><td>question 300; 2–10 answers up to 55; 1–768 hours</td></tr>
        </tbody>
    </table>
</section>

<section class="guide-section">
    <h3>Components V2 — blocks and features</h3>
    <p>The payload is sent with <code>flags: 32768</code> (IS_COMPONENTS_V2): Discord ignores <code>content</code>, <code>embeds</code>, <code>poll</code> and stickers. Limits: 40 components total, 10 top-level components and 4000 characters across all Text Displays.</p>
    <ul>
        <li><b>Container (type 17):</b> a card with an accent colour <code>accent_color</code> — the closest thing to an embed. Use the “Wrap blocks in a Container” switch or send blocks as top-level components.</li>
        <li><b>Text Display:</b> text with full markdown (see the section below).</li>
        <li><b>Section:</b> text plus a thumbnail accessory. A Section without a thumbnail is sent as a plain Text Display and is flagged by a notice.</li>
        <li><b>Media Gallery:</b> 1–10 images or videos with alt text. The layout mirrors the Discord client: 1 — full width, 2 — two tiles, 3 — one large and two small, 4 — a 2×2 grid, 5–10 — a top tile above a 3×N grid. A single photo is shown whole (up to 600×350), while tiles fill their cell.</li>
        <li><b>Link Buttons:</b> an Action Row with up to 5 buttons (style 5, URL only): label up to 80 characters, URL up to 512. Buttons without a URL or with an overlong URL are not sent.</li>
        <li><b>File:</b> an <code>attachment://name</code> reference to an uploaded file plus a “Spoiler” flag. Pick the file in the top bar — otherwise Discord rejects the message.</li>
        <li><b>Separator:</b> a divider line; the line can be hidden and the spacing can be made large.</li>
        <li><b>Timestamp:</b> the “Add timestamp” switch in the Container panel appends <code>&lt;t:unix:style&gt;</code> (styles f, F, t, T, d, D, R).</li>
        <li><b>Block order:</b> drag the ⠿ handle or use ↑ / ↓; delete with “Remove”. Counters track components, characters, images and buttons.</li>
        <li><b>Webhook:</b> in V2 mode the URL automatically gets <code>?with_components=true</code>, otherwise Discord ignores the components.</li>
    </ul>
    <h4>V1 ⇄ V2 converters</h4>
    <ul>
        <li><b>Embeds → V2:</b> message text → Text Display; author → <code>-#</code>; title → <code>## [title](url)</code>; description with thumbnail → Section; fields → <code>**Name**</code> and value; image → gallery; footer and time → <code>-#</code>; colour → container accent.</li>
        <li><b>V2 → Embeds:</b> every Text Display or Section → a separate embed with <code>description</code> and the container colour; link buttons → markdown <code>[Text](url)</code>; separator → double newline; only the first gallery photo (<code>image</code>) and the first thumbnail (<code>thumbnail</code>) are kept; File components are not transferred; descriptions are capped at 4096 characters and embeds at 10. A warning with the list of losses is shown before converting.</li>
    </ul>
</section>

<section class="guide-section">
    <h3>Discord markdown</h3>
    <p>Markdown works in the message text, embed descriptions and field values (in Discord) and is fully supported in Components V2 Text Displays.</p>
    <table class="guide-table">
        <thead><tr><th>Syntax</th><th>What it does</th></tr></thead>
        <tbody>
            <tr><td><code># Heading</code></td><td>Heading level 1 (V2, 24px)</td></tr>
            <tr><td><code>## Heading</code></td><td>Heading level 2 (20px)</td></tr>
            <tr><td><code>### Heading</code></td><td>Heading level 3 (16px)</td></tr>
            <tr><td><code>-# Small text</code></td><td>Subtext — smaller grey text</td></tr>
            <tr><td><code>**bold**</code></td><td>Bold text</td></tr>
            <tr><td><code>*italic*</code> or <code>_italic_</code></td><td>Italic text</td></tr>
            <tr><td><code>***bold italic***</code></td><td>Bold italic text</td></tr>
            <tr><td><code>__underline__</code></td><td>Underlined text</td></tr>
            <tr><td><code>~~strikethrough~~</code></td><td>Strikethrough text</td></tr>
            <tr><td><code>||spoiler||</code></td><td>Spoiler — hidden until clicked</td></tr>
            <tr><td><code>&#96;code&#96;</code></td><td>Inline code</td></tr>
            <tr><td><code>&#96;&#96;&#96;js … &#96;&#96;&#96;</code></td><td>Code block with language highlighting</td></tr>
            <tr><td><code>&gt; quote</code></td><td>Block quote</td></tr>
            <tr><td><code>- item</code>, <code>1. item</code></td><td>Bullet and numbered lists</td></tr>
            <tr><td><code>[text](https://…)</code></td><td>Link; in an embed this also makes a clickable title</td></tr>
            <tr><td><code>&lt;@123…&gt;</code>, <code>&lt;@&amp;123…&gt;</code>, <code>&lt;#123…&gt;</code></td><td>User, role or channel mention</td></tr>
            <tr><td><code>&lt;:name:id&gt;</code>, <code>&lt;a:name:id&gt;</code></td><td>Custom (animated) emoji</td></tr>
            <tr><td><code>&lt;t:unix:f&gt;</code></td><td>Timestamp; styles f, F, t, T, d, D, R (R — relative time)</td></tr>
            <tr><td><code>&#92;*text&#92;*</code></td><td>Escape markdown characters</td></tr>
        </tbody>
    </table>
</section>

<section class="guide-section">
    <h3>Good to know</h3>
    <ul>
        <li>The preview closely mirrors the Discord client, but it is still an approximation: Discord may wrap lines or trim spaces differently.</li>
        <li>V1 ⇄ V2 conversion is not lossless — the formats are built differently; before V2 → Embeds a list of limitations is shown.</li>
        <li>Import JSON understands both formats; unsupported V2 components (select menus, non-link buttons) are skipped and counted.</li>
        <li>Colours in JSON are integers (HEX → int): for example <code>#5865f2</code> → <code>5793266</code>; an empty colour is omitted from the payload.</li>
        <li>Attachments (up to 10) are picked in the top bar; in Components V2 they are shown only through a File or Media Gallery with an <code>attachment://name</code> reference.</li>
    </ul>
</section>
`
};

Object.assign(App, {
    /**
     * Настройка памятки: кнопка в шапке, закрытие, перетаскивание
     */
    setupGuide() {
        if (!elements.guideToggle || !elements.guidePanel) return;

        elements.guideToggle.addEventListener('click', () => this.toggleGuide());
        if (elements.guideClose) {
            elements.guideClose.addEventListener('click', () => this.closeGuide());
        }

        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || elements.guidePanel.hidden) return;
            // Если открыт подтверждающий модал, Esc закрывает сначала его
            if (elements.confirmModal && !elements.confirmModal.hidden) return;
            this.closeGuide();
        });

        this.setupGuideOnboarding();
        this.setupGuideDrag();
        this.renderGuide();
    },

    /**
     * HTML памятки на текущем языке
     */
    guideHtml() {
        return GUIDE_CONTENT[this.lang()] || GUIDE_CONTENT.en;
    },

    /**
     * Отрисовка содержимого памятки (в том числе при смене языка)
     */
    renderGuide() {
        if (!elements.guideBody) return;
        elements.guideBody.innerHTML = this.guideHtml();
    },

    /**
     * Открыть / закрыть памятку по кнопке в шапке
     */
    toggleGuide() {
        if (!elements.guidePanel) return;
        if (elements.guidePanel.hidden) this.openGuide();
        else this.closeGuide();
    },

    openGuide() {
        if (!elements.guidePanel) return;

        this.renderGuide();
        // Сбрасываем позицию перетаскивания — панель встаёт в исходный угол
        elements.guidePanel.style.left = '';
        elements.guidePanel.style.top = '';
        elements.guidePanel.style.right = '';
        elements.guidePanel.hidden = false;
        if (elements.guideToggle) elements.guideToggle.setAttribute('aria-expanded', 'true');
    },

    closeGuide() {
        if (!elements.guidePanel) return;

        elements.guidePanel.hidden = true;
        if (elements.guideToggle) elements.guideToggle.setAttribute('aria-expanded', 'false');
    },

    /**
     * Перетаскивание поп-апа за заголовок, чтобы он не перекрывал нужное место
     */
    setupGuideDrag() {
        const head = elements.guideDragHandle;
        const panel = elements.guidePanel;
        if (!head || !panel) return;

        let start = null;

        head.addEventListener('pointerdown', event => {
            if (event.target.closest('button')) return;

            const rect = panel.getBoundingClientRect();
            start = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };

            panel.style.left = `${rect.left}px`;
            panel.style.top = `${rect.top}px`;
            panel.style.right = 'auto';

            if (head.setPointerCapture) head.setPointerCapture(event.pointerId);
            head.classList.add('dragging');
            event.preventDefault();
        });

        head.addEventListener('pointermove', event => {
            if (!start) return;

            const maxLeft = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
            const maxTop = Math.max(8, window.innerHeight - 48);
            const left = Math.min(Math.max(8, start.left + event.clientX - start.x), maxLeft);
            const top = Math.min(Math.max(8, start.top + event.clientY - start.y), maxTop);

            panel.style.left = `${left}px`;
            panel.style.top = `${top}px`;
        });

        const stop = event => {
            if (!start) return;
            start = null;
            head.classList.remove('dragging');
            if (event && event.pointerId !== undefined && head.hasPointerCapture && head.hasPointerCapture(event.pointerId)) {
                head.releasePointerCapture(event.pointerId);
            }
        };

        head.addEventListener('pointerup', stop);
        head.addEventListener('pointercancel', stop);
    },

    /**
     * Затемнение всей страницы и статичная обводка кнопки памятки при первом
     * заходе за сессию. Флаг в sessionStorage ставится сразу при показе,
     * поэтому обновление страницы (F5) затемнение не повторяет.
     */
    guideOnboardingSeen() {
        try {
            return sessionStorage.getItem(GUIDE_ONBOARDING_KEY) === '1';
        } catch (error) {
            return false;
        }
    },

    setupGuideOnboarding() {
        const overlay = elements.guideOnboarding;
        if (!overlay || !elements.guideToggle) return;

        if (elements.guideOnboardingBackdrop) {
            elements.guideOnboardingBackdrop.addEventListener('click', () => this.dismissGuideOnboarding());
        }
        // Клик по обведённой кнопке открывает памятку и убирает затемнение
        elements.guideToggle.addEventListener('click', () => this.dismissGuideOnboarding());

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !overlay.hidden) this.dismissGuideOnboarding();
        });

        window.addEventListener('resize', () => this.positionGuideOnboarding());
        window.addEventListener('scroll', () => this.positionGuideOnboarding(), true);

        if (this.guideOnboardingSeen()) return;

        try {
            sessionStorage.setItem(GUIDE_ONBOARDING_KEY, '1');
        } catch (error) {
            // sessionStorage недоступен (например, file://) — тогда показываем каждый раз
        }

        overlay.hidden = false;
        elements.guideToggle.classList.add('guide-onboarding-target');
        this.positionGuideOnboarding();
    },

    /**
     * Позиционирование обводки вокруг кнопки памятки
     */
    positionGuideOnboarding() {
        const overlay = elements.guideOnboarding;
        const toggle = elements.guideToggle;
        const ring = elements.guideOnboardingRing;

        if (!overlay || overlay.hidden || !toggle || !ring) return;

        const rect = toggle.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) + 16;

        ring.style.width = `${size}px`;
        ring.style.height = `${size}px`;
        ring.style.left = `${rect.left + rect.width / 2 - size / 2}px`;
        ring.style.top = `${rect.top + rect.height / 2 - size / 2}px`;
    },

    dismissGuideOnboarding() {
        const overlay = elements.guideOnboarding;
        if (!overlay || overlay.hidden) return;

        overlay.hidden = true;
        if (elements.guideToggle) elements.guideToggle.classList.remove('guide-onboarding-target');
    }
});
