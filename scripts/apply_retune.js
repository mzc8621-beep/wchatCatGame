const fs = require('fs');
const path = require('path');

const PATCHES = {
  17: { obstacles: 8, star3: 3, star2: 2 },
  18: {
    walls: [[1, 2], [2, 4], [4, 2], [3, 3]],
    exits: [[0, 5], [5, 0]],
    cats: [{ type: 'orange', pos: [1, 3] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [2, 1] }],
    obstacles: 9, star3: 5, star2: 4,
  },
  21: {
    cats: [{ type: 'orange', pos: [1, 3] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 5] }],
    obstacles: 12, star3: 4, star2: 3,
  },
  22: { obstacles: 11, star3: 4, star2: 3 },
  26: {
    cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [3, 4] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [1, 4] }],
    obstacles: 11, star3: 6, star2: 5,
  },
  27: { obstacles: 10, star3: 3, star2: 2 },
  28: {
    exits: [[3, 0], [3, 6], [0, 3]],
    cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [3, 2] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [5, 3] }],
    obstacles: 11, star3: 3, star2: 2,
  },
  29: {
    cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 2] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [5, 4] }],
    obstacles: 11, star3: 4, star2: 3,
  },
  31: { obstacles: 10, star3: 3, star2: 2 },
  32: {
    cats: [{ type: 'orange', pos: [2, 2] }, { type: 'black', pos: [3, 4] }, { type: 'milk', pos: [4, 2] }, { type: 'snow', pos: [5, 3] }],
    obstacles: 11, star3: 5, star2: 4,
  },
  33: {
    cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [3, 2] }, { type: 'snow', pos: [1, 5] }],
    obstacles: 11, fish: [5, 1], star3: 5, star2: 4,
  },
  37: {
    cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [4, 4] }, { type: 'snow', pos: [1, 4] }, { type: 'tiger', pos: [5, 3] }],
    obstacles: 14, star3: 5, star2: 4,
  },
  39: {
    cats: [{ type: 'orange', pos: [1, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [4, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [5, 4] }],
    obstacles: 14, star3: 3, star2: 2,
  },
  41: {
    cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [3, 2] }, { type: 'tiger', pos: [6, 3] }],
    obstacles: 14, star3: 4, star2: 3,
  },
  42: {
    walls: [[1, 2], [2, 5], [3, 2], [5, 5], [6, 2]],
    cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [4, 5] }],
    obstacles: 14, star3: 3, star2: 2,
  },
  43: {
    cats: [{ type: 'orange', pos: [4, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 4] }, { type: 'tiger', pos: [4, 2] }],
    obstacles: 14, fish: [1, 1], star3: 5, star2: 4,
  },
  44: {
    exits: [[4, 0], [4, 7], [0, 4]],
    cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 5] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [6, 4] }],
    obstacles: 14, star3: 4, star2: 3,
  },
  46: {
    cats: [{ type: 'orange', pos: [3, 3] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 4] }, { type: 'tiger', pos: [6, 4] }],
    obstacles: 13, star3: 5, star2: 4,
  },
  47: {
    walls: [[1, 2], [1, 5], [2, 2], [5, 2], [5, 5], [6, 5]],
    cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [3, 5] }, { type: 'tiger', pos: [4, 2] }],
    obstacles: 14, star3: 2, star2: 1,
  },
  48: {
    cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 5] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [4, 2] }, { type: 'tiger', pos: [6, 3] }],
    obstacles: 12, star3: 4, star2: 3,
  },
  49: {
    exits: [[4, 0], [0, 7], [7, 7]],
    cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 2] }, { type: 'tiger', pos: [6, 4] }],
    obstacles: 12, star3: 2, star2: 1,
  },
  50: {
    cats: [{ type: 'tiger', pos: [3, 3] }, { type: 'snow', pos: [4, 4] }, { type: 'orange', pos: [5, 4] }, { type: 'black', pos: [2, 3] }, { type: 'milk', pos: [6, 4] }],
    obstacles: 13, boss: true, star3: 4, star2: 3,
  },
  61: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4], [3, 3]],
    exits: [[0, 0], [0, 6]],
    cats: [{ type: 'orange', pos: [3, 1] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [3, 5] }],
    obstacles: 12, items: { fish: 1, coffee: 1 }, elevators: [[[6, 3], [2, 6]]],
    star3: 6, star2: 5,
  },
  62: {
    rows: 7, cols: 7,
    walls: [[2, 2], [2, 3], [2, 4], [4, 2], [4, 4]],
    exits: [[0, 6], [6, 0]],
    cats: [{ type: 'snow', pos: [3, 1] }, { type: 'black', pos: [5, 3] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 12, items: { fish: 1, coffee: 1 }, movers: [{ row: 3, col: 3, dir: 'down', min: 3, max: 5 }],
    star3: 7, star2: 6,
  },
  63: {
    rows: 7, cols: 7,
    walls: [[0, 3], [6, 3], [3, 0]],
    exits: [[0, 6], [6, 6], [3, 6]],
    cats: [{ type: 'tiger', pos: [3, 2] }, { type: 'snow', pos: [4, 2] }, { type: 'orange', pos: [2, 4] }],
    obstacles: 13, items: { fish: 1, coffee: 1 }, elevators: [[[6, 0], [0, 3]]],
    star3: 3, star2: 2,
  },
  64: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4]],
    exits: [[0, 0], [0, 6], [6, 3]],
    cats: [{ type: 'milk', pos: [2, 3] }, { type: 'black', pos: [4, 3] }, { type: 'snow', pos: [3, 1] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 12, items: { fish: 1, coffee: 1 }, movers: [{ row: 5, col: 3, dir: 'left', min: 2, max: 4 }],
    star3: 6, star2: 5,
  },
  65: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4], [3, 3]],
    exits: [[0, 0], [0, 6]],
    cats: [{ type: 'tiger', pos: [3, 2] }, { type: 'milk', pos: [2, 4] }, { type: 'black', pos: [4, 3] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 10, items: { fish: 1, coffee: 1 }, elevators: [[[6, 3], [2, 6]]],
    star3: 4, star2: 3,
  },
  66: {
    rows: 7, cols: 7,
    walls: [[2, 2], [2, 3], [2, 4], [4, 2], [4, 4]],
    exits: [[0, 6], [6, 0]],
    cats: [{ type: 'orange', pos: [3, 1] }, { type: 'black', pos: [5, 3] }, { type: 'snow', pos: [3, 5] }],
    obstacles: 12, items: { fish: 1, coffee: 1 }, movers: [{ row: 3, col: 3, dir: 'right', min: 2, max: 4 }],
    star3: 6, star2: 5,
  },
  67: {
    rows: 8, cols: 8,
    walls: [[2, 2], [2, 5], [5, 2], [5, 5], [3, 3]],
    exits: [[0, 0], [7, 7]],
    cats: [{ type: 'tiger', pos: [3, 4] }, { type: 'snow', pos: [4, 3] }, { type: 'milk', pos: [2, 4] }],
    obstacles: 13, items: { fish: 1, coffee: 1 }, elevators: [[[7, 1], [1, 7]]],
    star3: 3, star2: 2,
  },
  68: {
    rows: 8, cols: 8,
    walls: [[1, 2], [1, 5], [2, 2], [2, 5], [5, 2], [5, 5], [6, 2]],
    exits: [[4, 0], [4, 7], [0, 4]],
    cats: [{ type: 'milk', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'orange', pos: [2, 4] }, { type: 'snow', pos: [5, 4] }],
    obstacles: 12, items: { fish: 1, coffee: 1 }, movers: [{ row: 6, col: 4, dir: 'left', min: 3, max: 5 }],
    star3: 2, star2: 1,
  },
  70: {
    rows: 8, cols: 8,
    walls: [[1, 1], [1, 6], [6, 1], [6, 6], [3, 2], [4, 5]],
    exits: [[0, 0], [0, 7], [7, 0], [7, 7]],
    cats: [{ type: 'tiger', pos: [3, 4] }, { type: 'snow', pos: [4, 3] }, { type: 'orange', pos: [2, 4] }, { type: 'black', pos: [5, 3] }, { type: 'milk', pos: [4, 4] }],
    obstacles: 15, items: { fish: 1, coffee: 1 }, boss: true,
    elevators: [[[2, 0], [5, 7]], [[2, 7], [5, 0]]],
    movers: [{ row: 3, col: 6, dir: 'down', min: 2, max: 5 }],
    star3: 4, star2: 3,
  },
};

function patchFile(file, ids) {
  const LEVELS = require(file);
  const list = Array.isArray(LEVELS) ? LEVELS : LEVELS;
  const next = list.map((level) => (PATCHES[level.id] && ids.indexOf(level.id) >= 0 ? { ...level, ...PATCHES[level.id] } : level));
  return next;
}

const root = path.resolve(__dirname, '..');
const chapter1 = patchFile('../data/levels', [17, 18, 21, 22, 26, 27, 28, 29, 31, 32, 33, 37, 39, 41, 42, 43, 44, 46, 47, 48, 49, 50])
  .filter((level) => level.id <= 50);
const chapter2 = patchFile('../data/chapter2', [61, 62, 63, 64, 65, 66, 67, 68, 70]);

fs.writeFileSync(path.join(root, 'data/levels.js'), `const LEVELS = ${JSON.stringify(chapter1, null, 2)};\n\nconst CHAPTER2 = require('./chapter2');\n\nmodule.exports = LEVELS.concat(CHAPTER2);\n`);
fs.writeFileSync(path.join(root, 'data/chapter2.js'), `const CHAPTER2 = ${JSON.stringify(chapter2, null, 2)};\n\nmodule.exports = CHAPTER2;\n`);
console.log('applied', Object.keys(PATCHES).length);
