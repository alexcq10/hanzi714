# Three Lamps

Eight-ball pool for phones, in the browser. No build step: serve this folder over HTTP and open `index.html`
(`python3 -m http.server` in here is enough). Needs WebGL 2.

**Play**: drag to aim (slow drags are fine, quick ones swing round the table), drag up or down or pinch to move the
camera, tap a ball to aim at it, tap the white ball to set spin, pull the cue down and let go. With ball in hand, drag
the cue ball. Hold the screen to speed up a rolling shot. On a keyboard: arrows, hold and release space, V for overhead.

| File | What it does |
| --- | --- |
| `js/physics.js` | Balls, cloth, cushions and pockets in SI units at 2,000 steps a second |
| `js/rules.js` | Eight-ball rules |
| `js/ai.js` | Computer player; tries shots in the same physics engine, in a worker |
| `js/render.js` | All drawing: analytic soft shadows, ray-traced ball reflections |
| `js/main.js` | Turns, touch, camera, frame-rate governor |
| `js/sound.js` | Sounds synthesised from the strength of each contact |

The physics leaves out jump and masse shots: balls stay on the cloth until they drop. Bump `CACHE` in `sw.js` only if
a file is renamed; it already prefers fresh files over cached ones.

`npm test` checks the physics against known results (sliding to rolling at 5/7 speed, draw and follow, the 30 degree
rule, energy never rising), the rules, and full computer games.

Credits: three.js (MIT), room photograph `hall` from @pmndrs/assets (CC0), Barlow Semi Condensed (OFL).
