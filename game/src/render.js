// Paints the game state into the page: which screen shows, the chain of words, the
// required letter, the clock, the feedback line and the hint. Nothing here decides rules.
import { MAX_STRIKES, ROUND_SECONDS, WORDS_PER_CATEGORY } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

function $(id) {
  return document.getElementById(id);
}

function show(id, visible) {
  $(id).hidden = !visible;
}

/** One chain entry as a chip: seed words blue, swapped seeds outlined, player words green. */
function chainChip(entry) {
  const chip = document.createElement('span');
  chip.className = `chip chip-${entry.kind}`;
  chip.textContent = entry.word.toUpperCase();
  if (entry.kind === 'player') {
    const points = document.createElement('b');
    points.textContent = ` +${entry.points}`;
    chip.appendChild(points);
  }
  if (entry.kind === 'shift' || entry.kind === 'swap') {
    const tag = document.createElement('i');
    tag.textContent = entry.kind === 'shift' ? 'new seed' : 'swap';
    chip.appendChild(tag);
  }
  return chip;
}

export function createRenderer(game) {
  const state = game.state;

  function renderChain() {
    const box = $('chain');
    box.replaceChildren();
    const shown = state.chain.slice(-10);
    for (const entry of shown) box.appendChild(chainChip(entry));
    if (state.chain.length > 10) {
      const more = document.createElement('span');
      more.className = 'chip-more';
      more.textContent = `+ ${state.chain.length - 10} earlier`;
      box.prepend(more);
    }
  }

  function render() {
    $('score').textContent = String(state.score);
    $('best').textContent = String(state.best);
    $('time').textContent = String(Math.ceil(state.timeLeft));
    $('timerfill').style.width = `${(state.timeLeft / ROUND_SECONDS) * 100}%`;
    $('timerfill').classList.toggle('low', state.timeLeft <= 10);
    $('strikes').textContent = '✕'.repeat(state.strikes) + '·'.repeat(MAX_STRIKES - state.strikes);

    show('screen-title', state.screen === SCREEN_TITLE);
    show('screen-play', state.screen === SCREEN_PLAY);
    show('screen-paused', state.screen === SCREEN_PAUSED);
    show('screen-over', state.screen === SCREEN_OVER);

    if (state.screen === SCREEN_TITLE) {
      $('title-best').textContent = String(state.best);
      return;
    }
    if (state.screen === SCREEN_OVER) {
      $('over-title').textContent = state.overReason === 'strikes' ? 'THREE STRIKES!' : "TIME'S UP!";
      $('over-score').textContent = String(state.score);
      $('over-words').textContent = String(state.wordsAccepted);
      $('over-best').textContent = String(state.best);
      $('over-new-best').hidden = state.score < state.best || state.score === 0;
      const recap = $('over-chain');
      recap.replaceChildren();
      for (const entry of state.chain) recap.appendChild(chainChip(entry));
      return;
    }

    $('category').textContent = state.category;
    $('shift-dots').textContent = '●'.repeat(state.wordsInCategory) + '○'.repeat(WORDS_PER_CATEGORY - state.wordsInCategory);
    $('seed').textContent = state.seedWord.toUpperCase();
    $('required-letter').textContent = state.requiredLetter;
    $('swaps').textContent = String(state.swapsLeft);
    $('btn-swap').disabled = state.swapsLeft <= 0 || state.screen !== SCREEN_PLAY;
    renderChain();

    const feedback = $('feedback');
    feedback.textContent = state.feedback.text;
    feedback.className = `feedback feedback-${state.feedback.kind}`;

    const hint = $('hint');
    if (state.screen === SCREEN_PLAY && game.isStuck()) {
      hint.textContent = `No ${state.category} word starts with ${state.requiredLetter} — press S to swap the seed.`;
      hint.hidden = false;
      $('btn-swap').classList.add('pulse');
    } else {
      hint.hidden = true;
      $('btn-swap').classList.remove('pulse');
    }
  }

  return { render };
}
