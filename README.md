# Wend Trainer

A browser-only word-path puzzle trainer inspired by LinkedIn's Wend. Trace hidden words through an orthogonal letter grid, use every available tile exactly once, and practice across generated difficulty levels.

Everything runs locally in the browser. There are no dependencies, accounts, build tools, analytics, or server-side components.

## Features

- Guaranteed-solvable generated puzzles
- Mouse dragging, individual tile clicking, and touch input
- Orthogonal movement only: up, down, left, and right
- Designed block regions that create corridors and constrained routes
- Easy, Standard, and Hard puzzle profiles
- Familiar and advanced vocabulary pools
- Variable grids, word counts, and answer-length patterns
- Timer, hints, undo, reset, and completed-path visualization
- Responsive desktop and mobile layout

## Run

Open `index.html` directly, or serve the directory with any static file server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## How to play

1. Select a letter and drag through adjacent tiles, or click tiles individually.
2. Move only horizontally or vertically. Diagonal moves are not allowed.
3. A valid trail is accepted only when it spells a hidden word from its first letter to its last.
4. Find every word and use every non-blocked tile exactly once.

The blank answer rows indicate the required word lengths. Use **Undo** to remove the latest answer and **Hint** to reveal the beginning of an unsolved word.

## Difficulty

| Level | Board | Words | Vocabulary and layout |
| --- | --- | --- | --- |
| Easy | 5×5 | 4 | Familiar words, connected four-cell block, cleaner routes, stronger hints |
| Standard | 6×6 | 5 | Mostly familiar words, eight-cell bars and corridors |
| Hard | 7×7 | 7 | More advanced words, ten-cell polyomino regions, more constrained routes |

## Puzzle generation

Each difficulty profile chooses a randomized length pattern, then selects matching words from familiar and advanced vocabulary pools. The generator chooses a designed block mask made from bars or connected polyominoes, together with a prevalidated route through every open cell, and randomly rotates or reflects both. It then divides that route into the answer lengths. This construction guarantees instant generation and that:

- every answer is traceable using only up/down/left/right moves;
- no tile is reused between answers;
- every non-hole tile is used by the answers;
- a fresh, solvable layout can be generated locally without an API.

Difficulty affects construction, vocabulary, and assistance. Length patterns and transformed layouts vary between new games.

## Tests

The mouse regression test uses Selenium and Firefox. Create a virtual environment and install Selenium:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install selenium
.venv/bin/python tests/test_mouse.py
```

The test performs an actual mouse click and drags through a generated solution path, confirming that the answer is accepted.

## Project structure

```text
index.html           Page structure
styles.css           Responsive presentation and trail styling
app.js               Game state, generation, input, and rendering
tests/test_mouse.py  Firefox mouse interaction regression test
```

## Disclaimer

This is an independent practice project. It is not affiliated with, endorsed by, or connected to LinkedIn. “LinkedIn” and “Wend” are trademarks of their respective owners.
