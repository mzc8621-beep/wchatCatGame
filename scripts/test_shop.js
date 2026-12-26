const assert = require('assert');
const Shop = require('../pages/shop');
const { writeCoins, readCoins } = require('../core/wallet');
const { readInventory } = require('../core/inventory');

const storage = {};
let menu;
global.wx = {
  getStorageSync: k => storage[k],
  setStorageSync: (k, v) => { storage[k] = v; },
  getMenuButtonBoundingClientRect: () => menu,
};
const ctx = new Proxy({
  createLinearGradient: () => ({ addColorStop() {} }),
}, { get: (obj, k) => obj[k] || (() => {}) });
const app = { render() { shop.render(ctx); }, navigateTo(route) { this.route = route; } };
const shop = new Shop(app);
function event(index) {
  const { x, y, w, h } = shop.touchables[index];
  return { changedTouches: [{ clientX: x + w / 2, clientY: y + h / 2 }] };
}
function tap(index) {
  const e = event(index);
  shop.onTouchStart(e);
  shop.onTouchEnd(e);
  return e;
}

for (const [w, h, top, bottom] of [[320,568,20,568],[375,812,44,778],[390,844,47,810],[430,932,59,898]]) {
  menu = { left: w - 96, top: top + 4, bottom: top + 36 };
  app.systemInfo = { windowWidth: w, windowHeight: h, safeArea: { top, bottom } };
  writeCoins(45);
  shop.refresh();
  shop.onResize();
  app.render();
  function checkBounds() {
    for (const b of shop.touchables) {
      assert(b.x >= 0 && b.y >= top && b.x + b.w <= w && b.y + b.h <= bottom);
      assert(b.w >= 44 && b.h >= 44);
      assert(b.y >= menu.bottom || b.x + b.w <= menu.left);
    }
  }
  checkBounds();
  shop.onTouchStart(event(1));
  shop.onTouchMove(event(2));
  shop.onTouchEnd(event(1));
  assert(!shop.item);
  tap(1);
  checkBounds();
  assert.strictEqual(shop.touchables.length, 3);
  tap(1);
  assert(!shop.item);
  assert.strictEqual(readCoins(), 45);
  const before = readInventory().fish;
  tap(1);
  tap(0); // only +, cancel, confirm active at quantity 1
  assert.strictEqual(shop.qty, 2);
  assert.strictEqual(shop.touchables.length, 3);
  tap(0); // only -, cancel, confirm active at quantity 2
  assert.strictEqual(shop.qty, 1);
  tap(0);
  const e = tap(2);
  shop.onTouchEnd(e);
  assert.strictEqual(readCoins(), 5);
  assert.strictEqual(readInventory().fish, before + 2);
  tap(3);
  assert.strictEqual(shop.touchables.length, 2);
  tap(1);
  assert.strictEqual(app.route, 'levels');
  assert.strictEqual(readCoins(), 5);
  tap(0);
}
for (const [index, id, price] of [[1,'fish',20],[2,'coffee',25],[3,'steel',30],[4,'hint',15]]) {
  const before = readInventory()[id];
  writeCoins(price);
  tap(index);
  writeCoins(0);
  tap(1);
  assert.strictEqual(readInventory()[id], before);
  tap(0);
  writeCoins(price);
  tap(index);
  tap(1);
  assert.strictEqual(readCoins(), 0);
  assert.strictEqual(readInventory()[id], before + 1);
}
console.log('Shop layout, gestures, quantity, balance and inventory passed');
