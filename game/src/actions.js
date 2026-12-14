// Everything a unit can do and how it plays out over time: moving along a
// path, striking (with projectile / lunge, impact feedback that explains a
// miss, and the defender's counterattack), the four hero abilities, waiting,
// and the enemy AI taking its activation step by step.
import { BOARD, CLASSES, COUNTER_SCALE, HEAL_AMOUNT } from './config.js';
import { blastTiles, key, manhattan, reachableTiles, terrainAt, tileCenter, unitAt } from './board.js';
import { previewAttack, resolveStrike } from './combat.js';
import { activeUnit, addFloater, checkEnd, endActivation, log, recordStrike } from './state.js';
import { planEnemyTurn } from './ai.js';
import { sfx } from './audio.js';

export function refreshReachable(state) {
  const unit = activeUnit(state);
  state.reachable = unit && !state.hasMoved ? reachableTiles(state.units, unit) : new Map();
  state.reachableFor = unit ? `${unit.id}:${state.hasMoved}:${unit.col},${unit.row}` : '';
}

function animate(state, dur, onUpdate, onDone) {
  state.anim = { t: 0, dur, onUpdate, onDone };
  state.busy = true;
}
function wait(state, dur, onDone) {
  animate(state, dur, null, onDone);
}

function faceToward(unit, col) {
  if (col !== unit.col) unit.facing = col > unit.col ? 1 : -1;
}

export function moveAlongPath(state, unit, path, onDone) {
  if (!path || path.length <= 1) { onDone?.(); return; }
  sfx.move();
  const segments = path.length - 1;
  animate(state, segments * 0.17, (t) => {
    const pos = Math.min(segments - 0.0001, t * segments);
    const i = Math.floor(pos);
    const frac = pos - i;
    const a = path[i], b = path[i + 1];
    unit.px = a.col + (b.col - a.col) * frac;
    unit.py = a.row + (b.row - a.row) * frac;
    faceToward(unit, b.col);
  }, () => {
    const dest = path[path.length - 1];
    unit.col = dest.col; unit.row = dest.row;
    unit.px = dest.col; unit.py = dest.row;
    onDone?.();
  });
}

function impactFeedback(state, event) {
  const { attacker, defender } = event;
  recordStrike(state, event);
  if (event.hit) {
    defender.flash = 1;
    state.bursts.push({ col: defender.col, row: defender.row, t: 0, colour: '#ffb347' });
    addFloater(state, defender.col, defender.row, `-${event.dealt}`, '#ffd97a', event.dealt >= 10);
    if (event.dealt >= 9) state.shake = Math.min(1, event.dealt / 14);
    if (event.killed) {
      addFloater(state, defender.col, defender.row, 'FALLEN!', '#ff7a66', true);
      sfx.death();
    }
    state.message = `${attacker.name} hits ${defender.name} for ${event.dealt}` +
      (event.killed ? ` — ${defender.name} falls!` : `.`);
  } else {
    addFloater(state, defender.col, defender.row, 'MISS', '#d8c690', true);
    addFloater(state, defender.col, defender.row + 0.55, event.reason, '#f3ead8');
    sfx.miss();
    state.message = `Missed! Rolled ${event.roll} vs ${event.preview.hit}% — ${event.reason}.`;
  }
}

/** One strike with its animation, then the counterattack if one is owed. */
export function performStrike(state, attacker, defender, opts, onDone) {
  faceToward(attacker, defender.col);
  const ranged = attacker.range[1] > 1 || opts.projectile;
  const kind = opts.projectile || (attacker.cls === 'mage' || attacker.cls === 'hexer' ? 'magic' : 'arrow');
  const strike = () => {
    const event = resolveStrike(state.units, attacker, defender, state.random, opts);
    if (!event.ok) { state.message = event.reason; onDone?.(); return; }
    if (event.hit) (ranged ? (kind === 'magic' ? sfx.magic : sfx.arrow) : sfx.melee)();
    impactFeedback(state, event);
    wait(state, 0.62, () => {
      if (checkEnd(state)) { announceEnd(state); onDone?.(); return; }
      const counterOwed = event.preview.counter && defender.alive && attacker.alive;
      if (counterOwed) {
        log(state, `${defender.name} counterattacks!`);
        performStrike(state, defender, attacker,
          { dmgScale: COUNTER_SCALE, noCounter: true }, onDone);
      } else onDone?.();
    });
  };
  if (ranged) {
    const from = tileCenter(attacker.col, attacker.row);
    const to = tileCenter(defender.col, defender.row);
    const projectile = { fromX: from.x, fromY: from.y - 34, toX: to.x, toY: to.y - 26, t: 0, dur: 0.42, kind };
    state.projectiles.push(projectile);
    animate(state, 0.42, (t) => { projectile.t = t * 0.42; }, () => {
      state.projectiles = state.projectiles.filter((p) => p !== projectile);
      strike();
    });
  } else {
    const ox = attacker.px, oy = attacker.py;
    const dx = (defender.col - attacker.col) * 0.42, dy = (defender.row - attacker.row) * 0.42;
    animate(state, 0.34, (t) => {
      const lunge = Math.sin(t * Math.PI);
      attacker.px = ox + dx * lunge;
      attacker.py = oy + dy * lunge;
    }, () => { attacker.px = ox; attacker.py = oy; strike(); });
  }
}

function announceEnd(state) {
  if (state.over && !state.overAnnounced) {
    state.overAnnounced = true;
    (state.over === 'victory' ? sfx.win : sfx.lose)();
    state.message = state.over === 'victory' ? 'Victory! Press R to play again.' : 'Defeat. Press R to try again.';
  }
}

function finishPlayerAction(state) {
  state.target = null;
  state.mode = 'move';
  refreshReachable(state);
  if (state.over) return;
  if (state.hasMoved && state.hasActed) {
    endActivation(state);
    refreshReachable(state);
    if (activeUnit(state)?.team === 'hero') sfx.turn();
  } else if (state.hasActed) {
    state.message += ' You may still move, or press E to end the turn.';
  }
}

export function confirmAction(state) {
  const unit = activeUnit(state);
  const target = state.target;
  if (!unit || !target || state.hasActed || state.busy) return;
  if (state.mode === 'ability') { confirmAbility(state, unit, target); return; }
  const preview = previewAttack(state.units, unit, target);
  if (!preview.ok) { state.message = preview.reason; return; }
  state.hasActed = true;
  performStrike(state, unit, target, {}, () => finishPlayerAction(state));
}

function confirmAbility(state, unit, target) {
  const ability = CLASSES[unit.cls].ability;
  if (unit.cls === 'healer') {
    if (target.team !== 'hero' || manhattan(unit, target) > 3) {
      state.message = 'Mend needs an ally within 3 tiles.';
      return;
    }
    state.hasActed = true;
    unit.cooldown = ability.cooldown;
    faceToward(unit, target.col);
    const from = tileCenter(unit.col, unit.row);
    const to = tileCenter(target.col, target.row);
    const projectile = { fromX: from.x, fromY: from.y - 40, toX: to.x, toY: to.y - 26, t: 0, dur: 0.45, kind: 'heal' };
    state.projectiles.push(projectile);
    animate(state, 0.45, (t) => { projectile.t = t * 0.45; }, () => {
      state.projectiles = state.projectiles.filter((p) => p !== projectile);
      const healed = Math.min(HEAL_AMOUNT, target.maxHp - target.hp);
      target.hp += healed;
      state.stats.healed += healed;
      addFloater(state, target.col, target.row, `+${healed} HP`, '#63e6a4', true);
      state.bursts.push({ col: target.col, row: target.row, t: 0, colour: '#63e6a4' });
      log(state, `${unit.name} mends ${target.name} for ${healed} HP.`, '#9fd8a8');
      state.message = `${unit.name} mends ${target.name} for ${healed} HP.`;
      sfx.heal();
      wait(state, 0.5, () => finishPlayerAction(state));
    });
    return;
  }
  if (unit.cls === 'archer') {
    const preview = previewAttack(state.units, unit, target,
      { dmgScale: 0.7, hitBonus: 10, noCounter: true, label: 'Volley aim' });
    if (!preview.ok) { state.message = preview.reason; return; }
    state.hasActed = true;
    unit.cooldown = ability.cooldown;
    const splash = state.units.filter((u) => u.alive && u.team === 'enemy' && u !== target
      && manhattan(u, target) === 1);
    performStrike(state, unit, target,
      { dmgScale: 0.7, hitBonus: 10, noCounter: true, label: 'Volley aim' }, () => {
        let i = 0;
        const next = () => {
          if (i >= splash.length || checkEnd(state)) { announceEnd(state); finishPlayerAction(state); return; }
          const victim = splash[i++];
          if (!victim.alive) { next(); return; }
          performStrike(state, unit, victim,
            { dmgScale: 0.7, hitBonus: 10, noCounter: true, force: true, projectile: 'arrow', label: 'Volley aim' },
            () => wait(state, 0.25, next));
        };
        next();
      });
    return;
  }
  if (unit.cls === 'mage') {
    const preview = previewAttack(state.units, unit, target, { ignoreSight: true, ignoreCover: true });
    if (!preview.ok) { state.message = preview.reason; return; }
    state.hasActed = true;
    unit.cooldown = ability.cooldown;
    faceToward(unit, target.col);
    const from = tileCenter(unit.col, unit.row);
    const to = tileCenter(target.col, target.row);
    const projectile = { fromX: from.x, fromY: from.y - 46, toX: to.x, toY: to.y - 20, t: 0, dur: 0.5, kind: 'fire' };
    state.projectiles.push(projectile);
    sfx.magic();
    animate(state, 0.5, (t) => { projectile.t = t * 0.5; }, () => {
      state.projectiles = state.projectiles.filter((p) => p !== projectile);
      state.shake = 0.9;
      for (const tile of blastTiles(target.col, target.row)) {
        state.bursts.push({ col: tile.col, row: tile.row, t: 0, colour: '#ff8c32' });
      }
      const victims = state.units.filter((u) => u.alive && manhattan(u, target) <= 1);
      for (const victim of victims) {
        const event = resolveStrike(state.units, unit, victim, state.random,
          { force: true, autoHit: true, ignoreCover: true, ignoreSight: true, dmgBonus: 2, noCounter: true });
        impactFeedback(state, event);
      }
      if (!victims.length) state.message = 'The fireball scorches empty ground.';
      wait(state, 0.7, () => { checkEnd(state); announceEnd(state); finishPlayerAction(state); });
    });
  }
}

export function pressAbility(state) {
  const unit = activeUnit(state);
  if (!unit || state.phase !== 'player' || state.hasActed || state.busy || state.over) return;
  const ability = CLASSES[unit.cls].ability;
  if (unit.cooldown > 0) {
    state.message = `${ability.name} is ready in ${unit.cooldown} turn${unit.cooldown > 1 ? 's' : ''}.`;
    return;
  }
  if (state.mode === 'ability') { state.mode = 'move'; state.target = null; return; }
  if (unit.cls === 'knight') {
    // Shield Wall resolves immediately: self + adjacent allies gain Guard.
    state.hasActed = true;
    unit.cooldown = ability.cooldown;
    const guarded = state.units.filter((u) => u.alive && u.team === 'hero' && manhattan(u, unit) <= 1);
    for (const ally of guarded) {
      ally.guard = true;
      addFloater(state, ally.col, ally.row, '⛨ GUARD', '#9fd8ff');
      state.bursts.push({ col: ally.col, row: ally.row, t: 0, colour: '#9fd8ff' });
    }
    log(state, `${unit.name} raises Shield Wall — ${guarded.map((g) => g.name).join(', ')} guarded (+3 armour).`, '#9fd8ff');
    state.message = `Shield Wall! ${guarded.map((g) => g.name).join(', ')} gain +3 armour.`;
    sfx.guard();
    wait(state, 0.55, () => finishPlayerAction(state));
    return;
  }
  state.mode = 'ability';
  state.target = null;
  sfx.select();
  state.message = `${ability.name}: ${ability.blurb}`;
}

export function pressWait(state) {
  if (state.phase !== 'player' || state.busy || state.over) return;
  const unit = activeUnit(state);
  log(state, `${unit.name} waits.`);
  state.target = null;
  state.mode = 'move';
  endActivation(state);
  refreshReachable(state);
}

export function clickTile(state, col, row) {
  if (state.over || state.busy || state.phase !== 'player' || state.showHelp) return;
  const unit = activeUnit(state);
  if (!unit) return;
  const clicked = unitAt(state.units, col, row);

  if (clicked && clicked !== unit) {
    const wantsAlly = state.mode === 'ability' && unit.cls === 'healer';
    if ((clicked.team === 'enemy' && !wantsAlly) || (clicked.team === 'hero' && wantsAlly)) {
      if (state.target === clicked) { confirmAction(state); return; }
      state.target = clicked;
      sfx.select();
      const preview = state.mode === 'ability' ? null : previewAttack(state.units, unit, clicked);
      state.message = preview && !preview.ok ? preview.reason
        : `${clicked.name} selected — click again or press Enter to confirm.`;
      return;
    }
    state.message = clicked.team === 'hero'
      ? `${clicked.name} (${CLASSES[clicked.cls].label}) — ${clicked.hp}/${clicked.maxHp} HP. Their turn comes in the order above.`
      : `${clicked.name} (${CLASSES[clicked.cls].label}) — ${clicked.hp}/${clicked.maxHp} HP.`;
    return;
  }
  if (state.hasActed && state.hasMoved) return;
  if (!state.hasMoved && state.mode === 'move') {
    const node = state.reachable.get(key(col, row));
    if (node && (col !== unit.col || row !== unit.row)) {
      state.hasMoved = true;
      state.target = null;
      state.pathPreview = null;
      moveAlongPath(state, unit, node.path, () => {
        const terrain = terrainAt(unit.col, unit.row);
        state.message = state.hasActed
          ? `${unit.name} repositions onto ${terrain.name.toLowerCase()}.`
          : `${unit.name} moves to ${terrain.name.toLowerCase()} — now attack, use an ability, or Wait.`;
        finishPlayerAction(state);
      });
      return;
    }
  }
  const terrain = terrainAt(col, row);
  state.message = !Number.isFinite(terrain.move)
    ? 'The river is impassable — funnel the enemy around it.'
    : state.hasMoved ? 'Already moved this turn. Attack, use an ability, or Wait (E).'
    : `Too far — ${unit.name} moves ${unit.move} (forest, hills and ruins cost 2).`;
}

function runEnemyActivation(state, unit) {
  const plan = planEnemyTurn(state, unit);
  const afterMove = () => {
    refreshReachable(state);
    if (plan.target && plan.target.alive && !state.over) {
      const preview = previewAttack(state.units, unit, plan.target);
      if (preview.ok) {
        performStrike(state, unit, plan.target, {}, () => {
          if (!state.over) { endActivation(state); refreshReachable(state); }
        });
        return;
      }
    }
    if (!plan.target) log(state, `${unit.name} advances.`);
    wait(state, 0.35, () => { endActivation(state); refreshReachable(state); });
  };
  if (plan.path.length > 1) moveAlongPath(state, unit, plan.path, afterMove);
  else afterMove();
}

/** Advance animations, effects and the enemy phase by dt seconds. */
export function update(state, dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 2.4);
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < f.life);
  for (const b of state.bursts) b.t += dt;
  state.bursts = state.bursts.filter((b) => b.t < 0.45);
  for (const u of state.units) {
    u.flash = Math.max(0, u.flash - dt * 2.6);
    if (!u.alive) u.deathT += dt;
  }
  if (state.anim) {
    const anim = state.anim;
    anim.t += dt;
    const t = Math.min(1, anim.t / anim.dur);
    anim.onUpdate?.(t);
    if (t >= 1) {
      state.anim = null;
      state.busy = false;
      anim.onDone?.();
    }
    return;
  }
  state.busy = false;
  if (state.phase === 'ai' && !state.over) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const unit = activeUnit(state);
      if (unit && unit.alive) runEnemyActivation(state, unit);
      else { endActivation(state); refreshReachable(state); }
    }
  }
}

export { BOARD };
