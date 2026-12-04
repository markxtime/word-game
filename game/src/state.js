// The rules of Echo Chain, with no screen in sight: the screens are title, play,
// paused and over; a round is a 60-second chain of category words where each word must
// start with the last letter of the one before it. Every fourth accepted word shifts
// the category and deals a fresh seed word.
import {
  BEST_KEY,
  LONG_WORD_BONUS,
  LONG_WORD_LENGTH,
  MAX_STRIKES,
  POINTS_PER_LETTER,
  ROUND_SECONDS,
  SWAPS_PER_ROUND,
  TIME_BONUS_SECONDS,
  WORDS_PER_CATEGORY,
} from './config.js';
import {
  cleanWord,
  findWord,
  hasWordFor,
  isInCategory,
  lastLetter,
  pickSeedWord,
} from './dictionary.js';
import { CATEGORIES } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const FEEDBACK_GOOD = 'good';
export const FEEDBACK_BAD = 'bad';
export const FEEDBACK_INFO = 'info';

/** Read the best score the browser remembers, or 0. */
export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** Remember a new best score in the browser. */
export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

export function createGame(random) {
  const game = {
    screen: SCREEN_TITLE,
    category: CATEGORIES[0],
    seedWord: '',
    chain: [],
    used: new Set(),
    requiredLetter: '',
    score: 0,
    strikes: 0,
    timeLeft: ROUND_SECONDS,
    wordsInCategory: 0,
    swapsLeft: SWAPS_PER_ROUND,
    feedback: { text: '', kind: FEEDBACK_INFO },
    overReason: '',
    best: readBest(),
    wordsAccepted: 0,
  };

  /** The letter the next word must start with: the last letter of the chain's tail. */
  function refreshRequiredLetter() {
    const tail = game.chain[game.chain.length - 1];
    game.requiredLetter = tail ? lastLetter(tail.word) : '';
  }

  function setFeedback(text, kind) {
    game.feedback = { text, kind };
  }

  /** Deal a fresh category with a fresh seed word and append it to the chain. */
  function dealCategory(category, kind) {
    game.category = category;
    game.seedWord = pickSeedWord(category, random, game.used);
    game.chain.push({ word: game.seedWord, kind, points: 0 });
    game.used.add(game.seedWord);
    game.wordsInCategory = 0;
    refreshRequiredLetter();
  }

  /** Start a fresh round: new category, new seed, full clock, no strikes. */
  function newRound() {
    game.chain = [];
    game.used = new Set();
    game.score = 0;
    game.strikes = 0;
    game.timeLeft = ROUND_SECONDS;
    game.swapsLeft = SWAPS_PER_ROUND;
    game.wordsAccepted = 0;
    game.overReason = '';
    dealCategory(random.pick(CATEGORIES), 'seed');
    setFeedback(`Seed word: ${game.seedWord.toUpperCase()} — your word must start with ${game.requiredLetter}.`, FEEDBACK_INFO);
    game.screen = SCREEN_PLAY;
  }

  /** Shift to a new category after every WORDS_PER_CATEGORY accepted words. */
  function shiftCategory() {
    const others = CATEGORIES.filter((name) => name !== game.category);
    dealCategory(random.pick(others), 'shift');
    setFeedback(`CATEGORY SHIFT — now ${game.category}! New seed: ${game.seedWord.toUpperCase()}. Next word starts with ${game.requiredLetter}.`, FEEDBACK_INFO);
  }

  /** End the round, remembering a new best score. */
  function endRound(reason) {
    game.overReason = reason;
    game.screen = SCREEN_OVER;
    if (game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
    }
  }

  /**
   * Judge one typed word. Returns nothing; the verdict lands in `feedback`, and an
   * accepted word grows the chain, the score and the clock.
   */
  function submit(raw) {
    if (game.screen !== SCREEN_PLAY) return;
    const word = cleanWord(raw);
    if (word === '') {
      setFeedback('Type a word first, then press Enter.', FEEDBACK_BAD);
      return;
    }
    if (game.used.has(word)) {
      game.strikes += 1;
      setFeedback(`"${word.toUpperCase()}" already echoed — try a fresh word. Strike ${game.strikes} of ${MAX_STRIKES}.`, FEEDBACK_BAD);
    } else if (word[0] !== game.requiredLetter.toLowerCase()) {
      game.strikes += 1;
      setFeedback(`Must start with ${game.requiredLetter} — "${word.toUpperCase()}" starts with ${word[0].toUpperCase()}. Strike ${game.strikes} of ${MAX_STRIKES}.`, FEEDBACK_BAD);
    } else if (!isInCategory(word, game.category)) {
      game.strikes += 1;
      setFeedback(`"${word.toUpperCase()}" is not a ${game.category} word. Strike ${game.strikes} of ${MAX_STRIKES}.`, FEEDBACK_BAD);
    } else {
      let points = word.length * POINTS_PER_LETTER;
      let bonus = '';
      if (word.length >= LONG_WORD_LENGTH) {
        points += LONG_WORD_BONUS;
        bonus = ` (+${LONG_WORD_BONUS} long word)`;
      }
      game.score += points;
      game.timeLeft = Math.min(ROUND_SECONDS, game.timeLeft + TIME_BONUS_SECONDS);
      game.chain.push({ word, kind: 'player', points });
      game.used.add(word);
      game.wordsAccepted += 1;
      game.wordsInCategory += 1;
      refreshRequiredLetter();
      setFeedback(`"${word.toUpperCase()}" echoes! +${points} points${bonus}, +${TIME_BONUS_SECONDS}s. Next word starts with ${game.requiredLetter}.`, FEEDBACK_GOOD);
      if (game.wordsInCategory >= WORDS_PER_CATEGORY) shiftCategory();
      return;
    }
    if (game.strikes >= MAX_STRIKES) endRound('strikes');
  }

  /** Swap the seed word when the chain is stuck; 2 swaps a round. */
  function swapSeed() {
    if (game.screen !== SCREEN_PLAY || game.swapsLeft <= 0) return;
    game.swapsLeft -= 1;
    const seed = pickSeedWord(game.category, random, game.used);
    game.chain.push({ word: seed, kind: 'swap', points: 0 });
    game.used.add(seed);
    game.seedWord = seed;
    refreshRequiredLetter();
    setFeedback(`New seed: ${seed.toUpperCase()} — next word starts with ${game.requiredLetter}. ${game.swapsLeft} swap${game.swapsLeft === 1 ? '' : 's'} left.`, FEEDBACK_INFO);
  }

  /** Advance the clock; the round ends at zero. */
  function tick(seconds) {
    if (game.screen !== SCREEN_PLAY) return;
    game.timeLeft -= seconds;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endRound('time');
    }
  }

  /** True when no unused word in this category can follow the required letter. */
  function isStuck() {
    return game.screen === SCREEN_PLAY && !hasWordFor(game.category, game.requiredLetter, game.used);
  }

  /** One unused word that would be accepted now, for hints and scripted play. */
  function hintWord() {
    return findWord(game.category, game.requiredLetter, game.used);
  }

  return {
    state: game,
    newRound,
    submit,
    swapSeed,
    tick,
    isStuck,
    hintWord,
    showTitle() {
      game.screen = SCREEN_TITLE;
    },
    pause() {
      if (game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSED;
    },
    resume() {
      if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
    },
  };
}
