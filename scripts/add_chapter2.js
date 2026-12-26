const fs = require('fs');
const path = require('path');
const CHAPTER2 = require('../data/chapter2');
const { solveLevel } = require('../core/level-solve');

const extra = [
  { id: 61, chapter: 2, name: '大厂第11关：夜班电梯', rows: 7, cols: 7, walls: [[1, 2], [2, 2], [4, 2], [5, 2], [1, 4], [2, 4], [4, 4], [5, 4]], exits: [[3, 0], [3, 6]], cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [4, 3] }], obstacles: 10, elevators: [[[6, 0], [0, 6]]], items: { fish: 1, coffee: 1 } },
  { id: 62, chapter: 2, name: '大厂第12关：工位回流', rows: 7, cols: 7, walls: [[1, 2], [2, 2], [4, 2], [5, 2], [1, 4], [2, 4], [4, 4], [5, 4]], exits: [[3, 0], [3, 6]], cats: [{ type: 'milk', pos: [2, 3] }, { type: 'orange', pos: [4, 3] }, { type: 'black', pos: [3, 4] }], obstacles: 11, movers: [{ row: 5, col: 3, dir: 'left', min: 2, max: 4 }], items: { fish: 1, coffee: 1 } },
  { id: 63, chapter: 2, name: '大厂第13关：主管巡楼', rows: 7, cols: 7, walls: [[1, 3], [2, 3], [4, 3], [5, 3], [3, 1], [3, 5]], exits: [[0, 0], [6, 6]], cats: [{ type: 'tiger', pos: [3, 3] }, { type: 'snow', pos: [2, 4] }, { type: 'orange', pos: [4, 2] }], obstacles: 12, elevators: [[[6, 0], [0, 6]]], items: { fish: 1, coffee: 1, steel: 1 } },
  { id: 64, chapter: 2, name: '大厂第14关：双线加班', rows: 7, cols: 7, walls: [[1, 2], [2, 2], [4, 2], [5, 2], [1, 4], [2, 4], [4, 4], [5, 4]], exits: [[3, 0], [3, 6]], cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [4, 3] }, { type: 'snow', pos: [3, 2] }], obstacles: 11, movers: [{ row: 5, col: 3, dir: 'left', min: 2, max: 4 }], items: { fish: 1, coffee: 1 } },
  { id: 65, chapter: 2, name: '大厂第15关：高峰传送', rows: 7, cols: 7, walls: [[1, 2], [2, 2], [4, 2], [5, 2], [1, 4], [2, 4], [4, 4], [5, 4]], exits: [[3, 0], [3, 6]], cats: [{ type: 'milk', pos: [1, 3] }, { type: 'black', pos: [5, 3] }, { type: 'orange', pos: [3, 3] }], obstacles: 12, elevators: [[[0, 0], [6, 6]]], items: { fish: 1, coffee: 1 } },
  { id: 66, chapter: 2, name: '大厂第16关：文件回流', rows: 8, cols: 8, walls: [[1, 2], [2, 2], [5, 2], [6, 2], [1, 5], [2, 5], [5, 5], [6, 5]], exits: [[3, 0], [4, 7]], cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [5, 4] }, { type: 'snow', pos: [3, 4] }], obstacles: 12, movers: [{ row: 4, col: 3, dir: 'right', min: 2, max: 5 }], items: { fish: 1, coffee: 1 } },
  { id: 67, chapter: 2, name: '大厂第17关：拆箱夜班', rows: 8, cols: 8, walls: [[1, 3], [2, 3], [5, 3], [6, 3], [3, 1], [4, 6]], exits: [[0, 0], [7, 7]], cats: [{ type: 'tiger', pos: [3, 4] }, { type: 'snow', pos: [4, 3] }, { type: 'orange', pos: [2, 4] }], obstacles: 13, elevators: [[[7, 0], [0, 7]]], items: { fish: 1, coffee: 1, steel: 1 } },
  { id: 68, chapter: 2, name: '大厂第18关：开放工位', rows: 8, cols: 8, walls: [[1, 2], [2, 2], [5, 2], [6, 2], [1, 5], [2, 5], [5, 5], [6, 5]], exits: [[3, 0], [4, 7]], cats: [{ type: 'milk', pos: [2, 3] }, { type: 'black', pos: [5, 4] }, { type: 'orange', pos: [3, 4] }], obstacles: 12, movers: [{ row: 4, col: 3, dir: 'right', min: 2, max: 5 }], items: { fish: 1, coffee: 1 } },
  { id: 69, chapter: 2, name: '大厂第19关：下班闸机', rows: 8, cols: 8, walls: [[1, 2], [2, 2], [5, 2], [6, 2], [1, 5], [2, 5], [5, 5], [6, 5], [3, 3]], exits: [[4, 0], [3, 7]], cats: [{ type: 'tiger', pos: [4, 4] }, { type: 'orange', pos: [2, 3] }, { type: 'black', pos: [5, 4] }, { type: 'milk', pos: [3, 4] }], obstacles: 14, elevators: [[[7, 0], [0, 7]]], items: { fish: 1, coffee: 1, steel: 1 } },
  { id: 70, chapter: 2, name: '大厂第20关：主管加班夜', rows: 8, cols: 8, walls: [[1, 3], [2, 3], [5, 3], [6, 3], [1, 4], [2, 4], [5, 4], [6, 4], [3, 1], [4, 6]], exits: [[0, 0], [7, 7]], cats: [{ type: 'tiger', pos: [3, 3] }, { type: 'snow', pos: [4, 4] }, { type: 'orange', pos: [2, 5] }, { type: 'black', pos: [5, 2] }, { type: 'milk', pos: [4, 2] }], obstacles: 15, elevators: [[[7, 0], [0, 7]]], movers: [{ row: 3, col: 6, dir: 'down', min: 2, max: 5 }], items: { fish: 1, coffee: 1, steel: 1 }, boss: true },
];

function pair(item) {
  return `[${item[0]}, ${item[1]}]`;
}

function formatLevel(level) {
  const lines = ['  {'];
  const keys = Object.keys(level);
  keys.forEach((name, index) => {
    const value = level[name];
    const comma = index === keys.length - 1 ? '' : ',';
    if (name === 'walls' || name === 'exits') {
      lines.push(`    ${name}: [${value.map(pair).join(', ')}]${comma}`);
    } else if (name === 'cats') {
      const cats = value.map((cat) => `{ type: '${cat.type}', pos: ${pair(cat.pos)} }`).join(', ');
      lines.push(`    cats: [${cats}]${comma}`);
    } else if (name === 'elevators') {
      const text = value.map((pairItem) => `[${pair(pairItem[0])}, ${pair(pairItem[1])}]`).join(', ');
      lines.push(`    elevators: [${text}]${comma}`);
    } else if (name === 'movers' || name === 'items') {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    } else if (typeof value === 'string') {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    } else {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    }
  });
  lines.push('  }');
  return lines.join('\n');
}

if (CHAPTER2.some((level) => level.id >= 61)) {
  console.log('chapter 2 already expanded');
  process.exit(0);
}

extra.forEach((level) => {
  const result = solveLevel(level, { cap: 14000, rankedCap: 5000 });
  if (result.status !== 'won') {
    throw new Error(`level ${level.id} is not solvable`);
  }
  level.star3 = Math.max(2, result.leftover);
  level.star2 = Math.max(1, level.star3 - 1);
  console.log(`L${level.id} won leftover=${result.leftover}`);
});

const next = CHAPTER2.concat(extra);
fs.writeFileSync(
  path.join(__dirname, '..', 'data', 'chapter2.js'),
  `const CHAPTER2 = [\n${next.map(formatLevel).join(',\n')}\n];\n\nmodule.exports = CHAPTER2;\n`
);
