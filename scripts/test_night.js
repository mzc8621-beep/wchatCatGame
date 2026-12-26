const assert = require('assert');
const { GameEngine } = require('../core/game-engine');
const { applyTool, tryTurn } = require('../core/turn-review');
const { readProgress, recordWin } = require('../core/progress');
const { claimChest } = require('../core/chests');
const MatchSave = require('../core/match-save');
const Game = require('../pages/game');
const Select = require('../pages/level-select');
const { calcStars } = require('../core/stars');
const levels = require('../data/levels');
const paths = require('./night_paths.json');

function lane(type) {
  return {
    id: 71, rows: 3, cols: 7, cats: [{ type, pos: [1, 0] }],
    walls: [], exits: [[1, 6]], obstacles: 8, boosts: [[1, 1], [1, 2]],
    items: { coffee: 1, steel: 0, fish: 0 },
  };
}

for (const type of ['black', 'milk', 'orange', 'snow', 'tiger']) {
  const engine = new GameEngine(lane(type));
  engine.placeObstacle(0, 2);
  assert.strictEqual(engine.cats[0].col, type === 'black' ? 3 : 2);
  assert.strictEqual(engine.events.filter(e => e.kind === 'boost').length, 1);
  assert(engine.undo());
  engine.placeCoffee(0, 1);
  assert.strictEqual(engine.cats[0].col, 0);
}
const weld = new GameEngine({ ...lane('tiger'), shift: { kind: 'weld', cells: [{ row: 1, col: 1 }] } });
assert(weld.placeObstacle(1, 1).bonus);
assert(!weld.isBreakableBox(1, 1));
assert(!weld.events.some(e => e.kind === 'boost'));
assert.strictEqual(weld.steelCount, 0);
assert(weld.undo());
assert.strictEqual(weld.activeTiles().length, 1);
const supply = new GameEngine({ ...lane('orange'), events: true, boosts: [], eventPlan: [{ turn: 4, kind: 'supply' }] });
for (let i = 0; i < 3; i += 1) supply.placeObstacle(0, i);
assert.strictEqual(supply.pendingEvent, 'supply');
const stock = supply.obstaclesLeft;
supply.placeObstacle(0, 3);
assert.strictEqual(supply.obstaclesLeft, stock);
assert(supply.undo());
assert.strictEqual(supply.pendingEvent, 'supply');

function replay(level) {
  let engine = new GameEngine(level);
  const steps = paths[level.id];
  assert(steps && steps.length <= level.medalMoves);
  for (const [tool, row, col] of steps) {
    const review = { level, before: engine.capture(), tool, place: [row, col] };
    const predicted = tryTurn(review);
    assert(applyTool(engine, tool, row, col).ok);
    assert.strictEqual(predicted.status, engine.status);
    const resumed = new GameEngine(level);
    assert(resumed.importState(JSON.parse(JSON.stringify(engine.exportState()))));
    engine = resumed;
  }
  assert.strictEqual(calcStars(engine, level), 3, 'Unreachable medal ' + level.id);
  return engine;
}

assert.strictEqual(levels.length, 90);
levels.forEach((level, i) => {
  assert.strictEqual(level.id, i + 1);
  if (level.chapter !== 3) return;
  const positions = [...level.walls, ...level.exits, ...level.boosts, ...level.cats.map(c => c.pos)];
  for (const pair of level.elevators || []) positions.push(...pair);
  for (const m of level.movers || []) positions.push([m.row, m.col]);
  if (level.shift) positions.push(...level.shift.cells.map(c => [c.row, c.col]));
  assert.strictEqual(new Set(positions.map(String)).size, positions.length);
  assert(positions.every(([r, c]) => r >= 0 && c >= 0 && r < level.rows && c < level.cols));
  replay(level);
});

const data = { cat_game_progress: { unlocked: 70, stars: { 70: 3 }, lastLevel: 70 } };
global.wx = {
  getStorageSync: k => data[k], setStorageSync: (k, v) => { data[k] = v; },
  removeStorageSync: k => { delete data[k]; },
};
assert.strictEqual(readProgress().unlocked, 71);
recordWin(71, 2, 2);
recordWin(71, 3, 4);
assert(!readProgress().medals[71], 'Stars and limit must be met in one run');
function settle(mode) {
  const page = new Game({});
  page.level = levels[70];
  page.mode = mode;
  page.engine = replay(page.level);
  page.persistResult();
  return page;
}
MatchSave.write({ id: 'campaign:72', levelId: 72 });
const original = JSON.stringify(data);
assert.strictEqual(settle('trial').lastReward.coins, 0);
assert.strictEqual(JSON.stringify(data), original);
assert.strictEqual(settle('campaign').lastReward.coins, 20);
assert.strictEqual(settle('campaign').lastReward.coins, 0);
assert(readProgress().medals[71]);
assert(!claimChest(3).ok);
recordWin(90, 3, 8);
assert.strictEqual(claimChest(3).reward, 240);
assert(!claimChest(3).ok);

let route;
const page = new Select({ navigateTo: (_, options) => { route = options.query; } });
page.progress = { unlocked: 1 };
for (const id of [71, 75, 83]) assert.strictEqual(page.nodeState(levels[id - 1]), 'trial');
assert.strictEqual(page.nodeState(levels[71]), 'locked');
page.openLevel(levels[70]);
assert.deepStrictEqual(route, { levelId: 71, mode: 'trial' });
console.log('Night chapter: 20 medal paths, resume, trial isolation, rewards and mechanics passed');

const App = require('../core/app');
const frames = new Map();
let next = 0;
const loop = Object.create(App.prototype);
loop.render = () => {};
loop.canvas = {
  requestAnimationFrame(fn) { frames.set(++next, fn); return next; },
  cancelAnimationFrame(id) { frames.delete(id); },
};
loop.currentPage = { needsAnimation: true, update() {
  loop.currentPage = { needsAnimation: true };
  loop.syncLoop();
} };
loop.syncLoop();
frames.get(1)();
assert.strictEqual(frames.size, 1);
loop.hidden = true;
loop.syncLoop();
assert.strictEqual(frames.size, 0);
const ctx = { moveTo() {}, arcTo() {}, closePath() {} };
require('../utils/polyfill')(ctx);
ctx.roundRect(0, 0, 18, 12, 4);
console.log('Navigation, background suspension and canvas fallback passed');
