// Heads-up display: title and objective header, the initiative turn-order
// bar with a portrait chip per unit, the side panel (active unit card, the
// attack/ability preview with every modifier named, action buttons, combat
// log, terrain legend), the message line, help and victory/defeat screens.
import { BOARD, CLASSES, HEAL_AMOUNT, PALETTE, PANEL, VIEW } from './config.js';
import { terrainAt } from './board.js';
import { armourOf, previewAttack } from './combat.js';
import { activeUnit, aliveTeam } from './state.js';
import { drawFigure } from './figures.js';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panelBox(ctx, x, y, w, h, fill = 'rgba(30,36,56,0.92)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
}
function text(ctx, str, x, y, size, colour, { bold = false, align = 'left', font = 'Georgia, serif' } = {}) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxWidth, size, colour, lineH = size + 5) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(ctx, line.trim(), x, yy, size, colour);
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, colour);
  return yy + lineH;
}
function hpBar(ctx, x, y, w, unit, h = 9) {
  ctx.fillStyle = 'rgba(10,12,18,0.85)';
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#63e6a4' : frac > 0.25 ? '#e8b64c' : '#ff6a55';
  if (frac > 0) { rr(ctx, x + 1, y + 1, Math.max(6, (w - 2) * frac), h - 2, (h - 2) / 2); ctx.fill(); }
}

function drawHeader(ctx, state) {
  // Banner mark + title.
  ctx.fillStyle = '#7c2a20';
  ctx.beginPath();
  ctx.moveTo(24, 8); ctx.lineTo(52, 8); ctx.lineTo(52, 34); ctx.lineTo(38, 27); ctx.lineTo(24, 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '✦', 38, 26, 17, PALETTE.goldBright, { bold: true, align: 'center' });
  text(ctx, 'EMBERBANNER', 62, 30, 27, PALETTE.ink, { bold: true });
  text(ctx, 'turn-based tactics on the ruinfield', 63, 47, 12.5, PALETTE.dim);
  const foes = aliveTeam(state, 'enemy').length;
  const heroes = aliveTeam(state, 'hero').length;
  panelBox(ctx, 430, 8, 420, 44, 'rgba(24,29,46,0.9)');
  text(ctx, `⚔  Defeat the Ashen Company — ${foes} of 6 enemies remain`, 640, 28, 16.5, PALETTE.ink, { bold: true, align: 'center' });
  text(ctx, `Your banner: ${heroes} of 4 heroes standing`, 640, 46, 12.5, PALETTE.dim, { align: 'center' });
  panelBox(ctx, 1052, 8, 204, 44, 'rgba(24,29,46,0.9)');
  text(ctx, `ROUND ${state.round}`, 1154, 28, 18, PALETTE.goldBright, { bold: true, align: 'center' });
  const phase = state.over ? (state.over === 'victory' ? 'Victory!' : 'Defeat')
    : state.phase === 'player' ? 'Your move' : 'Enemy move';
  text(ctx, phase, 1154, 46, 12.5, state.phase === 'player' ? PALETTE.good : PALETTE.bad, { align: 'center' });
}

function drawTurnOrder(ctx, state) {
  text(ctx, 'TURN', 24, 78, 13, PALETTE.gold, { bold: true });
  text(ctx, 'ORDER', 24, 94, 13, PALETTE.gold, { bold: true });
  text(ctx, 'fastest first →', 24, 108, 10.5, PALETTE.faint);
  const x0 = 96, w = (VIEW.width - x0 - 24) / state.order.length;
  state.order.forEach((id, i) => {
    const unit = state.units.find((u) => u.id === id);
    const x = x0 + i * w;
    const isActive = i === state.turnIndex && !state.over;
    ctx.fillStyle = isActive ? 'rgba(92,72,28,0.95)' : 'rgba(30,36,56,0.88)';
    rr(ctx, x + 2, 58, w - 4, 50, 9); ctx.fill();
    ctx.strokeStyle = isActive ? PALETTE.goldBright : unit.team === 'hero' ? 'rgba(79,163,227,0.65)' : 'rgba(227,93,79,0.65)';
    ctx.lineWidth = isActive ? 2.6 : 1.4;
    rr(ctx, x + 2, 58, w - 4, 50, 9); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 24, 83, 19, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = unit.team === 'hero' ? '#274b6e' : '#6e2f27';
    ctx.fillRect(x + 4, 62, 40, 42);
    drawFigure(ctx, unit.cls, x + 24, 103, 0.62, {
      facing: unit.facing, dim: !unit.alive || (unit.acted && !isActive),
      alpha: unit.alive ? 1 : 0.35,
    });
    ctx.restore();
    text(ctx, unit.name, x + 47, 79, 13.5, unit.alive ? PALETTE.ink : PALETTE.faint, { bold: true });
    text(ctx, CLASSES[unit.cls].label, x + 47, 93, 10.5, PALETTE.dim);
    hpBar(ctx, x + 47, 97, w - 54, unit, 6);
    if (!unit.alive) text(ctx, '✕', x + w - 14, 76, 15, PALETTE.bad, { bold: true, align: 'center' });
    else if (unit.acted && !isActive) text(ctx, '✓', x + w - 14, 76, 14, PALETTE.dim, { bold: true, align: 'center' });
    if (isActive) {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 7, 110); ctx.lineTo(x + w / 2 + 7, 110); ctx.lineTo(x + w / 2, 118);
      ctx.closePath(); ctx.fill();
    }
  });
}

function statChip(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(16,20,32,0.75)';
  rr(ctx, x, y, 62, 34, 7); ctx.fill();
  text(ctx, label, x + 31, y + 13, 9.5, PALETTE.faint, { bold: true, align: 'center' });
  text(ctx, value, x + 31, y + 28, 15, PALETTE.ink, { bold: true, align: 'center' });
}

function drawActiveCard(ctx, state) {
  const unit = activeUnit(state);
  const { x, y, width } = PANEL;
  panelBox(ctx, x, y, width, 112);
  if (!unit) return;
  // Portrait.
  ctx.save();
  rr(ctx, x + 12, y + 12, 88, 88, 10); ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + 112);
  grad.addColorStop(0, unit.team === 'hero' ? '#2c5f8f' : '#8f3a2c');
  grad.addColorStop(1, '#1b2033');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 12, y + 12, 88, 88);
  drawFigure(ctx, unit.cls, x + 61, y + 98, 1.28, { facing: unit.facing });
  ctx.restore();
  ctx.strokeStyle = unit.team === 'hero' ? PALETTE.hero : PALETTE.enemy;
  ctx.lineWidth = 2;
  rr(ctx, x + 12, y + 12, 88, 88, 10); ctx.stroke();

  text(ctx, unit.name, x + 116, y + 34, 26, PALETTE.ink, { bold: true });
  text(ctx, `${CLASSES[unit.cls].label} · ${unit.team === 'hero' ? 'your banner' : 'Ashen Company'}${unit.guard ? ' · ⛨ Guarded' : ''}`,
    x + 196, y + 34, 14, PALETTE.dim);
  hpBar(ctx, x + 116, y + 44, 250, unit, 13);
  text(ctx, `${unit.hp} / ${unit.maxHp} HP`, x + 374, y + 55, 14, PALETTE.ink, { bold: true });
  const range = unit.range[0] === unit.range[1] ? String(unit.range[0]) : `${unit.range[0]}–${unit.range[1]}`;
  const stats = [['MOVE', unit.move], ['RANGE', range], ['ATK', unit.atk], ['ARMOUR', armourOf(unit)], ['AIM', unit.acc + '%'], ['SPEED', unit.speed]];
  stats.forEach(([label, value], i) => statChip(ctx, x + 116 + i * 68, y + 66, label, String(value)));
  // Spent-action pips.
  if (unit.team === 'hero' && !state.over) {
    text(ctx, state.hasMoved ? '● moved' : '○ move ready', x + width - 16, y + 30, 12.5,
      state.hasMoved ? PALETTE.faint : PALETTE.move, { align: 'right', bold: true });
    text(ctx, state.hasActed ? '● acted' : '○ action ready', x + width - 16, y + 48, 12.5,
      state.hasActed ? PALETTE.faint : PALETTE.goldBright, { align: 'right', bold: true });
  }
}

function previewLines(ctx, state, unit, target, px, py, width) {
  const ability = state.mode === 'ability';
  let title, big, notes = [], extra = [];
  if (ability && unit.cls === 'healer') {
    title = `✦ Mend → ${target.name}`;
    big = `+${Math.min(HEAL_AMOUNT, target.maxHp - target.hp)} HP`;
    extra = [`${target.name}: ${target.hp} → ${Math.min(target.maxHp, target.hp + HEAL_AMOUNT)} HP. No counter, no roll — it just works.`];
  } else if (ability && unit.cls === 'mage') {
    const victims = state.units.filter((u) => u.alive
      && Math.abs(u.col - target.col) + Math.abs(u.row - target.row) <= 1);
    title = `✦ Fireball → ${target.col + 1},${target.row + 1} blast cross`;
    big = `${unit.atk + 2} fire dmg`;
    notes = [{ label: 'Ignores cover, arcs over trees', value: 0 }];
    extra = victims.map((v) => {
      const dmg = Math.max(1, unit.atk + 2 - Math.floor(armourOf(v) / 2));
      return `${v.team === 'hero' ? '⚠ ALLY' : 'Hits'} ${v.name} for ${dmg}${dmg >= v.hp ? ' — KILLS' : ''}`;
    });
    if (!victims.length) extra = ['Nobody in the blast. Aim at a cluster!'];
  } else {
    const opts = ability && unit.cls === 'archer'
      ? { dmgScale: 0.7, hitBonus: 10, noCounter: true, label: 'Volley aim' } : {};
    const p = previewAttack(state.units, unit, target, opts);
    title = `${ability ? '✦ Volley' : '⚔ Attack'}: ${unit.name} → ${target.name} (${CLASSES[target.cls].label})`;
    if (!p.ok) {
      text(ctx, title, px, py, 16.5, PALETTE.ink, { bold: true });
      wrap(ctx, '✕ ' + p.reason, px, py + 28, width, 15, PALETTE.bad);
      return;
    }
    big = `${p.hit}% hit · ${p.dmg} dmg`;
    notes = p.notes;
    if (p.dmg >= target.hp) extra.push(`☠ Lethal — ${target.name} has only ${target.hp} HP.`);
    if (p.counter) extra.push(`↩ Counter: ${target.name} strikes back for ${p.counter.dmg} dmg at ${p.counter.hit}% if they survive.`);
    else if (!ability) extra.push('↩ No counter — they cannot reach you from there.');
    if (ability && unit.cls === 'archer') {
      const splash = state.units.filter((u) => u.alive && u.team === 'enemy' && u !== target
        && Math.abs(u.col - target.col) + Math.abs(u.row - target.row) === 1);
      extra.push(splash.length ? `Splash hits: ${splash.map((s) => s.name).join(', ')}.` : 'No enemies beside the target to splash.');
    }
  }
  text(ctx, title, px, py, 16.5, PALETTE.ink, { bold: true });
  text(ctx, big, px + width, py + 2, 21, PALETTE.goldBright, { bold: true, align: 'right' });
  let yy = py + 24;
  for (const note of notes.slice(0, 5)) {
    const sign = note.value > 0 ? `+${note.value}` : note.value < 0 ? `${note.value}` : '';
    text(ctx, `• ${note.label}`, px + 4, yy, 13.5, PALETTE.dim);
    text(ctx, sign, px + width - 4, yy, 13.5, note.value < 0 ? PALETTE.bad : PALETTE.good, { bold: true, align: 'right' });
    yy += 18;
  }
  for (const line of extra.slice(0, 3)) yy = wrap(ctx, line, px + 4, yy + 2, width - 8, 13.5, PALETTE.ink, 17);
  return yy;
}

function drawPreviewBox(ctx, state) {
  const unit = activeUnit(state);
  const { x, width } = PANEL;
  const y = PANEL.y + 120, h = 168;
  panelBox(ctx, x, y, width, h, 'rgba(24,29,46,0.94)');
  const px = x + 16, pw = width - 32;
  const target = state.target || (state.phase === 'player' && state.hoverUnit
    && state.hoverUnit.team !== unit?.team && !state.hasActed ? state.hoverUnit : null);
  if (unit && target && target.alive && !state.over) {
    previewLines(ctx, state, unit, target, px, y + 30, pw);
    text(ctx, state.target ? 'Click the target again or press Enter to confirm · Esc cancels'
      : 'Click the enemy to lock this preview', px, y + h - 12, 12, PALETTE.faint);
  } else if (state.mode === 'ability' && unit) {
    const ability = CLASSES[unit.cls].ability;
    text(ctx, `✦ ${ability.name}`, px, y + 30, 17, PALETTE.ability, { bold: true });
    wrap(ctx, ability.blurb, px, y + 56, pw, 14.5, PALETTE.ink);
    text(ctx, unit.cls === 'healer' ? 'Click a wounded ally in the purple ring.'
      : 'Click an enemy (or tile) in the purple ring.', px, y + h - 12, 12.5, PALETTE.faint);
  } else {
    text(ctx, 'How this turn works', px, y + 28, 16, PALETTE.gold, { bold: true });
    const lines = unit?.team === 'hero'
      ? ['1  Move: blue tiles show reach (number = terrain cost). The dotted line is your path.',
         '2  Attack: red corner-ticks mark weapon range. Hover an enemy for the honest odds.',
         '3  Positioning wins: flank (+15% hit), hills (+range), forest cover (−25% to be hit).']
      : ['The Ashen Company hunts your fragile heroes first, prefers cover and',
         'high ground, and avoids standing beside Bram. Watch, then punish.'];
    lines.forEach((line, i) => text(ctx, line, px, y + 54 + i * 22, 13.5, PALETTE.dim));
    if (state.hover) {
      const t = terrainAt(state.hover.col, state.hover.row);
      text(ctx, `Tile: ${t.name}`, px, y + h - 34, 13.5, PALETTE.ink, { bold: true });
      wrap(ctx, t.blurb, px, y + h - 16, pw, 12.5, PALETTE.dim, 15);
    }
  }
}

function button(ctx, state, id, x, y, w, h, label, enabled, colour) {
  ctx.fillStyle = enabled ? colour : 'rgba(40,46,66,0.9)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,255,255,0.55)' : PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 9); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 5.5, 15, enabled ? '#ffffff' : PALETTE.faint,
    { bold: true, align: 'center' });
  state.uiButtons.push({ id, x, y, w, h, enabled });
}

function drawButtons(ctx, state) {
  const unit = activeUnit(state);
  const { x, width } = PANEL;
  const y = PANEL.y + 296;
  const player = state.phase === 'player' && unit?.team === 'hero' && !state.over;
  const ability = unit ? CLASSES[unit.cls].ability : null;
  const abilityReady = player && ability && !state.hasActed && unit.cooldown === 0;
  const abilityLabel = !ability ? '✦ Ability'
    : unit.cooldown > 0 ? `✦ ${ability.name} · ready in ${unit.cooldown}`
    : state.mode === 'ability' ? `✦ ${ability.name} — pick a target`
    : `✦ ${ability.name} (Q)`;
  button(ctx, state, 'ability', x, y, 252, 42, abilityLabel, abilityReady, '#5b4390');
  const confirmLabel = state.mode === 'ability'
    ? (unit?.cls === 'mage' ? '☄ Cast Fireball' : unit?.cls === 'healer' ? '✚ Mend ally' : '🏹 Loose Volley')
    : '⚔ Attack (Enter)';
  button(ctx, state, 'confirm', x + 260, y, 150, 42, confirmLabel,
    player && !!state.target && !state.hasActed, '#a33327');
  button(ctx, state, 'wait', x + 418, y, width - 418, 42, 'Wait (E)', player, '#38603c');
}

function drawLog(ctx, state) {
  const { x, width } = PANEL;
  const y = PANEL.y + 346, h = 104;
  panelBox(ctx, x, y, width, h, 'rgba(18,22,36,0.92)');
  text(ctx, 'BATTLE LOG', x + 14, y + 20, 11.5, PALETTE.gold, { bold: true });
  const lines = state.log.slice(-4);
  lines.forEach((entry, i) => {
    text(ctx, entry.text, x + 14, y + 42 + i * 17, 12.8, entry.colour || PALETTE.dim);
  });
}

function drawLegend(ctx, state) {
  const { x, width } = PANEL;
  const y = PANEL.y + 458, h = PANEL.height - 458;
  panelBox(ctx, x, y, width, h, 'rgba(24,29,46,0.92)');
  text(ctx, 'TERRAIN', x + 14, y + 20, 11.5, PALETTE.gold, { bold: true });
  const items = [
    ['#2e6440', 'Forest', '−25% hit, −2 dmg, blocks sight'],
    ['#a08b57', 'Hill', '+10% hit, +1 dmg, +1 range'],
    ['#7c7668', 'Ruins', '−15% hit, −1 dmg, blocks sight'],
    ['#2e6ea8', 'River', 'impassable — funnel the enemy'],
  ];
  items.forEach(([colour, name, desc], i) => {
    const ix = x + 14 + (i % 2) * (width / 2);
    const iy = y + 34 + Math.floor(i / 2) * 24;
    ctx.fillStyle = colour;
    rr(ctx, ix, iy - 11, 16, 16, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
    rr(ctx, ix, iy - 11, 16, 16, 4); ctx.stroke();
    text(ctx, `${name}: `, ix + 22, iy + 1, 12.5, PALETTE.ink, { bold: true });
    const nameW = ctx.measureText(`${name}: `).width;
    text(ctx, desc, ix + 22 + nameW, iy + 1, 12, PALETTE.dim);
  });
}

function drawMessage(ctx, state) {
  const y = BOARD.y + BOARD.rows * BOARD.tile + 18;
  panelBox(ctx, BOARD.x - 6, y, BOARD.cols * BOARD.tile + 12, 34, 'rgba(18,22,36,0.92)');
  text(ctx, state.message, BOARD.x + 8, y + 22, 14.5, PALETTE.ink);
  text(ctx, 'H help · R restart', BOARD.x + BOARD.cols * BOARD.tile - 2, y + 22, 12, PALETTE.faint, { align: 'right' });
}

function drawEndScreen(ctx, state) {
  const win = state.over === 'victory';
  ctx.fillStyle = 'rgba(10,12,20,0.38)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 300, y = 168, w = 680, h = 384;
  panelBox(ctx, x, y, w, h, 'rgba(24,29,46,0.97)');
  ctx.strokeStyle = win ? PALETTE.goldBright : PALETTE.bad;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, win ? '✦  VICTORY  ✦' : 'THE BANNER FALLS', x + w / 2, y + 66, 46,
    win ? PALETTE.goldBright : PALETTE.bad, { bold: true, align: 'center' });
  text(ctx, win ? 'The Ashen Company is broken and the ruinfield is yours.'
    : 'Your heroes are down. The ruinfield keeps its secrets… this time.',
    x + w / 2, y + 96, 16, PALETTE.dim, { align: 'center' });
  const s = state.stats;
  const shots = s.hits + s.misses;
  const rows = [
    ['Rounds fought', state.round],
    ['Damage dealt', s.dealt],
    ['Damage taken', s.taken],
    ['Accuracy', shots ? `${Math.round((s.hits / shots) * 100)}%  (${s.hits}/${shots})` : '—'],
    ['Enemies felled', `${s.kills} / 6`],
    ['Heroes lost', s.lost],
    ['Healing done', s.healed],
    ['Heroes standing', `${aliveTeam(state, 'hero').length} / 4`],
  ];
  rows.forEach(([label, value], i) => {
    const cx = x + 90 + (i % 2) * 300;
    const cy = y + 140 + Math.floor(i / 2) * 44;
    text(ctx, label, cx, cy, 14.5, PALETTE.dim);
    text(ctx, String(value), cx + 210, cy, 19, PALETTE.ink, { bold: true, align: 'right' });
  });
  button(ctx, state, 'restart', x + w / 2 - 130, y + h - 66, 260, 46,
    win ? '⚔  Play again (R)' : '⚔  Try again (R)', true, win ? '#8a6a1f' : '#a33327');
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 250, y = 96, w = 780, h = 528;
  panelBox(ctx, x, y, w, h, 'rgba(24,29,46,0.98)');
  text(ctx, 'How to play Emberbanner', x + 36, y + 52, 30, PALETTE.goldBright, { bold: true });
  const lines = [
    'Goal: defeat all 6 of the Ashen Company before your 4 heroes fall.',
    '',
    'Turn order: fastest unit acts first (see the bar up top). On a hero\'s turn',
    'you may move once and take one action — attack, ability, or Wait — in any order.',
    '',
    'Mouse: click a blue tile to move (the number is the terrain cost), hover an',
    'enemy to preview hit %, damage and the counterattack, click to lock, click',
    'again (or Enter) to strike. Q = ability, E = wait, Esc = cancel.',
    'Keyboard: arrows / WASD move the cursor, Enter confirms the tile.',
    '',
    'Positioning is the game:',
    '• Forest and ruins give cover and block arrows — lure enemies into the open.',
    '• Hills extend ranged reach by 1 and add +10% hit, +1 damage.',
    '• An ally beside your target flanks: +15% hit, +2 damage. Combo your heroes!',
    '• Defenders counterattack if they survive and can reach you. Check the preview.',
    '• Rivers are impassable: hold the crossings with Bram\'s Shield Wall.',
    '',
    'Abilities: Shield Wall (guard), Volley (splash), Fireball (blast cross,',
    'friendly fire!), Mend (heal 13). Each has a cooldown shown on its button.',
    '',
    'Press H or Esc to close.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 36, y + 92 + i * 21, 15.5, PALETTE.ink));
}

export function drawHud(ctx, state) {
  state.uiButtons = [];
  drawHeader(ctx, state);
  drawTurnOrder(ctx, state);
  drawActiveCard(ctx, state);
  drawPreviewBox(ctx, state);
  drawButtons(ctx, state);
  drawLog(ctx, state);
  drawLegend(ctx, state);
  drawMessage(ctx, state);
  if (state.over) drawEndScreen(ctx, state);
  if (state.showHelp) drawHelp(ctx, state);
}
