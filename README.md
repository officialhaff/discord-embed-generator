# Discord Embed Generator

A web-based builder for Discord webhook messages: assemble embeds and polls in a visual form, see how the message will look in Discord, and get a ready-to-send JSON payload for your webhook URL.

The whole app is a **single `index.html` file** (HTML + CSS + JS, no build step, no dependencies, works offline).

```
Open index.html in a browser → fill in the form on the left → copy the JSON on the right
```

---

## Features

### Embeds
- **Up to 10 embeds per message** — an embed manager with chips (`Embed N: <title>`), `+ Add Embed` / `Duplicate` / `Remove` buttons and an `Embeds: N / 10` counter.
- Every embed is kept as its own draft: switching chips never loses what you typed, and the form on the left always edits the selected embed.
- `Add` and `Duplicate` are disabled at the 10-embed limit; `Remove` is disabled when only one embed is left.
- **Full Embed Object support:** author (name, icon, URL), title and title URL, description, up to 25 fields (name/value/inline), image, thumbnail, footer (text, icon), color and timestamp.

### Message text
- A `Content` field (up to 2000 characters) with a live counter — plain message text sent alongside the embeds or entirely on its own.

### Polls
- An `Include a poll` switch: question (up to 300 characters), 2–10 answers (up to 55 characters each) with an optional emoji, a 1–768 hour duration and an `Allow multiple answers` mode.
- Answer emoji accepts raw unicode (`😀`), a custom emoji as `<:name:id>` / `<a:name:id>`, or a bare snowflake ID — the payload always contains a proper `poll_media.emoji` object.
- Validation: an incomplete or invalid poll is **left out** of the payload, and a warning above the JSON explains why.

### Preview
- A Discord-style message header: bot name, a `BOT` badge and the user's local time (`Today at 14:23`), refreshed every minute.
- Renders **all** embeds in order plus the poll card (question, answers with emoji, and a meta line such as “Single choice / Multi-select · 24h · 4 answers”).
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

### Misc
- `Load Example` — a demo embed with text, fields, images and a footer.
- `Clear All` — resets to one empty embed with the poll turned off.
- `Expand All` / `Collapse All` and smoothly animated collapsible sections.
- Toast notifications for limit violations and successful actions.

---

## Interface

The form is on the left, the output is on the right.

| Left panel | What it does |
| --- | --- |
| `Embeds` | Embed chips, add/duplicate/remove, counter |
| `Message Text` | Plain message text (`content`) |
| `Author` | Author name, icon and URL |
| `Body` | Title, title URL, description |
| `Fields` | Up to 25 fields: name, value, `Inline`, `Remove` |
| `Images` | `image` and `thumbnail` |
| `Footer` | Footer text and icon |
| `Additional Options` | Color (HEX + 16 presets) and `Use current timestamp` |
| `Poll` | Question, answers, duration, multi-select |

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

### Array of embeds

```json
[
  { "title": "First", "description": "1" },
  { "title": "Second", "description": "2" }
]
```

---

## Sending to Discord

```bash
curl -X POST "https://discord.com/api/webhooks/<WEBHOOK_ID>/<WEBHOOK_TOKEN>" \
  -H "Content-Type: application/json" \
  -d @payload.json
```

`204 No Content` means the message was sent. A `400` usually means a limit was exceeded or the fields are incompatible; the response body contains `message` and `code`.

---

## Notes and limitations

- The app is fully client-side: nothing is uploaded anywhere, and the network is only used to load preview images.
- State is not persisted across reloads (only the theme is written to `localStorage`); the page always starts with the demo example.
- `Copy JSON` relies on `navigator.clipboard` — copying may not work in very old browsers.
- The preview is close to Discord, but not pixel-perfect: real fonts, sizes and line breaks can differ.
- Polls and embeds can be sent in the same payload: Create Message requires “at least one of `content`, `embeds`, `sticker_ids`, `components`, `files[n]`, `poll`, or `shared_client_theme`” and documents no restriction on combining them.
- The default theme is dark; the toggle only affects the current page.

---

## Tech and structure

- Vanilla HTML/CSS/JS — no frameworks, no build step, no npm dependencies.
- All logic lives in the `App` object inside `index.html`: the limits config (`CONFIG`), the app state (`state`: the `embeds` draft array plus the `activeEmbed` index) and a cached DOM map (`elements`).
- Key methods: `collectPayload()`, `draftToEmbed()`, `loadEmbedIntoForm()`, `renderEmbedChips()`, `collectPoll()`, `parsePollEmoji()`, `updatePreview()`, `buildEmbedHtml()`, `buildPollHtml()`, `parseImportData()`, `applyImportedData()`.

```
discord-embed-generator/
└── index.html   # the entire app
```

---

The generated JSON follows [Discord API: Message Resource](https://discord.com/developers/docs/resources/message) and [Poll Object](https://discord.com/developers/docs/resources/poll).
