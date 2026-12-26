# Snow Shovel — room protocol & engine contract

Everything travels as JSON text over a WebSocket at `/ws?room=CODE` (default room `MAIN`).
The same `Room` engine (`js/room.js`) runs in two places:

- inside the Cloudflare Durable Object (`worker/src/index.js`) for online rooms;
- inside the browser (`js/net.js` `LocalTransport`) for offline solo rooms.

The client (`js/net.js`) only ever talks to an abstract transport with
`send(obj)` and an `onmessage(obj)` callback, so solo and online play behave identically.

All game rules and constants come from `js/rules.js` (shared by client, room, worker, tests).

## Player record (server side)

`{ id, name, color, skin, look, score, eff, shovel, bank, streak, lastFindAt, finds, golden, bestStreak, plowed, joins, x, y, down, connected }`

- `score` is the session's total earned points (leaderboard value). It resets every session.
- `finds` is how many flags this player found in the current session; `golden` is how many of
  those were bonus (golden) flags; `bestStreak` is the player's highest streak reached this
  session; `plowed` is `1` once this player has sent a `plow` message while `running` (at most one
  plow run per round). All reset when a new session starts (and on `lobby`) and persist in
  snapshots (`plowed` clamped 0..1, default 0).
- `bank` is the ◆ budget this player has earned this round, awarded server-side as
  `findBudget(points)` for every flag they find. It is persisted in snapshots, never sent in the
  public player list (the client mirrors it from `flagDown`), and caps `upgrade`.
- `look` is the sanitized cosmetics object
  `{ skin, trail, topper, bladeGlow, lanternGlow, nameColor, title }`. Each value is `null` or a
  string matching `/^[a-z0-9_]{1,24}$/`; anything else becomes `null` and unknown keys are
  dropped. When `look.skin` is absent/invalid it mirrors the player's sanitized `skin`; restore
  treats a missing or non-object `look` as all-null.
- Upgrades are server-authoritative: `upgrade` is accepted only in `running`, only when the
  requested `eff`/`shovel` levels are non-decreasing and the cheapest legal tech-tree build
  reaching those levels (`minUpgradeCost(eff, shovel)`, computed from `js/tech.js` branch
  prefixes) costs no more than `bank`. `eff` caps at 10 and `shovel` at 16 (tech-tree maxima).
- `color` is one of `PLAYER_COLORS` (server assigns if missing/invalid).

## Client → server messages

| type | fields | notes |
|---|---|---|
| `hello` | `name`, `color`, `skin`, `look?` | must be first message after connect. Server creates the player and replies `welcome`, unless the player cap is reached (`error` `full`) or a session is running with `lateJoin=false` (`error` `late`). Optional `look` uses the cosmetics object shape above. |
| `stroke` | `x0,y0,x1,y1,r,hold,kind` | capsule sweep by this player. `kind`: `'dig'` / `'sweep'` / `'plow'`. Server clamps coords to world, `r` to 8..180, `hold` to 0..60. |
| `plow` | — | while `running`, sets this player's `plowed` stat to 1 (one plow run per round); ignored in `lobby`/`results` and on repeat calls. |
| `emote` | `key` | key `'1'`..`'8'` (number 1..8 is coerced to string). At most one accepted emote per 1000 ms per player (room `now` clock); invalid keys and excess emotes are ignored silently. |
| `move` | `x,y,down,skin,look?` | shovel world position (sent ~10 Hz). Batched into `moves` broadcasts. `skin` may change freely; optional `look` replaces the sanitized cosmetics object (omitted leaves it unchanged). |
| `upgrade` | `eff,shovel` | reported upgrade levels while `running`. Values round and clamp (`eff` 0..10, `shovel` 0..16), must not decrease, and must be reachable by a legal tech-tree build costing at most the player's server-earned `bank`; otherwise the message is ignored. |
| `bonus` | `amount,reason` | legacy / ignored. Standard bonus points are server-awarded only; no score is added. |
| `start` | — | only the host, only in `lobby` or `results`. Starts a fresh session immediately with the current `durationSec` and room settings. |
| `end` | — | only the host, only while `running`. Ends the session early; otherwise ignored. Same transition as reaching `endsAt`. |
| `duration` | `seconds` | only the host, only in `lobby`. Sets `durationSec = clampDurationSec(seconds)`, clears votes, broadcasts `room`. Ignored otherwise. |
| `vote` | `seconds` | any connected player, only in `lobby`. Sets/replaces this player's vote for `clampDurationSec(seconds)`. Votes are tallied per value among connected players; if one value has a strict majority (`> connectedPlayers / 2`) and differs from `durationSec`, it is applied. Ballots stay visible after a majority lands and clear only when the host sets a length (`duration`), a round starts, or the room returns to `lobby`. Broadcasts `room` with the current tallies. |
| `settings` | `lateJoin?`, `catchup?` | only the host, only in `lobby`. Boolean fields only; valid ones are applied and `room` is broadcast. Ignored otherwise. |
| `lobby` | — | only the host, only in `results`. Returns everyone to `lobby` (players kept, per-round fields reset, flags/snow/votes cleared) and broadcasts `session` (status `lobby`) plus `clock`. |
| `ping` | `ts` | replied directly with `pong`. |

Invalid / malformed messages are ignored silently.

## Server → client messages

| type | fields | when |
|---|---|---|
| `welcome` | `you` (player object incl. `id`, `score`), `youId`, `code`, `hostId`, `status`, `now`, `sessionId`, `durationSec`, `lateJoin`, `catchup`, `startedAt`, `endsAt`, `resultsUntil`, `phase` (object or null), `players` (public list), `flags`, `grant` | reply to `hello`. `grant` = catch-up points added to `score` on this join (0 unless catch-up is enabled and granted). |
| `roster` | `players`, `hostId`, `count` | on any join / leave / host change. |
| `room` | `hostId`, `durationSec`, `lateJoin`, `catchup`, `votes` (`[{ seconds, count }]`, sorted by `seconds`) | on `duration`, `vote`, or `settings` in `lobby`. |
| `session` | `status`, `sessionId`, `durationSec`, `lateJoin`, `catchup`, `startedAt`, `endsAt`, `resultsUntil`, `phase`, `flags`, `now`, `hostId`, `players` (full public list) | on start, transition to results, and host `lobby` return. Results never auto-start. Clients reset per-session state when `sessionId` changes (and when status is `lobby`). |
| `phase` | `phase` (object from `phaseForElapsed(elapsedSec, durationSec)`), `now` | when the in-place phase changes during a running session. |
| `clock` | `now`, `status`, `durationSec`, `lateJoin`, `catchup`, `elapsed`, `remaining`, `phase`, `players` (public list with `score`, `streak`, `finds`, `golden`, `bestStreak`), `flagsActive` | every 1 s while a session is running, plus once on `results` and `lobby` transitions/broadcasts. |
| `flags` | `flags` | full flag list replacement (roster count change / phase tweak). |
| `flagDown` | `id`, `by`, `name`, `points`, `value`, `bonus`, `x`, `y`, `streak`, `trailing`, `next` (new flag object) | a flag was uncovered. Remove `id`; after ~1.2 s add `next`. If `by === youId`, client adds `points` to its spendable balance. |
| `flagSpawn` | `flag` | extra flag appearing (reconcile). |
| `stroke` | `from`, `x0,y0,x1,y1,r,hold,kind` | another player's stroke, for local grid replay. Never echoed to its sender. |
| `emote` | `from`, `key` | accepted emote from a player, sent to every connected client that has said hello (including the sender). |
| `moves` | `players:[{id,x,y,down,skin,look}]` | every 100 ms, all connected players' latest shovel state. |
| `pong` | `ts`, `now` | reply to `ping`. Client uses `now` vs local clock for offset. |
| `error` | `code` | e.g. `full` (30 players) or `late` (running with `lateJoin=false`), then socket closes. |

Flag object: `{ id, x, y, rot, v, bonus }` (`v` = 1..3 points before multipliers, `bonus` = golden last-call flag).

Public player list entries (`welcome`, `session`, `roster`, `clock`):
`{ id, name, color, skin, look, score, streak, finds, golden, bestStreak, plowed }`.

## Typed duration, phases & results length

- Durations are typed in minutes from 1 to 120 in 0.1-minute (6 s) steps:
  `DURATION_MIN_SEC=60`, `DURATION_MAX_SEC=7200`, `DURATION_STEP_SEC=6`, default
  `DURATION_DEFAULT_SEC=1200` (20 min). `clampDurationSec(v)` returns `1200` for non-finite or
  non-number input, clamps `v` to 60..7200, rounds to the nearest 6 s
  (`Math.round(v/6)*6`), and clamps again. `SESSION_SECONDS=3600` remains as the legacy
  60-minute default for helpers called without a duration.
- `phasesForDuration(durationSec)` scales the five phases (same `id`/`name`/`mult`/`lantern`/
  `desc` as `PHASES`; flag layout unchanged) with base shares day 10, dusk 12, night 13,
  whiteout 15, lastcall 10 of 60. For durations >= 720 s, Last Call is
  `max(prop, 120)` seconds and the remainder is split by shares 10/12/13/15; durations
  < 720 s split purely proportionally. Boundaries are whole seconds, contiguous, start at 0,
  end at the duration, and every phase is >= 1 s. Example: 20 min ->
  boundaries `0, 200, 440, 700, 1000, 1200` (lengths `200, 240, 260, 300, 200`).
- `phaseForElapsed(elapsedSec, durationSec = SESSION_SECONDS)` clamps duration and elapsed and
  returns `{ ...phase, elapsed, remaining }`; the last phase is returned at the very end.
  `phaseForRemaining(remainingSec, durationSec = SESSION_SECONDS)` maps remaining seconds
  through the same helper. `PHASES` stays the unchanged 60-minute table.
- Results screen length: `resultsSecondsFor(durationSec)` is linear 15 -> 30 s over 1..60
  minutes (clamped 15..30, rounded to whole seconds: 15 s at 1 min, 20 s at the 20-minute
  default, 30 s at 60+ min). `RESULTS_SECONDS=45` remains as a legacy constant.
- Room settings (`durationSec`, `lateJoin`, `catchup`; plus ephemeral `votes`) live in room
  state; `serialize()` persists `durationSec`, `lateJoin`, `catchup`; `welcome`, `session`
  and `clock` include them.

## Scoring (server-authoritative)

On every accepted `stroke` the server runs `clearCapsule(room.grid, ...)` then checks
flags near the capsule with `flagUncovered(room.grid, flag)`.

For each flag found by player `P`:

1. `streak = (now - P.lastFindAt <= STREAK_WINDOW_MS) ? P.streak + 1 : 1`
2. `trailing = players.length >= 2 && P.score < median(all scores)`
3. `phase = phaseForElapsed((now - startedAt) / 1000, room.durationSec)`
4. `points = findPoints({ value: flag.v, phaseMult: phase.mult, effLevel: P.eff, streak, trailing })`
5. `P.score += points; P.bank += findBudget(points); P.streak = streak; P.lastFindAt = now; P.finds += 1;
   if (flag.bonus) P.golden += 1; if (streak > P.bestStreak) P.bestStreak = streak`
6. Replace the flag in place with a new one from `pickFlagSpot(random, otherFlags, phase.id)`
   (excluding the flag being replaced), new monotonically increasing `id`, and broadcast `flagDown`
   with `next` = the replacement.

Scoring constants (`js/rules.js`): `BASE_POINTS=3000`, `EFF_STEP=0.25`, `EFF_MAX_LEVEL=10`,
`MULT_SOFT_CAP=2`, `MULT_HARD_CAP=8`, `SOFT_DR_FACTOR=0.5`, `TRAILING_BONUS=1.25`,
`STREAK_STEP=0.15`, `STREAK_CAP=5`, `CATCHUP_SHARE=0.2`. `CHEAT_CODE` and `CHEAT_REWARD`
are removed from `rules.js`; the legacy `bonus` message is ignored on the server, so the only
score sources are flag finds, the catch-up grant and nothing else.

```js
v = clamp(Math.round(value) || 1, 1, 3)
base = v * BASE_POINTS                                   // 3000 per flag value point
effMult = 1 + EFF_STEP * clamp(effLevel | 0, 0, EFF_MAX_LEVEL) // additive, max 3.5x
raw = phaseMult * effMult * streakMultiplier(streak) * (trailing ? TRAILING_BONUS : 1)
dr = raw > MULT_SOFT_CAP
  ? MULT_SOFT_CAP + (raw - MULT_SOFT_CAP) * SOFT_DR_FACTOR // soft DR past 2x, half slope
  : raw
finalMult = Math.min(dr, MULT_HARD_CAP)                  // hard cap 8x
points = Math.max(1, Math.round(base * finalMult))
budget = findBudget(points) = Math.max(1, Math.round(points / 1000)) // spendable ◆ per find
```

`eff` is additive, not exponential. Calibration: a typical active 20-minute round lands around
500k-2M points; an outstanding round lands near 4M; a single find is capped at
`3 * BASE_POINTS * MULT_HARD_CAP = 72,000` points.

Snow grid advancement: `advanceSnow(room.grid, dt)` in `tick(now)` (dt capped at 0.5 s).
Flags never re-bury; cleared snow re-covers via `advanceSnow`.

## Session lifecycle

- `lobby`: waiting. First connected player is host. Flags empty. Snow grid full. Host can set
  `duration`/`settings`; any connected player can `vote` for a duration.
- `start` (host, from `lobby` or `results`; never automatic): `sessionId++`, `status='running'`,
  `startedAt = now`, `endsAt = now + durationSec*1000`, reset every player's
  `score/streak/lastFindAt/finds/golden/bestStreak/plowed/eff/shovel/bank`, clear votes, `resetSnow(grid)`,
  spawn `flagTarget(players, 'day')` flags, broadcast `session`.
- Running: every 1 s `clock`; phases use `phaseForElapsed(elapsedSec, durationSec)`. On phase
  change broadcast `phase` + reconcile flag count to `flagTarget(players, phase.id)`
  (adding/removing flags, broadcast `flags` when changed). At `now >= endsAt` or on host
  `end`: `status='results'`, `resultsUntil = now + resultsSecondsFor(durationSec)*1000`,
  clear flags and phase, broadcast `session` with status `results` and full players plus a
  `clock`.
- `results`: persists until the host sends `start` (next session, same `durationSec` and
  settings) or `lobby`. There is no auto-rollover; `resultsUntil` is informational and tick
  never starts or resets anything while in results. Host `lobby`: `status='lobby'`,
  `startedAt=endsAt=resultsUntil=0`, `phase=null`, `flags=[]`, `resetSnow(grid)`, reset every
  player's per-round fields (`score/streak/lastFindAt/finds/golden/bestStreak/plowed/eff/shovel/bank`)
  keeping players, clear votes, broadcast `session` (status `lobby`) and `clock`.
- Joining while `running`: if `lateJoin === false`, reply `{t:'error', code:'late'}`, delete
  the pending client and do not add a player. Otherwise, if `catchup === true`, elapsed >= 3 s
  and leader score > 0, `grant = floor(leaderScore * CATCHUP_SHARE)` (20%) is added to the
  joiner's `score` and included in `welcome`; otherwise `grant = 0`. `lateJoin` defaults to
  `true`; `catchup` defaults to `false`. `hello` during `running` also triggers flag count
  reconciliation.
- When the last player disconnects while `lobby`/`results`/`running`: reset room to a fresh
  `lobby` (empty flags, grid reset, votes cleared, `sessionId` bumped so the next joiner never
  inherits stale state). Room `durationSec`/`lateJoin`/`catchup` persist across fresh lobbies.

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
- On `snapshot` restore: `durationSec` is restored with `clampDurationSec`; `lateJoin`/`catchup`
  must be booleans (defaults `true`/`false`). If `snapshot.status === 'running'` and
  `now < endsAt`, resume the session with the saved players/flags/scores and the
  duration-scaled phase (snow grid starts fresh). If a running snapshot is already past
  `endsAt` and players remain, restore it as `results` with
  `resultsUntil = endedAt + resultsSecondsFor(durationSec)*1000`. A `results` snapshot with
  players > 0 is always restored as `results` regardless of `resultsUntil` (no expiry
  fallback). Otherwise (no players / invalid times), fall back to a fresh lobby with bumped
  `sessionId`. If `status === 'lobby'`, restore an empty lobby (no players — sockets are gone),
  keeping `sessionId` and room settings.
- The engine must never throw on bad client input; wrap risky parsing in guards.
- Nobody reconnects to an existing player record; each WebSocket gets a fresh player id
  (`p1`, `p2`, ... monotonic from snapshot or random-suffixed). Player ids only need to be
  unique within the room lifetime.
- Player cap: `MAX_PLAYERS` (30). A `hello` beyond the cap gets `{t:'error', code:'full'}`.
  While `running` with `lateJoin === false`, a `hello` gets `{t:'error', code:'late'}`. Either
  way the pending client is deleted and no player is added.
- Colors: assign `PLAYER_COLORS[(index) % PLAYER_COLORS.length]` from the join order,
  preferring the requested color from `hello` if it is in the palette and not already taken
  by a connected player.

`js/room.js` must run unchanged in Node 24 and in Cloudflare Workers (no `window`, no Node
built-ins, only imports from `./rules.js` and `./tech.js`).

## Durable Object host (`worker/src/index.js`)

- Worker entry `fetch(request, env, ctx)`:
  - GET `/ws` with `Upgrade: websocket` → room code from `?room=` (`sanitizeRoom`), forward to
    `env.ROOMS.idFromName(code)` with header `x-room-code`.
  - GET `/api/health` → `{ ok: true, rooms: 'durable-object', hub: 'durable-object' }`.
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

[[durable_objects.bindings]]
name = "HUBS"
class_name = "HubDO"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["RoomDO"]

[[migrations]]
tag = "v2"
new_sqlite_classes = ["HubDO"]
```

`.assetsignore` excludes `worker/`, `.git/`, `.wrangler/`, `test/`, `node_modules/`,
`wrangler.toml`, `package*.json`, `README*.md`, `docs/`, `mcp-fix/`, `.assetsignore`.

Tests (`test/room.test.mjs`, run with `node --test "test/*.test.mjs"`) must cover:
hello/welcome, player cap, host start, flag find scoring with streak/phase/trailing,
plow stroke, flag replacement/respawn, phase transition + last-call flags, typed duration /
phase scaling / results scaling, `duration` / `vote` / `settings` / `lobby` controls,
late-join gate and catch-up grant, results persistence without auto-rollover, disconnect of
host, serialize/restore, and scoring calibration bounds.

## Free Play hub protocol (`/hub-ws`)

Free Play's shared village is a separate, ephemeral presence channel from the
Standard round rooms. It lives at `/hub-ws` (no query string) and is implemented
by `HubCluster` in `js/hubnet.js` (shared by the Worker's `HubDO` and the node
tests). Nothing in the hub is persisted server-side; the client keeps its own
Free Play save in `localStorage`.

### Rooms & capacity

- `HUB_ROOM_CAP = 20` players per village room.
- A single Durable Object (`HUBS` binding, class `HubDO`, name `'village'`)
  holds the cluster. It fills room 1 to 20, then opens overflow rooms (up to
  `HUB_MAX_ROOMS = 32`) as players join, and deletes a room when it empties.
- There is no host, no round timer, no phase changes and no late-join gate.
- Players may join and leave at any time; the village day/night cycle
  (`HUB_DAY_SECONDS = 600`) is simulated by each client, not the server.

### Client -> server

| type | fields | notes |
|---|---|---|
| `hello` | `name, color, skin, look?, x, y, mode, vehicle, down?` | must be first message. `name` sanitized (max 16 chars, default `Shoveler`); `color` must be in `PLAYER_COLORS`; `x`/`y` must be finite numbers and are clamped to `HUB_W x HUB_H` (`16000 x 10000`) (invalid/missing coords fall back to the map centre); `mode` one of `boots` / `skis` / `sled` / `snowmobile`; `sled` requires a real sled id, `snowmobile` reports `old_snowmobile`, `skis` reports `skis`. Reply `welcome`, unless the cluster is at `HUB_MAX_ROOMS` (`error` `full`, then close). |
| `state` | `x, y, mode, vehicle, down` | shovel position + current travel mode, sent ~10 Hz. Server ignores bursts inside 25 ms, clamps valid numeric coords (non-finite/missing axes keep the player's last position), and marks the player dirty only when something changed. |
| `look` | `skin, look` | wardrobe / cosmetic change. Sanitized same as Standard `look`; broadcasts `look` to sender and room peers. At most one update per 100 ms per player; a payload identical to the last one sent is ignored. |
| `emote` | `key` | key `'1'`..`'8'` (number coerced to string); resolved against `Cosmetics.EMOTES`. At most one accepted emote per 1000 ms per player; invalid keys and excess emotes are ignored silently. Broadcasts `emote` (with the emote text) to the whole room including the sender. |
| `ping` | `ts` | replied directly with `pong`; at most one reply per second per player. |

Unknown / malformed messages are ignored silently. Sockets that fail to send
`hello` never appear to other players; `HubDO` closes them after 10 s.

### Server -> client

| type | fields | when |
|---|---|---|
| `welcome` | `id, room, cap, online, total, players, now` | reply to `hello`. `id` is stable for the socket (`h1`, `h2`, ...); `room` is the room number (1, 2, ...); `online` is players in that room, `total` is players in the whole village cluster; `players` lists the other players already in that room. |
| `join` | `player, online, total, now` | another player entered the room. Sent to everyone already in the room. |
| `leave` | `id, online, total, now` | a player disconnected or dropped. |
| `moves` | `players:[{id, x, y, mode, vehicle, down}], now` | 10 Hz batched broadcast per room, containing only players whose state changed during the tick. Clients interpolate remote positions ~14 Hz. |
| `look` | `id, skin, look, now` | a player's cosmetic look changed. |
| `emote` | `id, key, text, now` | accepted emote from a player (including the sender). |
| `pong` | `ts, now` | reply to `ping`; clients may use `now` for clock offset. |
| `error` | `code` | e.g. `full`, then socket closes. |

Public player record: `{ id, name, color, skin, look, x, y, mode, vehicle, down }`
(`look` is the same sanitized shape as Standard rounds).

### Client behaviour (`HubNet` in `js/hubnet.js`)

- `resolveHubUrl()` mirrors `resolveServerUrl()`: `?solo=1` disables networking
  (`status: 'local'`, local-first solo village); GitHub Pages hosts
  (`hostname === 'github.io'` or `*.github.io`) also return `''`; otherwise the
  client connects to `ws(s)://<current host>/hub-ws`. `?hubserver=` or
  `?server=` overrides the URL when it resolves to a `ws:`/`wss:` URL (a
  trailing `/ws` is rewritten to `/hub-ws`); any other protocol falls back to
  solo. `resolveServerUrl()` in `js/net.js` follows the same host and
  override rules for `/ws`.
- `HubNet` parses messages, remembers `id`, `room`, `cap`, `online`, `total`,
  clock offset and `lastError`; `welcome` is validated (string `id`, finite
  numeric `room`, `cap` clamped 1..20) and invalid frames are ignored.
  `sendState` is throttled client-side to ~12 Hz; `sendLook` dedupes identical
  payloads; `sendEmote` enforces the 1 s cooldown.
- Reconnect contract: on an unexpected disconnect `HubNet` retries with
  backoff (up to 6 attempts: 0.8 s, 1.6 s, ... capped at 8 s) and re-sends
  `hello`; attempts reset only when `welcome` arrives. A server `error`
  (e.g. `full`) is fatal — the client closes the socket, sets status `closed`
  with `error` in the status info, and the HUD falls back to solo. A
  `WebSocket` constructor throw is also terminal. A heartbeat `ping` goes out
  every 15 s and the client closes/reconnects a socket silent for 45 s.
  `online`/`total` reset to 0 on close; the server issues a fresh `id` and the
  client resets its remote map from the new `welcome`.

### HubDO (Worker)

- `/hub-ws` upgrades and forwards to `env.HUBS.idFromName('village')`.
- `HubDO` accepts sockets via `WebSocketPair`, stores `cid -> WebSocket`, and
  runs `setInterval(100 ms)` calling `cluster.tick()` while any socket is
  open, then clears the timer when the last socket leaves.
- `HubDO` hardening: sockets that never send `hello` are closed after 10 s;
  sockets with no inbound message for 45 s are closed and dropped (clients
  ping every 15 s); a failed `ws.send` drops the socket and removes the player
  (peers receive `leave`); an `error` delivery closes and drops the socket;
  total sockets are capped at `HUB_ROOM_CAP * HUB_MAX_ROOMS` (640) and excess
  connections close with code 1013.
- State is in-memory only (no Durable Object storage), because the village
  replaces connectivity semantics with ephemeral presence. `wrangler.toml`
  adds the `HUBS` binding and a `v2` migration declaring `HubDO` as a
  SQLite-backed class (required for new Durable Object classes on the free plan).

<!-- Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame) -->

## Dig checks (online rooms)

`RoomDO` creates its `Room` with `guard: true`. The room then ignores input that the game itself could never send:

- `move` cannot travel faster than the fastest legal speed plus lag slack; larger jumps are shortened.
- A `dig` stroke must start within 300 px of the last known position, be no wider than the player's paid-for shovel, and be no longer than they could have walked.
- `sweep` and `plow` strokes need enough earned budget to own that gadget; sweeps are at least 10 s apart, and plow strokes only count for 26 s after `plow`.

Flag positions are still sent to every client, because the glow under the snow needs them. Solo rooms and tests run without the guard.

## Account API

See the header of `worker/src/packs.js`. Every change needs a same-origin `Origin` header and a session. `PUT /api/progress` carries the last `rev` the device saw; a stale one returns `409` with the stored save so the player can choose.

