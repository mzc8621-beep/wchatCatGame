const BasePage = require('./base');
const { readDaily, readProgress, bestStarSum, clearedCount } = require('../core/progress');
const { todayKey } = require('../data/daily');
const { readStats } = require('../core/achievements');
const { playSfx } = require('../core/audio');
const { loadImage } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS } = require('../data/extra-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');

const ink = '#27254C';
const muted = '#615E80';
const purple = '#5840BC';
const scope = 'scope.WxFriendInteraction';

function round(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, h / 2));
  ctx.fill();
}

function fit(ctx, img, x, y, size) {
  if (!img) return;
  const s = size / Math.max(img.width, img.height);
  ctx.drawImage(img, x - img.width * s / 2, y - img.height * s / 2, img.width * s, img.height * s);
}

class RankPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    this.state = 'locked';
  }

  onLoad() {
    this.readScore();
    this.onResize();
    this.connect();
    const { champion, portrait_flash, portrait_rice, star } = KIT_ASSET_PATHS;
    const { task_icon_clear, badge_streak, badge_crown } = EXTRA_ASSET_PATHS;
    const paths = { champion, portrait_flash, portrait_rice, star, task_icon_clear, badge_streak, badge_crown };
    ensurePacks(['kit', 'extra']).then(() => Promise.all(Object.entries(paths).map(async ([key, src]) => {
      try { this.images[key] = await loadImage(src); } catch (_) { /* Keep the other illustrations. */ }
    }))).catch(() => {}).then(() => {
      if (!this.alive) return;
      this.ready = true;
      this.app.render();
    });
  }

  readScore() {
    this.day = todayKey();
    const daily = readDaily();
    this.moves = daily.key === this.day && daily.cleared ? daily.bestMoves : 0;
    const progress = readProgress();
    const stats = readStats();
    this.stats = [
      ['task_icon_clear', '已通关', clearedCount(progress)],
      ['star', '累计星星', bestStarSum(progress)],
      ['badge_streak', '当前连胜', stats.winStreak],
      ['badge_crown', '最高连胜', stats.bestWinStreak],
    ];
  }

  syncClock() {
    if (this.day !== todayKey()) {
      this.readScore();
      if (this.state === 'open') this.showList();
    }
  }

  onUnload() {
    this.alive = false;
    if (this.openData) this.send({ command: 'hide' });
  }

  onResize() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    const safeArea = this.app.systemInfo.safeArea || {};
    let menu;
    try { menu = wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top = Math.max(safeArea.top || this.app.systemInfo.statusBarHeight || 0, menu && menu.top ? menu.top - 6 : 0);
    const bottom = Math.min(h, safeArea.bottom || h) - 12;
    const width = Math.min(440, w - 32);
    const left = (w - width) / 2;
    const nav = Math.max(top + 44, menu && menu.bottom || 0);
    const space = bottom - nav;
    const hero = Math.min(224, space * 0.288);
    const statsY = nav + hero;
    const statsH = Math.min(116, space * 0.16);
    const panelY = statsY + statsH + 14;
    const buttonH = Math.max(46, Math.min(58, space * 0.09));
    const buttonY = bottom - buttonH;
    const panelH = buttonY - panelY - 16;
    this.layout = { w, h, top, nav, left, width, hero, statsY, statsH, panelY, panelH, buttonY, buttonH };
    this.area = { x: left + 12, y: panelY + 56, w: width - 24, h: Math.floor(panelH - 64) };
    if (this.state === 'open') this.showList();
  }

  connect() {
    try {
      this.openData = wx.getOpenDataContext();
      this.canvas = this.openData.canvas;
      if (!this.canvas || !this.openData.postMessage) throw Error('Missing shared canvas');
      if (wx.getSetting) wx.getSetting({ success: res => {
        if (!this.alive || this.state !== 'locked') return;
        const allowed = (res.authSetting || {})[scope];
        if (allowed === false) this.change('denied');
        if (allowed === true && wx.getPrivacySetting) {
          wx.getPrivacySetting({ success: info => {
            if (this.alive && !info.needAuthorization && this.state === 'locked') this.showList();
          } });
        }
      } });
    } catch (_) { this.change('offline'); }
  }

  change(state) {
    if (!this.alive) return;
    this.pressed = -1;
    this.state = state;
    this.needsAnimation = state === 'open';
    this.app.syncLoop();
    this.app.render();
  }

  authorize() {
    const settings = this.state === 'denied' && wx.openSetting;
    this.change('pending');
    const fail = () => this.change('denied');
    const ask = () => {
      if (!this.alive) return;
      if (settings) {
        wx.openSetting({ success: r => r.authSetting && r.authSetting[scope] ? this.showList() : fail(), fail });
      } else if (wx.authorize) {
        wx.authorize({ scope, success: () => this.showList(), fail });
      } else this.change('offline');
    };
    if (wx.requirePrivacyAuthorize) {
      wx.requirePrivacyAuthorize({ success: ask, fail: () => this.change('locked') });
    } else ask();
  }

  send(message) {
    try { this.openData.postMessage(message); }
    catch (_) { this.change('offline'); }
  }

  showList() {
    if (!this.alive) return;
    const { w, h } = this.area;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.change('open');
    const day = this.day;
    const refresh = () => {
      if (this.alive && this.state === 'open' && day === this.day) {
        this.send({ command: 'showRank', today: day });
      }
    };
    if (!this.moves || !wx.setUserCloudStorage) return refresh();
    this.send({ command: 'loading' });
    try {
      wx.setUserCloudStorage({
        KVDataList: [
          { key: 'dailyScore', value: String(1000 - this.moves) },
          { key: 'dailyKey', value: day },
        ],
        complete: refresh,
      });
    } catch (_) { refresh(); }
  }

  onTouchStart(event) {
    const t = event.changedTouches[0];
    if (!t) return;
    const a = this.area;
    this.scrolling = this.state === 'open' && t.clientX >= a.x && t.clientX < a.x + a.w
      && t.clientY >= a.y && t.clientY < a.y + a.h;
    this.lastY = t.clientY;
    this.pressed = this.touchables.indexOf(this.findTouchTarget(t.clientX, t.clientY));
    this.app.render();
  }

  onTouchMove(event) {
    const t = event.changedTouches[0];
    if (!t) return;
    if (this.scrolling) {
      this.send({ command: 'scroll', delta: this.lastY - t.clientY });
      this.lastY = t.clientY;
    } else if (this.touchables[this.pressed] !== this.findTouchTarget(t.clientX, t.clientY)) {
      this.onTouchCancel();
    }
  }

  onTouchCancel() {
    this.scrolling = false;
    this.pressed = -1;
    this.app.render();
  }

  onTouchEnd(event) {
    const t = event.changedTouches[0];
    const target = t && this.findTouchTarget(t.clientX, t.clientY);
    const ok = target && target === this.touchables[this.pressed];
    this.onTouchCancel();
    if (ok) {
      playSfx('click');
      target.onTap();
    }
  }

  render(ctx) {
    this.clearTouchables();
    const { w, h, top, nav, left, width, hero, statsY, statsH, panelY, panelH, buttonY, buttonH } = this.layout;
    const mid = w / 2;
    const right = left + width;
    const text = (str, x, y, size, color = ink, align = 'center', bold = true) =>
      this.drawText(ctx, String(str), x, y, { size, color, align, bold });
    const tap = (x, y, bw, bh, onTap) => {
      this.addTouchable({ x, y, w: bw, h: bh, onTap });
      return this.pressed === this.touchables.length - 1;
    };
    const go = route => () => this.app.navigateTo(route, { replace: true });
    ctx.fillStyle = '#EBEBFF';
    ctx.fillRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, statsY + 40);
    sky.addColorStop(0, '#342978');
    sky.addColorStop(1, '#7563DD');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, statsY + statsH / 2);
    // Evening office skyline behind the award ceremony.
    for (let i = 0; i < Math.ceil(w / 32); i++) {
      const roof = statsY - 18 - (i * 17 % 39);
      ctx.fillStyle = '#5143AB';
      ctx.fillRect(i * 32, roof, 31, statsY + statsH / 2 - roof);
      ctx.fillStyle = '#968AF1';
      for (let j = 0; j < 3; j++) ctx.fillRect(i * 32 + 6 + j * 8, roof + 8, 4, 6);
    }
    for (const [u, v, color] of [[0.04,.08,'#FFD670'],[.43,.35,'#7FEBDC'],[.9,.12,'#FF9B9B'],[.34,.84,'#FFD670'],[.98,.64,'#8EFAEB'],[.49,.05,'#FF9B9B']]) {
      ctx.save();
      ctx.translate(left + width * u, nav + v * hero);
      ctx.rotate(u * 13);
      round(ctx, -2, -5, 4, 10, 2, color);
      ctx.restore();
    }
    const back = tap(left, top, 68, 44, go('home'));
    round(ctx, left, top + 5, 68, 34, 17, back ? '#7164C5' : '#514593');
    text('‹ 返回', left + 34, top + 22, 15, '#FFFFFF');
    text('排行榜', mid, top + 22, 20, '#FFFFFF');
    const tx = left + 12;
    text(this.day.slice(4, 6) + ' 月 ' + this.day.slice(6) + ' 日', tx, nav + hero * 0.24, 14, '#F0EDFF', 'left');
    text('我的每日挑战', tx, nav + hero * 0.43, 17, '#FFFFFF', 'left');
    const label = this.moves ? this.moves + ' 步' : '待挑战';
    text(label, tx - 1, nav + hero * 0.68, Math.min(38, width * 0.109), '#FFE089', 'left');
    const size = Math.min(hero * 1.1, width * 0.58);
    fit(ctx, this.images.champion || this.images.portrait_rice, right - size * 0.47, statsY - size * 0.39, size);
    round(ctx, left, statsY + 4, width, statsH, 21, '#D3D1F5');
    round(ctx, left, statsY, width, statsH, 21, '#FFFFFF');
    this.stats.forEach(([icon, title, value], i) => {
      const cx = left + (i + 0.5) * width / 4;
      if (i) round(ctx, left + i * width / 4, statsY + statsH * .26, 1, statsH * .48, 0, '#E7E5F5');
      fit(ctx, this.images[icon], cx, statsY + statsH * .223, statsH * .33);
      text(value || 0, cx, statsY + statsH * .54, statsH > 92 ? 22 : 18);
      text(title, cx, statsY + statsH * .80, 13, muted, 'center', false);
    });
    round(ctx, left, panelY, width, panelH, 22, '#FFFFFF');
    text('今日好友榜', left + 18, panelY + 27, 17, ink, 'left');
    if (this.state === 'open') {
      const refresh = tap(right - 69, panelY + 4, 62, 44, () => this.showList());
      text('少步优先', right - 78, panelY + 27, 12, muted, 'right', false);
      round(ctx, right - 65, panelY + 11, 52, 32, 16, refresh ? '#DAD5FF' : '#EFEDFF');
      text('刷新', right - 39, panelY + 27, 13, purple);
    } else text('步数越少越靠前', right - 18, panelY + 27, 12, muted, 'right', false);
    round(ctx, left + 16, panelY + 51, width - 32, 1, 0, '#EBE9F6');
    const a = this.area;
    if (this.state === 'open') {
      ctx.drawImage(this.canvas, a.x, a.y, a.w, a.h);
    } else {
      const denied = this.state === 'denied';
      const offline = this.state === 'offline';
      const pending = this.state === 'pending';
      const art = Math.min(102, a.h - 90);
      const by = a.y + a.h - Math.max(54, a.h * 0.25);
      const line = by - 25;
      if (art >= 36) {
        const center = (a.y + line - 16) / 2;
        round(ctx, mid - art, center - art * .32, art * 2, art * .74, art, '#F1EFFF');
        fit(ctx, this.images.portrait_flash, mid - art * .36, center, art);
        fit(ctx, this.images.portrait_rice, mid + art * .36, center, art);
      }
      text(offline ? '暂时无法连接微信好友榜' : denied ? '允许好友互动后即可查看' : '授权后可查看好友的今日成绩',
        mid, line, 14, muted, 'center', false);
      const size = Math.min(width - 50, 202);
      const pressed = !pending && tap(mid - size / 2, by, size, 44, () => {
        if (offline) {
          this.connect();
          if (this.canvas && this.openData && this.openData.postMessage) this.authorize();
        } else this.authorize();
      });
      round(ctx, mid - size / 2, by, size, 44, 22, pressed ? '#48329F' : purple);
      text(pending ? '正在授权…' : offline ? '重新连接' : denied ? '去微信设置' : '授权查看好友榜', mid, by + 22, 16, '#FFFFFF');
    }
    const pressed = tap(left, buttonY, width, buttonH, go('daily'));
    round(ctx, left, buttonY + 4, width, buttonH - 4, 24, '#D26B25');
    round(ctx, left, buttonY + (pressed ? 3 : 0), width, buttonH - 4, 24, '#FFB548');
    text(this.moves ? '再战每日挑战  ›' : '去每日挑战  ›', mid, buttonY + buttonH / 2 - 2, 18, '#592C12');
  }
}

module.exports = RankPage;
