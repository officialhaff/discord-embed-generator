# Discord Embed Generator

A web-based builder for Discord webhook messages: assemble embeds and polls in a visual form, see how the message will look in Discord, and get a ready-to-send JSON payload for your webhook URL.

Two message formats are supported: classic **embeds** and the new **Components V2** layout (the `IS_COMPONENTS_V2` flag).

The app is plain **HTML + CSS + JavaScript**: markup, styles and scripts live in separate files, there is no build step and no dependencies, so it works offline and runs both from a static server and straight from disk (`file://`).

```
Open index.html in a browser → fill in the form on the left → copy the JSON on the right
```

---

## Features

### Embeds
- **Up to 10 embeds per message** — an embed manager with chips (`Embed N: <title>`), `+ Add Embed` / `Duplicate` / `Remove` buttons and an `Embeds: N / 10` counter.
- Every embed is kept as its own draft: switching chips never loses what you typed, and the form on the left always edits the selected embed.
- `Add` and `Duplicate` are disabled at the 10-embed limit; `Remove` is disabled when only one embed is left.
- **Full Embed Object support:** author (name, icon, URL), title and title URL, description, up to 25 fields (name/value/inline), image (including MP4 / WebM / MOV videos), thumbnail, footer (text, icon), color and timestamp.
- An embed without a color stays without one: `color` is simply omitted from the payload (as Discord does), the form shows an empty color field and the preview uses Discord's grey bar. Typing a HEX value or picking a swatch sets it, clearing the field removes it again.
- Inline fields are rendered in rows (up to 3 per line, like Discord), non-inline fields break the row and take the full width.

### Components V2
- A compact `Embeds (legacy)` / `Components V2` pill switch on its own line above the forms, left-aligned. Both drafts live in memory, so switching never loses what you typed; the first switch to V2 loads the Components V2 template (the Embeds tab is **not** converted automatically — the banner offers that).
- A banner **“Convert Embeds V1 → Components V2?”** appears in V2 mode whenever the Embeds tab holds data that V2 would ignore, with `Convert` and `Dismiss` actions.
- In V2 mode the payload is `{ "flags": 32768, "components": [...] }`. Discord then ignores `content`, `embeds`, `poll` and stickers, so those forms are hidden and the JSON notice explains it.
- Text Display supports Discord's full markdown, and the demo example showcases all of it: `#` / `##` / `###` headings, `-#` subtext, `**bold**`, `*italic*`, `***bold italic***`, `__underline__`, `~~strikethrough~~`, `||spoiler||`, `` `inline code` ``, fenced code blocks, `>` quotes, bullet and numbered lists, `[links](https://…)`, `<t:…>` timestamps, `<@user>` / `<#channel>` mentions, `<:emoji:id>` custom emoji and `\*escaped\*` characters.
- Blocks: **Text Display** (markdown), **Section** (text + thumbnail accessory), **Media Gallery** (1–10 images or videos with alt text), **Link Buttons** (Action Row with up to 5 URL buttons, style 5), **File** (`attachment://name`, spoiler flag) and **Separator** (divider, small/large spacing). Reorder by dragging the ⠿ handle or with `↑` / `↓`, delete with `Remove`.
- `Add timestamp` switch in the Container panel: Components V2 has no `timestamp` field, so the builder appends a Text Display with Discord's timestamp markdown `<t:UNIX:style>` — `f`, `F`, `t`, `T`, `d`, `D` or `R` (relative, e.g. “in 2 hours”). The preview localizes the value, and loading a message restores the switch from that line.
- Everything is wrapped in a **Container** (`accent_color` from a HEX color — the same value as `embed.color`), or emitted as top-level components when the container switch is off.
- The preview renders a Container the way Discord does: it is the *message body*, not an embed, so it is **not capped at 432px** — the container stretches to the message width (≈590px on desktop, the classic embed card stays exactly 432px). Typography follows the client: 16px body text with 1.375 line height, `#` / `##` / `###` headings at 24 / 20 / 16px, `-#` subtext at 14px, link buttons styled as 32px-tall secondary buttons (14px label, 3px radius), 80×80 thumbnails and 8px rounded corners on the container, gallery and file blocks. On mobile the card is 100% wide.
- **Media Gallery** follows the client's layout by item count (reference width 600px, 4px gap, 8px outer / 4px inner corners): 1 item — natural size up to 350px tall and **not cropped**; 2 — two square 298×298 tiles; 3 — a 397×350 tile on the left plus two 198×173 tiles stacked on the right; 4 — a 2×2 grid of 298×173 tiles; 5–10 — a remainder row on top (1 wide 600×350 tile capped at 280px, or 2 tiles side by side) above a 3-column grid of square 197×197 tiles. In tiles the media fills the cell (`object-fit: cover`), exactly as Discord does; single items keep their full aspect ratio.
- `Convert Embeds → V2` turns the current legacy message into blocks: message text → the first Text Display, author → `-#`, title → `## [title](url)`, description + thumbnail → Section, fields → `**name**` text blocks, image → Media Gallery, footer/timestamp → `-#` line, embed color → container accent. The notice about "leftover" legacy data stays quiet right after conversion and comes back once the Embeds tab is edited again.
- `Convert V2 → Embeds` (in the Embeds manager) works the other way round and shows a warning dialog first: every Text Display / Section becomes a separate embed with `description` and the container accent color; link buttons become markdown `[Text](url)` links in the description; separators become a double newline; only the first gallery photo is kept (`image`) plus the first section thumbnail (`thumbnail`) — the rest is dropped because an embed can show one image and one thumbnail; File components, timestamps and `#` / `-#` differences are reported in the dialog, and `description` / embed count are capped at Discord limits (4096 characters, 10 embeds).
- Live counters: `Components: N / 40`, per-block character counters, `Images: N / 10`, `Buttons: N / 5` and a `N / 512` counter next to every button URL.
- Validation notices above the JSON explain what Discord would reject or silently change: more than 40 components, more than 10 top-level components, more than 4000 characters of text, a Section without a thumbnail (sent as a plain Text Display), a link button without a URL (not sent), a link button with a URL longer than 512 characters (not sent), more than 5 buttons in a row, a poll enabled in V2 mode, and text / embeds left over in the Embeds tab (they are not sent in V2).
- `Load Example` loads the example for the active mode.
- `Import JSON` recognises a V2 payload (flag `32768` or V2 component types) and restores Text Display, Section, Gallery, Separator and link-button rows; unsupported components (select menus, non-link buttons, files) are skipped and reported.

### Message text
- A `Content` field (up to 2000 characters) with a live counter — plain message text sent alongside the embeds or entirely on its own.

### Polls
- An `Include a poll` switch: question (up to 300 characters), 2–10 answers (up to 55 characters each) with an optional emoji, a 1–768 hour duration and an `Allow multiple answers` mode.
- Answer emoji accepts raw unicode (`😀`), a custom emoji as `<:name:id>` / `<a:name:id>`, or a bare snowflake ID — the payload always contains a proper `poll_media.emoji` object.
- Validation: an incomplete or invalid poll is **left out** of the payload, and a warning above the JSON explains why.

### Send to webhook
- A `Webhook URL` field with a `Send` button, and a `📎 Files` picker right under it — in the top bar, to the left of the mode switch.
- Without files the payload is posted as `application/json`; with files the request becomes `multipart/form-data` (`payload_json` + `files[0…n]`), and in V2 mode the URL automatically gets `?with_components=true`.
- Picked files feed the autocomplete of the `File` block, so `attachment://name` always matches the uploaded bytes. Filenames must match exactly — Discord answers `Invalid Form Body` otherwise.
- The status line under the bar explains the result: `Sent — HTTP 204`, `Discord returned 400: Invalid Form Body (code 50035)`, `Rate limited by Discord (429)`, URL validation hints and network errors. The button is disabled while the request is in flight.
- Only send to webhooks you own: the URL and its token live in the page, so don't ship a production webhook inside a public build.

### Mobile layout
- Below 900px the two columns collapse into one and a sticky `Editor` / `Preview` switch appears at the top, so the form and the preview are never squeezed side by side.
- Switching tabs keeps all drafts in memory; on desktop (≥ 900px) the classic two-column layout is untouched and the switch is hidden.

### Message link (editing a sent message)
- The `Message link` panel sits right under the webhook bar: paste `https://discord.com/channels/<guild>/<channel>/<message>` and the main button turns from `Send` into `Edit`.
- `Edit` sends `PATCH /webhooks/{id}/{token}/messages/{message_id}` instead of creating a message — with `?with_components=true` for Components V2 and `content: null` / `embeds: null` when the V2 flag is being set, as Discord requires.
- `Load` fetches the message with `GET /webhooks/{id}/{token}/messages/{message_id}` (a webhook can only read its own messages) and fills the editor: V2 messages come back as blocks, legacy ones as embeds / content / poll.
- Before replacing, a confirmation dialog warns that the current editor content (message text, embeds and Components V2 blocks) will be erased. `Cancel`, `Esc` or a click on the backdrop keeps everything as it was; the dialog is skipped when the editor is already empty.
- Loading always **replaces** what is currently in the editor instead of mixing with it, and switches the right panel to `Discord Preview` so the result is visible immediately. A legacy message resets content, embeds and poll first; a V2 message replaces every block.
- Auto-fill (the demo template on the first switch) only runs on an untouched V2 editor, so a loaded or imported message is never overwritten by it. After `Clear All` the template is not re-inserted.
- The webhook URL can be pasted in any common form — `/api/webhooks/…`, `/api/v10/webhooks/…`, with `?wait=true`, a trailing slash or the `/slack` suffix. It is normalized to `https://discord.com/api/webhooks/{id}/{token}` before use.
- The status line under the field explains what happens: edit target selected, message loaded, `404` “message not found for this webhook”, invalid link, rate limits.

### Preview
- A Discord-style message header: bot name, a `BOT` badge and the user's local time (`Today at 14:23`), refreshed every minute.
- Renders **all** embeds in order plus the poll card (question, answers with emoji, and a meta line such as “Single choice / Multi-select · 24h · 4 answers”).
- Videos that Discord can play (`mp4`, `webm`, `mov`, `m4v` — also with `?query` params) are rendered as a real `<video>` player in embed `image` fields and **Media Gallery** items, so they can be played right in the preview. Thumbnails stay images-only, exactly as in Discord.
- Message text, embed descriptions and field values are rendered with Discord markdown: bold, italic, underline, strikethrough, spoiler, inline code, links, lists, quotes, `-#` subtext, `<t:…>` timestamps, mentions and custom emoji. User / role / channel mentions are shown as Discord-style highlighted chips (`@user`, `@role`, `#channel`) with the raw ID in a tooltip.
- A summary above the preview: `— 2 embeds · poll`.
- Light and dark themes (`Light Mode` / `Dark Mode`).

### JSON
- A ready-to-post webhook payload `{ content, embeds, poll }`, pretty-printed with 2 spaces.
- Nothing empty gets into the JSON: blank fields are dropped, an empty embed is not created, and `content` / `poll` are omitted when unset.
- A `Copy JSON` button. Colors are converted from HEX to an integer, as the Discord API expects.

### Import
- The `Import JSON` tab accepts pasted JSON, a picked `.json` file, or a file dropped onto the drop zone (1 MB limit).
- Handles a full payload (`{content, embeds, poll}`), an array of embeds, a single embed object, and an array of payloads/messages (the first element is used).
- Import is forgiving: strings are trimmed to Discord limits, colors are parsed from int/HEX/string, and timestamps are normalized to ISO-8601.
- `Format` (pretty-print the JSON) and `Clear` (empty the input) buttons.

### Guide
- A document-with-pencil icon button in the top bar opens a **cheat sheet** in a floating pop-up that works in both `Embeds (legacy)` and `Components V2` modes.
- On the first visit in a browser session the whole page is dimmed and the guide button is highlighted with a static (non-animated) outline ring so new users notice it and can click it through the dimming. Clicking the button opens the guide and removes the dimming; clicking the dimmed area or pressing `Esc` dismisses it. The `sessionStorage` flag is written as soon as the dimming appears, so refreshing the page does not show it again (a new tab/session shows it once).
- The pop-up has no backdrop and does not block the editor or the preview: it can be dragged by its header, closed with `✕` or `Esc`, and toggled from the top bar. Content is localized (RU / EN) and follows the language switch live.
- The cheat sheet covers: quick start (mode switch, webhook send/edit, file picker, message link, JSON tab, import), every Embeds V1 field with Discord limits, all Components V2 blocks and both V1 ⇄ V2 converters, a Discord markdown syntax table (`#` headings, `-#` subtext, bold/italic/underline/strikethrough/spoiler, code, quotes, lists, links, mentions, custom emoji, timestamps, escaping) and practical notes.

### Misc
- `Load Example` — loads the demo message for the active mode. The embed demo shows everything V1 can do: message text with markdown and user/channel mentions, two embeds (author with icon + link, linked title, markdown description, seven fields — six inline and one full-width, including a mentions field — thumbnail, image, footer with icon, colour, live timestamp) and a multi-select poll with four answers, durations and emoji. The V2 demo showcases the whole markdown set and every component. Like the other replace actions it asks for confirmation first when the editor already has content; `Cancel` / `Esc` / backdrop click keeps your draft.
- `Clear All` — a red danger button that first asks “Clear everything?” (Cancel / Esc / backdrop click keeps the data), then resets to one empty embed, empty message text, no poll and a fresh V2 editor. When the editor is already empty it clears without asking.
- `Expand All` / `Collapse All` and smoothly animated collapsible sections.
- Toast notifications for limit violations and successful actions.

### Languages (ENG / RU)

- The whole interface is bilingual: every label, hint, placeholder, toast, status line, validation notice and confirmation dialog has a Russian and an English version.
- The `ENG / RU` switch sits right next to `made by haff` in the header; the active language is highlighted. The choice is stored in `localStorage` under `language`, and `DEFAULT_LANGUAGE` at the top of the script sets the first-visit language (`en`).
- The demo message is bilingual too: `Load Example` (and the very first render) loads `CONFIG.exampleRu` / `CONFIG.exampleV2Ru` for Russian and `CONFIG.example` / `CONFIG.exampleV2` for English.
- Switching the language re-renders the interface but never touches what you typed: message text, embeds and Components V2 blocks stay exactly as they are. The demo message is the only exception: its content is fingerprinted when it loads (`state.demoSignatures`, timestamps ignored), so while the editor still holds that demo, switching the language — or returning to the other mode's tab — re-loads the demo in the new language. The two tabs are tracked separately, so the Embeds demo and the Components V2 demo each stay in the current language.
- Dates, times and relative timestamps follow the selected language (`Today at 14:23` / `Сегодня в 14:23`), and Russian plurals use their own rules (`1 эмбед`, `2 эмбеда`, `5 эмбедов`).
- Strings live in the `I18N` object at the top of the script (`I18N.ru` / `I18N.en`, flat dot-separated keys); static markup carries `data-i18n`, `data-i18n-placeholder`, `data-i18n-title` and `data-i18n-aria-label` attributes. `t(key, params)` translates a key and `tp(key, count)` picks a plural form (`'{n} эмбед|{n} эмбеда|{n} эмбедов'`).

---

## Interface

The form is on the left, the output is on the right.

| Left panel | What it does |
| --- | --- |
| `Language switch` | `ENG` / `RU` next to `made by haff` — switches the whole interface |
| `Embeds` | Embed chips, add/duplicate/remove, counter |
| `Mode switch` | `Embeds (legacy)` / `Components V2` — the form below follows the selection |
| `Webhook bar` | URL + `Send`, `📎 Files` under it (left of the mode switch) |
| `Message link` | Link to a sent message + `Load`; the `Send` button becomes `Edit` |
| `Mobile switch` | `Editor` / `Preview` tabs, shown only below 900px |
| `Message Text` | Plain message text (`content`) |
| `Author` | Author name, icon and URL |
| `Body` | Title, title URL, description |
| `Fields` | Up to 25 fields: name, value, `Inline`, `Remove` |
| `Images` | `image` and `thumbnail` |
| `Footer` | Footer text and icon |
| `Additional Options` | Color (HEX + 16 presets) and `Use current timestamp` |
| `Poll` | Question, answers, duration, multi-select |
| `Container` (V2) | Container switch and accent color |
| `Blocks` (V2) | Text Display / Section / Gallery / Link Buttons / Separator, drag & drop, counters, `+` buttons, `Convert Embeds → V2` |

| Right panel | What it does |
| --- | --- |
| `Discord Preview` | Rendered Discord message + summary |
| `JSON` | Webhook payload, warnings, `Copy JSON` |
| `Import JSON` | Import from text/file, `Import JSON` / `Format` / `Clear` |

---

## Discord limits

| Field | Limit |
| --- | --- |
| `content` | 2000 characters |
| Embeds per message | 10 |
| `title` / `author.name` | 256 characters |
| `description` | 4096 characters |
| Fields per embed | 25 |
| `field.name` | 256 characters |
| `field.value` | 1024 characters |
| `footer.text` | 2048 characters |
| Poll question | 300 characters |
| Poll answer | 55 characters |
| Poll answers | 2–10 |
| Poll duration | 1–768 hours |
| `poll.layout_type` | always `1` (DEFAULT) |
| V2 components per message | 40 (including nested) |
| V2 top-level components | 10 |
| V2 text across all Text Displays | 4000 characters |
| V2 Media Gallery items | 1–10 |
| V2 Section | 1–3 Text Displays + 1 accessory (Thumbnail / Button) |
| V2 buttons per Action Row | 5 |
| V2 `button.label` | 80 characters |
| V2 `button.url` | 512 characters |
| Attachments per message | 10 (`files[0…9]`) |
| V2 message flag | `32768` (`1 << 15`), cannot be removed later |

---

## Payload formats

### Full payload (multiple embeds + a poll)

```json
{
  "content": "Cast your vote 👇",
  "embeds": [
    {
      "title": "Release 2.0",
      "description": "What's new in this release",
      "color": 5793266,
      "fields": [
        { "name": "Status", "value": "Stable", "inline": true }
      ],
      "footer": { "text": "Discord Embed Generator" },
      "timestamp": "2026-11-28T11:23:00.000Z"
    }
  ],
  "poll": {
    "question": { "text": "What should we build next?" },
    "answers": [
      { "poll_media": { "text": "New fields", "emoji": { "name": "🔥" } } },
      { "poll_media": { "text": "Dark theme", "emoji": { "id": "123456789012345678", "name": "emoji" } } }
    ],
    "duration": 24,
    "allow_multiselect": false,
    "layout_type": 1
  }
}
```

### Single embed (also importable)

```json
{
  "title": "My embed",
  "description": "Pasted JSON appears in the generator",
  "color": "#5865f2"
}
```

### Components V2 payload (container + blocks)

```json
{
  "flags": 32768,
  "components": [
    {
      "type": 17,
      "accent_color": 5793266,
      "components": [
        { "type": 10, "content": "## Release 2.0\nEverything in this message is a component." },
        {
          "type": 9,
          "components": [{ "type": 10, "content": "Status: **stable**" }],
          "accessory": { "type": 11, "media": { "url": "https://example.com/icon.png" } }
        },
        { "type": 14, "divider": true, "spacing": 2 },
        {
          "type": 12,
          "items": [
            { "media": { "url": "https://example.com/1.png" }, "description": "Screenshot" }
          ]
        },
        {
          "type": 1,
          "components": [
            { "type": 2, "style": 5, "label": "Docs", "url": "https://discord.com/developers/docs/components/reference" }
          ]
        }
      ]
    }
  ]
}
```

Type numbers used here: `17` Container, `10` Text Display, `9` Section, `11` Thumbnail, `14` Separator, `12` Media Gallery, `1` Action Row, `2` Button (style `5` = link).

### File components and multipart upload

A `File` component (type 13) contains no image URL — it points to a file uploaded **with the same request**:

```json
{
  "flags": 32768,
  "components": [
    { "type": 13, "file": { "url": "attachment://report.pdf" }, "spoiler": false }
  ]
}
```

The bytes travel in a separate `files[n]` part, so the request becomes `multipart/form-data` instead of plain JSON:

```bash
curl -X POST "https://discord.com/api/webhooks/<ID>/<TOKEN>?with_components=true" \
  -F 'payload_json={"flags":32768,"components":[{"type":13,"file":{"url":"attachment://report.pdf"}}]};type=application/json' \
  -F 'files[0]=@report.pdf;type=application/pdf'
```

Rules of the mechanism:

- `files[n]` indices start at `0`; the part's filename must match the `attachment://<name>` reference.
- One uploaded file can be referenced several times (File component, Media Gallery item, Thumbnail).
- Without `with_components=true` the upload still works, but the file is rendered as a plain attachment below the message.
- The builder can do the upload itself: pick the file in the top bar, add a `File` block with the same filename and press `Send` — the page posts `multipart/form-data` with `files[n]`. A bot/script is only needed when the webhook token must stay server-side.

### Array of embeds

```json
[
  { "title": "First", "description": "1" },
  { "title": "Second", "description": "2" }
]
```

---

## Sending to Discord

The in-app `Send` button in the top bar performs the same request: it posts JSON when no file is selected, and `multipart/form-data` (`payload_json` + `files[0…n]`) when files are attached, adding `?with_components=true` for Components V2. When a message link is filled in, the same button becomes `Edit` and sends `PATCH /webhooks/{id}/{token}/messages/{message_id}` instead.

```bash
curl -X POST "https://discord.com/api/webhooks/<WEBHOOK_ID>/<WEBHOOK_TOKEN>" \
  -H "Content-Type: application/json" \
  -d @payload.json
```

`204 No Content` means the message was sent. A `400` usually means a limit was exceeded or the fields are incompatible; the response body contains `message` and `code`.

For Components V2 the webhook must be called with `?with_components=true`, otherwise Discord ignores the `components` field:

```bash
curl -X POST "https://discord.com/api/webhooks/<WEBHOOK_ID>/<WEBHOOK_TOKEN>?with_components=true" \
  -H "Content-Type: application/json" \
  -d @payload-v2.json
```

---

## Notes and limitations

- The app is fully client-side: nothing is uploaded anywhere, and the network is only used to load preview images and videos.
- State is not persisted across reloads (only the theme is written to `localStorage`); the page always starts with the demo example.
- `Copy JSON` relies on `navigator.clipboard` — copying may not work in very old browsers.
- The preview is close to Discord, but not pixel-perfect: real fonts, sizes and line breaks can differ.
- Polls and embeds can be sent in the same payload: Create Message requires “at least one of `content`, `embeds`, `sticker_ids`, `components`, `files[n]`, `poll`, or `shared_client_theme`” and documents no restriction on combining them.
- The default theme is dark; the toggle only affects the current page.
- Components V2 is not "embeds 2.0": it replaces the whole message body, so `content`, `embeds`, `poll` and stickers cannot be combined with the `32768` flag. Classic embeds keep working and are not deprecated.
- V2 has no `author`, `footer` or `timestamp` fields — use markdown (`## Heading`, `-# subtext`) and the container's `accent_color` instead. Total text is capped at 4000 characters, not 6000.
- A `Section` requires an accessory (Thumbnail or Button). The builder sends a Section without a thumbnail as a plain Text Display and warns above the JSON.
- Only **link** buttons (style 5) are built. They need a `url` (max 512 characters — longer URLs are highlighted in red, counted, and the button is not sent) and must not have a `custom_id`, so they open a page instead of waiting for an interaction — perfect for webhooks, which have no application behind them to answer `custom_id` clicks. Non-link styles and select menus are import-only.
- `File` components (type 13) reference uploaded attachments (`attachment://name`). Pick the file in the top bar so the browser sends it as `files[n]`; without a matching upload Discord rejects the message. See "File components and multipart upload" above.
- Sending from the page uses `fetch`, so the webhook URL and token are visible to anyone who opens the page. Use it for your own testing; production flows should keep the token server-side.
- Editing only works for messages sent by the same webhook — otherwise Discord answers `404`. Loading a message needs the webhook token too, so the URL field must be filled in before pressing `Load`.
- The message age does not matter: Discord has no time limit for `GET`/`PATCH` on webhook messages. What matters is that the message was created by that exact webhook (a deleted and re-created webhook has a new token and can no longer read the old messages), and that the message is in the webhook's channel. Messages sent by bots, apps or other webhooks can only be restored by their own app (right-click → Apps → restore).
- On mobile the layout switches to a single column with `Editor` / `Preview` tabs; the desktop two-column view is unchanged.
- The `32768` flag is permanent: once a message is sent with it, it cannot be edited back into an embed.

---

## Tech and structure

- Vanilla HTML/CSS/JS — no frameworks, no build step, no npm dependencies. The files are loaded as-is with classic `<script>` tags (no ES modules), so `index.html` works from `file://` as well as from a static server.
- `index.html` is **markup only**: the form, the preview panel and the modals, plus the `<link>` / `<script>` includes. Every label is a `data-i18n` key filled at runtime.
- `css/styles.css` holds the whole UI: theme variables, layout, forms, the Discord preview for Embeds V1 and the Components V2 container.
- `js/i18n.js` — the RU/EN dictionaries (`I18N`) and `DEFAULT_LANGUAGE`; `js/config.js` — `CONFIG` (Discord limits, default palette, example templates for both modes); `js/state.js` — `state`, the cached `elements` map and `inputFields`.
- `js/lang.js` declares the single `App` object and holds the localisation runtime (`lang()`, `locale()`, `dict()`, `fill()`, `t()`, `tp()`, `pluralForm()`, `savedLanguage()`, `exampleData()`, `exampleV2Data()`, `applyLanguage()`, …).
- The rest of `App` is grouped by feature and appended with `Object.assign(App, { … })`, so every method is still called as `App.method()` / `this.method()` — only the files got smaller:
  - `js/app.js` — `init()`, theme, event wiring, collapsibles, tabs, colour palette;
  - `js/preview.js` — JSON panel and the Embeds V1 preview (`updatePreview()`, `buildEmbedHtml()`, `buildPollHtml()`, colour helpers);
  - `js/editor.js` — the V1 draft model: `collectPayload()`, `draftToEmbed()`, `loadEmbedIntoForm()`, `renderEmbedChips()`, fields and `collectPoll()`;
  - `js/io.js` — counters, `loadExample()`, JSON import (`parseImportData()`, `applyImportedData()`), toasts;
  - `js/v2-editor.js` — mode switch and the Components V2 block editor (`setMode()`, `renderV2Blocks()`, `v2BlockHtml()`, `syncV2BlocksFromDom()`);
  - `js/v2-payload.js` — `buildV2Components()`, `v2BlockToComponent()`, `v2Stats()`;
  - `js/v2-preview.js` — `updateV2Preview()`, `buildComponentHtml()`, `buildV2GalleryHtml()`, `buildV2ButtonHtml()` and the JSON notices (`updateV2JsonNotice()`);
  - `js/markdown.js` — `renderDiscordMarkdown()`, `renderInlineMarkdown()`, `renderTextWithLineBreaks()`;
  - `js/v2-import.js` — `parseV2Payload()`, drag & drop helpers, `convertEmbedsToV2()` and the reverse `convertV2ToEmbeds()` / `buildEmbedsFromV2()`;
  - `js/guide.js` — the localized cheat sheet (`GUIDE_CONTENT`) and the floating pop-up (`setupGuide()`, `renderGuide()`, `toggleGuide()`, drag handling);
  - `js/webhook.js` — `setupWebhookSender()`, `sendToWebhook()`, message link handling, the confirm modal and `App.init()` on `DOMContentLoaded`.
- Load order matters (all files share one global scope) and is fixed in `index.html`: `i18n → config → state → lang → app → preview → editor → io → v2-editor → v2-payload → v2-preview → markdown → v2-import → guide → webhook`.

```
discord-embed-generator/
├── index.html            # markup + <link>/<script> includes
├── css/
│   └── styles.css        # themes, layout, forms, Discord preview
├── js/
│   ├── i18n.js           # RU / EN dictionaries
│   ├── config.js         # limits, palette, example templates
│   ├── state.js          # state + cached DOM elements
│   ├── lang.js           # App: localisation runtime
│   ├── app.js            # App: init, theme, events, tabs, palette
│   ├── preview.js        # App: JSON + Embeds V1 preview
│   ├── editor.js         # App: drafts, fields, poll
│   ├── io.js             # App: counters, example, JSON import
│   ├── v2-editor.js      # Components V2: block editor
│   ├── v2-payload.js     # Components V2: payload builder
│   ├── v2-preview.js     # Components V2: preview + JSON notices
│   ├── markdown.js       # Discord markdown renderer
│   ├── v2-import.js      # Components V2: import + V1 → V2 converter
│   ├── guide.js          # floating cheat sheet (RU / EN)
│   └── webhook.js        # webhook, message link, modals, bootstrap
├── assets/
│   └── favicon.svg
└── README.md
```

---

The generated JSON follows [Discord API: Message Resource](https://discord.com/developers/docs/resources/message) and [Poll Object](https://discord.com/developers/docs/resources/poll).
