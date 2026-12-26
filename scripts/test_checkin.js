const assert = require('assert');
const Home = require('../pages/home');
const Game = require('../pages/game');
const { claimToday, previewToday, peekBonuses, canCheckinToday, readCheckin } = require('../core/checkin');
const { readCoins, spendCoins, addCoins } = require('../core/wallet');

let store = {};
let failRead = false;
let failWrite = false;
global.wx = {
  getStorageSync(key) {
    if (failRead) throw Error('read');
    return store[key];
  },
  setStorageSync(key, value) {
    if (failWrite) throw Error('write');
    store[key] = JSON.parse(JSON.stringify(value));
  },
};

const date = i => new Date(2026, 11, 27 + i, 12);
for (let i = 0; i < 14; i++) {
  const now = date(i);
  assert(canCheckinToday(now));
  assert.strictEqual(previewToday(now).streak, i);
  const result = claimToday(now);
  assert(result.ok);
  assert.strictEqual(result.reward.day, i % 7 + 1);
  assert.strictEqual(result.data.streak, i + 1);
  const saved = JSON.stringify(store);
  assert(!claimToday(now).ok);
  assert(!canCheckinToday(now));
  assert.strictEqual(JSON.stringify(store), saved);
}
assert.strictEqual(readCoins(), 260);
assert.deepStrictEqual(peekBonuses(), { fish: 4, coffee: 4 });
assert(!claimToday(date(11)).ok);
assert.strictEqual(previewToday(date(15)).streak, 0);
assert.strictEqual(claimToday(date(15)).reward.day, 1);
assert.deepStrictEqual(peekBonuses(), { fish: 4, coffee: 4 });
assert(spendCoins(20));
assert.strictEqual(addCoins(5), 260);
assert(!claimToday(date(15)).ok);

const game = Object.create(Game.prototype);
game.personal = true;
game.pool = { fishLevel: 1, fishCheckin: 4 };
assert.strictEqual(game.spendExtra('fish'), '');
assert.strictEqual(game.spendExtra('fish'), 'checkin');
assert.strictEqual(peekBonuses().fish, 3);
game.refundSpend('checkin', 'fish');
assert.strictEqual(peekBonuses().fish, 4);
assert.strictEqual(readCoins(), 260);

store = {
  cat_game_coins: 390, cat_game_coinsReady: true,
  cat_game_checkin: { lastKey: '20240228', streak: '6', bonusFish: '2', bonusCoffee: 3 },
};
const midnight = new Date(2024, 1, 29, 0, 0);
assert(!claimToday(new Date(2024, 1, 28, 23, 59)).ok);
assert.strictEqual(previewToday(midnight).day, 7);
failWrite = true;
assert(!claimToday(midnight).ok);
assert(!spendCoins(10));
assert.strictEqual(readCoins(), 390);
assert.deepStrictEqual(peekBonuses(), { fish: 2, coffee: 3 });
failWrite = false;
failRead = true;
assert(!claimToday(midnight).ok);
assert(!store.cat_game_wallet);
failRead = false;
assert(claimToday(midnight).ok);
assert.strictEqual(readCoins(), 430);
assert.deepStrictEqual(peekBonuses(), { fish: 3, coffee: 4 });
assert.strictEqual(previewToday(new Date(2024, 2, 1)).day, 1);
assert.strictEqual(readCheckin().streak, 7);

for (const [w,h,top,bottom] of [[320,568,20,568],[375,667,20,667],[390,844,47,810],[430,932,59,898]]) {
  store = {};
  wx.getMenuButtonBoundingClientRect = () => ({ left: w - 96, top: top + 4, bottom: top + 36 });
  const home = new Home({ systemInfo: { windowWidth: w, windowHeight: h, safeArea: { top, bottom } }, render() {} });
  home.layout = { w, h };
  home.checkinPanel = require('../pages/checkin').layout(home);
  home.checkinOpen = true;
  const panel = home.checkinPanel;
  assert(panel.y > top + 36 && panel.y + panel.h < bottom);
  const at = r => ({ changedTouches: [{ clientX: r.x + r.w / 2, clientY: r.y + r.h / 2 }] });
  const action = at(panel.action);
  home.onTouchStart(action);
  home.onTouchMove(at(panel.close));
  home.onTouchEnd(action);
  home.onTouchStart(action);
  home.onTouchCancel();
  home.onTouchEnd(action);
  assert.strictEqual(readCoins(), 0);
  home.checkinInfo.key = '20000101';
  home.onTouchStart(action);
  home.onTouchEnd(action);
  assert.strictEqual(readCoins(), 0);
  home.onTouchStart(action);
  home.onTouchEnd(action);
  home.onTouchEnd(action);
  assert.strictEqual(readCoins(), 15);
  assert(home.checkinInfo.claimed);
  home.onTouchStart(at(panel.close));
  home.onTouchEnd(at(panel.close));
  assert(!home.checkinOpen);
}
console.log('Check-in cycles, midnight, rollback, migration, failed writes, refunds and gestures passed');
