# Snow Shovel — room protocol & engine contract

Everything travels as JSON text over a WebSocket at `/ws?room=CODE` (default room `MAIN`).
The same `Room` engine (`js/room.js`) runs in two places:

- inside the Cloudflare Durable Object (`worker/src/index.js`) for online rooms;
- inside the browser (`js/net.js` `LocalTransport`) for offline solo rooms.

The client (`js/net.js`) only ever talks to an abstract transport with
`send(obj)` and an `onmessage(obj)` callback, so solo and online play behave identically.

All game rules and constants come from `js/rules.js` (shared by client, room, worker, tests).

## Player record (server side)

`{ id, name, color, skin, score, eff, shovel, streak, lastFindAt, finds, golden, bestStreak, joins, x, y, down, connected }`

- `score` is the session's total earned points (leaderboard value). It resets every hour.
- `finds` is how many flags this player found in the current hour; `golden` is how many of
  those were bonus (golden) flags; `bestStreak` is the player's highest streak reached this
  hour. All three reset when a new hour starts and persist in snapshots.
- Upgrades / spending are client-side; the client reports `eff` and `shovel` levels with `upgrade`.
- `color` is one of `PLAYER_COLORS` (server assigns if missing/invalid).

## Client → server messages

| type | fields | notes |
|---|---|---|
| `hello` | `name`, `color`, `skin` | must be first message after connect. Server creates the player and replies `welcome`. |
| `stroke` | `x0,y0,x1,y1,r,hold,kind` | capsule sweep by this player. `kind`: `'dig'` / `'sweep'` / `'plow'`. Server clamps coords to world, `r` to 8..180, `hold` to 0..60. |
| `move` | `x,y,down,skin` | shovel world position (sent ~10 Hz). Batched into `moves` broadcasts. `skin` may change freely. |
| `upgrade` | `eff,shovel` | reported upgrade levels; `eff` clamped 0..10, `shovel` 0..50. |
| `bonus` | `amount,reason` | local bonus (crate / cheat). `amount` integer clamped 0..500; adds to `score` (not broadcast individually; shows up in `clock`). |
| `start` | — | only the host, only in `lobby` or `results`. Starts a fresh hour immediately. |
| `end` | — | only the host, only while `running`. Ends the hour early; otherwise ignored. Same transition as reaching `endsAt`. |
| `ping` | `ts` | replied directly with `pong`. |

Invalid / malformed messages are ignored silently.

## Server → client messages

| type | fields | when |
|---|---|---|
| `welcome` | `you` (player object incl. `id`, `score`), `youId`, `code`, `hostId`, `status`, `now`, `sessionId`, `startedAt`, `endsAt`, `resultsUntil`, `phase` (object or null), `players` (public list), `flags`, `grant` | reply to `hello`. `grant` = catch-up points added to `score` on this join (0 usually). |
| `roster` | `players`, `hostId`, `count` | on any join / leave / host change. |
| `session` | `status`, `sessionId`, `startedAt`, `endsAt`, `resultsUntil`, `phase`, `flags`, `now`, `hostId`, `players` (full public list) | on start, transitions to results, and auto-rollover. Clients reset per-hour state when `sessionId` changes. |
| `phase` | `phase` (object from `phaseForElapsed`), `now` | when the in-place phase changes during a running session. |
| `clock` | `now`, `status`, `elapsed`, `remaining`, `phase`, `players` (public list with `score`, `streak`, `finds`, `golden`, `bestStreak`), `flagsActive` | every 1 s while a session is running (and once on lobby/results transitions). |
| `flags` | `flags` | full flag list replacement (roster count change / phase tweak). |
| `flagDown` | `id`, `by`, `name`, `points`, `value`, `bonus`, `x`, `y`, `streak`, `trailing`, `next` (new flag object) | a flag was uncovered. Remove `id`; after ~1.2 s add `next`. If `by === youId`, client adds `points` to its spendable balance. |
| `flagSpawn` | `flag` | extra flag appearing (reconcile). |
| `stroke` | `from`, `x0,y0,x1,y1,r,hold,kind` | another player's stroke, for local grid replay. Never echoed to its sender. |
| `moves` | `players:[{id,x,y,down,skin}]` | every 100 ms, all connected players' latest shovel state. |
| `pong` | `ts`, `now` | reply to `ping`. Client uses `now` vs local clock for offset. |
| `error` | `code` | e.g. `full` (30 players), then socket closes. |

Flag object: `{ id, x, y, rot, v, bonus }` (`v` = 1..3 points before multipliers, `bonus` = golden last-call flag).

Public player list entries (`welcome`, `session`, `roster`, `clock`):
`{ id, name, color, skin, score, streak, finds, golden, bestStreak }`.

## Scoring (server-authoritative)

On every accepted `stroke` the server runs `clearCapsule(room.grid, ...)` then checks
flags near the capsule with `flagUncovered(room.grid, flag)`.

For each flag found by player `P`:

1. `streak = (now - P.lastFindAt <= STREAK_WINDOW_MS) ? P.streak + 1 : 1`
2. `trailing = players.length >= 2 && P.score < median(all scores)`
3. `phase = phaseForElapsed((now - startedAt) / 1000)`
4. `points = findPoints({ value: flag.v, phaseMult: phase.mult, effLevel: P.eff, streak, trailing })`
5. `P.score += points; P.streak = streak; P.lastFindAt = now; P.finds += 1;
   if (flag.bonus) P.golden += 1; if (streak > P.bestStreak) P.bestStreak = streak`
6. Replace the flag in place with a new one from `pickFlagSpot(random, otherFlags, phase.id)`
   (excluding the flag being replaced), new monotonically increasing `id`, and broadcast `flagDown`
   with `next` = the replacement.

Snow grid advancement: `advanceSnow(room.grid, dt)` in `tick(now)` (dt capped at 0.5 s).
Flags never re-bury; cleared snow re-covers via `advanceSnow`.

## Session lifecycle

- `lobby`: waiting. First connected player is host. Flags empty. Snow grid full.
- `start` (host) or auto after results: `sessionId++`, `status='running'`,
  `startedAt = now`, `endsAt = now + SESSION_SECONDS*1000`, reset every player's
  `score/streak/lastFindAt/finds/golden/bestStreak/eff/shovel`, `resetSnow(grid)`, spawn
  `flagTarget(players, 'day')` flags, broadcast `session`.
- Running: every 1 s `clock`; on phase change broadcast `phase` + reconcile flag count to
  `flagTarget(players, phase.id)` (adding/removing flags, broadcast `flags` when changed);
  at `now >= endsAt` or on host `end`: `status='results'`,
  `resultsUntil = now + RESULTS_SECONDS*1000` (45 s), broadcast `session` with status
  `results` and full players (sorted copy is fine) plus a `clock`.
- `results`: at `now >= resultsUntil`, auto-start the next hour (`startSession(now)`).
  Host `start` also starts immediately.
- Joining while `running`: if elapsed >= 3 s and leader score > 0,
  `grant = floor(leaderScore * CATCHUP_SHARE)` added to the joiner's `score`, included in `welcome`.
  `hello` during `running` also triggers flag count reconciliation.
- When the last player disconnects while `lobby`/`results`/`running`: reset room to a fresh
  `lobby` (empty flags, grid reset, sessionId stays or bumps — bump it so the next joiner
  never inherits stale state).

## Room engine API (`js/room.js`)

```js
export class Room {
  // opts: { code, now=()=>Date.now(), random=Math.random, send=(clientId,msgObj)=>{},
  //         snapshot=null (from serialize()), onDirty=()=>{} }
  constructor(opts = {})

  addClient(clientId)                 // reserve a pending connection (id string, unique)
  receive(clientId, msgObj)           // a JSON message from that client
  removeClient(clientId)              // socket closed
  tick(nowMs)                         // call every 100 ms while active
  serialize()                         // JSON-safe object for persistence (no snow grid required)
  get playerCount()
}
```

- `send` is called with the target client id and a plain JSON-serializable object. The host
  (DO / LocalTransport) does the actual socket/serialization.
- `onDirty()` is called whenever persisted state changes (session transitions, roster changes,
  periodically if desired). DO can persist on a throttle.
- `now` is injected for deterministic tests; `tick()` and message handling use it.
- On `snapshot` restore: if `snapshot.status === 'running'` and `now < endsAt`, resume the
  session with the saved players/flags/scores (snow grid starts fresh). If the saved session
  already expired, move to `results` (or fresh lobby if `now > resultsUntil`). If
  `status === 'lobby'`, restore an empty lobby (no players — sockets are gone).
- The engine must never throw on bad client input; wrap risky parsing in guards.
- Nobody reconnects to an existing player record; each WebSocket gets a fresh player id
  (`p1`, `p2`, ... monotonic from snapshot or random-suffixed). Player ids only need to be
  unique within the room lifetime.
- Player cap: `MAX_PLAYERS` (30). A `hello` beyond the cap gets `{t:'error', code:'full'}`
  and `removeClient` cleans it up.
- Colors: assign `PLAYER_COLORS[(index) % PLAYER_COLORS.length]` from the join order,
  preferring the requested color from `hello` if it is in the palette and not already taken
  by a connected player.

`js/room.js` must run unchanged in Node 24 and in Cloudflare Workers (no `window`, no Node
built-ins, only imports from `./rules.js`).

## Durable Object host (`worker/src/index.js`)

- Worker entry `fetch(request, env, ctx)`:
  - GET `/ws` with `Upgrade: websocket` → room code from `?room=` (`sanitizeRoom`), forward to
    `env.ROOMS.idFromName(code)` with header `x-room-code`.
  - GET `/api/health` → `{ ok: true, rooms: 'durable-object' }`.
  - otherwise `env.ASSETS.fetch(request)` (static assets: index.html, js/, audio/, etc.).
- `RoomDO` (exported class):
  - plain WebSockets via `server.accept()` (NOT `ctx.acceptWebSocket`), keeping the DO and its
    `Room` instance in memory while sockets are open. Send `ping`? not needed.
  - `setInterval(..., 100)` ticking `room.tick(Date.now())` while the room is active (has clients
    or a running/results session); clear it when idle.
  - `hello` → `room.receive(id, msg)`; ws messages parsed safely; close → `room.removeClient(id)`.
  - Persist `room.serialize()` with `ctx.storage.put('room', snapshot)` on `onDirty` throttled
    to at most once every 5 s plus immediately on session/roster changes; load once in the
    constructor with `ctx.blockConcurrencyWhile`.
  - After a DO wake-up / restart with no sockets, restored players cannot be connected; the
    engine's snapshot restore must drop stale players and set status to lobby (or results with
    empty players if session just ended). Prefer: restore lobby with empty players, keeping
    `sessionId`.
  - Cap 30 sockets; reject beyond with close code 1013.

`wrangler.toml` at repo root:

```toml
name = "snowgame"
main = "worker/src/index.js"
compatibility_date = "2026-11-01"

[assets]
directory = "."
binding = "ASSETS"
run_worker_first = false

[[durable_objects.bindings]]
name = "ROOMS"
class_name = "RoomDO"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["RoomDO"]
```

`.assetsignore` excludes `worker/`, `.git/`, `test/`, `node_modules/`, `wrangler.toml`,
`package*.json`, `README*.md`, `docs/`, `mcp-fix/`, `.assetsignore`.

Tests (`test/room.test.mjs`, run with `node --test test/`) must cover: hello/welcome, player cap,
host start, flag find scoring with streak/phase/trailing, plow stroke, flag replacement/respawn,
phase transition + last-call flags, results and auto-rollover, late-join catch-up grant,
disconnect of host, serialize/restore.
