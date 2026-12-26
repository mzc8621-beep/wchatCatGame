const assert = require('assert');
const Rank = require('../pages/rank');
const { todayKey } = require('../data/daily');

const labels = [];
const ctx = new Proxy({
  createLinearGradient: () => ({ addColorStop() {} }),
  measureText: str => ({ width: Array.from(str).length * 14 }),
  clearRect: () => { labels.length = 0; },
  fillText: str => labels.push(str),
}, { get: (o, key) => o[key] || (() => {}) });
const canvas = { getContext: () => ctx };
let receive, fetch, menu;
global.wx = {
  getStorageSync: () => null,
  getMenuButtonBoundingClientRect: () => menu,
  getOpenDataContext: () => ({ canvas, postMessage: data => receive(data) }),
  getSharedCanvas: () => canvas,
  onMessage: handler => { receive = handler; },
  getFriendCloudStorage: options => { fetch = options; },
};
require('../openDataContext/index');
const app = { render() {}, syncLoop() {}, navigateTo(route) { this.route = route; } };
const rank = new Rank(app);
rank.readScore();
rank.connect();
for (const [w, h, top, bottom] of [[320,568,20,568],[375,812,44,778],[390,844,47,810],[430,932,59,898]]) {
  app.systemInfo = { windowWidth: w, windowHeight: h, safeArea: { top, bottom } };
  menu = { top: top + 4, bottom: top + 36, left: w - 96 };
  rank.onResize();
  rank.render(ctx);
  assert(rank.layout.top >= top && rank.layout.nav >= menu.bottom);
  assert(w / 2 + 30 < menu.left);
  assert(rank.area.h >= 120);
  for (const b of rank.touchables) {
    assert(b.y >= top && b.y + b.h <= bottom && b.x >= 0 && b.x + b.w <= w && b.h >= 44);
  }
}
const tap = i => {
  rank.render(ctx);
  const b = rank.touchables[i];
  const e = { changedTouches: [{ clientX: b.x + b.w / 2, clientY: b.y + b.h / 2 }] };
  rank.onTouchStart(e);
  rank.onTouchEnd(e);
};
wx.requirePrivacyAuthorize = o => o.success();
wx.authorize = o => o.fail();
tap(1);
assert.strictEqual(rank.state, 'denied');
wx.openSetting = o => o.success({ authSetting: { 'scope.WxFriendInteraction': true } });
tap(1);
assert.strictEqual(rank.state, 'open');
const entry = (nickname, moves, day = todayKey()) => ({
  nickname, KVDataList: [{ key: 'dailyKey', value: day }, { key: 'dailyScore', value: String(1000 - moves) }],
});
const old = fetch;
tap(1);
old.success({ data: [entry('过期', 1)] });
assert(!labels.includes('过期'));
fetch.success({ data: [entry('昨天', 2, '20000101'), entry('未通关', 1000), entry('猫猫'.repeat(20), 5),
  entry('甲', 3), entry('乙', 3), ...Array.from({ length: 20 }, (_, i) => entry('好友' + i, i + 6))] });
assert(!labels.includes('昨天') && !labels.includes('未通关'));
assert(labels.some(s => s.endsWith('…')));
assert.strictEqual(labels.filter(s => s === '1').length, 2);
assert(labels.includes('3') && labels.includes('3 步'));
receive({ command: 'scroll', delta: 9999 });
assert(labels.includes('好友19'));
receive({ command: 'scroll', delta: -80 });
assert(!labels.includes('好友19'));
tap(1);
fetch.fail();
assert(labels.includes('好友榜暂时无法加载'));
tap(1);
fetch.success({ data: [] });
assert(labels.includes('今天还没有好友上榜'));
tap(2);
assert.strictEqual(app.route, 'daily');
rank.onUnload();
fetch.success({ data: [entry('过期回调', 3)] });
assert(!labels.includes('过期回调'));
console.log('Rank: safe areas, authorization, ties, name clipping, scrolling, stale and empty results passed');
