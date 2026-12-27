const assert = require('assert');
const { GameEngine } = require('../core/game-engine');
const { solveLevel, legalCells } = require('../core/level-solve');
const { buildDailyLevel, shiftFor } = require('../data/daily');
const { stepsOf } = require('../core/tutorial');
const { calcStars } = require('../core/stars');
const GamePage = require('../pages/game');
const DailyPage = require('../pages/daily');
const levels = require('../data/levels');

const cells = [{ row: 0, col: 1 }, { row: 4, col: 1 }];
function sample(kind) {
  return new GameEngine({
    id: 0, rows: 5, cols: 5, walls: [], exits: [[2, 4]], obstacles: 6,
    cats: [{ type: 'orange', pos: [2, 0] }], items: { coffee: 1 },
    shift: { kind, cells },
  });
}

for (const kind of ['pair', 'free', 'pause']) {
  const engine = sample(kind);
  assert(engine.placeObstacle(0, 1).bonus);
  assert.strictEqual(engine.obstaclesLeft, kind === 'free' ? 6 : 5);
  assert.strictEqual(engine.playerBlocks.size, kind === 'pair' ? 2 : 1);
  assert.strictEqual(engine.cats[0].col, kind === 'pause' ? 0 : 1);
  const saved = sample(kind);
  saved.importState(JSON.parse(JSON.stringify(engine.exportState())));
  assert.deepStrictEqual(saved.activeTiles(), engine.activeTiles());
  assert.strictEqual(saved.activeTiles().length, kind === 'pair' ? 0 : 1);
  assert(engine.undo());
  assert.strictEqual(engine.playerBlocks.size, 0);
  assert.strictEqual(engine.activeTiles().length, 2);
  assert.strictEqual(engine.obstaclesLeft, 6);
  const brewed = engine.placeCoffee(0, 1);
  assert.strictEqual(brewed.ok, kind !== 'pause');
  assert.strictEqual(engine.activeTiles().length, kind === 'pause' ? 2 : kind === 'pair' ? 0 : 1);
  assert.strictEqual(engine.cats[0].col, 0);
}
const occupied = sample('pair');
occupied.cats[0].row = 4;
occupied.cats[0].col = 1;
occupied.placeObstacle(0, 1);
assert.strictEqual(occupied.playerBlocks.size, 1);

const app = { render() {} };
const game = new GamePage(app);
game.ready = true;
game.level = levels.find(level => level.id === 5);
game.engine = new GameEngine(game.level);
game.tutorial = { steps: stepsOf(5), index: 0 };
game.layout = { boardX: 10, boardY: 10, cell: 36 };
game.playEvents = () => {};
game.persistMatch = () => {};
const [row, col] = legalCells(game.engine)[0];
const tap = { changedTouches: [{ clientX: 28 + col * 36, clientY: 28 + row * 36 }] };
const before = game.engine.capture();
game.onTouchStart(tap);
assert(game.forecast);
assert.deepStrictEqual(game.engine.capture(), before);
game.onTouchEnd({ changedTouches: [{ clientX: 0, clientY: 0 }] });
assert.strictEqual(game.forecast, null);
assert.deepStrictEqual(game.engine.capture(), before);
game.onTouchStart(tap);
assert(game.forecast.valid);
assert.deepStrictEqual(Object.keys(game.forecast).sort(), ['linked', 'text', 'valid']);
game.onTouchEnd(tap);
assert.strictEqual(game.engine.turn, 1);

const data = {};
global.wx = { getStorageSync: k => data[k], setStorageSync: (k, v) => { data[k] = v; } };
const tasks = require('../core/tasks');
tasks.noteCampaignWin(3);
tasks.noteDailyWin();
const mock = new Proxy({}, { get: () => () => {} });
for (const [w, h, top, inset] of [[320, 568, 20, 0], [375, 667, 20, 0], [390, 844, 47, 34], [430, 932, 59, 34]]) {
  const page = new DailyPage({ ...app, systemInfo: { windowWidth: w, windowHeight: h, safeArea: { top, bottom: h - inset } } });
  page.onResize();
  page.render(mock);
  const { backBtn, startBtn, shareBtn, friendBtn, claimBtn } = page;
  for (const b of [backBtn, startBtn, shareBtn, friendBtn, claimBtn]) {
    assert(b && b.y >= top && b.y + b.h <= h - inset && b.x >= 0 && b.x + b.w <= w);
  }
  assert(startBtn.y + startBtn.h < shareBtn.y && friendBtn.x + friendBtn.w < shareBtn.x);
}
assert(tasks.claimReward().ok);
assert(!tasks.claimReward().ok);
delete global.wx;

const count = Number(process.argv[2] || 9);
const kinds = new Set();
for (let day = 1; day <= count; day += 1) {
  const level = buildDailyLevel(new Date(2026, 0, day));
  if (day === 1) assert.deepStrictEqual(buildDailyLevel(level.dailyKey), level);
  kinds.add(shiftFor(level.dailyKey).kind);
  const engine = new GameEngine(level);
  assert.strictEqual(engine.activeTiles().length, 2);
  for (const cell of engine.activeTiles()) assert(engine.canPlaceOn(cell.row, cell.col).ok);
  const solution = solveLevel(level, { cap: 12, rankedCap: 16 });
  assert.strictEqual(solution.status, 'won', level.dailyKey);
  for (const action of solution.path) {
    game.selectedTool = action.tool;
    assert(game.applyTool(engine, action.row, action.col).ok);
  }
  assert.strictEqual(calcStars(engine, level), 3, level.dailyKey);
}
assert.strictEqual(kinds.size, 3);
console.log('Daily mechanics, gestures, layout and reward checks passed. Replayed maps:', count);
