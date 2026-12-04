# Echo Chain

An original word game: build a chain of words where each word must start with the
last letter of the one before it — and fit the category on screen. Every fourth word
the category shifts and a fresh seed word is dealt. 60 seconds, 3 strikes, 2 seed
swaps a round. Score 2 points a letter, +5 for long words, +3 seconds a word.

Play it: serve `game/` with any static server and open `index.html` in desktop
Chrome. No install, no network. Keyboard: type a word + Enter, S swaps the seed,
P pauses, Space starts. Mouse: the buttons do the same.

Screenshots are staged renders of the real game (`?shot=start|play|end&seed=7`).
