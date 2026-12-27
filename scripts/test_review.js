const assert = require('assert');
const { GameEngine } = require('../core/game-engine');
const { reviewTurns, tryTurn } = require('../core/turn-review');
const levels = require('../data/levels');
const Home = require('../pages/home');
const Select = require('../pages/level-select');
const Result = require('../pages/result');
const MatchSave = require('../core/match-save');
const { rectsOverlap } = require('../core/match-layout');

const store = {};
global.wx = {
  getStorageSync: k => store[k],
  removeStorageSync: k => { delete store[k]; },
  setStorageSync: (k, v) => { store[k] = v; },
  showToast() {},
};
const app = { render() {}, navigateTo(route, options) { this.last = { route, ...options }; } };
const tap = rect => ({ changedTouches: [{ clientX: rect.x + rect.w / 2, clientY: rect.y + rect.h / 2 }] });
const campaign = new GameEngine(levels[4]);
const progress = { unlocked: 6, lastLevel: 6, stars: { 5: 2 } };
store.cat_game_progress = progress;
assert(campaign.placeObstacle(0, 0).ok);
MatchSave.write({ id: 'campaign:5', levelId: 5, snapshot: campaign.capture() });
const home = new Home(app);
assert.strictEqual(home.startId, 5);
assert.strictEqual(home.savedTurn, 1);
home.handleAction('continueLevel');
assert.strictEqual(app.last.query.levelId, 5);
MatchSave.clear('campaign');
assert.strictEqual(new Home(app).startId, 6);

const resumed = new GameEngine(levels[4]);
resumed.importState(campaign.capture());
for (const engine of [campaign, resumed]) {
  for (let i = 1; i < engine.cols * engine.rows && engine.status === 'playing'; i += 1) {
    engine.placeObstacle(Math.floor(i / engine.cols), i % engine.cols);
  }
  assert.strictEqual(engine.status, 'lost');
  const turns = reviewTurns(engine);
  assert.strictEqual(turns[0].before.turn, engine === campaign ? 0 : 1);
  const before = JSON.stringify([engine.capture(), turns, store]);
  turns.forEach((turn, i) => {
    const replay = tryTurn(turn);
    const action = engine.history[i];
    assert.strictEqual(replay.status, action.status);
    assert.deepStrictEqual(replay.place, action.place);
    assert.strictEqual(tryTurn(turn, engine.exits[0]).ok, false);
    for (let c = 0; c < engine.cols; c += 1) tryTurn(turn, [1, c]);
    assert.deepStrictEqual(tryTurn(turn), replay);
  });
  assert.strictEqual(JSON.stringify([engine.capture(), turns, store]), before);
}

const fork = new GameEngine({
  id: 1, rows: 3, cols: 4, walls: [[0, 1], [2, 1], [1, 0]],
  cats: [{ type: 'orange', pos: [1, 1] }], exits: [[1, 3]], obstacles: 1,
});
fork.placeObstacle(0, 0);
const turn = reviewTurns(fork)[0];
assert.strictEqual(tryTurn(turn).status, 'lost');
assert.strictEqual(tryTurn(turn, [1, 2]).status, 'won');
assert.strictEqual(fork.status, 'lost');

let checked = 0;
for (const [w, h, top, bottom] of [[320, 568, 20, 0], [375, 667, 20, 0], [390, 844, 47, 34], [430, 932, 59, 34]]) {
  app.systemInfo = { windowWidth: w, windowHeight: h, safeArea: { top, bottom: h - bottom, left: 0, right: w } };
  const page = new Select(app);
  page.ready = true;
  page.progress = { unlocked: 90, stars: { 1: 1, 51: 2, 71: 2 }, cleared: { 1: true, 51: true, 71: true } };
  for (const chapter of [1, 2, 3]) {
    page.switchChapter(chapter);
    page.atriumOpen = false;
    for (let index = 0; index < page.pageCount; index += 1) {
      assert.strictEqual(page.page, index);
      assert.strictEqual(page.starTarget.id, [1, 51, 71][chapter - 1]);
      const rects = [page.backRect, page.mirrorBtn, ...page.chapterTabs, ...page.nodes, ...page.pageButtons,
        page.starHuntBtn, page.chestBtn].filter(Boolean);
      rects.forEach((r, i) => {
        assert(r.y >= top && r.y + r.h <= h - bottom && r.x >= 0 && r.x + r.w <= w);
        rects.slice(i + 1).forEach(other => assert(!rectsOverlap(r, other)));
      });
      const next = tap(page.pageButtons[1]);
      page.onTouchStart(next);
      page.onTouchEnd(next);
      checked += 1;
    }
    const start = tap(page.nodes[1]);
    const end = { changedTouches: [{ ...start.changedTouches[0], clientX: start.changedTouches[0].clientX + 55 }] };
    page.onTouchStart(start);
    page.onTouchMove(end);
    page.onTouchEnd(end);
    assert(!page.busy);
    assert.strictEqual(page.page, page.pageCount - 2);
  }
  const result = new Result(app);
  result.turns = reviewTurns(campaign);
  result.turnIndex = result.turns.length - 1;
  result.review = result.turns[result.turnIndex];
  result.layout = { w, h };
  result.images.lose = { width: 400, height: 500 };
  result.layoutPopup();
  assert(result.homeBtn.y + result.homeBtn.h < h - bottom);
  assert(result.closeBtn.y + result.closeBtn.h < h - bottom);
  result.testPlacement();
  assert.strictEqual(result.trial.status, 'lost');
  const back = result.stepButtons[0];
  result.reviewTap(back.x + 5, back.y + 5);
  assert.strictEqual(result.turnIndex, result.turns.length - 2);
  result.reviewTap(result.closeBtn.x + 5, result.closeBtn.y + 5);
  assert.strictEqual(result.trial, null);
}
console.log('Resume, replay isolation, navigation and chapter layouts passed:', checked);
