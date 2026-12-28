// What the person is looking at right now. Not saved.
export const V = { period: '1d', day: null, time: null, sel: null, cls: 'stock', view: 'map', sort: ['cap', -1], q: '', metro: 'New York', skyline: 'value', group: 'big' };
export const go = h => { location.hash = h; };
export const openAsset = a => go('asset-' + a.id.replace(/[^a-z0-9-]/g, '-'));
