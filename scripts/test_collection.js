const assert = require('assert');
const Book = require('../pages/book');
const Wall = require('../pages/achievements');
const staff = require('../data/staff');
const Cafe = require('../pages/cafe');
const Story = require('../pages/story');
const LevelSelect = require('../pages/level-select');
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
    if (page instanceof Book && !page.selected && y >= page.layout.nav + page.layout.space) return;
    labels.push(str);
    assert(y >= app.systemInfo.safeArea.top && y < app.systemInfo.safeArea.bottom);
  },
}, { get: (obj, k) => obj[k] || (() => {}) });
let page;
const app = {
  render() { labels.length = 0; page.render(ctx); },
  navigateTo(route, { query }) { this.route = route; this.query = query; this.cat = query.cat; },
};

function event(index) {
  const { x, y, w, h } = page.touchables.at(index);
  return { changedTouches: [{ clientX: x + w / 2, clientY: y + h / 2 }] };
}
function tap(index) {
  if (typeof index === 'string') {
    const name = index;
    index = page.touchables.findIndex(t => t.name === name);
    assert(index >= 0, 'missing action ' + name);
  }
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
    storage.cat_game_pairAlbum = {};
    page = new Book(app);
    await page.onLoad();
    bounds();
    assert(!page.selected && page.count === 0);
    tap('filter-1');
    assert(labels.includes('还没收集到员工卡'));
    tap('all');
    tap('milk');
    bounds();
    assert(labels.includes('档案未解锁'));
    assert(labels.includes('也可通关主线第 11 关收集'));
    tap('levels');
    assert.strictEqual(app.route, 'levels');
    assert.strictEqual(app.query.focusLevel, 11);
    new LevelSelect(app, app.query).goBack();
    assert.strictEqual(app.route, 'book');
    assert.strictEqual(app.cat, 'milk');
    tap(0);
    const swipe = y => ({ changedTouches: [{ clientX: 45, clientY: y }] });
    const first = page.gridTop + 55;
    page.onTouchStart(swipe(first));
    page.onTouchMove(swipe(first - 15));
    page.onTouchEnd(swipe(first - 15));
    assert.strictEqual(page.scroll, 15);
    assert(!page.selected);
    const seen = new Set();
    for (;;) {
      bounds();
      for (const person of page.items) {
        if (!page.touchables.some(t => t.name === person.id)) continue;
        const scroll = page.scroll;
        tap(person.id);
        assert.strictEqual(page.selected, person.id);
        assert(labels.includes(person.name));
        bounds();
        if (person.id === 'mint') {
          assert(labels.includes('特邀卡'));
          assert(!page.touchables.some(t => t.name === 'story'));
        } else {
          assert(!page.touchables.some(t => t.name === 'glasses'));
          tap('story');
          assert.strictEqual(app.cat, person.id);
          assert.strictEqual(app.route, 'story');
        }
        seen.add(person.id);
        tap(0);
        assert.strictEqual(page.scroll, scroll);
      }
      if (page.scroll === page.limit) break;
      page.onTouchStart(swipe(bottom - 20));
      page.onTouchMove(swipe(bottom - 190));
      page.onTouchEnd(swipe(bottom - 190));
    }
    assert.strictEqual(seen.size, staff.length + 1);
    tap('filter-2');
    tap('orange');
    tap('story');
    const story = new Story(app, app.query);
    storage.cat_game_codex = { orange: true, black: true, tiger: true, snow: true, milk: true };
    storage.cat_game_storyPhotos = { 'orange/1': 4 };
    storage.cat_game_personalityMemory = { catchCount: { orange: 4 } };
    storage.cat_game_outfits = {};
    story.go('book', 'orange');
    page = new Book(app, app.query);
    await page.onLoad();
    assert.strictEqual(page.filter, 0);
    assert(labels.includes('故事 1/2'));
    storage.cat_game_cafe = { bonds: { orange: 6, black: 5 } };
    page = new Book(app, {cat:'orange'});
    await page.onLoad();
    tap('partners');
    bounds();
    tap('branch1');
    assert.strictEqual(page.ending,null);
    tap('branch0');
    tap('branch0');
    assert.equal(require('../core/partners').count('black',page.memories),1);
    tap('bow');
    assert.equal(outfitOf('orange').chest,'');
    storage.cat_game_cafe.bonds.black=6;
    page = new Book(app, {cat:'black'});
    await page.onLoad();
    tap('partners');
    tap('branch1');
    tap('bow');
    assert.equal(outfitOf('black').chest,'bow');
    tap('nextPair');
    tap('previousPair');
    assert.equal(page.pairIndex,0);
    tap(0);
    tap('prev');
    tap('portrait');
    assert(page.talk);
    tap('badge');
    tap('glasses');
    assert.deepStrictEqual(outfitOf('orange'), { glasses: true, chest: 'badge' });
    tap(0);
    tap('filter-1');
    tap('orange');
    for (let i = 0; i < 5; i++) {
      bounds();
      assert.strictEqual(page.selected, staff[i].id);
      assert(labels.includes('战绩'));
      if (i < 4) tap('next');
    }
    tap('cafe');
    assert.strictEqual(app.route, 'cafe');
    assert.strictEqual(app.cat, 'tiger');
    new Cafe(app, app.query).back();
    assert.strictEqual(app.route, 'book');
    assert.strictEqual(app.cat, 'tiger');
    tap(0);
    tap('wall');
    assert.strictEqual(app.route, 'achievements');
    assert.strictEqual(app.cat, null);
    const albumQuery = app.query;
    storage.cat_game_codex = Object.fromEntries(staff.map(p => [p.id, true]));
    page = new Book(app, { cat: 'unknown' });
    await page.onLoad();
    assert(!page.selected && page.count === 15);
    tap('filter-2');
    assert(labels.includes('员工卡已集齐！'));
    tap('all');
    tap('orange');
    for (const person of staff) {
      bounds();
      assert(labels.includes(person.skill));
      assert(labels.includes('战绩'));
      tap('next');
    }
    assert.strictEqual(page.selected, 'mint');
    tap('next');
    assert.strictEqual(page.selected, 'orange');
    tap('prev');
    assert.strictEqual(page.selected, 'mint');
    storage.cat_game_achievements = { first_win: 1700000000000, daily_clear: 1750000000000 };
    page = new Wall(app, albumQuery);
    await page.onLoad();
    bounds();
    assert.strictEqual(page.selected.id, 'daily_clear');
    assert(labels.includes('已点亮  2 / 12'));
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
    assert.strictEqual(app.cat, null);
    assert.strictEqual(app.query.album.filter, 1);
    storage.cat_game_achievements = {};
    page = new Wall(app);
    await page.onLoad();
    assert(labels.includes('已点亮  0 / 12'));
  }
  const pairs=require('../core/partners');
  assert.equal(pairs.scenes.length,20);
  assert.equal(new Set(pairs.scenes.map(s=>s.key)).size,20);
  storage.cat_game_cafe.bonds=Object.fromEntries(staff.map(p=>[p.id,6]));
  storage.cat_game_pairAlbum={};
  const save=wx.setStorageSync;
  wx.setStorageSync=()=>{throw Error('full');};
  assert(!pairs.record(pairs.scenes[0],0));
  assert.deepEqual(pairs.album(),{});
  wx.setStorageSync=save;
  for(const scene of pairs.scenes){
    for(const branch of [0,1])assert(pairs.record(scene,branch));
  }
  for(const p of staff)assert(pairs.count(p.id,pairs.album())>=4);
  console.log('Collection layouts, locked profiles, outfits, navigation and badge details passed');
}
run().catch(err => { console.error(err); process.exitCode = 1; });
