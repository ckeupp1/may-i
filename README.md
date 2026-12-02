# May I?

The seven-contract rummy card game, as an installable iPhone web app. You play against one to three computer opponents.

**Play:** https://ckeupp1.github.io/may-i/

On iPhone, open that link in Safari, then tap **Share → Add to Home Screen**. It opens full screen and works offline.

## House rules

- Two standard decks, no jokers. Red aces are wild.
- Seven rounds: 2 sets · 1 set + 1 run · 2 runs · 3 sets · 2 sets + 1 run · 1 set + 2 runs · 3 runs. The last round plays like the others: lay down, keep playing off, and discard to go out.
- Sets are 3+ of a rank; runs are 4+ in a row of one suit. Each meld needs more natural cards than wilds.
- Three "May I?" calls per player per round, each with one penalty card.
- Scoring: 2–9 face value, 10–K 10, black aces 15, red aces 20. Lowest total wins.

## Editing

The game lives in `src/game.html`. After changing it, run `python3 src/build_app.py` to rebuild `index.html`, then commit both.

---

# Cages

A KenKen-style cage arithmetic puzzle, also an installable iPhone web app. It lives in `kenken/`.

**Play:** https://ckeupp1.github.io/may-i/kenken/ (add it to your Home Screen the same way).

- Grids from 3×3 to 9×9, in Easy, Medium and Hard. Each puzzle is generated on the device and checked to have exactly one solution.
- Notes (pencil marks), undo, hints, a check for wrong entries, and highlighting of row and column clashes and of cages whose math doesn't work.
- Your game in progress, settings and best times are saved on the device. Times that used a hint or check don't count toward your best.
- Keyboard: digits to enter, arrows to move, Backspace to erase, N for notes, Ctrl+Z to undo, Space to pause.

## Editing

The page is `kenken/src/game.html` and the puzzle generator and solver are `kenken/src/engine.js`. After changing either, run `python3 kenken/src/build_app.py` to rebuild `kenken/index.html`, then commit both. `python3 kenken/src/make_icons.py` redraws the icons.
