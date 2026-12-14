// Screenshot scenes behind ?shot=cover|move|preview|victory. Each stages a
// real mid-battle position through the game's own state (positions, damage,
// round, initiative, selection) so the frame is exactly what play looks like.
import { key } from './board.js';
import { refreshReachable } from './actions.js';
import { log } from './state.js';

function place(state, name, col, row, hp) {
  const unit = state.units.find((u) => u.name === name);
  unit.col = col; unit.row = row; unit.px = col; unit.py = row;
  if (hp !== undefined) unit.hp = hp;
  unit.facing = unit.team === 'hero' ? 1 : -1;
  return unit;
}
function setActive(state, name) {
  const unit = state.units.find((u) => u.name === name);
  state.turnIndex = state.order.indexOf(unit.id);
  state.order.forEach((id, i) => {
    const u = state.units.find((x) => x.id === id);
    u.acted = i < state.turnIndex;
  });
  state.phase = unit.team === 'hero' ? 'player' : 'ai';
  state.hasMoved = false;
  state.hasActed = false;
  state.mode = 'move';
  state.target = null;
  refreshReachable(state);
  return unit;
}
function midBattle(state) {
  state.round = 3;
  place(state, 'Bram', 3, 3, 34);
  place(state, 'Sella', 2, 2, 30);
  place(state, 'Corin', 2, 4, 22);
  place(state, 'Mira', 1, 3, 32);
  place(state, 'Ghor', 6, 3, 24);
  place(state, 'Vex', 6, 2, 13);
  place(state, 'Rusk', 6, 5, 16);
  place(state, 'Tamm', 8, 3, 20);
  place(state, 'Odessa', 8, 6, 18);
  place(state, 'Pell', 7, 5, 17);
  state.stats = { dealt: 38, taken: 17, hits: 6, misses: 2, kills: 0, lost: 0, healed: 0 };
  state.log = [];
  log(state, 'Sella hits Vex for 7 (13/20 HP)', '#9fd8a8');
  log(state, 'Ghor misses Bram (rolled 81 vs 74% — pine forest cover)', '#d8c690');
  log(state, 'Corin hits Ghor for 10 (24/34 HP)', '#9fd8a8');
  log(state, '— Round 3 —');
}

export function stageShot(state, shot) {
  state.shotFreeze = true;
  state.time = 2.4;
  if (shot === 'cover') {
    midBattle(state);
    const bram = setActive(state, 'Bram');
    bram.guard = true;
    state.hover = { col: 3, row: 3 };
    state.hoverUnit = bram;
    state.message = "Bram's turn — hold the crossing, flank Ghor, and mind Odessa's hexes.";
  } else if (shot === 'move') {
    midBattle(state);
    place(state, 'Sella', 1, 2, 30);
    place(state, 'Bram', 3, 3, 34);
    place(state, 'Mira', 0, 4, 32);
    setActive(state, 'Sella');
    const dest = state.reachable.get(key(2, 3)); // onto the hill: +1 bow range
    state.hover = { col: 2, row: 3 };
    state.hoverUnit = null;
    state.pathPreview = dest ? dest.path : null;
    state.message = "Sella's turn — blue tiles are her move (cost shown); the hill extends her bow range (red ticks).";
  } else if (shot === 'preview') {
    midBattle(state);
    place(state, 'Corin', 4, 4, 22); // in the forest
    place(state, 'Bram', 3, 3, 34);  // clear of the blast cross
    place(state, 'Ghor', 6, 3, 20);
    place(state, 'Vex', 6, 2, 13);
    place(state, 'Rusk', 6, 4, 12);
    setActive(state, 'Corin');
    state.mode = 'ability';
    state.target = state.units.find((u) => u.name === 'Ghor');
    state.hover = { col: 6, row: 3 };
    state.hoverUnit = state.target;
    state.message = 'Fireball preview — the blast cross catches Ghor, Vex and Rusk. Bram is safely clear.';
  } else if (shot === 'victory') {
    midBattle(state);
    for (const unit of state.units) {
      if (unit.team === 'enemy') { unit.alive = false; unit.hp = 0; unit.deathT = 2; }
    }
    place(state, 'Bram', 6, 3, 21);
    place(state, 'Sella', 5, 2, 24);
    place(state, 'Corin', 5, 4, 18);
    place(state, 'Mira', 4, 3, 27);
    setActive(state, 'Bram');
    state.round = 6;
    state.stats = { dealt: 151, taken: 64, hits: 19, misses: 5, kills: 6, lost: 0, healed: 26 };
    state.over = 'victory';
    state.phase = 'over';
    state.message = 'Victory! Press R to play again.';
    log(state, 'Victory! The ruinfield is yours.');
  }
}
