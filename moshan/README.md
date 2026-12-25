# Moshan: The Unwritten Peaks

An open-world action adventure for phones that runs in the browser. Five words have been eaten out of the world, and the land has gone to grey ink wash where they used to be. Climb, glide and fight your way to each shrine, write the missing character back by hand, and the colour comes home.

No build step. Any static server works:

```
python3 -m http.server -d moshan 8000
```

Then open `http://localhost:8000`. It needs WebGL 2 with float render targets (any current phone browser has both). Added to the home screen it runs full screen and offline.

## Controls

| | Touch | Keyboard and mouse | Gamepad |
|---|---|---|---|
| Move, sprint | Left side; push past the ring | WASD, Shift | Left stick, click |
| Look | Right side | Mouse | Right stick |
| Attack, dodge | Buttons | Click, Ctrl or C | X, B |
| Jump, double jump, umbrella | Jump, keep tapping | Space | A |
| Quick cast | Tap a word | 1 to 5 | Left bumper, D-pad |
| Write a word by hand | Brush | R | Right bumper, then draw on screen |
| Follow the wind | Paper crane | V | Left trigger |

Handwritten words hit up to twice as hard as a quick cast and cost less ink.

## Where things are

- `src/render`: the renderer. Cascaded shadows, volumetric clouds and mist, water with screen-space reflections, GPU grass, bloom, and the ink-wash grade.
- `src/world`: the layout of the land (`layout.js`), the baked height, light and tint maps, and every building.
- `src/game`: player, camera, enemies, the dragon, handwriting recognition, quests and saves.
- `src/ui`: HUD, brush overlay, map, menus.
- `src/audio`: music, ambience and effects, all synthesised live.
- `tools`: `bake-world.mjs` rebuilds `assets/*.png` from `layout.js`; `paint-map.py` repaints the map.

Graphics tiers are at the top of `src/render/renderer.js`. The first launch picks one from the device, and resolution adapts while playing.

`?q=ultra|high|balanced|battery` forces a tier for one visit.

## Credits

[three.js](https://threejs.org) (MIT). Alegreya, Alegreya Sans and Ma Shan Zheng (SIL Open Font License, see `fonts/OFL.txt`). Stroke data for the six characters comes from [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) by way of hanzi-writer-data (Arphic Public License, see `assets/glyphs-LICENSE.txt`). Everything else was made for this game.
