// Boot and the one loop: the clock ticks every frame while a round plays, and the
// renderer paints what is there. The game moves between four screens: title, play,
// paused and game over.
//
// ?seed=N fixes the round's random picks. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { createRandom } from './random.js';
import { createGame, SCREEN_PLAY } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(game);
const input = document.getElementById('word-input');

function runShot(name) {
  stageShot(name, game);
  renderer.render();
  let painted = 0;
  function paint() {
    renderer.render();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(game, {
    input,
    btnStart: document.getElementById('btn-start'),
    btnSubmit: document.getElementById('btn-submit'),
    btnSwap: document.getElementById('btn-swap'),
    btnAgain: document.getElementById('btn-again'),
    btnResume: document.getElementById('btn-resume'),
    btnPause: document.getElementById('btn-pause'),
  });

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (game.state.screen === SCREEN_PLAY) game.tick(elapsed);
    renderer.render();
    if (game.state.screen === SCREEN_PLAY && document.activeElement !== input) input.focus();
  }
  renderer.render();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
