const assert = require('assert');
const Book = require('../pages/book');
const Wall = require('../pages/achievements');
const { outfitOf } = require('../core/outfits');

const storage = {};
let menu;
global.wx = {
  getStorageSync: k => storage[k],
  setStorageSync: (k, v) => { storage[k] = v; },
  getMenuButtonBoundingClientRect: () => menu,
};
const labels = [];
const ctx = new Proxy({
  createLinearGradient: () => ({ addColorStop() {} }),
  fillText: (str, x, y) => {
    labels.push(str);
    assert(y >= app.systemInfo.safeArea.top && y < app.systemInfo.safeArea.bottom);
  },
}, { get: (obj, k) => obj[k] || (() => {}) });
let page;
const app = {
  render() { labels.length = 0; page.render(ctx); },
  navigateTo(route, { query }) { this.route = route; this.cat = query.cat; },
};

function event(index) {
  const { x, y, w, h } = page.touchables.at(index);
  return { changedTouches: [{ clientX: x + w / 2, clientY: y + h / 2 }] };
}
function tap(index) {
  const e = event(index);
  page.onTouchStart(e);
  page.onTouchEnd(e);
}
function bounds() {
  const { windowWidth, safeArea } = app.systemInfo;
  page.touchables.forEach(({ x, y, w, h }) => {
    assert(w >= 44 && h >= 44);
    assert(x >= 0 && x + w <= windowWidth && y >= safeArea.top && y + h <= safeArea.bottom);
    assert(y >= menu.bottom || x + w <= menu.left);
  });
}

async function run() {
  for (const [w, h, top, bottom] of [[320,568,20,568],[375,667,20,667],[390,844,47,810],[430,932,59,898]]) {
    menu = { left: w - 96, top: top + 4, bottom: top + 36 };
    app.systemInfo = { windowWidth: w, windowHeight: h, safeArea: { top, bottom } };
    storage.cat_game_codex = {};
    page = new Book(app);
    await page.onLoad();
    bounds();
    assert(labels.includes('档案未解锁'));
    tap(-3);
    assert(labels.includes('首次出现在主线第 11 关'));
    tap(1);
    assert.strictEqual(app.route, 'levels');
    storage.cat_game_codex = { orange: true, black: true, tiger: true, snow: true, milk: true };
    storage.cat_game_personalityMemory = { catchCount: { orange: 4 } };
    storage.cat_game_outfits = {};
    page = new Book(app);
    await page.onLoad();
    tap(1);
    assert(page.talk);
    tap(4);
    tap(3);
    assert.deepStrictEqual(outfitOf('orange'), { glasses: true, chest: 'badge' });
    for (let i = -5; i < 0; i++) {
      tap(i);
      bounds();
      assert(labels.includes('战绩'));
    }
    tap(2);
    assert.strictEqual(app.route, 'cafe');
    tap(-6);
    assert.strictEqual(app.route, 'achievements');
    assert.strictEqual(app.cat, 'tiger');
    storage.cat_game_achievements = { first_win: 1700000000000, daily_clear: 1750000000000 };
    page = new Wall(app, { cat: app.cat });
    await page.onLoad();
    bounds();
    assert.strictEqual(page.selected.id, 'daily_clear');
    assert(labels.includes('已点亮  2 / 10'));
    page.onTouchStart(event(1));
    page.onTouchMove(event(2));
    page.onTouchEnd(event(1));
    assert.strictEqual(page.selected.id, 'daily_clear');
    page.items.forEach((item, i) => {
      tap(i + 1);
      assert(labels.includes(item.desc));
    });
    tap(0);
    assert.strictEqual(app.route, 'book');
    assert.strictEqual(app.cat, 'tiger');
    storage.cat_game_achievements = {};
    page = new Wall(app);
    await page.onLoad();
    assert(labels.includes('已点亮  0 / 10'));
  }
  console.log('Collection layouts, locked profiles, outfits, navigation and badge details passed');
}
run().catch(err => { console.error(err); process.exitCode = 1; });
