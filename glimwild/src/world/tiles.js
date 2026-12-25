// Terrain ids, object ids and which of them block the way.
export const T = { DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, PATH: 4, WOODS: 5, MUD: 6, DUNE: 7, SNOW: 8, HIGH: 9, NIGHT: 10, COBBLE: 11, BRIDGE: 12, ICE: 13 };
export const O = { NONE: 0, TALL: 1, TREE: 2, BUSH: 3, ROCK: 4, CRACK: 5, BRAMBLE: 6, FLOWER: 7, BERRY: 8, STUMP: 9, FENCE: 10, LAMP: 11, POT: 12, BIGROCK: 13, SOLID: 14, STAIRS: 15, REED: 16, CRATE: 17, BARREL: 18, GRAVE: 19, CACTUS: 20 };
export const REGIONS = ['meadow', 'woods', 'mire', 'dunes', 'coast', 'frost', 'crags', 'night'];
export const REGION_NAME = { meadow: 'Hearthmere Meadow', woods: 'Whisperwood', mire: 'Mudlark Mire', dunes: 'The Amber Dunes', coast: 'Saltglass Shore', frost: 'Frostpeak', crags: 'Thunder Crags', night: 'The Hush' };
/** [x0,y0,x1,y1] in pixels inside the tile, or null when it can be walked through. */
export const SOLID = { [O.TREE]: [3, 5, 13, 15], [O.BUSH]: [1, 3, 15, 15], [O.ROCK]: [1, 4, 15, 15], [O.CRACK]: [0, 1, 16, 16], [O.BRAMBLE]: [0, 1, 16, 16], [O.BERRY]: [1, 3, 15, 15], [O.STUMP]: [2, 4, 14, 14], [O.FENCE]: [0, 5, 16, 13], [O.LAMP]: [5, 8, 11, 14], [O.POT]: [2, 4, 14, 15], [O.BIGROCK]: [0, 0, 16, 16], [O.SOLID]: [0, 0, 16, 16], [O.CRATE]: [1, 3, 15, 15], [O.BARREL]: [2, 4, 14, 15], [O.GRAVE]: [2, 5, 14, 15], [O.CACTUS]: [3, 5, 13, 15] };
