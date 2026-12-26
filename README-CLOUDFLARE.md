# Snow Shovel on Cloudflare

The game stays a static site (`index.html`, `js/`, `audio/`), plus one small
Cloudflare Worker that hosts the live multiplayer rooms.

## What the Worker does

- Serves the static files through the `ASSETS` binding.
- `GET /ws?room=CODE` upgrades to a WebSocket and forwards it to one Durable
  Object (`RoomDO`) per sanitized room code. Each room runs the shared engine
  in `js/room.js` (the same file solo play uses in the browser): authoritative
  snow grid, flag finds, scores, phases, and hourly sessions.
- `GET /hub-ws` upgrades to a WebSocket and forwards it to the lone `HubDO`
  Durable Object for Free Play's shared village. `HubCluster` (`js/hubnet.js`)
  fills a room of 20 players and opens overflow rooms automatically; presence
  is in-memory only (no round timer, no host), so an idle hub costs nothing.
- `GET /api/health` returns `{ "ok": true, "rooms": "durable-object", "hub": "durable-object" }`.
- `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/logout` and
  `GET /api/me` add optional in-game "continue with Google" sign-in. Users and
  sessions live in the D1 binding `DB` (`users` + `sessions` tables, created
  automatically on the first auth request). See Google sign-in below.
- Room state is persisted to Durable Object storage (throttled, at most every
  5 s plus on transitions). If a room goes idle it reopens as a fresh lobby;
  live sessions are not kept alive without connected players.

## One-time setup

Needs a free Cloudflare account. No local `npm install` is required.

```powershell
cd C:\Users\Username\Downloads\Agents\snowgame
npx wrangler login
```

Or set `CLOUDFLARE_API_TOKEN` in the environment instead of logging in.

## Deploy

```powershell
npx wrangler deploy
```

`npx` fetches wrangler on demand, so this works straight from a fresh clone
without `npm install`. Wrangler bundles `worker/src/index.js` together with
`../../js/room.js`, `../../js/rules.js`, `../../js/tech.js` and `../../js/hubnet.js`. First deploy
creates the `RoomDO` (`v1`) and `HubDO` (`v2`) Durable Object classes
(SQLite-backed).

Wrangler prints the URL when it finishes, usually:

```
https://snowgame.<your-subdomain>.workers.dev
```

Open that URL to play. The site root `/` is the `MAIN` room
(`/ws?room=MAIN`); share `/index.html?room=CODE` (or your game's normal room
link) to put friends in a separate room. Room codes are uppercased and trimmed
to `A-Z0-9-`, max 8 characters, default `MAIN`. Any room code works; a room
is created on first connection and empties itself when the last player leaves.

## Google sign-in (optional)

<!-- Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame) -->
The lobby and settings can show a **continue with Google** button. It stays
hidden until all three pieces are in place:

1. **D1 database** — `wrangler.toml` binds `snowgame-auth` as `DB`
   (`database_id` is already filled in for this project; create your own with
   `npx wrangler d1 create snowgame-auth` if you deploy under a different
   Cloudflare account and paste the new id). The `users` and `sessions` tables
   are created on the first auth request.
2. **Google Cloud OAuth client** — in Google Cloud Console create an OAuth
   consent screen (External, scopes `openid`, `email`, `profile`) and a
   **Web application** OAuth client with:
   - Authorized JavaScript origin: `https://snowgame.snowgame.workers.dev`
   - Authorized redirect URI: `https://snowgame.snowgame.workers.dev/auth/google/callback`
   - Local dev redirect URI: `http://localhost:8787/auth/google/callback`
3. **Worker secrets** — store the client id and secret as Cloudflare secrets,
   never in the repo:

   ```powershell
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```

   For local `npx wrangler dev`, put the same two values in a `.dev.vars`
   file next to `wrangler.toml` (already git-ignored and asset-ignored).

Without `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and the `DB` binding,
`/api/me` returns `{ "user": null, "configured": false }`, the button stays
hidden, and every game feature keeps working as before. Sessions use an
HttpOnly, SameSite=Lax cookie (`sg_session`, 30 days) and only the SHA-256
hash of the session token is stored in D1.

Non-`main` branches deployed with `npx wrangler preview` (Workers Previews,
used by Workers Builds for this repo) bind `DB` to the separate
`snowgame-auth-preview` database via `[[previews.d1_databases]]` in
`wrangler.toml`, so preview sign-ins never touch production accounts.

## Custom domain (optional)

In the Cloudflare dashboard: **Workers & Pages → snowgame → Settings →
Domains & Routes → Add → Custom Domain**, or add to `wrangler.toml`:

```toml
routes = [
  { pattern = "snow.example.com", custom_domain = true }
]
```

then `npx wrangler deploy` again.

## Free-plan notes

- Workers Free: 100,000 requests/day. Static asset requests and WebSocket
  upgrade requests count, but not each WebSocket message.
- Durable Objects on the free plan use SQLite-backed storage (hence
  `new_sqlite_classes` in `wrangler.toml`) and include a daily allowance of
  requests and GB-seconds. One room = one Durable Object; rooms that sit
  empty stop ticking and cost nothing.
- The 100 ms room tick runs inside the Durable Object while players are
  connected; the free plan comfortably handles small friend groups.

## Local testing

```powershell
npx wrangler dev
```

Game served at http://localhost:8787 (health check at
http://localhost:8787/api/health). Local Durable Object state is kept in
`.wrangler/state`; delete that folder to start clean.

## Tests (no Cloudflare needed)

```powershell
npm test
# or: node --test "test/*.test.mjs"
```

## Revert / delete

Remove the deployment:

```powershell
npx wrangler delete
```

That deletes the Worker, the `snowgame` Durable Object namespace and its
storage. If you set up Google sign-in, also delete the `snowgame-auth` D1
database (and the Google OAuth client) so no accounts or sessions are left
behind. Then delete `wrangler.toml`, `worker/`, `.assetsignore` and
`package.json` if you want the repo to be purely static again.

## GitHub Pages

On GitHub Pages there is no Worker and no `/ws` endpoint, so `js/net.js`
falls back to the solo local room automatically. The Free Play hub behaves the
same way: without `/hub-ws`, `resolveHubUrl()` returns `''`, `HubNet` goes
`local`, and the village stays local-first solo (crates, quests, travel,
restoration and Frost cosmetics all still work). Online Standard rooms and the
shared village only exist on the Cloudflare URL (or a local `wrangler dev`
server). From a static host, `?hubserver=wss://<your-worker>/hub-ws` points the
hub at a deployed Worker if you want shared presence without moving the site.

<!-- Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame) -->
<!-- Snow Shovel — Done by ViktorDas1 (github.com/ViktorDas1/SnowGame) -->

## Accounts, market and saves

The same D1 database (`DB`) also holds the word-pack market and cloud saves. The tables (`packs`, `pack_adds`, `pack_reports`, `progress`) are created on the first request, so there is nothing to migrate.

Optional: set `ADMIN_EMAILS` (comma-separated Google emails) to let those people delete any pack, or hide one with a single report:

```
npx wrangler secret put ADMIN_EMAILS
```
