# Margin

Notes that keep their history. Write in the browser, every save is stored in Cloudflare D1, and any note can be shared with one link.

Live: https://margin.saiff.cyou

## What it does

- A note list on the left, an editor on the right. Typing saves itself after a short pause.
- **History**: each time the body changes, the previous version is written to a `revisions` row, so a note can be rolled back to an earlier copy.
- **Share**: every note has a short code, and `/s/<code>` opens a read-only page for anyone with the link.
- Notes are tied to a device key kept in `localStorage`, so there are no accounts and no email to hand over.
- English and Arabic (full RTL), dark and light.

## Data

Two real tables in Cloudflare D1, created on first request:

```
notes(id, owner, share_code UNIQUE, title, body, created_at, updated_at)
revisions(id, note_id, body, created_at)
```

`notes` is the current document per device key; `revisions` is the history behind it. The share page reads `notes` by `share_code` and never exposes the owner key.

API (all edge routes):

| Route | Purpose |
| --- | --- |
| `GET /api/notes` | list notes for the `x-owner` key |
| `POST /api/notes` | create a note, returns its share code |
| `GET /api/notes/:id` | one note plus its last 20 revisions |
| `PATCH /api/notes/:id` | save title/body, writes a revision when the body changed |
| `DELETE /api/notes/:id` | remove the note and its revisions |
| `GET /api/share/:code` | public read of a shared note |

## Design plan

- **Type**: Fraunces (variable, soft serif) for note titles and the wordmark, IBM Plex Sans for the interface, IBM Plex Sans Arabic for Arabic. The contrast between a soft serif title and a plain UI is the whole point: the note is the object, the chrome stays quiet.
- **Palette**: canvas `#14161B`, surface `#1B1E25`, raised `#22262F`, ink `#EDEFF4`, muted `#8B94A6`, line `#2A2F39`, accent lime `#C6F24E`. Light theme: `#F5F4EF` / `#FFFFFF` / `#14161B` / `#4F7A00`.
- **Order**: wordmark, then the list rail, then the note itself with save state, history and share on one line.
- **The moment**: the lime accent used in exactly three places, the new-note button, the share button and the selection colour, so the eye learns it means "this does something to the note".

No animation library here on purpose: a writing surface should not move under your hands. Transitions are 160ms and respect `prefers-reduced-motion`.

## Stack

Next.js (App Router) + React + TypeScript, built for Cloudflare Pages with `@cloudflare/next-on-pages`, Cloudflare D1 for storage, Tailwind CSS v4. No paid services.

## Run it locally

```bash
npm install
npm run dev
```

For the D1 binding locally, create a database and put its id in `wrangler.toml`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "margin"
database_id = "<your-id>"
```

Build and deploy:

```bash
npm run pages:build
npx wrangler pages deploy .vercel/output/static --project-name=margin
```

## Contributing

Pull requests only; `main` is protected. See `CONTRIBUTING.md`.

## License

MIT, copyright Saif Fikry. See `LICENSE`.
