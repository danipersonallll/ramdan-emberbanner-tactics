// Board geometry and terrain queries: what a tile is, who stands on it, where a
// unit can walk (Dijkstra over terrain costs), the path it would take, whether
// a shot is in range and whether trees or ruins block the line of sight.
import { BOARD, MAP, TERRAIN } from './config.js';

export const key = (col, row) => col + ',' + row;
export const inBoard = (col, row) => col >= 0 && row >= 0 && col < BOARD.cols && row < BOARD.rows;
export const terrainAt = (col, row) => TERRAIN[MAP[row][col]];
export const terrainCode = (col, row) => MAP[row][col];
export const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
export const tileCenter = (col, row) => ({
  x: BOARD.x + col * BOARD.tile + BOARD.tile / 2,
  y: BOARD.y + row * BOARD.tile + BOARD.tile / 2,
});

export function unitAt(units, col, row) {
  return units.find((u) => u.alive && u.col === col && u.row === row) || null;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Every tile `unit` can reach this activation, as a Map of "col,row" ->
 * {col, row, cost, path:[{col,row}...]}. Terrain costs apply; water and enemy
 * bodies block passage, allies can be passed through but not stopped on.
 */
export function reachableTiles(units, unit) {
  const best = new Map();
  const start = { col: unit.col, row: unit.row, cost: 0, path: [{ col: unit.col, row: unit.row }] };
  best.set(key(unit.col, unit.row), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.col, cur.row)).cost) continue;
    for (const [dc, dr] of DIRS) {
      const col = cur.col + dc, row = cur.row + dr;
      if (!inBoard(col, row)) continue;
      const step = terrainAt(col, row).move;
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(units, col, row);
      if (occupant && occupant.team !== unit.team) continue; // enemies block
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const k = key(col, row);
      if (best.has(k) && best.get(k).cost <= cost) continue;
      const node = { col, row, cost, path: [...cur.path, { col, row }] };
      best.set(k, node);
      queue.push(node);
    }
  }
  // Cannot end on a tile somebody else stands on (own start tile excepted).
  for (const [k, node] of best) {
    const occupant = unitAt(units, node.col, node.row);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

/** Effective [min,max] attack range from a tile: hills extend ranged reach. */
export function rangeFrom(unit, col, row) {
  const [min, max] = unit.range;
  const bonus = max > 1 && terrainAt(col, row).high ? 1 : 0;
  return [min, max + bonus];
}

export function inRangeFrom(unit, col, row, target) {
  const d = Math.abs(col - target.col) + Math.abs(row - target.row);
  const [min, max] = rangeFrom(unit, col, row);
  return d >= min && d <= max;
}

/**
 * Line of sight for ranged attacks: forest and ruins on an intermediate tile
 * block the shot. Melee (range max 1) and arcing fireballs ignore this.
 * Returns the blocking tile or null.
 */
export function sightBlocker(fromCol, fromRow, toCol, toRow) {
  const steps = Math.max(Math.abs(toCol - fromCol), Math.abs(toRow - fromRow));
  if (steps <= 1) return null;
  let prev = '';
  for (let i = 1; i < steps; i++) {
    const col = Math.round(fromCol + ((toCol - fromCol) * i) / steps);
    const row = Math.round(fromRow + ((toRow - fromRow) * i) / steps);
    const k = key(col, row);
    if (k === prev) continue;
    prev = k;
    if ((col !== fromCol || row !== fromRow) && (col !== toCol || row !== toRow)
        && terrainAt(col, row).blocksSight) {
      return { col, row, terrain: terrainAt(col, row) };
    }
  }
  return null;
}

/** Tiles a unit could attack from where it stands (for the range overlay). */
export function attackTilesFrom(unit, col, row) {
  const [min, max] = rangeFrom(unit, col, row);
  const tiles = [];
  for (let r = 0; r < BOARD.rows; r++) {
    for (let c = 0; c < BOARD.cols; c++) {
      const d = Math.abs(c - col) + Math.abs(r - row);
      if (d >= min && d <= max) tiles.push({ col: c, row: r });
    }
  }
  return tiles;
}

/** The cross of tiles a Fireball centred on (col,row) scorches. */
export function blastTiles(col, row) {
  return [{ col, row }, ...DIRS.map(([dc, dr]) => ({ col: col + dc, row: row + dr }))]
    .filter((t) => inBoard(t.col, t.row));
}
