# Rough Draft

A paper-toss game with lifelike graphics. Crumple a page of a terrible novel, flick it across a study, and get it into a blue recycling bin while a desk fan pushes it off course.

Open `index.html` through any web server (it loads files, so opening it straight from disk will not work). It needs WebGL 2. There is no build step and nothing is fetched from elsewhere.

## Playing

- **Touch or mouse:** press the page to crumple it, then flick up at the bin. Direction and speed both count.
- **Keyboard:** left and right to aim, hold space and let go near the blue mark. Escape pauses.
- **Deadline:** four baskets finish a chapter, three misses end the run. A clean chapter forgives one miss.
- **Today's Ten:** ten setups, the same for everyone on the same date.
- **Practice:** choose the distance, the fan, its swing, its side and the light.

## How it is made

| Where | What |
| --- | --- |
| `src/physics.js` | A 4.5 g ball with real drag, a turbulent fan jet, and collisions with the furniture |
| `src/render.js`, `shade.js`, `post.js` | The renderer: baked light, live sun shadows, floor reflections, depth of field, bloom, film grain |
| `src/game.js` | Throwing, aim help, scoring, the camera, replays, dust and ribbons |
| `src/stages.js` | The chapters, the endless revisions after them, and the daily ten |
| `src/pages.js` | The opening lines and the kinds of paper |
| `src/ui.js`, `src/audio.js`, `src/main.js` | Menus, sound made in code, loading and input |
| `assets/` | The room, its textures, and its light, baked for day, dusk and night |

The room was modelled in code and lit in Blender's Cycles. The crumpling was simulated as cloth and is played back frame by frame.

Add `?q=high`, `?q=mid` or `?q=low` to the address to force a graphics level.

## Fonts

Special Elite (Apache 2.0), Caveat and Courier Prime (SIL Open Font License). Licences are in `fonts/LICENSES.txt`.
