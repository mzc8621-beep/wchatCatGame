const BasePage = require('./base');
const { readDaily, readProgress, bestStarSum, clearedCount } = require('../core/progress');
const { todayKey } = require('../data/daily');
const { readCoins } = require('../core/wallet');
const { readStats } = require('../core/achievements');
const { playSfx } = require('../core/audio');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS } = require('../data/extra-assets');

class RankPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.needsAnimation = true;
    this.images = {};
    this.friendHint = '好友榜需要正式 AppID 和开放数据域';
    this.scroll = 0;
    this.lastY = 0;
    this.openData = null;
    this.sharedCanvas = null;
    this.sharedSize = '';
    this.friendReady = false;
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.backBtn = { x: 16, y: 18, w: 72, h: 36 };
    this.syncCloudScore();
    this.bindOpenData();
    ensurePacks(['extra']).then(() => loadImages({
      rank_panel: EXTRA_ASSET_PATHS.rank_panel,
      gold: EXTRA_ASSET_PATHS.gold,
      silver: EXTRA_ASSET_PATHS.silver,
      bronze: EXTRA_ASSET_PATHS.bronze,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.requestFriendRank();
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.ready = true;
      this.requestFriendRank();
      this.app.render();
    });
  }

  onUnload() {
    this.alive = false;
    this.postOpenData({ command: 'hide' });
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
    this.sharedSize = '';
    if (this.friendReady) this.postOpenData({ command: 'showRank', scroll: this.scroll, today: todayKey() });
  }

  bindOpenData() {
    if (typeof wx === 'undefined' || typeof wx.getOpenDataContext !== 'function') {
      this.friendHint = '好友榜需要正式 AppID 和开放数据域';
      return;
    }
    try {
      this.openData = wx.getOpenDataContext();
      this.sharedCanvas = this.openData && this.openData.canvas;
    } catch (error) {
      this.openData = null;
      this.sharedCanvas = null;
      this.friendHint = '开放数据域未启用';
    }
  }

  postOpenData(payload) {
    if (!this.openData || typeof this.openData.postMessage !== 'function') return;
    try {
      this.openData.postMessage(payload);
    } catch (error) {
      // ignore
    }
  }

  requestFriendRank() {
    if (!this.openData) {
      this.friendHint = '好友榜需要正式 AppID 和开放数据域';
      return;
    }
    this.ensurePrivacyThenAuth((ok) => {
      if (!this.alive) return;
      if (!ok) {
        this.friendReady = false;
        this.friendHint = '需要同意隐私指引并授权朋友信息后才能看好友榜';
        this.postOpenData({ command: 'hide' });
        this.app.render();
        return;
      }
      this.friendReady = true;
      this.syncSharedCanvas();
      this.postOpenData({ command: 'showRank', scroll: this.scroll, today: todayKey() });
    });
  }

  ensurePrivacyThenAuth(done) {
    const askAuth = () => {
      if (typeof wx === 'undefined' || typeof wx.authorize !== 'function') {
        done(true);
        return;
      }
      wx.authorize({
        scope: 'scope.WxFriendInteraction',
        success: () => done(true),
        fail: () => done(false),
      });
    };

    if (typeof wx === 'undefined' || typeof wx.getPrivacySetting !== 'function') {
      askAuth();
      return;
    }
    wx.getPrivacySetting({
      success: (res) => {
        if (res && res.needAuthorization && typeof wx.requirePrivacyAuthorize === 'function') {
          wx.requirePrivacyAuthorize({
            success: askAuth,
            fail: () => done(false),
          });
          return;
        }
        askAuth();
      },
      fail: askAuth,
    });
  }

  syncCloudScore() {
    const daily = readDaily();
    const key = todayKey();
    const score = daily.key === key && daily.cleared ? Math.max(1, 1000 - daily.bestMoves) : 0;
    if (typeof wx === 'undefined' || !wx.setUserCloudStorage) return;
    try {
      wx.setUserCloudStorage({
        KVDataList: [
          { key: 'dailyScore', value: String(score) },
          { key: 'dailyKey', value: key },
        ],
      });
    } catch (error) {
      // ignore
    }
  }

  panelRect() {
    const { w, h } = this.layout;
    const image = this.images.rank_panel;
    const ratio = image ? image.height / image.width : 604 / 559;
    const panelW = w * 0.88;
    const panelH = Math.min(h * 0.78, panelW * ratio);
    return {
      x: (w - panelW) / 2,
      y: Math.max(56, (h - panelH) / 2),
      w: panelW,
      h: panelH,
    };
  }

  contentRect() {
    const panel = this.panelRect();
    return {
      x: panel.x + panel.w * 0.12,
      y: panel.y + panel.h * 0.34,
      w: panel.w * 0.76,
      h: panel.h * 0.56,
    };
  }

  selfRect() {
    const content = this.contentRect();
    return {
      x: content.x,
      y: content.y,
      w: content.w,
      h: 78,
    };
  }

  localRect() {
    const content = this.contentRect();
    const self = this.selfRect();
    return {
      x: content.x,
      y: self.y + self.h,
      w: content.w,
      h: 72,
    };
  }

  friendRect() {
    const content = this.contentRect();
    const local = this.localRect();
    return {
      x: content.x,
      y: local.y + local.h + 8,
      w: content.w,
      h: Math.max(48, content.y + content.h - (local.y + local.h + 8)),
    };
  }

  syncSharedCanvas() {
    if (!this.sharedCanvas) return;
    const area = this.friendRect();
    const width = Math.max(1, Math.floor(area.w));
    const height = Math.max(1, Math.floor(area.h));
    const sizeKey = `${width}x${height}`;
    if (this.sharedSize !== sizeKey) {
      this.sharedCanvas.width = width;
      this.sharedCanvas.height = height;
      this.sharedSize = sizeKey;
      if (this.friendReady) this.postOpenData({ command: 'showRank', scroll: this.scroll, today: todayKey() });
    }
  }

  onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (touch) this.lastY = touch.clientY;
  }

  onTouchMove(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.lastY) return;
    const area = this.friendRect();
    if (touch.clientY < area.y || touch.clientY > area.y + area.h) {
      this.lastY = touch.clientY;
      return;
    }
    const dy = this.lastY - touch.clientY;
    this.lastY = touch.clientY;
    this.scroll = Math.max(0, this.scroll + dy);
    this.postOpenData({ command: 'scroll', scroll: this.scroll });
    this.app.render();
  }

  onTouchEnd(event) {
    this.lastY = 0;
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    if (
      touch.clientX >= this.backBtn.x && touch.clientX <= this.backBtn.x + this.backBtn.w
      && touch.clientY >= this.backBtn.y && touch.clientY <= this.backBtn.y + this.backBtn.h
    ) {
      playSfx('click');
      this.app.navigateTo('home', { replace: true });
    }
  }

  drawSelf(ctx) {
    const area = this.selfRect();
    const daily = readDaily();
    const key = todayKey();
    const progress = readProgress();
    const stats = readStats();
    const score = daily.key === key && daily.cleared ? Math.max(1, 1000 - daily.bestMoves) : 0;
    const detail = daily.key === key && daily.cleared
      ? `今日 ${daily.bestMoves} 步 · ${daily.stars} 星`
      : `闯关 ${clearedCount(progress)} · 星星 ${bestStarSum(progress)}`;
    this.drawText(ctx, '我的成绩', area.x, area.y + 14, { size: 13, bold: true, align: 'left' });
    this.drawText(ctx, detail, area.x, area.y + 36, { size: 12, align: 'left', color: '#8B6A5E' });
    this.drawText(ctx, `连胜 ${stats.winStreak} · 金币 ${readCoins()}`, area.x, area.y + 56, {
      size: 12,
      align: 'left',
      color: '#8B6A5E',
    });
    this.drawText(ctx, String(score), area.x + area.w, area.y + 28, {
      size: 16,
      bold: true,
      align: 'right',
    });
  }

  drawLocal(ctx) {
    const area = this.localRect();
    const daily = readDaily();
    const key = todayKey();
    const progress = readProgress();
    const stats = readStats();
    const rows = [
      ['今日步数', daily.key === key && daily.cleared ? `${daily.bestMoves} 步` : '尚未通关'],
      ['累计星星', `${bestStarSum(progress)}`],
      ['最高连胜', `${Math.max(stats.winStreak || 0, stats.bestWinStreak || 0)}`],
    ];
    this.drawText(ctx, '我的纪录', area.x, area.y + 10, { size: 12, bold: true, align: 'left', color: '#8B6A5E' });
    rows.forEach((row, index) => {
      const y = area.y + 28 + index * 14;
      this.drawText(ctx, row[0], area.x, y, { size: 12, align: 'left', color: '#8B6A5E' });
      this.drawText(ctx, row[1], area.x + area.w, y, { size: 12, align: 'right' });
    });
  }

  render(ctx) {
    const { w, h } = this.layout;
    this.drawBackground(ctx, w, h);
    this.drawButton(ctx, { ...this.backBtn, text: '返回', variant: 'secondary', fontSize: 14 });
    this.drawText(ctx, '今日抓猫高手', w / 2, 38, { size: 22, bold: true });

    if (!this.ready) {
      this.drawText(ctx, '正在打开奖杯柜...', w / 2, h / 2, { size: 16, bold: true });
      return;
    }

    const panel = this.panelRect();
    if (this.images.rank_panel) {
      ctx.drawImage(this.images.rank_panel, panel.x, panel.y, panel.w, panel.h);
    } else {
      this.drawPanel(ctx, { ...panel, radius: 24 });
    }

    const content = this.contentRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(content.x, content.y, content.w, content.h);
    ctx.clip();
    this.drawSelf(ctx);
    this.drawLocal(ctx);

    const area = this.friendRect();
    this.drawText(ctx, '好友榜', area.x, area.y - 8, { size: 12, bold: true, align: 'left', color: '#8B6A5E' });
    this.syncSharedCanvas();
    if (this.sharedCanvas && this.friendReady) {
      ctx.drawImage(this.sharedCanvas, area.x, area.y, area.w, area.h);
    } else {
      this.drawText(ctx, this.friendHint, area.x + area.w / 2, area.y + 28, {
        size: 12,
        color: '#8B6A5E',
      });
      this.drawText(ctx, '先看上面的本地纪录，授权后才能比好友', area.x + area.w / 2, area.y + 48, {
        size: 11,
        color: '#B7A79F',
      });
    }
    ctx.restore();
  }
}

module.exports = RankPage;
