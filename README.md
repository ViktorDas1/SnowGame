# Shovel Snow

A multiplayer browser game about digging through a snowy French village at night, and learning French words on the way.

**Play modes**

- **Free Play** – a shared 16,000 × 10,000 village. Dig up euros, restore 14 buildings, follow 36 story quests, and hunt for hidden French words (find the object, hear it and find it, or dig up the letters and spell it).
- **Learn French** – about 100 words in 13 themes. Each word climbs six steps: meet it, match it to a picture, name the picture, hear it, spell it, type it. Words then come back after 12 hours, 1 day, 3 days, a week and so on, just before they would be forgotten.
- **Rounds** – up to 30 players race for flags for 1 to 120 minutes.

**Le Marché des Mots** is the free word-pack market. Anyone can make packs on their device; signed-in players can publish them for everyone. Packs pass a blocked-word check, and three reports hide a pack until its author or an admin looks at it.

## Run it

```
npm install
npx wrangler dev      # full game with rooms, accounts and market
npm test
```

Any static server also works, in single-player with the market closed. See [README-CLOUDFLARE.md](README-CLOUDFLARE.md) for deploying.

## Where things are

| Path | What |
|---|---|
| `js/main.js` | game loop, rooms, Free Play, HUD |
| `js/view.js` | WebGL snow and light, sprites, villager animation |
| `js/scene.js` | animated menu backdrop |
| `js/learn.js`, `js/learn-ui.js`, `js/french.js` | teaching engine, lessons, built-in words |
| `js/wordhunt.js` | word hunts in Free Play |
| `js/packs.js`, `js/market-ui.js`, `worker/src/packs.js` | word packs: shared rules, screens, server |
| `js/cloud.js` | saves an account's progress across devices |
| `js/room.js`, `js/rules.js`, `js/hubnet.js` | multiplayer engines shared by browser and server |
| `tools/` | 3D models (Python + Blender) and the renderer that turns them into `assets/sprites/` |

### Changing the art

```
pip install bpy pillow numpy          # Python 3.13
python tools/render_sprites.py assets/sprites w_chat b_cafe     # only these
```

### Adding built-in words

Add a row to a unit in `js/french.js`. The picture is a sprite id (`w_<id>.webp`), a colour (`#d8353f`), or an emoji or number (`=👋`).

<!-- Done by CorbinPlayz and ViktorDas1 (github.com/ViktorDas1/SnowGame) -->
