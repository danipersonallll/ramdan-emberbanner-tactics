// Boot and the one loop: a fixed logical 1280x720 battlefield scaled to the
// window, requestAnimationFrame driving animations and the enemy phase.
// ?seed=N fixes every dice roll. ?shot=cover|move|preview|victory (with
// &seed=N) stages that scene instead of running the loop, paints it and sets
// window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createBattle } from './state.js';
import { refreshReachable, update } from './actions.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

let state = createBattle(createRandom(seed));
refreshReachable(state);

function restart() {
  const nextSeed = shot ? seed : Math.floor(Math.random() * 4294967296);
  state = createBattle(createRandom(nextSeed));
  refreshReachable(state);
  status.textContent = 'New battle. ' + state.message;
}
createInput(canvas, () => state, { onRestart: restart });

if (shot) {
  stageShot(state, shot);
  renderer.draw(state);
  renderer.draw(state);
  window.__shotReady = true;
} else {
  status.textContent = state.message;
  let last = performance.now();
  let lastMessage = '';
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt);
    renderer.draw(state);
    if (state.message !== lastMessage) {
      lastMessage = state.message;
      status.textContent = state.message;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
