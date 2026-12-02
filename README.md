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
