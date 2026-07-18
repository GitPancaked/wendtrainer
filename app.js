"use strict";

let SIZE = 6;
let LENGTHS = [];
const COLORS = ["#ffb74d", "#8277e8", "#b760dc", "#64c342", "#48bdd1", "#ff7767", "#56a8e8"];
const DIFFICULTIES = ["Easy", "Standard", "Hard"];
const PROFILES = {
  1: { size: 5, patterns: [[4,5,5,7],[4,4,6,7],[5,5,5,6]], advancedChance: 0, copy: "4 words · familiar vocabulary · cleaner paths" },
  2: { size: 6, patterns: [[4,5,5,6,8],[4,4,5,7,8],[5,5,5,6,7]], advancedChance: .2, copy: "5 words · mostly familiar vocabulary · corridor blocks" },
  3: { size: 7, patterns: [[4,5,5,6,6,6,7],[4,4,5,6,6,7,7],[5,5,5,5,6,6,7]], advancedChance: .55, copy: "7 words · less familiar vocabulary · constrained routes" }
};

// Deliberate polyomino/bar masks. Symmetry transforms produce variation without
// losing the useful corridors and bottlenecks designed into each shape.
const BLOCK_MASKS = {
  5: [
    [[1,1],[1,2],[2,1],[2,2]],
    [[1,2],[2,2],[3,2],[3,3]],
    [[1,1],[2,1],[3,1],[3,2]],
    [[0,2],[1,2],[3,2],[4,2]],
    [[1,0],[1,1],[3,3],[3,4]],
    [[0,1],[1,1],[3,3],[4,3]]
  ],
  6: [
    [[1,1],[1,2],[1,3],[1,4],[4,1],[4,2],[4,3],[4,4]],
    [[1,2],[1,3],[2,2],[2,3],[3,2],[3,3],[4,2],[4,3]],
    [[1,1],[1,2],[2,2],[2,3],[3,2],[3,3],[4,3],[4,4]],
    [[1,1],[1,4],[2,2],[2,3],[3,2],[3,3],[4,1],[4,4]]
  ],
  7: [
    [[1,1],[1,2],[1,3],[2,3],[3,3],[3,4],[3,5],[4,5],[5,4],[5,5]],
    [[1,2],[1,3],[2,2],[2,3],[3,3],[3,4],[4,3],[4,4],[5,3],[5,4]],
    [[1,1],[1,2],[2,2],[2,4],[3,2],[3,4],[4,2],[4,4],[5,4],[5,5]]
  ]
};
const OPEN_ROUTES = {
  5: [
    [2,1,0,5,10,15,20,21,16,17,22,23,24,19,18,13,14,9,4,3,8],
    [0,5,10,15,20,21,16,11,6,1,2,3,4,9,8,13,14,19,24,23,22],
    [2,1,0,5,10,15,20,21,22,23,24,19,18,13,12,7,8,3,4,9,14],
    [0,1,6,5,10,15,20,21,16,11,12,13,8,3,4,9,14,19,24,23,18],
    [0,1,2,7,8,3,4,9,14,13,12,17,16,11,10,15,20,21,22,23,24],
    [0,5,10,15,20,21,22,17,16,11,12,7,2,3,4,9,8,13,14,19,24]
  ],
  6: [
    [0,6,12,18,24,30,31,32,33,34,35,29,23,22,21,20,19,13,14,15,16,17,11,5,4,3,2,1],
    [0,6,12,18,24,30,31,25,19,13,7,1,2,3,4,5,11,10,16,17,23,22,28,29,35,34,33,32],
    [0,6,12,13,19,18,24,30,31,25,26,32,33,34,35,29,23,22,16,17,11,5,4,10,9,3,2,1],
    [0,6,12,13,19,18,24,30,31,32,26,27,33,34,35,29,23,22,16,17,11,5,4,3,9,8,2,1]
  ],
  7: [
    [14,7,0,1,2,3,4,11,18,19,12,5,6,13,20,27,34,41,48,47,46,45,38,37,44,43,42,35,36,29,28,21,22,15,16,23,30,31,32],
    [4,3,2,1,0,7,8,15,14,21,28,35,42,43,36,29,22,23,30,37,44,45,46,47,48,41,40,33,34,27,26,19,18,11,12,5,6,13,20],
    [7,0,1,2,3,10,17,24,31,38,37,36,29,22,15,14,21,28,35,42,43,44,45,46,47,48,41,34,33,26,27,20,19,12,11,4,5,6,13]
  ]
};

// A reference-inspired 7x7 mosaic. Unlike OPEN_ROUTES, these answers are
// independent paths, which allows separated blockers and several narrow gates.
const MOSAIC_LAYOUTS = [{
  paths: [
    [[4,1],[4,0],[3,0],[2,0],[2,1],[3,1],[3,2]],
    [[6,0],[6,1],[5,1],[5,2],[6,2],[6,3],[5,3],[4,3]],
    [[6,6],[5,6],[4,6],[3,6],[2,6],[2,5],[1,5],[0,5],[0,6]],
    [[2,3],[1,3],[1,4],[0,4],[0,3],[0,2],[1,2],[1,1],[1,0],[0,0]],
    [[6,4],[5,4],[5,5],[4,5],[3,5],[3,4]]
  ]
}];

const WORDS = window.WEND_VOCABULARY.common;
const ADVANCED_WORDS = window.WEND_VOCABULARY.advanced;

const boardEl = document.querySelector("#board");
const boardWrapEl = document.querySelector(".board-wrap");
const trailsEl = document.querySelector("#trails");
const wordListEl = document.querySelector("#word-list");
const currentWordEl = document.querySelector("#current-word");
const messageEl = document.querySelector("#message");
const undoButton = document.querySelector("#undo");
const hintButton = document.querySelector("#hint");
const timerEl = document.querySelector("#timer");
const dialog = document.querySelector("#complete-dialog");

let puzzle, selection = [], solved = [], dragging = false, pointerMoved = false, pointerStart = -1, seconds = 0, timerId, running = false;

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const neighbors = index => {
  const r = Math.floor(index / SIZE), c = index % SIZE, out = [];
  if (r) out.push(index - SIZE); if (r < SIZE - 1) out.push(index + SIZE);
  if (c) out.push(index - 1); if (c < SIZE - 1) out.push(index + 1);
  return out;
};
const adjacent = (a, b) => neighbors(a).includes(b);
const cellCenter = i => ({ x: (i % SIZE) * 100 + 50, y: Math.floor(i / SIZE) * 100 + 50 });

function chooseWords(lengths = LENGTHS) {
  const difficulty = Number(document.querySelector("#difficulty").value);
  const profile = PROFILES[difficulty], used = new Set();
  return lengths.map(length => {
    const source = Math.random() < profile.advancedChance ? ADVANCED_WORDS[length] : WORDS[length];
    const word = shuffle(source).find(candidate => !used.has(candidate));
    used.add(word); return word;
  });
}

function packWords(words, blocked) {
  const occupied = new Set(blocked);
  const paths = Array(words.length);
  const difficulty = Number(document.querySelector("#difficulty").value);
  const triesPerWord = difficulty === 1 ? 90 : 160;

  function extend(path, needed) {
    if (path.length === needed) return [...path];
    const options = shuffle(neighbors(path.at(-1))).filter(n => !occupied.has(n) && !path.includes(n));
    for (const next of options) {
      path.push(next);
      const result = extend(path, needed);
      if (result) return result;
      path.pop();
    }
    return null;
  }

  function place(wordIndex) {
    if (wordIndex === words.length) return true;
    for (let attempt = 0; attempt < triesPerWord; attempt++) {
      const starts = shuffle([...Array(SIZE * SIZE).keys()]).filter(i => !occupied.has(i));
      const path = extend([starts[0]], words[wordIndex].length);
      if (!path) continue;
      path.forEach(i => occupied.add(i)); paths[wordIndex] = path;
      if (place(wordIndex + 1)) return true;
      path.forEach(i => occupied.delete(i));
    }
    return false;
  }
  return place(0) ? paths : null;
}

function chooseLayout(useMosaic = false) {
  if (SIZE === 7 && useMosaic) {
    const source = shuffle(MOSAIC_LAYOUTS)[0];
    let pathCells = source.paths.map(path => path.map(([r, c]) => [r, c]));
    const rotations = Math.floor(Math.random() * 4), mirror = Math.random() < .5;
    pathCells = pathCells.map(path => path.map(([r, c]) => mirror ? [r, SIZE - 1 - c] : [r, c]));
    for (let turn = 0; turn < rotations; turn++) {
      pathCells = pathCells.map(path => path.map(([r, c]) => [c, SIZE - 1 - r]));
    }
    // Shuffle answer/path order so the ascending lengths do not imply a region.
    pathCells = shuffle(pathCells);
    return { paths: pathCells.map(path => path.map(([r, c]) => r * SIZE + c)) };
  }
  const layoutIndex = Math.floor(Math.random() * BLOCK_MASKS[SIZE].length);
  let cells = BLOCK_MASKS[SIZE][layoutIndex].map(([r, c]) => [r, c]);
  let routeCells = OPEN_ROUTES[SIZE][layoutIndex].map(index => [Math.floor(index / SIZE), index % SIZE]);
  const rotations = Math.floor(Math.random() * 4), mirror = Math.random() < .5;
  cells = cells.map(([r, c]) => mirror ? [r, SIZE - 1 - c] : [r, c]);
  routeCells = routeCells.map(([r, c]) => mirror ? [r, SIZE - 1 - c] : [r, c]);
  for (let turn = 0; turn < rotations; turn++) {
    cells = cells.map(([r, c]) => [c, SIZE - 1 - r]);
    routeCells = routeCells.map(([r, c]) => [c, SIZE - 1 - r]);
  }
  return {
    blocked: new Set(cells.map(([r, c]) => r * SIZE + c)),
    route: routeCells.map(([r, c]) => r * SIZE + c)
  };
}

function generatePuzzle() {
  const candidates = [];
  // Preserve the original Hard topology as the main experience. Mosaic boards
  // are a rarer variant selected once per puzzle, not favored during scoring.
  const useMosaic = SIZE === 7 && Math.random() < .2;
  for (let attempt = 0; attempt < 5; attempt++) {
    const layout = chooseLayout(useMosaic);
    const lengths = layout.paths ? layout.paths.map(path => path.length) : LENGTHS;
    const words = chooseWords(lengths), paths = layout.paths || [];
    if (!layout.paths) {
      let offset = 0;
      lengths.forEach(length => { paths.push(layout.route.slice(offset, offset + length)); offset += length; });
    }
    const letters = Array(SIZE * SIZE).fill(null);
    paths.forEach((path, wi) => path.forEach((cell, li) => letters[cell] = words[wi][li]));
    candidates.push({ words, paths, letters, lengths, score: geometryScore(paths, letters) });
  }
  if (candidates.length) {
    candidates.sort((a, b) => a.score - b.score);
    const difficulty = Number(document.querySelector("#difficulty").value);
    return candidates[difficulty === 1 ? 0 : difficulty === 3 ? candidates.length - 1 : Math.floor(candidates.length / 2)];
  }
  throw new Error("Could not generate a puzzle. Please refresh and try again.");
}

function geometryScore(paths, letters) {
  // More turns make paths harder to visually follow. Block topology is selected
  // separately from designed masks rather than emerging as random leftovers.
  let turns = 0;
  paths.forEach(path => {
    for (let i = 2; i < path.length; i++) {
      if (path[i] - path[i - 1] !== path[i - 1] - path[i - 2]) turns++;
    }
  });
  return turns;
}

function startGame() {
  clearInterval(timerId); seconds = 0; running = false; selection = []; solved = [];
  const profile = PROFILES[Number(document.querySelector("#difficulty").value)];
  SIZE = profile.size; LENGTHS = shuffle(profile.patterns)[0];
  boardEl.style.gridTemplateColumns = `repeat(${SIZE}, 1fr)`;
  boardEl.style.gridTemplateRows = `repeat(${SIZE}, 1fr)`;
  trailsEl.setAttribute("viewBox", `0 0 ${SIZE * 100} ${SIZE * 100}`);
  document.querySelector("#puzzle-profile").textContent = profile.copy;
  puzzle = generatePuzzle();
  LENGTHS = puzzle.lengths;
  timerEl.textContent = "0:00"; messageEl.textContent = ""; currentWordEl.textContent = "";
  if (dialog.open) dialog.close();
  render();
  startTimer();
}

function startTimer() {
  if (running) return;
  running = true;
  timerId = setInterval(() => { seconds++; timerEl.textContent = formatTime(seconds); }, 1000);
}
function formatTime(value) { return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`; }

function render() {
  boardEl.innerHTML = "";
  puzzle.letters.forEach((letter, index) => {
    const cell = document.createElement("div");
    cell.className = `cell${letter ? "" : " hole"}${selection.includes(index) ? " selected" : ""}${index % SIZE === SIZE - 1 ? " last-column" : ""}${index >= SIZE * (SIZE - 1) ? " last-row" : ""}`;
    cell.dataset.index = index; cell.setAttribute("role", "gridcell");
    if (letter) {
      cell.innerHTML = `<span class="letter">${letter}</span>`;
      const solvedInfo = solved.find(s => s.path.includes(index));
      if (solvedInfo) addSolvedDecoration(cell, solvedInfo, index);
    }
    boardEl.append(cell);
  });
  renderTrails(); renderWords();
  undoButton.disabled = solved.length === 0 && selection.length === 0;
}

function addSolvedDecoration(cell, info, index) {
  const pos = info.path.indexOf(index);
  if (document.querySelector("#show-arrows").checked && pos < info.path.length - 1) {
    const delta = info.path[pos + 1] - index;
    const arrow = document.createElement("span"); arrow.className = "arrow";
    arrow.textContent = ({ 1: "›", "-1": "‹", 6: "⌄", "-6": "⌃" })[delta];
    if (Math.abs(delta) === 1) { arrow.style.bottom = "3px"; } else { arrow.style.right = "4px"; }
    cell.append(arrow);
  }
  if (pos === info.path.length - 1) { const check = document.createElement("span"); check.className = "check"; check.textContent = "✓"; cell.append(check); }
}

function renderTrails() {
  trailsEl.innerHTML = "";
  solved.forEach(info => drawTrail(info.path, COLORS[info.wordIndex], false));
  if (selection.length) drawTrail(selection, "#6c7de8", true);
}
function drawTrail(path, color, active) {
  if (path.length === 1) {
    const point = cellCenter(path[0]);
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", point.x); circle.setAttribute("cy", point.y); circle.setAttribute("r", "33");
    circle.setAttribute("fill", color); circle.setAttribute("class", `trail-point${active ? " active" : ""}`);
    trailsEl.append(circle); return;
  }
  const points = path.map(cellCenter).map(p => `${p.x},${p.y}`).join(" ");
  const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  polyline.setAttribute("points", points); polyline.setAttribute("stroke", color); polyline.setAttribute("stroke-width", "66");
  polyline.setAttribute("class", `trail${active ? " active" : ""}`); trailsEl.append(polyline);
}

function renderWords() {
  wordListEl.innerHTML = "";
  puzzle.words.forEach((word, wordIndex) => {
    const found = solved.find(s => s.wordIndex === wordIndex);
    const row = document.createElement("div"); row.className = `word-row${found ? " solved" : ""}`;
    row.style.setProperty("--word-color", COLORS[wordIndex]);
    for (let i = 0; i < word.length; i++) {
      const slot = document.createElement("span"); slot.className = "slot"; slot.textContent = found ? word[i] : ""; row.append(slot);
    }
    if (found) { const check = document.createElement("span"); check.className = "word-check"; check.textContent = "✓"; row.append(check); }
    wordListEl.append(row);
  });
}

function beginSelection(index) {
  if (!puzzle.letters[index] || solved.some(s => s.path.includes(index))) return;
  startTimer(); selection = [index]; messageEl.textContent = ""; updateSelection();
}
function addToSelection(index) {
  if (!selection.length || !puzzle.letters[index] || solved.some(s => s.path.includes(index))) return;
  const existing = selection.indexOf(index);
  if (existing >= 0 && existing === selection.length - 2) selection.pop();
  else if (existing < 0 && adjacent(selection.at(-1), index)) selection.push(index);
  updateSelection();
}
function indexAtPointer(event) {
  const rect = boardEl.getBoundingClientRect();
  const col = Math.floor((event.clientX - rect.left) / (rect.width / SIZE));
  const row = Math.floor((event.clientY - rect.top) / (rect.height / SIZE));
  if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return -1;
  return row * SIZE + col;
}
function selectionWordIndex() {
  const candidate = selection.map(i => puzzle.letters[i]).join("");
  return puzzle.words.findIndex((word, i) => !solved.some(s => s.wordIndex === i) && candidate === word);
}
function trySubmitClick() {
  if (selectionWordIndex() >= 0) submitSelection();
}
function pathsForWord(word, available) {
  const results = [];
  const limit = 250;
  function extend(path, position) {
    if (results.length >= limit) return;
    if (position === word.length) { results.push([...path]); return; }
    for (const next of neighbors(path.at(-1))) {
      if (available.has(next) && !path.includes(next) && puzzle.letters[next] === word[position]) {
        path.push(next); extend(path, position + 1); path.pop();
      }
    }
  }
  for (const start of available) {
    if (puzzle.letters[start] === word[0]) extend([start], 1);
  }
  return results;
}
function solveRemainingBoard(chosenWordIndex, chosenPath) {
  const unavailable = new Set(chosenPath);
  solved.forEach(answer => answer.path.forEach(cell => unavailable.add(cell)));
  const remaining = puzzle.words
    .map((word, wordIndex) => ({ word, wordIndex }))
    .filter(item => item.wordIndex !== chosenWordIndex && !solved.some(answer => answer.wordIndex === item.wordIndex));
  const open = new Set(puzzle.letters.map((letter, index) => letter && !unavailable.has(index) ? index : -1).filter(index => index >= 0));
  const candidates = remaining.map(item => ({ ...item, paths: pathsForWord(item.word, open) }));
  if (candidates.some(item => item.paths.length === 0)) return null;
  candidates.sort((a, b) => a.paths.length - b.paths.length);
  function assign(position, used, result) {
    if (position === candidates.length) return used.size === open.size ? result : null;
    const item = candidates[position];
    for (const path of item.paths) {
      if (path.some(cell => used.has(cell))) continue;
      const nextUsed = new Set(used); path.forEach(cell => nextUsed.add(cell));
      const solution = assign(position + 1, nextUsed, { ...result, [item.wordIndex]: path });
      if (solution) return solution;
    }
    return null;
  }
  return assign(0, new Set(), {});
}
function updateSelection() {
  currentWordEl.textContent = selection.map(i => puzzle.letters[i]).join("");
  [...boardEl.children].forEach((cell, index) => cell.classList.toggle("selected", selection.includes(index)));
  renderTrails();
  undoButton.disabled = solved.length === 0 && selection.length === 0;
}
function submitSelection() {
  if (!selection.length) return;
  const candidate = selection.map(i => puzzle.letters[i]).join("");
  const wordIndex = puzzle.words.findIndex((word, i) => !solved.some(s => s.wordIndex === i) && candidate === word);
  if (wordIndex >= 0) {
    const remainingSolution = solveRemainingBoard(wordIndex, selection);
    if (remainingSolution) {
      Object.entries(remainingSolution).forEach(([index, path]) => { puzzle.paths[Number(index)] = path; });
      puzzle.paths[wordIndex] = [...selection];
      solved.push({ wordIndex, path: [...selection] }); messageEl.textContent = "";
    } else {
      messageEl.textContent = `${candidate} is correct, but this path uses a tile needed by another word. Try the other matching letter.`;
    }
  } else if (selection.length > 1) {
    messageEl.textContent = "Not one of the hidden words";
  }
  selection = []; currentWordEl.textContent = ""; render();
  if (solved.length === puzzle.words.length) finishGame();
}

function finishGame() {
  clearInterval(timerId); running = false;
  document.querySelector("#final-time").textContent = formatTime(seconds);
  setTimeout(() => dialog.showModal(), 350);
}

function hint() {
  startTimer();
  const unsolved = puzzle.words.map((_, i) => i).filter(i => !solved.some(s => s.wordIndex === i));
  if (!unsolved.length) return;
  const difficulty = Number(document.querySelector("#difficulty").value);
  const wi = unsolved[0], revealed = difficulty === 1 ? 2 : 1;
  messageEl.textContent = `Hint: the ${puzzle.words[wi].length}-letter word starts ${puzzle.words[wi].slice(0, revealed)}…`;
  const cell = boardEl.children[puzzle.paths[wi][0]];
  cell.animate([{ background: "#fff3a5" }, { background: "#fafafa" }], { duration: 1200, iterations: 2 });
}

function gestureDown(event, point = event) {
  const index = indexAtPointer(point); if (index < 0 || !puzzle.letters[index]) return;
  event.preventDefault();
  dragging = true; pointerMoved = false; pointerStart = index;
  if (!selection.length || !adjacent(selection.at(-1), index)) beginSelection(index);
  else addToSelection(index);
}
function gestureMove(event, point = event) {
  if (!dragging) return;
  event.preventDefault();
  const index = indexAtPointer(point);
  if (index >= 0 && puzzle.letters[index]) {
    if (index !== pointerStart && !pointerMoved) { pointerMoved = true; selection = [pointerStart]; updateSelection(); }
    if (pointerMoved) addToSelection(index);
  }
}
function gestureUp() {
  if (!dragging) return;
  dragging = false;
  if (pointerMoved) submitSelection(); else trySubmitClick();
}

boardWrapEl.addEventListener("mousedown", gestureDown);
document.addEventListener("mousemove", gestureMove);
document.addEventListener("mouseup", gestureUp);
boardWrapEl.addEventListener("touchstart", event => {
  if (event.touches.length === 1) gestureDown(event, event.touches[0]);
}, { passive: false });
boardWrapEl.addEventListener("touchmove", event => {
  if (event.touches.length === 1) gestureMove(event, event.touches[0]);
}, { passive: false });
boardWrapEl.addEventListener("touchend", gestureUp, { passive: false });
boardWrapEl.addEventListener("contextmenu", event => event.preventDefault());

undoButton.addEventListener("click", () => {
  if (selection.length) selection = [];
  else solved.pop();
  messageEl.textContent = ""; currentWordEl.textContent = ""; render();
});
hintButton.addEventListener("click", hint);
document.querySelector("#new-game").addEventListener("click", startGame);
document.querySelector("#play-again").addEventListener("click", startGame);
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#settings-button").addEventListener("click", event => {
  const panel = document.querySelector("#settings"); panel.hidden = !panel.hidden; event.currentTarget.setAttribute("aria-expanded", String(!panel.hidden));
});
document.querySelector("#difficulty").addEventListener("input", event => {
  document.querySelector("#difficulty-label").textContent = DIFFICULTIES[event.target.value - 1];
});
document.querySelector("#difficulty").addEventListener("change", startGame);
document.querySelector("#show-arrows").addEventListener("change", render);

// Read-only snapshot used by the browser regression test.
window.__wendTestState = () => ({
  words: [...puzzle.words],
  paths: puzzle.paths.map(path => [...path]),
  catalogValid: Object.keys(BLOCK_MASKS).every(sizeKey => {
    const size = Number(sizeKey), masks = BLOCK_MASKS[size], routes = OPEN_ROUTES[size];
    return masks.length === routes.length && masks.every((mask, layoutIndex) => {
      const blocked = new Set(mask.map(([row, col]) => row * size + col));
      const route = routes[layoutIndex], unique = new Set(route);
      return route.length === size * size - mask.length && unique.size === route.length &&
        route.every(cell => cell >= 0 && cell < size * size && !blocked.has(cell)) &&
        route.slice(1).every((cell, index) => {
          const previous = route[index];
          return Math.abs(Math.floor(cell / size) - Math.floor(previous / size)) + Math.abs(cell % size - previous % size) === 1;
        });
    });
  })
});

startGame();
