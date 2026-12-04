// Lookups over the wordbook: what counts as a word, what can follow a chain letter,
// and which seed words open a round well. Nothing here touches the screen.
import { WORDS } from './words.js';

/** The word as the player typed it, cleaned: lower case, letters only. */
export function cleanWord(raw) {
  return String(raw ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
}

/** The last letter of a word, upper case, as the chain shows it. */
export function lastLetter(word) {
  return word[word.length - 1].toUpperCase();
}

/** True when `word` is in the wordbook for `category`. */
export function isInCategory(word, category) {
  return WORDS[category].includes(word);
}

/** Words in `category` starting with `letter` (upper case) that are not used yet. */
export function wordsStartingWith(category, letter, used) {
  const lower = letter.toLowerCase();
  return WORDS[category].filter((word) => word[0] === lower && !used.has(word));
}

/** True when at least one unused word in the category can follow `letter`. */
export function hasWordFor(category, letter, used) {
  return wordsStartingWith(category, letter, used).length > 0;
}

/** One unused word in the category starting with `letter`, or null when there is none. */
export function findWord(category, letter, used) {
  const options = wordsStartingWith(category, letter, used);
  return options.length === 0 ? null : options[0];
}

/**
 * A seed word to open a category: one whose last letter has at least three unused
 * follow-ups in the same category, so the chain never opens into a dead end.
 */
export function pickSeedWord(category, random, used) {
  const options = WORDS[category].filter((word) => {
    if (used.has(word)) return false;
    return wordsStartingWith(category, lastLetter(word), used).length >= 3;
  });
  const pool = options.length > 0 ? options : WORDS[category].filter((word) => !used.has(word));
  return random.pick(pool);
}
