# Glimwild

An open world pixel art game about exploring a city and the country around it, by day and by night. There is no fighting and nothing to collect but experiences. Everything here is original: the place, the people, the art, the music and the story.

You arrive in Glim on the evening train with a suitcase and a job. Pell & Daughter print the Guide to the city, and it has not been updated for forty years. Walk about, eat things, knock on doors, meet people, stay up late, and write it all down. One page of the old Guide has been cut out, and it used to be a tram line.

## Play

It is plain HTML and ES modules. There is no build step and nothing to install.

```
cd glimwild && python3 -m http.server 8000
```

Then open `http://localhost:8000`. On GitHub Pages it lives at `/glimwild/`, and it can be added to a phone's home screen and played offline.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move | left thumb | arrows or WASD | stick or d-pad |
| Talk, open, use, choose | A | Z, J, Space or Enter | A |
| Camera, go back | camera button | X, K or Backspace | B |
| Bicycle | bike button | Shift, C or L | X |
| Guide / map / stories | top buttons | Esc / M / Q | Start / Select / bumpers |

One game hour is 42 seconds. Shops keep hours, people keep routines, and some things only happen after dark.

## How it fits together

- `src/core` loop, input, saves, bitmap font, and the screen: a small canvas goes through one WebGL2 pass for light, water, clouds, weather and a palette-locked dither.
- `src/art` the palette and every sprite, drawn from shapes in code. There are no image files apart from the app icon.
- `src/world` the map (240 x 190 tiles, always the same place), rooms, the player, and everyone and everything that moves.
- `src/play` things to do: arcade cabinets, fishing, rowing, darts, hoops, busking, the piano, a noodle bar shift, the telescope, films, the big wheel, tram and train rides, and the camera.
- `src/data` people, the Guide, items and shops, and the stories.
- `src/ui` title, Guide, map, shops, dialogue and the on-screen display.
- `src/audio` a four-voice chip synthesiser, the songs written as notes, and the sounds of the street.

Saves stay in the browser. Clearing site data erases them. Saves from the first version of Glimwild, which was a different game, are left alone and not read.
