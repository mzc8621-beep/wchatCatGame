const assert = require('assert');
const Game = require('../pages/game');
const Result = require('../pages/result');
const { GameEngine } = require('../core/game-engine');
const { solveLevel, legalCells } = require('../core/level-solve');
const { readCoins } = require('../core/wallet');
const { todayKey } = require('../data/daily');
const levels = require('../data/levels');
const store = {};
global.wx = {
  getStorageSync: k => store[k],
  setStorageSync: (k, v) => { store[k] = v; },
  removeStorageSync: k => { delete store[k]; },
  createImage: () => ({}),
};
const routes = [];
const app = { render() {}, navigateTo(name, { query }) { routes.push({ name, query }); } };
const tap = (p, rect) => {
  const e = { changedTouches: [{ clientX: rect.x + rect.w / 2, clientY: rect.y + rect.h / 2 }] };
  p.onTouchStart(e);
  p.onTouchEnd(e);
};

for (const win of [true, false]) {
  const game = new Game(app);
  game.level = levels[4];
  game.mode = 'campaign';
  game.engine = new GameEngine(game.level);
  game.ready = true;
  if (win) {
    for (const step of solveLevel(game.level).path) {
      game.selectedTool = step.tool;
      assert(game.applyTool(game.engine, step.row, step.col).ok);
    }
  } else {
    while (game.engine.status === 'playing') game.engine.placeObstacle(...legalCells(game.engine)[0]);
  }
  assert.strictEqual(game.engine.status, win ? 'won' : 'lost');
  game.syncVisualFromEngine();
  const previous = readCoins();
  const count = routes.length;
  game.finishTurnPlayback();
  if (game.escapeShow) game.skipEscape();
  else {
    assert(game.resultDue);
    game.resultDue = Date.now() - 1;
    game.update();
  }
  game.gotoResult();
  assert.strictEqual(routes.length, count + 1);
  const { name, query } = routes[count];
  assert.strictEqual(name, 'result');
  assert.strictEqual(query.coins, readCoins() - previous);
  assert.strictEqual(query.boxesLeft, game.engine.obstaclesLeft);
  for (const [w, h, top, bottom] of [[320,568,20,568],[375,812,44,778],[390,844,47,810],[430,932,59,898]]) {
    app.systemInfo = { windowWidth: w, windowHeight: h, safeArea: { top, bottom } };
    for (const mode of ['daily', 'campaign', 'trial', 'challenge']) {
      const p = new Result(app, { ...query, mode, seed: todayKey() });
      p.onLoad();
      assert(p.card.y >= top + 42);
      assert(p.actionBtn.y + p.actionBtn.h < p.homeBtn.y);
      assert(p.homeBtn.y + p.homeBtn.h <= bottom);
      assert(p.homeBtn.x + p.homeBtn.w < p.shareBtn.x);
      assert(p.summaryLines().every(Boolean));
      if (!win) {
        assert(p.reviewBtn.x + p.reviewBtn.w < p.actionBtn.x);
        tap(p, p.reviewBtn);
        assert(p.trial);
        tap(p, p.closeBtn);
        assert(!p.trial);
      }
      tap(p, p.actionBtn);
      const next = routes.at(-1);
      assert.strictEqual(next.name, 'game');
      assert.strictEqual(next.query.mode, mode);
      if (mode === 'campaign') assert.strictEqual(next.query.levelId, win ? 6 : 5);
      p.onUnload();
    }
  }
}
console.log('Direct settlement, wallet totals, replay and navigation passed across four modes and sizes');
