export async function play(g, id, a) { if (id === 'fish') { const { Fishing } = await import('./fish.js'); return g.run(new Fishing(g, a)); } g.toast('(' + id + ')'); }
