const LEVELS = require('../data/levels');
const { GameEngine } = require('../core/game-engine');
const { solveLevel, catDistances } = require('../core/level-solve');

function cloneLevel(level) {
  return JSON.parse(JSON.stringify(level));
}

function cellKey(row, col) {
  return `${row},${col}`;
}

function occupiedSet(level, ignoreCatIndex = -1) {
  const set = new Set();
  (level.walls || []).forEach(([row, col]) => set.add(cellKey(row, col)));
  (level.exits || []).forEach(([row, col]) => set.add(cellKey(row, col)));
  (level.cats || []).forEach((cat, index) => {
    if (index !== ignoreCatIndex) set.add(cellKey(cat.pos[0], cat.pos[1]));
  });
  if (level.fish) set.add(cellKey(level.fish[0], level.fish[1]));
  (level.elevators || []).forEach((pair) => {
    pair.forEach(([row, col]) => set.add(cellKey(row, col)));
  });
  (level.movers || []).forEach((item) => set.add(cellKey(item.row, item.col)));
  return set;
}

function distAt(level, row, col, type) {
  const probe = cloneLevel(level);
  probe.cats = [{ type: type || 'orange', pos: [row, col] }];
  const engine = new GameEngine({ ...probe, events: false });
  const path = engine.findExitPath(engine.cats[0]);
  return path ? path.length - 1 : Infinity;
}

function minSafeDist(level) {
  if ((level.id || 0) <= 10) return 3;
  if ((level.id || 0) <= 30) return 3;
  return 2;
}

function pullCats(level) {
  const next = cloneLevel(level);
  const need = minSafeDist(next);
  next.cats.forEach((cat, index) => {
    const current = distAt(next, cat.pos[0], cat.pos[1], cat.type);
    if (current >= need) return;
    const blocked = occupiedSet(next, index);
    let best = null;
    for (let row = 0; row < next.rows; row += 1) {
      for (let col = 0; col < next.cols; col += 1) {
        if (blocked.has(cellKey(row, col))) continue;
        const dist = distAt(next, row, col, cat.type);
        if (!(dist >= need) || dist === Infinity) continue;
        const score = Math.abs(row - cat.pos[0]) + Math.abs(col - cat.pos[1])
          + Math.abs(dist - need) * 2
          + ((row === 0 || col === 0 || row === next.rows - 1 || col === next.cols - 1) ? 1 : 0);
        if (!best || score < best.score) best = { row, col, dist, score };
      }
    }
    if (best) cat.pos = [best.row, best.col];
  });
  return next;
}

function addWall(level) {
  const next = cloneLevel(level);
  const blocked = occupiedSet(next);
  const engine = new GameEngine({ ...next, events: false });
  const scores = {};
  engine.cats.forEach((cat) => {
    const path = engine.findExitPath(cat);
    if (!path) return;
    path.slice(1, -1).forEach(([row, col]) => {
      const id = cellKey(row, col);
      scores[id] = (scores[id] || 0) + 1;
    });
  });
  const ranked = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  for (let i = 0; i < ranked.length; i += 1) {
    const [row, col] = ranked[i].split(',').map((item) => parseInt(item, 10));
    if (blocked.has(cellKey(row, col))) continue;
    next.walls = (next.walls || []).concat([[row, col]]);
    return next;
  }
  return next;
}

function tryVariants(level) {
  const variants = [];
  const pulled = pullCats(level);
  variants.push(pulled);

  const moreBoxes = cloneLevel(pulled);
  moreBoxes.obstacles = (moreBoxes.obstacles || 6) + 2;
  variants.push(moreBoxes);

  const walled = addWall(pulled);
  variants.push(walled);

  const walledBoxes = cloneLevel(walled);
  walledBoxes.obstacles = (walledBoxes.obstacles || 6) + 2;
  variants.push(walledBoxes);

  const safer = cloneLevel(pulled);
  safer.cats.forEach((cat) => {
    const dist = distAt(safer, cat.pos[0], cat.pos[1], cat.type);
    if (dist >= 4) return;
  });
  const pulledFar = pullCats({ ...pulled, id: Math.min(level.id || 1, 10) });
  variants.push(pulledFar);

  return variants;
}

function repairLevel(level) {
  const original = solveLevel(level);
  if (original.status === 'won') {
    const minD = Math.min(...catDistances(level).map((item) => item.dist));
    if (minD > 1) return { level, changed: false, result: original };
  }

  const variants = tryVariants(level);
  for (let i = 0; i < variants.length; i += 1) {
    const result = solveLevel(variants[i]);
    if (result.status === 'won') {
      return { level: variants[i], changed: true, result };
    }
  }

  let current = pullCats(level);
  for (let step = 0; step < 4; step += 1) {
    current = addWall(current);
    current.obstacles = (current.obstacles || 6) + 1;
    const result = solveLevel(current);
    if (result.status === 'won') {
      return { level: current, changed: true, result };
    }
  }

  return { level: current, changed: true, result: solveLevel(current) };
}

const report = [];
const repaired = LEVELS.map((level) => {
  const out = repairLevel(level);
  report.push({
    id: level.id,
    changed: out.changed,
    status: out.result.status,
    leftover: out.result.leftover,
    moves: out.result.moves,
    cats: out.level.cats.map((cat) => cat.pos),
    obstacles: out.level.obstacles,
    walls: out.level.walls.length,
  });
  console.log(`L${level.id} ${out.result.status} changed=${out.changed} left=${out.result.leftover}`);
  return out.level;
});

console.log(JSON.stringify({
  won: report.filter((item) => item.status === 'won').length,
  failed: report.filter((item) => item.status !== 'won').map((item) => item.id),
  changed: report.filter((item) => item.changed).map((item) => item.id),
}, null, 2));

require('fs').writeFileSync(
  require('path').join(__dirname, '..', 'data', 'levels.repaired.json'),
  JSON.stringify(repaired, null, 2)
);
