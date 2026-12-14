// Board rendering: painted terrain (pine forest, hills, river, ruins), the
// movement / attack-range / ability overlays that never hide the board
// (translucent fills and outlines only), unit figures with HP bars and team
// rings, projectiles, impact bursts and floating combat text.
import { BOARD, PALETTE, VIEW } from './config.js';
import { attackTilesFrom, blastTiles, key, terrainCode, tileCenter } from './board.js';
import { activeUnit } from './state.js';
import { drawFigure } from './figures.js';
import { tileHash } from './random.js';
import { drawHud } from './hud.js';

const T = BOARD.tile;
const tileXY = (col, row) => [BOARD.x + col * T, BOARD.y + row * T];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function pine(ctx, x, y, s, dark) {
  ctx.fillStyle = '#4a3823';
  ctx.fillRect(x - 1.6 * s, y - 6 * s, 3.2 * s, 7 * s);
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 3.6) * s, top = y - (16 + i * 9) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 13 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 13 * s);
    ctx.closePath();
    ctx.fillStyle = dark ? '#234d33' : '#2e6440';
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,230,180,0.5)';
  ctx.beginPath(); ctx.arc(x, y - 33 * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
}

function drawTerrain(ctx, state, col, row) {
  const [x, y] = tileXY(col, row);
  const code = terrainCode(col, row);
  const alt = (col + row) % 2 === 0;
  // Base meadow everywhere first, terrain features painted over it.
  ctx.fillStyle = alt ? '#5d7d45' : '#55753f';
  ctx.fillRect(x, y, T, T);
  for (let i = 0; i < 7; i++) {
    const gx = x + 6 + tileHash(col, row, i) * (T - 12);
    const gy = y + 8 + tileHash(col, row, i + 20) * (T - 14);
    ctx.strokeStyle = 'rgba(160,200,120,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6);
    ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 7);
    ctx.stroke();
  }
  if (tileHash(col, row, 99) > 0.82 && code === '.') { // wildflowers
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#f2d06b' : '#e8a2c0';
      ctx.beginPath();
      ctx.arc(x + 12 + tileHash(col, row, 50 + i) * 44, y + 12 + tileHash(col, row, 60 + i) * 44, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (code === 'F') {
    ctx.fillStyle = 'rgba(24,52,34,0.55)';
    ctx.fillRect(x, y, T, T);
    pine(ctx, x + 16, y + 40, 1.05, true);
    pine(ctx, x + 50, y + 34, 0.9, false);
    pine(ctx, x + 34, y + 58, 1.15, false);
    pine(ctx, x + 58, y + 60, 0.75, true);
  } else if (code === '^') {
    const grad = ctx.createRadialGradient(x + 34, y + 30, 6, x + 34, y + 38, 46);
    grad.addColorStop(0, '#a08b57');
    grad.addColorStop(0.65, '#7d7a4c');
    grad.addColorStop(1, 'rgba(93,125,69,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, T, T);
    ctx.strokeStyle = 'rgba(240,220,170,0.65)';
    ctx.lineWidth = 2;
    for (const r of [13, 22, 31]) {
      ctx.beginPath();
      ctx.ellipse(x + 34, y + 40, r * 1.25, r * 0.72, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#8d8574';
    for (const [rx, ry, rs] of [[14, 52, 6], [52, 56, 7], [58, 22, 5]]) {
      ctx.beginPath();
      ctx.moveTo(x + rx - rs, y + ry); ctx.lineTo(x + rx - 2, y + ry - rs);
      ctx.lineTo(x + rx + rs, y + ry - 2); ctx.lineTo(x + rx + 3, y + ry + 3);
      ctx.closePath(); ctx.fill();
    }
    // little pennant marking high ground
    ctx.strokeStyle = '#4a3823'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + 34, y + 34); ctx.lineTo(x + 34, y + 14); ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.moveTo(x + 34, y + 14); ctx.lineTo(x + 46, y + 18); ctx.lineTo(x + 34, y + 22); ctx.closePath(); ctx.fill();
  } else if (code === '~') {
    const grad = ctx.createLinearGradient(x, y, x, y + T);
    grad.addColorStop(0, '#2e6ea8');
    grad.addColorStop(1, '#1d4e79');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, T, T);
    ctx.strokeStyle = 'rgba(190,225,255,0.75)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const wy = y + 16 + i * 19 + Math.sin(state.time * 1.6 + col + i * 2) * 2;
      ctx.beginPath();
      for (let wx = 0; wx <= T; wx += 8) {
        const yy = wy + Math.sin((wx / T) * Math.PI * 2 + state.time * 2 + i) * 2.4;
        if (wx === 0) ctx.moveTo(x + wx + 4, yy); else ctx.lineTo(x + wx + 4, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(x + 18 + tileHash(col, row, 7) * 30, y + 14 + tileHash(col, row, 8) * 38, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (code === 'R') {
    ctx.fillStyle = '#7c7668';
    ctx.fillRect(x, y, T, T);
    ctx.strokeStyle = 'rgba(50,46,38,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, T - 8, T - 8);
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 34); ctx.lineTo(x + T - 4, y + 34);
    ctx.moveTo(x + 34, y + 4); ctx.lineTo(x + 34, y + 34);
    ctx.moveTo(x + 20, y + 34); ctx.lineTo(x + 20, y + T - 4);
    ctx.stroke();
    // broken column
    ctx.fillStyle = '#a39a86';
    ctx.fillRect(x + 46, y + 18, 13, 30);
    ctx.fillStyle = '#b5ac97';
    ctx.fillRect(x + 43, y + 13, 19, 7);
    ctx.fillRect(x + 43, y + 46, 19, 6);
    ctx.strokeStyle = 'rgba(70,64,52,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 50, y + 20); ctx.lineTo(x + 50, y + 46); ctx.moveTo(x + 55, y + 20); ctx.lineTo(x + 55, y + 46); ctx.stroke();
    ctx.fillStyle = '#8d8574';
    for (const [rx, ry, rs] of [[12, 54, 7], [24, 60, 5], [12, 16, 5]]) {
      ctx.beginPath();
      ctx.moveTo(x + rx - rs, y + ry); ctx.lineTo(x + rx, y + ry - rs);
      ctx.lineTo(x + rx + rs, y + ry); ctx.closePath(); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(20,26,18,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
}

function drawOverlays(ctx, state) {
  const unit = activeUnit(state);
  const playerTurn = state.phase === 'player' && unit && !state.over;
  if (playerTurn && !state.hasMoved && state.mode === 'move') {
    for (const node of state.reachable.values()) {
      if (node.col === unit.col && node.row === unit.row) continue;
      const [x, y] = tileXY(node.col, node.row);
      ctx.fillStyle = 'rgba(87,182,255,0.30)';
      ctx.fillRect(x + 2, y + 2, T - 4, T - 4);
      ctx.strokeStyle = 'rgba(150,215,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 2.5, y + 2.5, T - 5, T - 5);
      ctx.fillStyle = 'rgba(230,246,255,0.95)';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(node.cost), x + T - 6, y + 15);
    }
  }
  // Attack-range outline from the tile the unit stands on (or would move to).
  if (playerTurn && !state.hasActed) {
    const from = state.pathPreview && !state.hasMoved
      ? state.pathPreview[state.pathPreview.length - 1] : unit;
    const ability = state.mode === 'ability';
    const rangeUnit = ability && unit.cls === 'healer' ? { range: [0, 3] } : unit;
    ctx.strokeStyle = ability ? 'rgba(199,146,255,0.9)' : 'rgba(255,106,85,0.75)';
    ctx.lineWidth = 2;
    for (const t of attackTilesFrom(rangeUnit, from.col, from.row)) {
      const [x, y] = tileXY(t.col, t.row);
      const c = 11; // corner ticks only — the board stays readable
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[x + 3, y + 3, 1, 1], [x + T - 3, y + 3, -1, 1], [x + 3, y + T - 3, 1, -1], [x + T - 3, y + T - 3, -1, -1]]) {
        ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c);
      }
      ctx.stroke();
    }
  }
  // Path preview dots.
  if (playerTurn && state.pathPreview && state.pathPreview.length > 1) {
    ctx.fillStyle = '#dff2ff';
    for (const step of state.pathPreview.slice(1)) {
      const c = tileCenter(step.col, step.row);
      ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1d4e79'; ctx.lineWidth = 2; ctx.stroke();
    }
    const dest = state.pathPreview[state.pathPreview.length - 1];
    const [x, y] = tileXY(dest.col, dest.row);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(x + 3, y + 3, T - 6, T - 6);
  }
  // Fireball blast preview.
  if (state.target && state.mode === 'ability' && unit?.cls === 'mage') {
    for (const t of blastTiles(state.target.col, state.target.row)) {
      const [x, y] = tileXY(t.col, t.row);
      ctx.fillStyle = 'rgba(255,120,30,0.52)';
      ctx.fillRect(x + 2, y + 2, T - 4, T - 4);
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 2.5, y + 2.5, T - 5, T - 5);
    }
  }
  if (state.hover && !state.over) {
    const [x, y] = tileXY(state.hover.col, state.hover.row);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 1.5, y + 1.5, T - 3, T - 3);
  }
  if (state.target && state.target.alive) {
    const c = tileCenter(state.target.col, state.target.row);
    const pulse = 3 + Math.sin(state.time * 6) * 2;
    ctx.strokeStyle = state.mode === 'ability' ? PALETTE.ability : PALETTE.attack;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(c.x, c.y + 4, 27 + pulse, 0, Math.PI * 2); ctx.stroke();
    for (const a of [0.6, 2.2, 3.8, 5.4]) {
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * (34 + pulse), c.y + 4 + Math.sin(a) * (34 + pulse));
      ctx.lineTo(c.x + Math.cos(a) * (42 + pulse), c.y + 4 + Math.sin(a) * (42 + pulse));
      ctx.stroke();
    }
  }
}

function drawUnit(ctx, state, unit) {
  const cx = BOARD.x + unit.px * T + T / 2;
  const feetY = BOARD.y + unit.py * T + T - 9;
  const isActive = activeUnit(state) === unit && !state.over;
  const alpha = unit.alive ? 1 : Math.max(0, 1 - unit.deathT * 1.4);
  if (alpha <= 0) return;
  // Team ring under the figure.
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 2, 24, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.team === 'hero' ? 'rgba(79,163,227,0.35)' : 'rgba(227,93,79,0.35)';
  ctx.fill();
  ctx.strokeStyle = isActive ? PALETTE.goldBright : unit.team === 'hero' ? PALETTE.hero : PALETTE.enemy;
  ctx.lineWidth = isActive ? 3.4 : 2.2;
  ctx.stroke();
  if (isActive) {
    const bounce = Math.sin(state.time * 5) * 3;
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.moveTo(cx - 9, feetY - 86 + bounce);
    ctx.lineTo(cx + 9, feetY - 86 + bounce);
    ctx.lineTo(cx, feetY - 74 + bounce);
    ctx.closePath(); ctx.fill();
  }
  const bob = unit.alive && !state.shotFreeze ? Math.sin(state.time * 2.2 + unit.id * 1.7) * 1.6 : 0;
  drawFigure(ctx, unit.cls, cx, feetY, unit.cls === 'brute' ? 1.12 : 1.0, {
    facing: unit.facing, bob, flash: Math.max(0, unit.flash),
    dim: unit.acted && !isActive && unit.alive, alpha,
  });
  if (!unit.alive) return;
  // HP bar + name pill.
  const bw = 46, bx = cx - bw / 2, by = feetY - 70;
  ctx.fillStyle = 'rgba(12,14,20,0.78)';
  rr(ctx, bx - 2, by - 2, bw + 4, 10, 4); ctx.fill();
  const frac = unit.hp / unit.maxHp;
  ctx.fillStyle = frac > 0.5 ? '#63e6a4' : frac > 0.25 ? '#e8b64c' : '#ff6a55';
  if (frac > 0) { rr(ctx, bx, by, Math.max(5, bw * frac), 6, 3); ctx.fill(); }
  ctx.font = 'bold 10.5px Georgia, serif';
  const label = `${unit.name} ${unit.hp}`;
  const tw = ctx.measureText(label).width + 10;
  ctx.fillStyle = unit.team === 'hero' ? 'rgba(20,48,76,0.88)' : 'rgba(76,26,20,0.88)';
  rr(ctx, cx - tw / 2, feetY + 6, tw, 15, 7); ctx.fill();
  ctx.fillStyle = '#f3ead8';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, feetY + 17.5);
  if (unit.guard) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('⛨', cx + 24, feetY - 58);
  }
  if (unit.acted && !isActive) {
    ctx.fillStyle = 'rgba(20,24,34,0.85)';
    ctx.beginPath(); ctx.arc(cx + 24, feetY - 64, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8ab90';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('✓', cx + 24, feetY - 60);
  }
}

function drawEffects(ctx, state) {
  for (const b of state.bursts) {
    const c = tileCenter(b.col, b.row);
    const r = 8 + b.t * 90;
    ctx.strokeStyle = b.colour;
    ctx.globalAlpha = Math.max(0, 0.9 - b.t * 2.2);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const p of state.projectiles) {
    const t = Math.min(1, p.t / p.dur);
    const x = p.fromX + (p.toX - p.fromX) * t;
    const y = p.fromY + (p.toY - p.fromY) * t - Math.sin(t * Math.PI) * (p.kind === 'arrow' ? 46 : 26);
    if (p.kind === 'arrow') {
      const angle = Math.atan2(p.toY - p.fromY, p.toX - p.fromX);
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath(); ctx.moveTo(11, -3.4); ctx.lineTo(18, 0); ctx.lineTo(11, 3.4); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      const colour = p.kind === 'fire' ? '#ffb347' : p.kind === 'heal' ? '#63e6a4' : '#7fe08a';
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 17);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, colour);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const c = tileCenter(f.x, f.y);
    const rise = f.t * 44;
    ctx.globalAlpha = Math.max(0, 1 - (f.t / f.life) ** 2);
    ctx.font = `bold ${f.big ? 27 : 21}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,10,16,0.9)';
    const yy = c.y - 34 - rise;
    ctx.strokeText(f.text, c.x, yy);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, c.x, yy);
    ctx.globalAlpha = 1;
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state) {
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    state.view = { scale, ox, oy };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10121c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
    }
    // Backdrop: deep dusk gradient with a faint diamond weave.
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    bg.addColorStop(0, '#262c44');
    bg.addColorStop(0.55, '#1b2033');
    bg.addColorStop(1, '#141726');
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    ctx.strokeStyle = 'rgba(232,182,76,0.05)';
    ctx.lineWidth = 1;
    for (let i = -12; i < 34; i++) {
      ctx.beginPath(); ctx.moveTo(i * 48, 0); ctx.lineTo(i * 48 + 360, VIEW.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 48 + 360, 0); ctx.lineTo(i * 48, VIEW.height); ctx.stroke();
    }
    // Board frame.
    const bw = BOARD.cols * T, bh = BOARD.rows * T;
    ctx.fillStyle = '#3a2f22';
    rr(ctx, BOARD.x - 10, BOARD.y - 10, bw + 20, bh + 20, 12); ctx.fill();
    ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 2.4;
    rr(ctx, BOARD.x - 10, BOARD.y - 10, bw + 20, bh + 20, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,0.5)'; ctx.lineWidth = 1.2;
    rr(ctx, BOARD.x - 5, BOARD.y - 5, bw + 10, bh + 10, 9); ctx.stroke();
    for (let row = 0; row < BOARD.rows; row++) {
      for (let col = 0; col < BOARD.cols; col++) drawTerrain(ctx, state, col, row);
    }
    drawOverlays(ctx, state);
    const sorted = [...state.units].sort((a, b) => a.py - b.py);
    for (const unit of sorted) drawUnit(ctx, state, unit);
    drawEffects(ctx, state);
    drawHud(ctx, state);
  }
  return { draw };
}

export { key };
