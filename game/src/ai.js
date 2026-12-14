// Enemy brain: for the acting unit, score every tile it can reach against
// every hero it could strike from there — expected damage, a kill bonus,
// cover and high ground for itself, a penalty for standing in the open next
// to Bram — then walk the best plan. If nobody is reachable, advance toward
// the nearest hero and take the safest tile on the way.
import { previewAttack } from './combat.js';
import { inRangeFrom, manhattan, reachableTiles, sightBlocker, terrainAt } from './board.js';

function tileSafety(state, unit, col, row) {
  const t = terrainAt(col, row);
  let score = t.cover * 0.12 + t.armour * 1.5 + (t.high ? 3 : 0);
  // Standing beside a healthy hero invites a counter + flank next round.
  for (const hero of state.units) {
    if (!hero.alive || hero.team !== 'hero') continue;
    if (Math.abs(hero.col - col) + Math.abs(hero.row - row) === 1) score -= 4;
  }
  return score;
}

export function planEnemyTurn(state, unit) {
  const heroes = state.units.filter((u) => u.alive && u.team === 'hero');
  const reachable = reachableTiles(state.units, unit);
  let best = null;

  for (const node of reachable.values()) {
    const safety = tileSafety(state, unit, node.col, node.row);
    for (const hero of heroes) {
      if (!inRangeFrom(unit, node.col, node.row, hero)) continue;
      if (unit.range[1] > 1 && sightBlocker(node.col, node.row, hero.col, hero.row)) continue;
      // Preview from the destination tile, not the current one.
      const saved = { col: unit.col, row: unit.row };
      unit.col = node.col; unit.row = node.row;
      const preview = previewAttack(state.units, unit, hero);
      unit.col = saved.col; unit.row = saved.row;
      if (!preview.ok) continue;
      const expected = (preview.hit / 100) * Math.min(preview.dmg, hero.hp);
      let score = expected * 2 + safety - node.cost * 0.15;
      if (preview.dmg >= hero.hp) score += 14;                    // secure the kill
      if (hero.cls === 'healer' || hero.cls === 'mage') score += 2.5; // hunt the fragile
      if (preview.counter) score -= (preview.counter.hit / 100) * preview.counter.dmg * 0.8;
      if (!best || score > best.score) best = { score, node, target: hero };
    }
  }
  if (best) return { path: best.node.path, dest: best.node, target: best.target };

  // Nobody in reach: close the distance, preferring cover on arrival.
  let fallback = null;
  for (const node of reachable.values()) {
    const nearest = Math.min(...heroes.map((h) => Math.abs(h.col - node.col) + Math.abs(h.row - node.row)));
    const score = -nearest * 3 + tileSafety(state, unit, node.col, node.row) - node.cost * 0.1;
    if (!fallback || score > fallback.score) fallback = { score, node };
  }
  return { path: fallback.node.path, dest: fallback.node, target: null };
}
