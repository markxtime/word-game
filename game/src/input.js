// Keyboard and mouse controls: typing goes to the word box, Enter echoes the word,
// S swaps the seed, P pauses, Space or Enter starts and restarts.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SWAP = 4;

export function createInput(game, elements) {
  const { input, btnStart, btnSubmit, btnSwap, btnAgain, btnResume, btnPause } = elements;

  function startIfReady() {
    const screen = game.state.screen;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      game.newRound();
      input.value = '';
      input.focus();
    }
  }

  function submitFromBox() {
    if (game.state.screen !== SCREEN_PLAY) return;
    game.submit(input.value);
    input.value = '';
    input.focus();
  }

  btnStart.addEventListener('click', startIfReady);
  btnAgain.addEventListener('click', startIfReady);
  btnSubmit.addEventListener('click', submitFromBox);
  btnSwap.addEventListener('click', () => {
    game.swapSeed();
    input.focus();
  });
  btnPause.addEventListener('click', () => game.pause());
  btnResume.addEventListener('click', () => {
    game.resume();
    input.focus();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitFromBox();
    }
    event.stopPropagation();
  });

  document.addEventListener('keydown', (event) => {
    const screen = game.state.screen;
    if (event.key === ' ' || event.key === 'Enter') {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        event.preventDefault();
        startIfReady();
      }
    } else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      if (screen === SCREEN_PLAY) game.pause();
      else if (screen === SCREEN_PAUSED) game.resume();
    } else if (event.key === 's' || event.key === 'S') {
      if (screen === SCREEN_PLAY) game.swapSeed();
    }
  });

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) game.pause();
  });
}
