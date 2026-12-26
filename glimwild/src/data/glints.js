// Sixty bits of lamplight that got bored of being in a lamp. Where each one is hiding, and what it takes.
// [id, name, kind, x, y, more, what it says when found]. Places are in tiles.
export const GLINTS = [
  // Lanternside
  ['pip', 'Pip', 'poke', 36, 88, { p: ['lamp', 'street', 'iron'] }, 'I was a street lamp. I did one night. ONE.'],
  ['button', 'Button', 'odd', 35.5, 100.4, {}, 'I kept very still. I blinked once. Drat.'],
  ['tock', 'Tock', 'still', 35, 92, { h: [11, 14], t: 'midday' }, 'You stopped! Nobody stops here at lunch.'],
  // Crown Park
  ['clover', 'Clover', 'follow', 58, 90.5, { l: [[62, 87], [66, 91], [66, 96.5], [73, 97]] }, 'That butterfly works for me.'],
  ['boots', 'Boots', 'goal', 61.8, 93.7, { g: [58.2, 93.9] }, 'GOAL. I was the net.'],
  ['perch', 'Perch', 'top', 69, 91.8, { z: 26 }, 'I wanted to see what the statue sees. Pigeons. It sees pigeons.'],
  ['giggle', 'Giggle', 'poke', 62.5, 82.8, { p: ['topiary', 'bush', 'hedge'] }, 'Tee hee. HEE. Sorry. It is the leaves.'],
  // Posy Lane and Kettle Street
  ['petal', 'Petal', 'hop', 82.5, 80, { l: [[0, 0], [0, 1.3], [0, 2.6], [0, 3.9], [0, 5.2]] }, 'One, two, three, four, YES. Again? No? Fine.'],
  ['stamp', 'Stamp', 'rings', 87, 91, { l: [[91, 90.8], [95, 91.6], [99, 90.8], [103, 91.6], [107, 90.8], [111.5, 92], [112.5, 96]] }, 'Special delivery: me.'],
  ['lid', 'Lid', 'poke', 124, 88, { p: ['bin', 'planter', 'bench'] }, 'It was warm. It was smelly. It was home.'],
  ['halo', 'Halo', 'top', 83, 98.8, { z: 26 }, 'From up here everyone is mostly hat.'],
  ['crumb', 'Crumb', 'dark', 97, 87.4, {}, 'I only come out when the ovens go off.'],
  // the canal
  ['hum', 'Hum', 'still', 98.5, 104, { h: [19.6, 5.4], t: 'after dark' }, 'Listen. The bridge does a low note. That is me now.'],
  ['sluice', 'Sluice', 'chime', 126.5, 107.2, { n: 3 }, 'High, low, middle! It is how the lock says good morning.'],
  // Market Square
  ['canopy', 'Canopy', 'air', 48.5, 111.8, { z: 62 }, 'Boing, boing, boing. Best road in Glim.'],
  ['barter', 'Barter', 'odd', 34, 113.8, {}, 'Two for one! No. One. It is only me.'],
  ['radish', 'Radish', 'bounce', 38, 112, { r: 190, n: 5 }, 'Five! In a row! The fruit man is SO cross.'],
  // Halfpast
  ['buzz', 'Buzz', 'poke', 62.5, 127.8, { p: ['vend'] }, 'B4 is crisps. B5 was me.'],
  ['zap', 'Zap', 'rings', 57, 122, { l: [[60, 121.6], [64, 122.4], [68, 121.6], [71.5, 122.4], [75, 121.6], [79, 122.4], [83, 121], [83, 118]] }, 'You are quicker than electricity. Slightly.'],
  ['flicker', 'Flicker', 'dark', 88, 122, {}, 'All that neon and you spotted ME.'],
  ['plop', 'Plop', 'poke', 63, 126.4, { p: ['puddle'] }, 'A puddle is just a small, honest lake.'],
  ['rim', 'Rim', 'goal', 97, 129.6, { g: [94.6, 127.8] }, 'Nothing but net. I am the net.'],
  // Tinker's Yard
  ['rivet', 'Rivet', 'top', 126, 112.8, { z: 26 }, 'I drove this lorry nearly one metre.'],
  ['bolt', 'Bolt', 'chime', 126, 123.6, { n: 4 }, 'You have a good ear. Two, I think. I can see two.'],
  ['bung', 'Bung', 'poke', 130.5, 109.8, { p: ['barrel', 'crates'] }, 'It said PICKLES. It did not say how many.'],
  // The Terraces
  ['doormat', 'Doormat', 'follow', 30, 121.6, { l: [[35, 121.6], [41, 121], [47, 121.8], [52, 123], [52.5, 128]] }, 'She goes that way every day. I just like the walk.'],
  ['notice', 'Notice', 'poke', 46.5, 118.8, { p: ['post', 'column'] }, 'LOST: one Glint. FOUND: one Glint. Efficient!'],
  ['tinder', 'Tinder', 'top', 114, 127.8, { z: 30 }, 'I built this. I did not. I sat on this.'],
  // Meridian Row
  ['platform', 'Platform', 'hop', 61, 78, { l: [[0, 0], [1.5, 0], [3, -0.6], [4.5, 0], [6, 0], [7.5, -0.6]] }, 'Mind the gap! You minded every single gap.'],
  ['dial', 'Dial', 'top', 106.5, 73.8, { z: 34 }, 'Nobody rings the ROOF of a phone box.'],
  ['quaver', 'Quaver', 'rings', 117, 77, { l: [[121, 76.8], [125, 77.4], [129, 76.8], [133, 77.4], [137, 77], [140, 80], [140, 84]] }, 'Uptown, allegro!'],
  ['fare', 'Fare', 'tram', 84.5, 74, { n: 7 }, 'Roof seats! No ticket! Do not tell the driver.'],
  // Grand Pier
  ['floss', 'Floss', 'top', 36, 157.8, { z: 44 }, 'I came for the sugar. I stayed because I am stuck to it.'],
  ['whirl', 'Whirl', 'follow', 30, 149, { l: [[36, 149], [41, 147.5], [47, 148.5], [44.5, 144], [39.5, 140]] }, 'Round and round and round and found.'],
  ['salty', 'Salty', 'air', 46.2, 166, { z: 12 }, 'You jumped off a pier for me? For ME?'],
  ['tuppence', 'Tuppence', 'dark', 39, 173, {}, 'The machines ate the rest of my name.'],
  ['skee', 'Skee', 'rings', 39, 153, { l: [[35.5, 155], [42.5, 156], [39, 160], [42.5, 163.6], [39.5, 166], [35.5, 170], [39, 174.6]] }, 'Winner, winner, no dinner, just me.'],
  // Old Docks
  ['crane', 'Crane', 'top', 134, 139.8, { z: 28 }, 'I am cargo. Fragile. This side up.'],
  ['barnacle', 'Barnacle', 'poke', 101.5, 146.8, { p: ['barrel', 'mooring', 'crates'] }, 'I have been in here since Tuesday. Which Tuesday?'],
  ['splice', 'Splice', 'hop', 103.6, 146.2, { l: [[0, 0], [1.6, 0.4], [3.2, 0], [4.8, 0.4], [6.4, 0]] }, 'That is how sailors do it. Probably.'],
  ['gulliver', 'Gulliver', 'follow', 118, 149, { l: [[123, 148], [123.5, 153], [123, 158], [124, 161.4]] }, 'End of the jetty. End of the chase. Hello.'],
  // West Sands and Lamp Rock
  ['sandy', 'Sandy', 'poke', 12.5, 123.8, { p: ['castle'] }, 'You squashed my house! It is fine. I can make a hundred.'],
  ['freckle', 'Freckle', 'top', 19.5, 124.8, { z: 38 }, 'Best tan on the beach. I am a light. I AM the tan.'],
  ['shelly', 'Shelly', 'rings', 12, 109.8, { l: [[9, 111.2], [12.4, 113.4], [9.4, 118.6], [12.4, 122], [10, 125.2], [12.8, 129], [10, 132], [12.4, 134]] }, 'You run like the tide is after you.'],
  ['nine', 'Nine', 'still', 17, 152, { h: [19.6, 5.4], t: 'after dark' }, 'Seven, eight... there. Lovely, isn\'t it.'],
  ['drift', 'Drift', 'goal', 13.6, 132.6, { g: [10.5, 132.9] }, 'Beach rules: no rules.'],
  // Fernley and the orchard
  ['teacake', 'Teacake', 'odd', 184, 67, {}, 'I entered the flower show. I came third.'],
  ['postie', 'Postie', 'poke', 171.5, 82.8, { p: ['letter'] }, 'I posted myself to somewhere nice. It was here.'],
  ['duckweed', 'Duckweed', 'air', 188.4, 70.6, { z: 13 }, 'The ducks said nobody would jump. HA, ducks.'],
  ['pippin', 'Pippin', 'poke', 214, 70, { p: ['apple', 'pear'] }, 'Conk. You have to say conk.'],
  // Goldacre Farm
  ['thatch', 'Thatch', 'top', 172, 107.8, { z: 24 }, 'It is just a very big sandwich for cows.'],
  ['straw', 'Straw', 'wave', 207.5, 119.8, { n: 3 }, 'You waved at him THREE times. He is so happy. He cannot show it.'],
  ['stile', 'Stile', 'rings', 162, 104.6, { l: [[168, 104.8], [174, 105.2], [180, 105.6], [186, 106], [192, 106.8], [197, 110], [197.6, 116]] }, 'Left, right, mud, right. You learn.'],
  // Cuttle Cove
  ['cuttle', 'Cuttle', 'bounce', 169, 162.8, { r: 60, n: 6 }, 'I felt that in my knees. I do not HAVE knees.'],
  // Hush Woods
  ['hush', 'Hush', 'still', 66, 12.1, { h: [19.6, 5.4], t: 'after dark' }, '...shh. ...you can talk now. ...actually, one more minute.'],
  ['nutkin', 'Nutkin', 'poke', 38, 39, { p: ['stump', 'oak', 'oak2', 'log'] }, 'The squirrels buried me. I think I was for winter.'],
  ['fern', 'Moss', 'follow', 37.4, 33, { l: [[42, 32], [47, 29.6], [53, 28], [60, 27.2], [66, 27.4]] }, 'Everybody gets lost here. Now you are lost with ME.'],
  // Mirror Lake and Highmoor
  ['ripple', 'Ripple', 'dark', 88, 41, {}, 'There were two of me. One was the lake.'],
  ['menhir', 'Menhir', 'top', 185.5, 7.8, { z: 42 }, 'Four thousand years old and nobody has sat on it.'],
  ['gust', 'Gust', 'rings', 168, 21, { l: [[163, 23], [158, 25], [154, 26.4], [154, 30], [153, 34], [153, 38]] }, 'Wheeeeee. Do the hill again. Do it AGAIN.'],
];
export const GL = Object.fromEntries(GLINTS.map(g => [g[0], g]));
export const HINT = { poke: 'Something nearby is wobbling when it should not be.', odd: 'One of these flowers is not like the others.', still: 'A ring of sparkles that likes company. Stand in it', follow: 'Follow the butterfly.', goal: 'There is a ball. There is a net.', top: 'Asleep on top of something.', air: 'Hanging in the air, just out of reach.', hop: 'Chalk squares. Hop them in order.', rings: 'A paper hoop. Touch it, then run.', dark: 'A light that moves, after dark.', bounce: 'Somewhere you can bounce and bounce.', chime: 'Bells that play you something. Play it back.', tram: 'It likes trams. The top of them.', wave: 'Somebody here never gets waved at.' };
/** What the lamp in the square gives you for bringing them home. */
export const GIFTS = [[3, 'laces', 'Springy Laces', 'Hop higher.'], [8, 'fork', 'Humming Fork', 'Stand still and it points to the nearest Glint.'], [15, 'twice', 'Second Wind', 'Hop again in mid-air.'], [25, 'pal', 'A Tagalong', 'One of them would rather come with you.'], [40, 'hat', 'Lantern Hat', 'It is a hat. It is a lantern.'], [60, 'all', 'Everyone Home', 'The lamp is full.']];
export const lampLevel = n => GIFTS.filter(g => n >= g[0]).length;
