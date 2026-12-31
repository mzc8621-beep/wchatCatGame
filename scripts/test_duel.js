const assert = require('assert');
const duel = require('../core/duel');
const MatchSave = require('../core/match-save');
const { todayKey } = require('../data/daily');
const { legalCells } = require('../core/level-solve');
const { reviewTurns, tryTurn } = require('../core/turn-review');
const Game = require('../pages/game');
const Challenge = require('../pages/challenge');
const Result = require('../pages/result');
const App = require('../core/app');
const store = {};
global.wx = {
  getStorageSync: key => store[key],
  setStorageSync: (key, value) => { store[key] = JSON.parse(JSON.stringify(value)); },
  removeStorageSync: key => { delete store[key]; },
  createImage: () => ({}),
};
const app = {
  systemInfo: { windowWidth: 390, windowHeight: 844, safeArea: { top: 47, bottom: 810 } },
  render() {},
  navigateTo(name, options) { this.last = { name, ...options }; },
};
const route = duel.invite({ levelId: '83', target: '5' });
assert.deepStrictEqual(route, { levelId: 83, mode: 'challenge', target: 5 });
for (const id of ['-1', '0', '91', '5x', '3.5']) assert(!duel.invite({ levelId: id }));
assert(!duel.invite({ seed: '20000101' }));
assert(!duel.invite({ levelId: 4, seed: todayKey() }));
assert(!duel.invite({ levelId: '1', target: '4x' }).target);
assert.strictEqual(duel.invite({ seed: todayKey(), target: '6' }).target, 6);
assert(duel.compare(4, 5).includes('领先'));
assert(duel.compare(6, 5).includes('落后'));
assert(duel.compare(5, 5).includes('平局'));
App.prototype.openLaunchOrHome.call({ ...app, readLaunchQuery: () => route,
  resolveChallenge: duel.invite, navigateTo: app.navigateTo.bind(app) });
assert.strictEqual(app.last.name, 'challenge');
assert.deepStrictEqual(app.last.query, route);
const ctx = new Proxy({}, { get: () => () => {} });
const panel = new Challenge(app, route);
panel.render(ctx);
panel.start();
assert.strictEqual(app.last.name, 'game');
assert.deepStrictEqual(app.last.query, route);
function load(query) {
  const page = new Game(app, { ...query });
  page.onLoad();
  page.ready = true;
  page.playEvents = () => {};
  return page;
}
function play(page, tool = 'box') {
  const [r, c] = legalCells(page.engine)[0];
  const { boardX, boardY, cell } = page.layout;
  page.selectedTool = tool;
  page.handleBoardTap({ changedTouches: [{ clientX: boardX + (c + 0.5) * cell, clientY: boardY + (r + 0.5) * cell }] });
}
const g = load(route);
g.recommendCell = () => { throw Error('Unexpected hint'); };
g.applyTool = () => { throw Error('Preview must not simulate a turn'); };
g.useHint();
g.previewCell({ row: 0, col: 2 });
assert(g.forecast.valid);
assert.strictEqual(g.engine.turn, 0);
delete g.applyTool;
play(g);
assert.strictEqual(MatchSave.read('challenge').target, 5);
const resumed = load({ mode: 'challenge', levelId: 83 });
assert.strictEqual(resumed.query.target, 5);
assert(resumed.engine.canUndo());
resumed.undoMove();
const restored = load(route);
assert.strictEqual(restored.engine.turn, 0);
assert.strictEqual(restored.engine.undoLeft(), 0);
restored.engine.turn = 4;
restored.engine.status = 'won';
restored.persistResult();
duel.record(83, 7);
assert.strictEqual(duel.best(route), 4);
for (const key of ['progress', 'codex', 'coins', 'cafe', 'playStats', 'tasks']) assert(!store['cat_game_' + key]);
const result = new Result(app);
Object.assign(result, route, { moves: 4, status: 'won' });
assert.strictEqual(result.sharePayload().query, 'levelId=83&target=4');
result.status = 'lost';
assert.strictEqual(result.sharePayload().query, 'levelId=83');
result.status = 'won';
result.mode = 'campaign';
assert.strictEqual(result.sharePayload().query, 'levelId=83');
const campaign = { mode: 'campaign', levelId: 83 };
store.cat_game_inventory = { steel: 1 };
const bag = load(campaign);
bag.briefing = null;
assert.strictEqual(bag.levelQuota.steel, 0);
play(bag, 'steel');
assert.strictEqual(store.cat_game_inventory.steel, 0);
const refund = load(campaign);
refund.undoMove();
assert.strictEqual(store.cat_game_inventory.steel, 1);
const reloaded = load(campaign);
reloaded.undoMove();
assert.strictEqual(store.cat_game_inventory.steel, 1);
play(reloaded);
const replay = load(campaign);
while (replay.engine.status === 'playing' && replay.engine.turn < 20) play(replay);
assert.strictEqual(replay.engine.status, 'lost');
const turns = reviewTurns(replay.engine);
assert.strictEqual(turns.length, replay.engine.turn);
assert.strictEqual(turns[0].before.turn, 0);
turns.forEach(turn => assert(tryTurn(turn).ok));
console.log('Passed duel routing, fair scoring, press privacy, resume, tool refund and full review');

// Coffee only debits on a legal combined placement. The saved undo refunds once.
MatchSave.clear();
store.cat_game_inventory = {coffee: 2};
const first = {mode:'campaign', levelId:51};
const brew = load(first);
brew.briefing = null;
brew.selectTool('coffee');
brew.selectTool('coffee');
assert.equal(brew.selectedTool,'box');
assert.equal(brew.engine.turn,0);
const original = brew.engine.capture();
const occupied = brew.engine.cats[0];
assert(!brew.engine.placeCoffee(occupied.row,occupied.col).ok);
assert.deepStrictEqual(brew.engine.capture(), original);
play(brew,'coffee');
assert.equal(brew.selectedTool,'box');
assert.equal(brew.engine.turn,1);
assert.equal(brew.engine.itemsUsed,1);
assert.equal(brew.engine.obstaclesLeft,original.obstaclesLeft-1);
assert.equal(brew.engine.playerBlocks.size,1);
assert.equal(store.cat_game_inventory.coffee,1);
const resumedBrew = load(first);
assert.equal(resumedBrew.engine.history[0].tool,'coffeeBox');
assert.equal(resumedBrew.engine.cats[0].col,original.cats[0].col);
assert.equal(resumedBrew.engine.cats[0].row,original.cats[0].row);
resumedBrew.undoMove();
assert.equal(resumedBrew.engine.turn,0);
assert.equal(resumedBrew.engine.playerBlocks.size,0);
assert.equal(store.cat_game_inventory.coffee,2);
load(first).undoMove();
assert.equal(store.cat_game_inventory.coffee,2);

MatchSave.clear();
store.cat_game_inventory={coffee:2};
const fault=load(first);
fault.briefing=null;
const writeOK=wx.setStorageSync;
const failBag=(key,value)=>{
  if(key==='cat_game_inventory')throw Error('full');
  writeOK(key,value);
};
wx.setStorageSync=failBag;
play(fault,'coffee');
assert.equal(fault.engine.turn,0);
assert.equal(store.cat_game_inventory.coffee,2);
wx.setStorageSync=writeOK;
play(fault,'coffee');
assert.equal(fault.engine.turn,1);
assert.equal(store.cat_game_inventory.coffee,1);
wx.setStorageSync=failBag;
fault.undoMove();
assert.equal(fault.engine.turn,1);
wx.setStorageSync=writeOK;
fault.undoMove();
assert.equal(fault.engine.turn,0);
assert.equal(store.cat_game_inventory.coffee,2);
MatchSave.clear();
for(const level of require('../data/levels')){
  const page=load({mode:'campaign',levelId:level.id});
  assert.equal(page.level.id,level.id);
  assert.equal(page.engine.status,'playing');
}
console.log('Loaded all 90 game pages, tested coffee write and refund failures');
