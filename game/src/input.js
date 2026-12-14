// Mouse and keyboard input, translated into game actions: hover previews a
// path and an attack, clicks move / select / confirm, buttons fire abilities,
// and the keyboard alone can play (arrows + Enter, Q ability, E wait).
import { BOARD } from './config.js';
import { key, unitAt } from './board.js';
import { clickTile, confirmAction, pressAbility, pressWait } from './actions.js';
import { unlockAudio } from './audio.js';

export function createInput(canvas, getState, { onRestart }) {
  function toLogical(event) {
    const state = getState();
    const rect = canvas.getBoundingClientRect();
    const ratioX = canvas.width / rect.width;
    const ratioY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * ratioX;
    const py = (event.clientY - rect.top) * ratioY;
    const view = state.view || { scale: 1, ox: 0, oy: 0 };
    return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
  }
  function tileAt(point) {
    const col = Math.floor((point.x - BOARD.x) / BOARD.tile);
    const row = Math.floor((point.y - BOARD.y) / BOARD.tile);
    return col >= 0 && row >= 0 && col < BOARD.cols && row < BOARD.rows ? { col, row } : null;
  }
  function setHover(state, tile) {
    state.hover = tile;
    state.hoverUnit = tile ? unitAt(state.units, tile.col, tile.row) : null;
    if (tile && state.phase === 'player' && !state.hasMoved && state.mode === 'move') {
      const node = state.reachable.get(key(tile.col, tile.row));
      state.pathPreview = node && node.path.length > 1 ? node.path : null;
    } else {
      state.pathPreview = null;
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    setHover(getState(), tileAt(toLogical(event)));
  });
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const state = getState();
    const point = toLogical(event);
    for (const btn of state.uiButtons) {
      if (btn.enabled && point.x >= btn.x && point.x <= btn.x + btn.w
          && point.y >= btn.y && point.y <= btn.y + btn.h) {
        if (btn.id === 'ability') pressAbility(state);
        else if (btn.id === 'confirm') confirmAction(state);
        else if (btn.id === 'wait') pressWait(state);
        else if (btn.id === 'restart') onRestart();
        return;
      }
    }
    const tile = tileAt(point);
    if (tile) {
      setHover(state, tile);
      clickTile(state, tile.col, tile.row);
    }
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    const code = event.code;
    if (code === 'KeyH') { state.showHelp = !state.showHelp; return; }
    if (code === 'Escape') {
      if (state.showHelp) state.showHelp = false;
      else { state.target = null; state.mode = 'move'; }
      return;
    }
    if (code === 'KeyR') { unlockAudio(); onRestart(); return; }
    if (state.showHelp || state.over) return;
    unlockAudio();
    const cursor = state.hover || { col: 0, row: 0 };
    const moves = {
      ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
      ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    };
    if (moves[code]) {
      const [dc, dr] = moves[code];
      setHover(state, {
        col: Math.max(0, Math.min(BOARD.cols - 1, cursor.col + dc)),
        row: Math.max(0, Math.min(BOARD.rows - 1, cursor.row + dr)),
      });
      event.preventDefault();
    } else if (code === 'Enter' || code === 'Space') {
      if (state.target) confirmAction(state);
      else if (state.hover) clickTile(state, state.hover.col, state.hover.row);
      event.preventDefault();
    } else if (code === 'KeyQ') pressAbility(state);
    else if (code === 'KeyE') pressWait(state);
  });
}
