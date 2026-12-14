// Battle state and the turn machine: roster, initiative order (fastest unit
// first, one activation each per round), who is acting, what they have spent,
// the combat log, floating feedback text and the running statistics that the
// victory / defeat screen reports.
import { CLASSES, ENEMIES, HEROES } from './config.js';

let nextId = 1;
function makeUnit([cls, name, col, row], team) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, team, col, row,
    hp: c.hp, maxHp: c.hp, atk: c.atk, armour: c.armour, move: c.move,
    range: c.range, acc: c.acc, evade: c.evade, speed: c.speed,
    alive: true, guard: false, cooldown: 0, acted: false,
    // Render-only position (pixels, tile units) so movement can slide.
    px: col, py: row, flash: 0, deathT: 0, facing: team === 'hero' ? 1 : -1,
  };
}

export function createBattle(random) {
  nextId = 1;
  const units = [
    ...HEROES.map((h) => makeUnit(h, 'hero')),
    ...ENEMIES.map((e) => makeUnit(e, 'enemy')),
  ];
  const state = {
    random, units,
    round: 1,
    order: [],          // unit ids in initiative order for this round
    turnIndex: 0,
    phase: 'player',    // player | ai | anim | over
    mode: 'move',       // move | target | ability (player sub-state)
    hover: null,        // {col,row} under the cursor
    hoverUnit: null,
    target: null,       // enemy/ally selected for preview
    reachable: new Map(),
    pathPreview: null,
    log: [],
    floaters: [],       // {x,y,text,colour,t,life} in tile coords
    projectiles: [],    // {fromX,fromY,toX,toY,t,dur,kind}
    bursts: [],         // {col,row,t,colour} impact rings
    anim: null,         // current movement / strike animation
    aiPlan: null,
    aiTimer: 0,
    message: '',
    shake: 0,
    time: 0,
    over: null,         // 'victory' | 'defeat'
    stats: { dealt: 0, taken: 0, hits: 0, misses: 0, kills: 0, lost: 0, healed: 0 },
    uiButtons: [],
    showHelp: false,
    shotFreeze: false,
  };
  beginRound(state);
  log(state, 'The Ashen Company holds the ruinfield. Defeat all 6 enemies!');
  return state;
}

export function log(state, text, colour) {
  state.log.push({ text, colour: colour || null });
  if (state.log.length > 30) state.log.shift();
}

export function activeUnit(state) {
  const id = state.order[state.turnIndex];
  return state.units.find((u) => u.id === id) || null;
}

export function aliveTeam(state, team) {
  return state.units.filter((u) => u.alive && u.team === team);
}

/** Sort by speed (heroes win ties), reset per-round flags, start first turn. */
export function beginRound(state) {
  for (const u of state.units) u.acted = false;
  state.order = state.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.team === b.team ? a.id - b.id : a.team === 'hero' ? -1 : 1))
    .map((u) => u.id);
  state.turnIndex = 0;
  startActivation(state);
}

export function startActivation(state) {
  const unit = activeUnit(state);
  state.target = null;
  state.mode = 'move';
  state.hasMoved = false;
  state.hasActed = false;
  state.pathPreview = null;
  if (!unit) return;
  unit.guard = false; // Guard lasts until the guarded unit's own next turn
  if (unit.cooldown > 0) unit.cooldown -= 1;
  state.phase = unit.team === 'hero' ? 'player' : 'ai';
  state.aiTimer = 0.55;
  state.aiPlan = null;
  state.message = unit.team === 'hero'
    ? `${unit.name}'s turn — click a blue tile to move, an enemy to preview an attack.`
    : `${unit.name} (${CLASSES[unit.cls].label}) is moving…`;
}

/** Advance to the next living unit; wrap into a new round when all acted. */
export function endActivation(state) {
  const unit = activeUnit(state);
  if (unit) unit.acted = true;
  if (checkEnd(state)) return;
  do {
    state.turnIndex += 1;
    if (state.turnIndex >= state.order.length) {
      state.round += 1;
      log(state, `— Round ${state.round} —`);
      beginRound(state);
      return;
    }
  } while (!activeUnit(state)?.alive);
  startActivation(state);
}

export function checkEnd(state) {
  if (state.over) return true;
  if (aliveTeam(state, 'enemy').length === 0) {
    state.over = 'victory';
    state.phase = 'over';
    log(state, 'Victory! The ruinfield is yours.');
    return true;
  }
  if (aliveTeam(state, 'hero').length === 0) {
    state.over = 'defeat';
    state.phase = 'over';
    log(state, 'Defeat. The banner falls…');
    return true;
  }
  return false;
}

export function addFloater(state, col, row, text, colour, big = false) {
  state.floaters.push({ x: col, y: row, text, colour, t: 0, life: big ? 1.6 : 1.25, big });
}

export function recordStrike(state, event) {
  const { attacker, defender } = event;
  if (attacker.team === 'hero') {
    if (event.hit) { state.stats.hits += 1; state.stats.dealt += event.dealt; }
    else state.stats.misses += 1;
    if (event.killed) state.stats.kills += 1;
  } else if (event.hit) {
    state.stats.taken += event.dealt;
    if (event.killed) state.stats.lost += 1;
  }
  if (event.hit) {
    log(state, `${attacker.name} hits ${defender.name} for ${event.dealt}` +
      (event.killed ? ` — ${defender.name} falls!` : ` (${defender.hp}/${defender.maxHp} HP)`),
      attacker.team === 'hero' ? '#9fd8a8' : '#ff9a8a');
  } else {
    log(state, `${attacker.name} misses ${defender.name} (rolled ${event.roll} vs ${event.preview.hit}% — ${event.reason})`,
      '#d8c690');
  }
}
