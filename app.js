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
    [[1,1],[2,1],[3,1],[3,2]]
  ],
  6: [
    [[1,1],[1,2],[1,3],[1,4],[4,1],[4,2],[4,3],[4,4]],
    [[1,2],[1,3],[2,2],[2,3],[3,2],[3,3],[4,2],[4,3]],
    [[1,1],[1,2],[2,2],[2,3],[3,2],[3,3],[4,3],[4,4]]
  ],
  7: [
    [[1,1],[1,2],[1,3],[2,3],[3,3],[3,4],[3,5],[4,5],[5,4],[5,5]],
    [[1,2],[1,3],[2,2],[2,3],[3,3],[3,4],[4,3],[4,4],[5,3],[5,4]]
  ]
};
const OPEN_ROUTES = {
  5: [
    [2,1,0,5,10,15,20,21,16,17,22,23,24,19,18,13,14,9,4,3,8],
    [0,5,10,15,20,21,16,11,6,1,2,3,4,9,8,13,14,19,24,23,22],
    [2,1,0,5,10,15,20,21,22,23,24,19,18,13,12,7,8,3,4,9,14]
  ],
  6: [
    [0,6,12,18,24,30,31,32,33,34,35,29,23,22,21,20,19,13,14,15,16,17,11,5,4,3,2,1],
    [0,6,12,18,24,30,31,25,19,13,7,1,2,3,4,5,11,10,16,17,23,22,28,29,35,34,33,32],
    [0,6,12,13,19,18,24,30,31,25,26,32,33,34,35,29,23,22,16,17,11,5,4,10,9,3,2,1]
  ],
  7: [
    [14,7,0,1,2,3,4,11,18,19,12,5,6,13,20,27,34,41,48,47,46,45,38,37,44,43,42,35,36,29,28,21,22,15,16,23,30,31,32],
    [4,3,2,1,0,7,8,15,14,21,28,35,42,43,36,29,22,23,30,37,44,45,46,47,48,41,40,33,34,27,26,19,18,11,12,5,6,13,20]
  ]
};

// Familiar, concrete words make this a trainer rather than a vocabulary test.
const WORDS = {
  4: ["ABLE","ARCH","BEND","BIRD","BLUE","BOLD","CAMP","CLAY","DUSK","ECHO","FARM","FISH","GLOW","HALF","HIVE","JUMP","KIND","LAMP","MINT","NEST","OPEN","PARK","QUIZ","RAIN","SAND","TIDE","VINE","WAVE","YARN","ZEST"],
  5: ["ADORE","BEACH","BLOOM","BRAVE","CLOUD","DANCE","EARTH","FLAME","GRAPE","HEART","IVORY","JOLLY","KNIFE","LEMON","NORTH","OCEAN","PLANT","QUIET","RIVER","SHINE","TABLE","UNION","VOICE","WATER","YOUTH"],
  6: ["ANCHOR","BREEZE","BRIGHT","CASTLE","CIRCLE","DRAGON","FOREST","GARDEN","ISLAND","JUNGLE","KITTEN","MARBLE","ORANGE","PLANET","POCKET","ROCKET","SHRIMP","SILVER","STREAM","SUMMER","THRIVE","WINTER","YELLOW"],
  7: ["AIRPORT","BALLOON","CAPTAIN","CRYSTAL","DOLPHIN","FEATHER","FREEDOM","HARVEST","JOURNEY","KINGDOM","LANTERN","MORNING","PENGUIN","RAINBOW","SAILING","THUNDER","VILLAGE","WHISPER"],
  8: ["ALPHABET","BASEBALL","ELEPHANT","FOOTBALL","HOSPITAL","MOUNTAIN","NOTEBOOK","PAINTING","QUESTION","SANDWICH","SCISSORS","SEAHORSE","SUNLIGHT","TREASURE","UMBRELLA","VACATION","WORKSHOP"]
};

const ADVANCED_WORDS = {
  4: ["AMOK","BANE","BLOC","CUSP","DOUR","ECRU","FIEF","GIBE","HEWN","JADE","KITH","LILT","MYRR","ONYX","PITH","RUNE","TOME","VIED","WISP"],
  5: ["ABATE","BILGE","CHAFE","DROLL","EPOCH","FJORD","GUILE","HOVEL","INEPT","JAUNT","KNELL","LUCID","MIRTH","NADIR","OPINE","QUELL","RIVET","STOIC","TACIT","VIGOR","WREAK"],
  6: ["ACUMEN","BROGUE","CIPHER","DEARTH","EFFIGY","FALLOW","GAMBIT","HUBRIS","IMPISH","JOVIAL","KISMET","LIMPID","MOTLEY","NIMBLE","ORNATE","QUAINT","RANCOR","SPHINX","TURGID"],
  7: ["ABSOLVE","AUSTERE","BREVITY","BUCOLIC","CANDOUR","CAUSTIC","DEVIOUS","ENDEMIC","ERUDITE","FERVENT","FURTIVE","HAPLESS","HEINOUS","IMPASSE","KINDRED","LACONIC","NOXIOUS","OBLIQUE","PAUCITY","PENSIVE","RAPTURE","SALIENT","TUMULTS","VERDANT"],
  8: ["ABERRANT","ALACRITY","AMICABLE","AUDACITY","BRAZENLY","CEREBRAL","DEBONAIR","DOGMATIC","ELOQUENT","EPHEMERA","FALLIBLE","GOSSAMER","IMPUDENT","INSOLENT","MAVERICK","NEOPHYTE","NOCTURNE","OBDURATE","PLACIDLY","QUAGMIRE","RHAPSODY","SOLITUDE","SUCCINCT","TACITURN","TENACITY","VENERATE","VISCERAL"]
};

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

function chooseWords() {
  const difficulty = Number(document.querySelector("#difficulty").value);
  const profile = PROFILES[difficulty], used = new Set();
  return LENGTHS.map(length => {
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

function chooseLayout() {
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
  for (let attempt = 0; attempt < 5; attempt++) {
    const words = chooseWords(), layout = chooseLayout(), route = layout.route;
    const paths = []; let offset = 0;
    LENGTHS.forEach(length => { paths.push(route.slice(offset, offset + length)); offset += length; });
    const letters = Array(SIZE * SIZE).fill(null);
    paths.forEach((path, wi) => path.forEach((cell, li) => letters[cell] = words[wi][li]));
    candidates.push({ words, paths, letters, score: geometryScore(paths, letters) });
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
  timerEl.textContent = "0:00"; messageEl.textContent = ""; currentWordEl.textContent = "";
  if (dialog.open) dialog.close();
  render();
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
  return puzzle.words.findIndex((word, i) => !solved.some(s => s.wordIndex === i) && (candidate === word || candidate === [...word].reverse().join("")));
}
function trySubmitClick() {
  if (selectionWordIndex() >= 0) submitSelection();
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
  const wordIndex = puzzle.words.findIndex((word, i) => !solved.some(s => s.wordIndex === i) && (candidate === word || candidate === [...word].reverse().join("")));
  if (wordIndex >= 0) {
    const path = candidate === puzzle.words[wordIndex] ? [...selection] : [...selection].reverse();
    solved.push({ wordIndex, path }); messageEl.textContent = "";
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

function gestureDown(event) {
  const index = indexAtPointer(event); if (index < 0 || !puzzle.letters[index]) return;
  event.preventDefault();
  dragging = true; pointerMoved = false; pointerStart = index;
  if (!selection.length || !adjacent(selection.at(-1), index)) beginSelection(index);
  else addToSelection(index);
}
function gestureMove(event) {
  if (!dragging) return;
  event.preventDefault();
  const index = indexAtPointer(event);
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
  if (event.touches.length === 1) gestureDown(event.touches[0]);
}, { passive: false });
boardWrapEl.addEventListener("touchmove", event => {
  if (event.touches.length === 1) gestureMove(event.touches[0]);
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
window.__wendTestState = () => ({ words: [...puzzle.words], paths: puzzle.paths.map(path => [...path]) });

startGame();
