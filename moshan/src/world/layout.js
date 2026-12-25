// World layout: the single source of truth for places, rivers and paths.
// Shared by the offline baker (tools/bake-world.mjs) and by the game itself.
// Units are metres. +x is east, +z is south, y is up. Water sits at y = 0.
export const WORLD = 2560;           // side length of the world square
export const HALF = WORLD / 2;
export const HRES = 2048;            // height texels per side
export const HMIN = -40, HMAX = 620; // encoded height range

export const REGIONS = [
  { id: 'vale',   name: 'Lantern Vale',       han: '灯谷', x: 120,  z: 740,  r: 420, sub: 'Where the last lamps are kept' },
  { id: 'lake',   name: 'Mirror Lake',        han: '镜湖', x: 0,    z: 70,   r: 400, glyph: 'water',   sub: 'Still water remembers every face' },
  { id: 'bamboo', name: 'Whispering Bamboo',  han: '竹海', x: -760, z: 400,  r: 400, glyph: 'wind',    sub: 'The stalks lean toward a missing word' },
  { id: 'maple',  name: 'Ember Ridge',        han: '枫岭', x: 780,  z: 380,  r: 400, glyph: 'fire',    sub: 'Autumn that never learned to end' },
  { id: 'pillar', name: 'Thousand Pillars',   han: '千柱', x: -700, z: -480, r: 440, glyph: 'mountain',sub: 'Stone that outgrew the clouds' },
  { id: 'storm',  name: 'Stormbreak Crags',   han: '雷崖', x: 760,  z: -470, r: 420, glyph: 'thunder', sub: 'The sky keeps its grudges here' },
  { id: 'spine',  name: 'Cloudspine',         han: '云脊', x: 40,   z: -930, r: 330, sub: 'The page where the world was first written' },
];

// Flattened places: y is the target ground height, r the flat radius, f the falloff beyond it.
export const POI = {
  overlook: { x: 40,   z: 1010, y: 78,  r: 13, f: 46 },
  village:  { x: 170,  z: 690,  y: 9,   r: 58, f: 70 },
  lake:     { x: 0,    z: 60,   y: 7,   r: 30, f: 34 },
  bamboo:   { x: -800, z: 370,  y: 66,  r: 24, f: 50 },
  maple:    { x: 830,  z: 300,  y: 158, r: 24, f: 60 },
  pillar:   { x: -650, z: -520, y: 196, r: 30, f: 7 },
  storm:    { x: 810,  z: -470, y: 186, r: 25, f: 44 },
  crown:    { x: 50,   z: -905, y: 418, r: 58, f: 46 },
  gate:     { x: 110,  z: -560, y: 74,  r: 18, f: 46 },
  // beacon towers (fast travel)
  bWest:    { x: -430, z: 610,  y: 44,  r: 9,  f: 32 },
  bEast:    { x: 470,  z: 560,  y: 58,  r: 9,  f: 34 },
  bNorth:   { x: -260, z: -330, y: 62,  r: 9,  f: 34 },
  bStorm:   { x: 480,  z: -230, y: 72,  r: 9,  f: 34 },
  // small places
  hermit:   { x: -560, z: 160,  y: 34,  r: 11, f: 30 },
  tea:      { x: 520,  z: 180,  y: 66,  r: 11, f: 30 },
  ferry:    { x: 190,  z: 330,  y: 3.2, r: 12, f: 30 },
  ruin1:    { x: -330, z: 900,  y: 22,  r: 14, f: 34 },
  ruin2:    { x: 620,  z: 840,  y: 40,  r: 14, f: 34 },
  ruin3:    { x: 330,  z: -640, y: 112, r: 13, f: 36 },
  ruin4:    { x: -930, z: -120, y: 48,  r: 14, f: 34 },
  ruin5:    { x: 980,  z: -60,  y: 88,  r: 13, f: 36 },
  // enemy camps
  camp1:    { x: 330,  z: 860,  y: 24,  r: 14, f: 36 },
  camp2:    { x: -210, z: 520,  y: 15,  r: 14, f: 36 },
  camp3:    { x: -600, z: 640,  y: 48,  r: 14, f: 36 },
  camp4:    { x: 660,  z: 520,  y: 104, r: 14, f: 36 },
  camp5:    { x: -420, z: -160, y: 38,  r: 14, f: 36 },
  camp6:    { x: 610,  z: -330, y: 112, r: 14, f: 36 },
  camp7:    { x: 190,  z: -420, y: 56,  r: 14, f: 36 },
  camp8:    { x: 930,  z: 560,  y: 96,  r: 14, f: 36 },
};

// Rivers: [x, z, halfWidth]
export const RIVERS = [
  [[10,230,30],[-20,330,17],[-52,430,14],[10,540,15],[62,640,16],[40,760,17],[-50,880,18],[-120,1000,21],[-160,1130,30],[-170,1290,60]],
  [[250,-650,5],[215,-540,8],[120,-440,10],[60,-320,12],[40,-200,16],[20,-90,30]],
  [[-560,-330,16],[-430,-250,12],[-300,-130,13],[-190,-30,24]],
];
export const LAKE = { x: 0, z: 70, rx: 262, rz: 196 };

// Paths (walkable roads); the baker eases terrain along them and paints them.
export const PATHS = [
  [[40,1010],[78,960],[120,905],[150,840],[160,770],[170,690]],
  [[170,690],[150,600],[176,500],[214,420],[190,330]],                       // village → ferry
  [[170,690],[280,650],[390,600],[470,560],[560,540],[660,520],[740,430],[800,360],[830,300]], // → maple
  [[170,690],[96,700],[52,702],[-40,690],[-150,640],[-300,620],[-430,610],[-600,640],[-700,560],[-770,470],[-800,370]], // bridge → bamboo
  [[-430,610],[-480,440],[-520,280],[-560,160],[-520,20],[-450,-80],[-420,-160],[-330,-270],[-260,-330]],
  [[-260,-330],[-120,-370],[40,-400],[190,-420],[150,-490],[110,-560]],
  [[190,330],[320,270],[420,220],[520,180],[600,60],[560,-90],[480,-230],[560,-290],[610,-330],[700,-380],[770,-440],[810,-470]],
  [[480,-230],[370,-330],[260,-400],[190,-420]],
  [[110,-560],[30,-610],[-70,-660],[-110,-740],[-60,-800],[60,-770],[165,-800],[200,-880],[150,-960],[90,-940],[50,-905]], // spiral to crown
  [[170,690],[250,760],[330,860],[470,850],[620,840]],
  [[-40,690],[-140,790],[-330,900]],
  [[520,180],[700,180],[830,300]],
  [[830,300],[900,120],[980,-60]],
  [[-560,160],[-740,40],[-930,-120]],
  [[330,-640],[250,-580],[110,-560]],
];

// Bridges: built where a path crosses a river.
export const BRIDGES = [
  { x: 53, z: 701, yaw: 0.02, len: 46, w: 5.2, rise: 5.4 },
  { x: 97, z: -412, yaw: 0.1, len: 34, w: 4.2, rise: 4.2 },
];

export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Soft membership of a point in each region; index order matches REGIONS.
export function regionWeight(i, x, z) {
  const r = REGIONS[i];
  return 1 - smooth(r.r * 0.72, r.r * 1.12, Math.hypot(x - r.x, z - r.z));
}
export function regionAt(x, z) {
  let best = -1, bw = 0.35;
  for (let i = 0; i < REGIONS.length; i++) { const w = regionWeight(i, x, z); if (w > bw) { bw = w; best = i; } }
  return best;
}
