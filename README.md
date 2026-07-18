# Wend Trainer

A browser-only word-path puzzle trainer inspired by LinkedIn's Wend. Trace hidden words through an orthogonal letter grid, use every available tile exactly once, and practice across generated difficulty levels.

Everything runs locally in the browser. There are no dependencies, accounts, build tools, analytics, or server-side components.

## Features

- Guaranteed-solvable generated puzzles
- Remaining-board validation when duplicate letters create alternate paths
- Mouse dragging, individual tile clicking, and touch input
- Orthogonal movement only: up, down, left, and right
- Designed block regions that create corridors and constrained routes
- Easy, Standard, and Hard puzzle profiles
- More than 2,500 words, from 4 through 10 letters, split into familiar and advanced pools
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
| Hard | 7×7 | 5–7 | More advanced words, corridor or mosaic layouts, and answers up to 10 letters |

## Puzzle generation

Each difficulty profile chooses a randomized length pattern, then selects matching words from familiar and advanced vocabulary pools. The generator chooses a designed block mask made from bars or connected polyominoes, together with a prevalidated route through every open cell, and randomly rotates or reflects both. It then divides that route into the answer lengths. This construction guarantees instant generation and that:

- every answer is traceable using only up/down/left/right moves;
- no tile is reused between answers;
- every non-hole tile is used by the answers;
- a fresh, solvable layout can be generated locally without an API.

When duplicate letters create multiple ways to finish a word, the game validates the entire remaining board before accepting the trail. A route is accepted if every unused word can still cover every unused tile; the trainer then adopts that valid arrangement. If the route would strand another answer, the game explains that the spelling is correct but the selected matching tile is needed elsewhere.

Difficulty affects construction, vocabulary, and assistance. Length patterns and transformed layouts vary between new games.

The prevalidated catalog includes slabs, broken dividers, opposing pockets, offset gates, central islands, staircases, and perforated columns. Every mask is stored with a proven route and can be rotated or reflected, providing visual variety without runtime search.

Hard puzzles primarily use corridor layouts. A smaller share use prevalidated independent-path mosaic layouts, distributing block islands across the board to create gates, pockets, and misleading corridors. The paths and mask are transformed together, keeping generation instant while adding occasional topology variety without replacing the original Hard feel.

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
vocabulary.js        Offline familiar and advanced word pools
tests/test_mouse.py  Firefox mouse interaction regression test
```

## Disclaimer

This is an independent practice project. It is not affiliated with, endorsed by, or connected to LinkedIn. “LinkedIn” and “Wend” are trademarks of their respective owners.
