const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const Decor = require('../pages/decor');
const { SLOTS, readDecor, purchaseTheme } = require('../core/decor');
const { readCoins, addCoins } = require('../core/wallet');
const { claimToday } = require('../core/checkin');

let state = {};
let fail = false;
global.wx = {
  getStorageSync(key) { return state[key]; },
  setStorageSync(key, value) {
    if (fail) throw Error('disk full');
    state[key] = JSON.parse(JSON.stringify(value));
  },
};
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient },
  { get: (obj,key) => obj[key] || (() => {}) });
function at(x,y) { return { changedTouches: [{ clientX:x, clientY:y }] }; }
function tap(page, target) {
  const e = at(target.x + target.w/2, target.y + target.h/2);
  page.onTouchStart(e);
  page.onTouchEnd(e);
}

for (const [w,h,top,bottom] of [[320,568,20,568],[375,667,20,667],[390,844,47,810],[430,932,59,898]]) {
  state = {};
  addCoins(390);
  const app = { systemInfo: {windowWidth:w, windowHeight:h, safeArea:{top,bottom}},
    render: () => page.render(ctx) };
  const page = new Decor(app);
  page.onResize();
  page.refresh();
  app.render();
  const from = at(w/2,h*.54);
  const to = at(w-10,h*.54);
  page.onTouchStart(from);
  page.onTouchMove(to);
  page.onTouchEnd(to);
  assert(page.angle > 1 && !page.slot && !page.preview);
  for (const angle of [.19,.59,.97,1.27]) {
    page.angle = angle;
    app.render();
    for (const b of page.touchables) {
      assert(b.x>=0 && b.x+b.w<=w && b.y>=top && b.y+b.h<=bottom && b.w>=44 && b.h>=44);
    }
    SLOTS.forEach((slot,i) => {
      tap(page,page.hotspots[i]);
      assert.strictEqual(page.slot,slot);
      tap(page,page.hotspots[i]);
      assert.strictEqual(page.slot,null);
    });
  }
  tap(page,page.hotspots[4]);
  tap(page,page.touchables.find(t=>t.name==='night'));
  assert.strictEqual(page.preview.id,'night');
  fail = true;
  tap(page,page.touchables.at(-1));
  assert.strictEqual(readCoins(),390);
  assert(!readDecor().owned.includes('night'));
  fail = false;
  tap(page,page.touchables.at(-1));
  assert.strictEqual(readCoins(),334);
  assert.strictEqual(readDecor().slots.bed,'night');
  assert.strictEqual(readDecor().slots.desk,'wood');
  assert(readDecor().pieces.includes('night/bed'));
  page.slot=null;
  tap(page,page.touchables.find(t=>t.name==='plant'));
  tap(page,page.touchables.at(-1));
  assert.strictEqual(readCoins(),334);
  assert(!readDecor().owned.includes('plant'));
  tap(page,page.touchables.at(-2));
  assert.strictEqual(page.preview,null);
}
state = {cat_game_decor:{ owned:['wood','night'],current:'night' }};
addCoins(500);
assert(!purchaseTheme('night'));
assert(purchaseTheme('plant','chair'));
assert(claimToday().ok);
assert.strictEqual(readCoins(),35);
assert.strictEqual(readDecor().slots.chair,'plant');
assert.strictEqual(readDecor().slots.wall,'night');

const dir = require('../game.json').workers;
let receive, reply;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',dir,'index.js'),'utf8'), {
  worker: { onMessage: fn => { receive=fn; }, postMessage: msg => { reply=msg; } },
});
receive({type:'ping'});
assert.strictEqual(reply.type,'pong');
console.log('Office rotation, tap targets, single-piece purchase, migration and worker mock passed');
