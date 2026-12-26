const LEVELS = require('../data/levels');
const { GameEngine } = require('../core/game-engine');
const { solveLevel, catDistances } = require('../core/level-solve');

const CANDIDATES = {
  17: { cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [3, 1] }, { type: 'milk', pos: [4, 4] }], obstacles: 9 },
  18: { walls: [[1, 2], [2, 4], [4, 2], [3, 3]], exits: [[0, 5], [5, 0]], cats: [{ type: 'orange', pos: [1, 3] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [2, 1] }], obstacles: 9 },
  21: { cats: [{ type: 'orange', pos: [1, 3] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 5] }], obstacles: 12 },
  22: { cats: [{ type: 'orange', pos: [1, 3] }, { type: 'black', pos: [3, 4] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [2, 5] }], obstacles: 11 },
  26: { cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [3, 4] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [1, 4] }], obstacles: 11 },
  27: { cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [3, 4] }, { type: 'snow', pos: [1, 2] }], obstacles: 11 },
  28: { exits: [[3, 0], [3, 6], [0, 3]], cats: [{ type: 'orange', pos: [2, 3] }, { type: 'black', pos: [3, 2] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [5, 3] }], obstacles: 11 },
  29: { cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 2] }, { type: 'milk', pos: [4, 3] }, { type: 'snow', pos: [5, 4] }], obstacles: 11 },
  31: { cats: [{ type: 'orange', pos: [1, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [4, 4] }, { type: 'snow', pos: [5, 2] }], obstacles: 11 },
  32: { cats: [{ type: 'orange', pos: [2, 2] }, { type: 'black', pos: [3, 4] }, { type: 'milk', pos: [4, 2] }, { type: 'snow', pos: [5, 3] }], obstacles: 11 },
  33: { cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [3, 2] }, { type: 'snow', pos: [1, 5] }], obstacles: 11, fish: [5, 1] },
  37: { cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [4, 4] }, { type: 'snow', pos: [1, 4] }, { type: 'tiger', pos: [5, 3] }], obstacles: 14 },
  39: { cats: [{ type: 'orange', pos: [1, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [4, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [5, 4] }], obstacles: 14 },
  41: { cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [3, 2] }, { type: 'tiger', pos: [6, 3] }], obstacles: 14 },
  42: { walls: [[1, 2], [2, 5], [3, 2], [5, 5], [6, 2]], cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [4, 5] }], obstacles: 14 },
  43: { cats: [{ type: 'orange', pos: [4, 4] }, { type: 'black', pos: [3, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 4] }, { type: 'tiger', pos: [4, 2] }], obstacles: 14, fish: [1, 1] },
  44: { exits: [[4, 0], [4, 7], [0, 4]], cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 5] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [2, 3] }, { type: 'tiger', pos: [6, 4] }], obstacles: 14 },
  46: { cats: [{ type: 'orange', pos: [3, 3] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 4] }, { type: 'tiger', pos: [6, 4] }], obstacles: 13 },
  47: { walls: [[1, 2], [1, 5], [2, 2], [5, 2], [5, 5], [6, 5]], cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [3, 5] }, { type: 'tiger', pos: [4, 2] }], obstacles: 13 },
  48: { cats: [{ type: 'orange', pos: [2, 4] }, { type: 'black', pos: [3, 5] }, { type: 'milk', pos: [5, 4] }, { type: 'snow', pos: [4, 2] }, { type: 'tiger', pos: [6, 3] }], obstacles: 12 },
  49: { exits: [[4, 0], [0, 7], [7, 7]], cats: [{ type: 'orange', pos: [3, 4] }, { type: 'black', pos: [4, 4] }, { type: 'milk', pos: [5, 3] }, { type: 'snow', pos: [2, 2] }, { type: 'tiger', pos: [6, 4] }], obstacles: 12 },
  50: { cats: [{ type: 'tiger', pos: [3, 3] }, { type: 'snow', pos: [4, 4] }, { type: 'orange', pos: [5, 4] }, { type: 'black', pos: [2, 3] }, { type: 'milk', pos: [6, 4] }], obstacles: 13, boss: true },
  61: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4], [3, 3]],
    exits: [[0, 0], [0, 6]],
    cats: [{ type: 'orange', pos: [3, 1] }, { type: 'black', pos: [4, 3] }, { type: 'milk', pos: [3, 5] }],
    obstacles: 12,
    items: { fish: 1, coffee: 1 },
    elevators: [[[6, 3], [2, 6]]],
  },
  62: {
    rows: 7, cols: 7,
    walls: [[2, 2], [2, 3], [2, 4], [4, 2], [4, 4]],
    exits: [[0, 6], [6, 0]],
    cats: [{ type: 'snow', pos: [3, 1] }, { type: 'black', pos: [5, 3] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 12,
    items: { fish: 1, coffee: 1 },
    movers: [{ row: 3, col: 3, dir: 'down', min: 3, max: 5 }],
  },
  63: {
    rows: 7, cols: 7,
    walls: [[0, 3], [6, 3], [3, 0]],
    exits: [[0, 6], [6, 6]],
    cats: [{ type: 'tiger', pos: [3, 2] }, { type: 'snow', pos: [4, 2] }, { type: 'orange', pos: [2, 4] }],
    obstacles: 13,
    items: { fish: 1, coffee: 1 },
    elevators: [[[6, 0], [1, 6]]],
  },
  64: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4]],
    exits: [[0, 0], [0, 6], [6, 3]],
    cats: [{ type: 'milk', pos: [2, 3] }, { type: 'black', pos: [4, 3] }, { type: 'snow', pos: [3, 1] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 12,
    items: { fish: 1, coffee: 1 },
    movers: [{ row: 5, col: 3, dir: 'left', min: 2, max: 4 }],
  },
  65: {
    rows: 7, cols: 7,
    walls: [[1, 2], [1, 4], [5, 2], [5, 4], [3, 3]],
    exits: [[0, 0], [0, 6], [6, 3]],
    cats: [{ type: 'tiger', pos: [3, 2] }, { type: 'milk', pos: [2, 4] }, { type: 'black', pos: [4, 4] }, { type: 'orange', pos: [3, 5] }],
    obstacles: 13,
    items: { fish: 1, coffee: 1 },
    elevators: [[[6, 0], [1, 6]]],
  },
  66: {
    rows: 7, cols: 7,
    walls: [[2, 2], [2, 3], [2, 4], [4, 2], [4, 4]],
    exits: [[0, 6], [6, 0]],
    cats: [{ type: 'orange', pos: [3, 1] }, { type: 'black', pos: [5, 3] }, { type: 'snow', pos: [3, 5] }],
    obstacles: 12,
    items: { fish: 1, coffee: 1 },
    movers: [{ row: 3, col: 3, dir: 'right', min: 2, max: 4 }],
  },
  67: {
    rows: 8, cols: 8,
    walls: [[2, 2], [2, 5], [5, 2], [5, 5], [3, 3]],
    exits: [[0, 0], [7, 7]],
    cats: [{ type: 'tiger', pos: [3, 4] }, { type: 'snow', pos: [4, 3] }, { type: 'milk', pos: [2, 4] }],
    obstacles: 13,
    items: { fish: 1, coffee: 1 },
    elevators: [[[7, 1], [1, 7]]],
  },
  68: {
    rows: 8, cols: 8,
    walls: [[1, 2], [1, 5], [2, 2], [2, 5], [5, 2], [5, 5], [6, 2]],
    exits: [[4, 0], [4, 7], [0, 4]],
    cats: [{ type: 'milk', pos: [3, 4] }, { type: 'black', pos: [4, 3] }, { type: 'orange', pos: [2, 4] }, { type: 'snow', pos: [5, 4] }],
    obstacles: 12,
    items: { fish: 1, coffee: 1 },
    movers: [{ row: 6, col: 4, dir: 'left', min: 3, max: 5 }],
  },
  69: {
    rows: 8, cols: 8,
    walls: [[1, 3], [2, 5], [5, 2], [6, 4], [3, 6]],
    exits: [[0, 0], [7, 7]],
    cats: [{ type: 'tiger', pos: [3, 3] }, { type: 'orange', pos: [4, 4] }, { type: 'black', pos: [2, 4] }, { type: 'milk', pos: [5, 3] }],
    obstacles: 13,
    items: { fish: 1, coffee: 1 },
    elevators: [[[7, 0], [0, 7]]],
  },
  70: {
    rows: 8, cols: 8,
    walls: [[1, 1], [1, 6], [6, 1], [6, 6], [3, 3], [4, 4]],
    exits: [[0, 0], [0, 7], [7, 0], [7, 7]],
    cats: [{ type: 'tiger', pos: [3, 4] }, { type: 'snow', pos: [4, 3] }, { type: 'orange', pos: [2, 4] }, { type: 'black', pos: [5, 3] }, { type: 'milk', pos: [4, 5] }],
    obstacles: 14,
    items: { fish: 1, coffee: 1 },
    boss: true,
    elevators: [[[2, 0], [5, 7]]],
    movers: [{ row: 3, col: 6, dir: 'down', min: 2, max: 5 }],
  },
};

function mergeLevel(base, patch) {
  const next = { ...base, ...patch, id: base.id, name: base.name };
  if (base.chapter) next.chapter = base.chapter;
  return next;
}

function trySolve(level) {
  const engine = new GameEngine({ ...level, events: false });
  if (engine.status !== 'playing') return { status: engine.status, leftover: 0, nodes: 0 };
  const distances = catDistances(level);
  if (distances.some((item) => item.dist <= 1)) return { status: 'close', leftover: 0, nodes: 0 };
  return solveLevel(level, { cap: 10000, rankedCap: 3000 });
}

const only = process.argv[2]
  ? process.argv[2].split(',').map((id) => parseInt(id, 10))
  : Object.keys(CANDIDATES).map((id) => parseInt(id, 10));
const report = [];

only.forEach((id) => {
  const base = LEVELS.find((level) => level.id === id);
  if (!base || !CANDIDATES[id]) return;
  let chosen = null;
  const startBoxes = CANDIDATES[id].obstacles || base.obstacles;
  for (let extra = 0; extra <= 4; extra += 1) {
    const level = mergeLevel(base, { ...CANDIDATES[id], obstacles: startBoxes + extra });
    const search = trySolve(level);
    console.log(`L${id} extra=${extra} search=${search.status} leftover=${search.leftover} nodes=${search.nodes}`);
    if (search.status === 'won' && (search.leftover || 0) < 2 && extra < 4) {
      console.log(`L${id} leftover too tight, add box`);
      continue;
    }
    if (search.status === 'won') {
      chosen = {
        ...CANDIDATES[id],
        obstacles: level.obstacles,
        star3: Math.max(2, search.leftover || 2),
        star2: Math.max(1, Math.max(2, search.leftover || 2) - 1),
        leftover: search.leftover,
      };
      break;
    }
    if (search.status === 'lost' || search.status === 'close') break;
  }
  if (!chosen) {
    const fallback = trySolve(base);
    console.log(`L${id} fallback search=${fallback.status} leftover=${fallback.leftover}`);
  }
  report.push({ id, ok: !!chosen, chosen });
});

console.log(JSON.stringify(report.filter((item) => !item.ok).map((item) => item.id)));
console.log(JSON.stringify(report, null, 2));
if (report.some((item) => !item.ok)) process.exit(2);
