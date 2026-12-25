# Glimwild

An open world pixel adventure for phones and browsers. Part creature collecting, part sword-and-puzzle temples. Everything here is original: the world, the 35 creatures, the art, the music and the story.

The Hush has put the stars out. You are an apprentice lamplighter with a lantern, a small wooden sword and one very new friend. Relight four great beacons, in any order, and find out what the dark wanted.

## Play

It is plain HTML and ES modules. There is no build step and nothing to install.

```
cd glimwild && python3 -m http.server 8000
```

Then open `http://localhost:8000`. On GitHub Pages it lives at `/glimwild/`, and it can be added to a phone's home screen and played offline.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move | left thumb | arrows or WASD | stick or d-pad |
| Swing, talk, choose (hold to charge a spin) | A | Z, J, Space or Enter | A |
| Call on a Glim's Art, go back | leaf button | X, K or Backspace | B |
| Roll | wind button | Shift, C or L | X |
| Menu / map / next Glim | top buttons | Esc / M / Q | Start / Select / bumpers |

## How it fits together

- `src/core` loop, input, saves, bitmap font, and the screen: a small canvas goes through one WebGL2 pass for light, water, clouds, weather and a palette-locked dither.
- `src/art` the palette and every sprite, drawn from shapes in code and shaded to the palette. There are no image files apart from the app icon.
- `src/world` the map generator (240 × 200 tiles, always the same world), temple rooms, the player, field enemies, guardians and Arts.
- `src/battle` battle rules, effects and the battle screen.
- `src/data` creatures, moves, items, temples, dialogue and quests.
- `src/ui` title, menus, dialogue, on-screen display.
- `src/audio` a four-voice chip synthesiser and the songs, written as notes.

Saves stay in the browser. Clearing site data erases them.
