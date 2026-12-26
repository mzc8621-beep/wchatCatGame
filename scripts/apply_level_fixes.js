const fs = require('fs');
const path = require('path');
const LEVELS = require('../data/levels');
const CHAPTER2 = require('../data/chapter2');
const { solveLevel, catDistances } = require('../core/level-solve');
const { GameEngine } = require('../core/game-engine');

const HANDMADE = {
  3: {
    walls: [[1, 2], [3, 2]],
    exits: [[2, 0], [2, 4]],
    cats: [{ type: 'orange', pos: [0, 1] }, { type: 'orange', pos: [4, 3] }],
    obstacles: 7,
    fish: [2, 2],
  },
  7: {
    cats: [{ type: 'orange', pos: [2, 1] }, { type: 'orange', pos: [3, 4] }, { type: 'black', pos: [1, 3] }],
    obstacles: 10,
  },
  11: {
    walls: [[2, 2], [2, 4], [4, 2], [4, 4]],
    exits: [[0, 0], [6, 6]],
    cats: [
      { type: 'orange', pos: [2, 1] },
      { type: 'black', pos: [4, 1] },
      { type: 'milk', pos: [2, 5] },
      { type: 'black', pos: [4, 5] },
    ],
    obstacles: 13,
  },
  12: {
    walls: [[1, 3], [2, 3], [4, 3], [5, 3], [3, 1], [3, 6]],
    exits: [[0, 0], [6, 7]],
    cats: [
      { type: 'black', pos: [2, 2] },
      { type: 'orange', pos: [1, 5] },
      { type: 'snow', pos: [4, 2] },
      { type: 'tiger', pos: [5, 5] },
      { type: 'milk', pos: [3, 4] },
    ],
    obstacles: 14,
    fish: [5, 3],
  },
};

function clone(level) {
  return JSON.parse(JSON.stringify(level));
}

function key(row, col) {
  return `${row},${col}`;
}

function distAt(level, row, col, type) {
  const probe = clone(level);
  probe.cats = [{ type: type || 'orange', pos: [row, col] }];
  const engine = new GameEngine({ ...probe, events: false });
  const path = engine.findExitPath(engine.cats[0]);
  return path ? path.length - 1 : Infinity;
}

function rebuild(level, variant = 0) {
  const rows = level.rows;
  const cols = level.cols;
  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);
  const vertical = variant % 2 === 1;
  const exits = vertical
    ? [[0, midC], [rows - 1, midC]]
    : [[midR, 0], [midR, cols - 1]];
  const walls = [];
  if (vertical) {
    const r1 = Math.max(1, Math.floor(rows / 3));
    const r2 = Math.min(rows - 2, Math.floor((rows * 2) / 3));
    for (let c = 1; c < cols - 1; c += 1) {
      if (c !== midC) walls.push([r1, c]);
      if (c !== midC && c !== Math.max(1, midC - 1)) walls.push([r2, c]);
    }
  } else {
    const c1 = Math.max(1, Math.floor(cols / 3));
    const c2 = Math.min(cols - 2, Math.floor((cols * 2) / 3));
    for (let r = 1; r < rows - 1; r += 1) {
      if (r !== midR) walls.push([r, c1]);
      if (r !== midR && r !== Math.max(1, midR - 1)) walls.push([r, c2]);
    }
  }

  const occupied = new Set(walls.map(([row, col]) => key(row, col)));
  exits.forEach(([row, col]) => occupied.add(key(row, col)));
  const spots = [];
  for (let row = 1; row < rows - 1; row += 1) {
    for (let col = 1; col < cols - 1; col += 1) {
      if (!occupied.has(key(row, col))) spots.push([row, col]);
    }
  }

  const next = {
    ...clone(level),
    walls,
    exits,
  };
  const cats = [];
  level.cats.forEach((cat) => {
    let best = null;
    spots.forEach(([row, col]) => {
      if (occupied.has(key(row, col))) return;
      const dist = distAt({ ...next, cats: cats.concat([{ type: cat.type, pos: [row, col] }]) }, row, col, cat.type);
      if (!(dist >= 3) || dist === Infinity) return;
      const score = Math.abs(row - midR) + Math.abs(col - midC) + Math.abs(dist - 4);
      if (!best || score < best.score) best = { row, col, score };
    });
    if (!best) {
      const fallback = spots.find(([row, col]) => !occupied.has(key(row, col)));
      best = fallback ? { row: fallback[0], col: fallback[1] } : { row: cat.pos[0], col: cat.pos[1] };
    }
    occupied.add(key(best.row, best.col));
    cats.push({ type: cat.type, pos: [best.row, best.col] });
  });
  next.cats = cats;
  if (level.fish) {
    const fishSpot = spots.find(([row, col]) => !occupied.has(key(row, col)));
    next.fish = fishSpot || level.fish;
  }
  next.obstacles = Math.max(level.obstacles || 6, cats.length * 3);
  return next;
}

function applyPatch(level, patch) {
  return { ...clone(level), ...clone(patch) };
}

function minDist(level) {
  return Math.min(...catDistances(level).map((item) => item.dist));
}

function chooseFix(level) {
  const current = solveLevel(level);
  if (current.status === 'won' && minDist(level) > 1) {
    return { level, result: current, changed: false };
  }

  if (HANDMADE[level.id]) {
    const next = applyPatch(level, HANDMADE[level.id]);
    const result = solveLevel(next);
    if (result.status === 'won') return { level: next, result, changed: true };
  }

  for (let variant = 0; variant < 2; variant += 1) {
    const next = rebuild(level, variant);
    const result = solveLevel(next, { cap: 16000, rankedCap: 6000 });
    if (result.status === 'won') return { level: next, result, changed: true };
    next.obstacles += 2;
    const retry = solveLevel(next, { cap: 16000, rankedCap: 6000 });
    if (retry.status === 'won') return { level: next, result: retry, changed: true };
  }

  return { level, result: current, changed: false };
}

function assignStars(level, leftover) {
  const next = clone(level);
  const safeLeft = Math.max(0, leftover || 0);
  next.star3 = Math.max(1, safeLeft);
  next.star2 = Math.max(1, Math.min(next.star3, Math.max(1, safeLeft - 1)));
  if (next.star2 >= next.star3) next.star2 = Math.max(0, next.star3 - 1);
  return next;
}

function formatLevel(level) {
  return JSON.stringify(level, null, 2).replace(/"([^"]+)":/g, '$1:');
}

const chapter1 = LEVELS.filter((level) => !level.chapter);
const fixed = [];
chapter1.forEach((level) => {
  const chosen = chooseFix(level);
  let next = chosen.level;
  let result = chosen.result;
  if (result.status === 'won' && result.leftover < 2) {
    const boosted = clone(next);
    boosted.obstacles += 2;
    const again = solveLevel(boosted);
    if (again.status === 'won') {
      next = boosted;
      result = again;
      chosen.changed = true;
    }
  }
  if (result.status === 'won') next = assignStars(next, result.leftover);
  fixed.push(next);
  console.log(`L${level.id} ${result.status} changed=${chosen.changed} left=${result.leftover} minD=${minDist(next)}`);
});

const chapter2Fixed = CHAPTER2.map((level) => {
  const result = solveLevel(level);
  const next = result.status === 'won' ? assignStars(level, result.leftover) : clone(level);
  console.log(`L${level.id} ${result.status} left=${result.leftover}`);
  return next;
});

const failed = fixed.concat(chapter2Fixed).filter((level) => solveLevel(level).status !== 'won').map((level) => level.id);
console.log('failed', failed);

const levelsJs = `const LEVELS = ${JSON.stringify(fixed, null, 2)};\n\nconst CHAPTER2 = require('./chapter2');\n\nmodule.exports = LEVELS.concat(CHAPTER2);\n`;
fs.writeFileSync(path.join(__dirname, '..', 'data', 'levels.js'), levelsJs);
fs.writeFileSync(
  path.join(__dirname, '..', 'data', 'chapter2.js'),
  `const CHAPTER2 = ${JSON.stringify(chapter2Fixed, null, 2)};\n\nmodule.exports = CHAPTER2;\n`
);
