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
- Room state is persisted to Durable Object storage (throttled, at most every
  5 s plus on transitions). If a room goes idle it reopens as a fresh lobby;
  live sessions are not kept alive without connected players.

## One-time setup

Needs a free Cloudflare account. No local `npm install` is required.

```powershell
cd C:\Users\c6140\Downloads\Agents\snowgame
npx wrangler login
```

Or set `CLOUDFLARE_API_TOKEN` in the environment instead of logging in.

## Deploy

```powershell
npx wrangler deploy
```

`npx` fetches wrangler on demand, so this works straight from a fresh clone
without `npm install`. Wrangler bundles `worker/src/index.js` together with
`../../js/room.js`, `../../js/rules.js` and `../../js/hubnet.js`. First deploy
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
storage. Then delete `wrangler.toml`, `worker/`, `.assetsignore` and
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

---

Done by CorbinPlayz — github.com/ViktorDas1/SnowGame

<!-- Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame) -->
