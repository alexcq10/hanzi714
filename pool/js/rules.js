// Eight-ball rules, kept apart from drawing and input so they can be tested.
export const groupOf = id => id === 8 ? 'eight' : id < 8 ? 'solids' : 'stripes';
const other = g => g === 'solids' ? 'stripes' : 'solids';

export const newGame = mode => ({ mode, turn: 0, groups: [null, null], breaking: true, inHand: true, kitchen: true, shots: 0, winner: null, reason: '' });
export const left = (balls, g) => balls.filter(b => b.id && groupOf(b.id) === g && b.state === 'on').length;

// Which balls may be struck first
export function legal(game, balls) {
  const on = balls.filter(b => b.id && b.state === 'on').map(b => b.id);
  if (game.mode === 'practice') return on;
  const g = game.groups[game.turn];
  if (!g) return on.filter(i => i !== 8 || game.breaking);
  const mine = on.filter(i => groupOf(i) === g);
  return mine.length ? mine : [8];
}

// shot = { first: id|null, potted: [ids], railAfter: bool, legal: [ids], railBalls: n }
// Returns { game, message, foul, respot8, again }
export function judge(game, shot) {
  const g = { ...game, groups: [...game.groups], breaking: false, inHand: false, kitchen: false, shots: game.shots + 1 };
  const scratch = shot.potted.includes(0), objects = shot.potted.filter(i => i);
  if (game.mode === 'practice') {
    g.inHand = scratch;
    return { game: g, foul: scratch, again: true, message: scratch ? 'Cue ball in the pocket. Place it anywhere.' : '' };
  }
  const me = game.turn, name = i => game.mode === 'cpu' ? ['You', 'Computer'][i] : ['Player 1', 'Player 2'][i];
  let foul = '';
  if (scratch) foul = 'Cue ball in the pocket';
  else if (shot.first === null) foul = 'No ball hit';
  else if (!shot.legal.includes(shot.first)) foul = shot.first === 8 ? 'Hit the 8 first' : 'Hit the wrong ball first';
  else if (!objects.length && !shot.railAfter) foul = 'No ball reached a cushion';

  let respot8 = false;
  if (objects.includes(8)) {
    if (game.breaking) respot8 = true;
    else {
      const ok = !foul && shot.legal.length === 1 && shot.legal[0] === 8;
      g.winner = ok ? me : 1 - me;
      g.reason = ok ? 'Potted the 8 ball' : foul ? `${foul} while potting the 8` : 'The 8 went down too early';
      return { game: g, foul: !!foul, again: false, message: '' };
    }
  }
  const mineDown = objects.filter(i => i !== 8);
  let again = false, message = '';
  if (!game.breaking && !game.groups[me] && mineDown.length && !foul) {
    const mine = groupOf(mineDown[0]);
    g.groups[me] = mine; g.groups[1 - me] = other(mine);
    message = `${name(me)}: ${mine}`;
    again = true;
  } else if (!foul) {
    again = game.breaking || !game.groups[me] ? objects.length > 0 : mineDown.some(i => groupOf(i) === game.groups[me]);
  }
  if (foul) { g.inHand = true; again = false; message = `${foul}. Ball in hand.`; }
  if (!again) g.turn = 1 - me;
  return { game: g, foul: !!foul, again, respot8, message };
}
