// Combat maths: the honest preview a player reads before committing (hit %
// with every modifier named, damage after armour and cover, the counterattack
// coming back), and the resolution that rolls against exactly those numbers —
// so a miss always explains itself ("rolled 81 vs 74% — forest cover").
import {
  CLASSES, COUNTER_SCALE, FLANK_DMG, FLANK_HIT, GUARD_ARMOUR, HILL_DMG, HILL_HIT,
} from './config.js';
import { inRangeFrom, manhattan, sightBlocker, terrainAt } from './board.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** An ally of the attacker standing beside the defender: flanking support. */
export function flankerFor(units, attacker, defender) {
  return units.find((u) => u.alive && u !== attacker && u.team === attacker.team
    && manhattan(u, defender) === 1) || null;
}

export function armourOf(unit) {
  return unit.armour + terrainAt(unit.col, unit.row).armour + (unit.guard ? GUARD_ARMOUR : 0);
}

/**
 * Full preview of attacker -> defender. `opts` tweaks it for abilities:
 * {dmgScale, hitBonus, ignoreCover, noCounter, label}. Returns null fields
 * plus a `blocked` reason when the shot cannot be taken at all.
 */
export function previewAttack(units, attacker, defender, opts = {}) {
  const dist = manhattan(attacker, defender);
  const ranged = attacker.range[1] > 1;
  if (!opts.force && !inRangeFrom(attacker, attacker.col, attacker.row, defender)) {
    return { ok: false, reason: dist < attacker.range[0]
      ? `Too close — ${CLASSES[attacker.cls].label} needs range ${attacker.range[0]}+`
      : `Out of range (${dist} tiles, max ${attacker.range[1]}${terrainAt(attacker.col, attacker.row).high && ranged ? '+1 hill' : ''})` };
  }
  if (ranged && !opts.ignoreSight && !opts.force) {
    const blocker = sightBlocker(attacker.col, attacker.row, defender.col, defender.row);
    if (blocker) return { ok: false, reason: `Sight blocked by ${blocker.terrain.name.toLowerCase()} — reposition for a clear shot` };
  }

  const notes = [];
  let hit = attacker.acc;
  notes.push({ label: 'Base aim', value: attacker.acc });
  const flanker = flankerFor(units, attacker, defender);
  if (flanker) { hit += FLANK_HIT; notes.push({ label: `Flanked by ${flanker.name}`, value: FLANK_HIT }); }
  if (terrainAt(attacker.col, attacker.row).high) { hit += HILL_HIT; notes.push({ label: 'High ground', value: HILL_HIT }); }
  if (opts.hitBonus) { hit += opts.hitBonus; notes.push({ label: opts.label || 'Ability', value: opts.hitBonus }); }
  const cover = opts.ignoreCover ? 0 : terrainAt(defender.col, defender.row).cover;
  if (cover) { hit -= cover; notes.push({ label: `${terrainAt(defender.col, defender.row).name} cover`, value: -cover }); }
  if (defender.evade) { hit -= defender.evade; notes.push({ label: `${defender.name} is evasive`, value: -defender.evade }); }
  hit = clamp(hit, 30, 97);

  let raw = attacker.atk * (opts.dmgScale ?? 1);
  if (flanker) raw += FLANK_DMG;
  if (terrainAt(attacker.col, attacker.row).high) raw += HILL_DMG;
  if (opts.dmgBonus) raw += opts.dmgBonus;
  const soak = attacker.cls === 'mage' || opts.ignoreCover
    ? Math.floor(armourOf(defender) / 2) : armourOf(defender);
  const dmg = Math.max(1, Math.round(raw) - soak);

  // Counterattack: defender survives and can reach the attacker from its tile.
  let counter = null;
  if (!opts.noCounter && defender.hp > dmg
      && inRangeFrom(defender, defender.col, defender.row, attacker)
      && !(defender.range[1] > 1 && sightBlocker(defender.col, defender.row, attacker.col, attacker.row))) {
    const c = previewAttack(units, defender, attacker, { dmgScale: COUNTER_SCALE, noCounter: true });
    if (c.ok) counter = { hit: c.hit, dmg: c.dmg };
  }
  return { ok: true, hit, dmg, soak, notes, counter, flanker, cover };
}

/** Why a previewed shot missed, in words a player can act on next turn. */
export function missReason(preview, defender) {
  const negatives = preview.notes.filter((n) => n.value < 0).sort((a, b) => a.value - b.value);
  if (negatives.length) return negatives[0].label.toLowerCase();
  return `${defender.name} dodged`;
}

/**
 * Resolve one strike against its preview. Mutates defender HP, returns an
 * event describing exactly what happened for animation, log and statistics.
 */
export function resolveStrike(units, attacker, defender, random, opts = {}) {
  const preview = previewAttack(units, attacker, defender, opts);
  if (!preview.ok) return { ok: false, reason: preview.reason };
  const roll = opts.autoHit ? 0 : 1 + Math.floor(random() * 100);
  const hit = opts.autoHit ? true : roll <= preview.hit;
  let dealt = 0;
  let killed = false;
  if (hit) {
    dealt = Math.min(defender.hp, preview.dmg);
    defender.hp -= dealt;
    if (defender.hp <= 0) { defender.hp = 0; defender.alive = false; killed = true; }
  }
  return {
    ok: true, attacker, defender, preview, roll, hit, dealt, killed,
    reason: hit ? null : missReason(preview, defender),
  };
}
