// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh round with a fixed seed, steered by the dictionary itself (it
// picks a word the game would accept), so every frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY } from './state.js';

const START_SECONDS = 5;
const PLAY_WORDS = 8;
const END_WORDS = 6;

/** Accept `count` real words, each one the dictionary's first fit for the chain letter. */
function playWords(game, count) {
  for (let index = 0; index < count; index += 1) {
    const word = game.hintWord();
    if (word === null) {
      game.swapSeed();
      continue;
    }
    game.submit(word);
    if (game.state.screen !== SCREEN_PLAY) break;
  }
}

/** Miss on purpose three times (a word starting with the wrong letter) to end on strikes. */
function missThreeTimes(game) {
  for (let index = 0; index < 3; index += 1) {
    const wrong = game.state.requiredLetter === 'A' ? 'banana' : 'apple';
    game.submit(wrong);
    if (game.state.screen === SCREEN_OVER) break;
  }
}

/**
 * Set the game to the named scene (start, play or end; any other name is start) and
 * return the screen to paint over it.
 */
export function stageShot(name, game) {
  game.newRound();
  if (name !== 'play' && name !== 'end') {
    game.showTitle();
    game.state.timeLeft = 60;
    return;
  }
  if (name === 'play') {
    playWords(game, PLAY_WORDS);
    // Leave the clock mid-round and a fresh good-news feedback line on screen.
    game.state.timeLeft = 41;
    return;
  }
  playWords(game, END_WORDS);
  missThreeTimes(game);
}
