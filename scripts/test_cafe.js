const assert = require('assert');
const data = {};
global.wx = {
  getStorageSync: key => data[key],
  setStorageSync: (key, value) => { data[key] = JSON.parse(JSON.stringify(value)); },
  removeStorageSync: key => { delete data[key]; },
};
const cafe = require('../core/cafe');
const { PEOPLE, EVENTS } = require('../data/cafe');
const { unlockCats } = require('../core/progress');
const { readCoins, addCoins } = require('../core/wallet');
const { readDecor, THEMES } = require('../core/decor');
const Cafe = require('../pages/cafe');
const Decor = require('../pages/decor');

const day = '20260501';
assert.strictEqual(cafe.orderFor('orange'), null);
assert.strictEqual(cafe.visit('tiger'), null);
const first = cafe.orderFor('mint', () => 0, day);
assert.strictEqual(cafe.serve(first, [], day).correct, false);
assert(cafe.serve(first, first.answer, '20260502').expired);
assert.strictEqual(readCoins(), 0);
const reward = cafe.serve(first, first.answer, day);
assert.strictEqual(reward.cards, 1);
assert(reward.coins >= 20);
assert.strictEqual(cafe.serve(first, first.answer, day).coins, 0);
assert.strictEqual(readCoins(), reward.coins);
assert.strictEqual(cafe.visit('mint', day).points, 1);
assert.strictEqual(cafe.visit('mint', day).points, 0);
const ids = PEOPLE.slice(1).map(p => p.id);
unlockCats(ids);
assert.strictEqual(cafe.visit('orange', day), null);
for (const mode of ['trial', 'challenge']) assert.strictEqual(cafe.matchBond(ids, mode, day).points, 0);
assert.strictEqual(cafe.matchBond([...ids, ...ids], 'campaign', day).points, 15);
assert.strictEqual(cafe.matchBond(ids, 'daily', day).points, 0);
const events = new Set();
for (let n = 2; n <= 8; n++) {
  const date = '2026050' + n;
  for (const p of PEOPLE) {
    let index = 0;
    const order = cafe.orderFor(p.id, () => ((index++) % 4) / 4, date);
    events.add(order.event);
    assert(order.recipe.length >= 3 && order.recipe.length <= 6);
    const expected = order.event.reverse ? order.recipe.slice().reverse() : order.recipe;
    const served = cafe.serve(order, expected, date);
    assert.strictEqual(served.points, 2 + (order.event.bonus || 0));
    assert.strictEqual(served.coins, 5 + (order.event.coins || 0) + served.cards * 15);
  }
}
assert.strictEqual(events.size, EVENTS.length);
assert.strictEqual(cafe.collectionSize(cafe.readCafe('20260509')), 48);

const ctx = new Proxy({createRadialGradient: () => ({addColorStop(){}}),createLinearGradient: () => ({addColorStop(){}})}, { get: (obj,key) => obj[key] || (() => {}) });
for (const [w, h, top, bottom] of [[320, 568, 20, 568], [375, 667, 20, 667], [390, 844, 47, 810], [430, 932, 59, 898]]) {
  const app = { systemInfo: { windowWidth: w, windowHeight: h, safeArea: { top, bottom } }, render() {} };
  const c = new Cafe(app);
  const d = new Decor(app, { guest: 'orange' });
  d.layout = { w, h };
  d.refresh();
  function tap(page, index) {
    page.render(ctx);
    for (const b of page.touchables) {
      assert(b.x >= 0 && b.x + b.w <= w && b.y >= top && b.y + b.h <= bottom);
    }
    const b = page.touchables.at(index);
    if (page === d) page.onTouchStart({ changedTouches: [{ clientX: b.x + b.w / 2, clientY: b.y + b.h / 2 }] });
    page.onTouchEnd({ changedTouches: [{ clientX: b.x + b.w / 2, clientY: b.y + b.h / 2 }] });
  }
  tap(c, -3);
  tap(c, -1);
  assert.strictEqual(c.stage, 'mix');
  for (const n of c.order.answer) tap(c, (n + 1) % 4 + 1);
  assert.strictEqual(c.stage, 'retry');
  tap(c, -1);
  tap(c, -1);
  for (const n of c.order.answer) tap(c, n + 1);
  assert.strictEqual(c.stage, 'success');
  const balance = readCoins();
  d.render(ctx);
  tap(d, d.touchables.findIndex(b=>b.name==='night'));
  assert.strictEqual(d.preview.id, 'night');
  tap(d, -2);
  assert(!d.preview);
  assert.strictEqual(readCoins(), balance);
}
const decor = new Decor({});
decor.refresh();
decor.choose(THEMES[1]);
addCoins(280);
const before = readCoins();
decor.purchase();
decor.purchase();
assert.strictEqual(readCoins(), before - 280);
assert.strictEqual(readDecor().slots.bed, 'night');
assert.strictEqual(cafe.visit('orange').points, 1);
console.log('Cafe passed: four events, daily caps, 48 letters, retries, decor, four screens');

assert(!cafe.moment('unknown'));
const event=cafe.moment('orange','20261231');
assert.equal(cafe.answerMoment(event,1,'20270101'),null);
assert.equal(cafe.answerMoment(event,1,event.day).points,1);
assert.equal(cafe.answerMoment(event,0,event.day),null);
assert.equal(cafe.moment('orange',event.day).reply,event.scene[3][1]);
assert.equal(cafe.moment('orange','20270101').recall,event.scene[3][2]);
assert.equal(cafe.moment('orange','20270102').recall,'');
assert.equal(cafe.friendship(27).level,10);
