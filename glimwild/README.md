# Glimwild

An open world pixel art game about exploring a city and the country around it, by day and by night. There is no fighting. Everything here is original: the place, the people, the art, the music and the story.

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
| Talk, open, use, wave, choose | A | Z, J or Enter | A |
| Hop (hold for higher, or to glide), go back | hop button | Space, X or K; Backspace goes back | B |
| Camera | camera button | F or V | Y |
| Bicycle | bike button | Shift, C or L | X |
| Guide / map / stories | top buttons | Esc / M / Q | Start / Select / bumpers |

Run for a moment and you break into a dash. Hop on awnings, drums and hay to bounce. Once you own the umbrella, holding hop lets you glide.

- **Glints.** Sixty small lights are hiding, each behind its own little puzzle: something out of place, somewhere high up, a tune to play back, a tram to ride on top of. Take them home to the great lamp by the clock square for gifts.
- **Today in Glim.** Three small things to do, new every morning.
- **Capsule toys.** Twenty-four to find in the machines about town.
- **Medals.** Bronze, silver and gold for eight of the activities.

One game hour is 42 seconds. Shops keep hours, people keep routines, and some things only happen after dark.

## How it fits together

- `src/core` loop, input, saves, bitmap font, and the screen: a stack of small canvases goes through WebGL2 passes for light, water, clouds, weather and dither, then glow, sunbeams and colour grading.
- `src/core/lux.js` light and shade. It works out which way every pixel of a sprite faces and how high it stands, so the sun and the lamps can shade it, and lays its outline along the ground as a shadow. The sun moves with the clock.
- `src/art` the palette and every sprite, drawn from shapes in code. There are no image files apart from the app icon.
- `src/world` the map (240 x 190 tiles, always the same place), rooms, the player, the Glints, and everyone and everything that moves, wobbles or rings when you touch it.
- `src/play` things to do: arcade cabinets, fishing, rowing, darts, hoops, busking, the piano, a noodle bar shift, the telescope, films, the capsule machines, the big wheel, tram and train rides, and the camera.
- `src/data` people, the Guide, items and shops, and the stories.
- `src/ui` title, Guide, map, shops, dialogue and the on-screen display.
- `src/audio` a four-voice chip synthesiser, the songs written as notes, and the sounds of the street.

Saves stay in the browser. Clearing site data erases them. Saves from the first version of Glimwild, which was a different game, are left alone and not read.
