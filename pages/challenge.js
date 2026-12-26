const BasePage = require('./base');
const LEVELS = require('../data/levels');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS, formatClock } = require('../data/extra-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { readDaily } = require('../core/progress');
const { todayKey, weekdayName } = require('../data/daily');
const { playSfx } = require('../core/audio');

class ChallengePage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.images = {};
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    ensurePacks(['kit', 'extra']).then(() => loadImages({
      daily_detail: EXTRA_ASSET_PATHS.daily_detail,
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.ready = true;
      this.app.render();
    });
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  invite() {
    const seed = this.query.seed || '';
    const levelId = parseInt(this.query.levelId || '0', 10);
    if (/^\d{8}$/.test(seed)) {
      return { mode: 'daily', seed, title: '好友发来今日挑战' };
    }
    if (levelId && LEVELS.some((level) => level.id === levelId)) {
      return { mode: 'challenge', levelId, title: '好友发来同一关' };
    }
    return null;
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const x = touch.clientX;
    const y = touch.clientY;
    if (this.backBtn && x >= this.backBtn.x && x <= this.backBtn.x + this.backBtn.w && y >= this.backBtn.y && y <= this.backBtn.y + this.backBtn.h) {
      this.app.navigateTo('daily', { replace: true });
      return;
    }
    if (this.startBtn && x >= this.startBtn.x && x <= this.startBtn.x + this.startBtn.w && y >= this.startBtn.y && y <= this.startBtn.y + this.startBtn.h) {
      playSfx('click');
      const invite = this.invite();
      if (invite && invite.mode === 'daily') {
        this.app.navigateTo('game', { query: { mode: 'daily', seed: invite.seed }, replace: true });
        return;
      }
      if (invite && invite.mode === 'challenge') {
        this.app.navigateTo('game', { query: { mode: 'challenge', levelId: invite.levelId }, replace: true });
        return;
      }
      this.app.navigateTo('game', { query: { mode: 'daily' }, replace: true });
    }
  }

  render(ctx) {
    const { w, h } = this.layout;
    ctx.fillStyle = '#F6E7D4';
    ctx.fillRect(0, 0, w, h);
    this.backBtn = { x: 16, y: 18, w: 64, h: 32 };
    this.drawText(ctx, '返回', 48, 34, { size: 14, bold: true });
    this.drawText(ctx, '好友挑战', w / 2, 36, { size: 22, bold: true });
    if (!this.ready) {
      this.drawText(ctx, '正在准备同一张图...', w / 2, h / 2, { size: 16, bold: true });
      return;
    }

    const invite = this.invite();
    const key = (invite && invite.seed) || todayKey();
    const daily = readDaily();
    const panelW = Math.min(w * 0.86, 340);
    const panelH = panelW * 0.72;
    const panel = { x: (w - panelW) / 2, y: 80, w: panelW, h: panelH };
    if (this.images.daily_detail) ctx.drawImage(this.images.daily_detail, panel.x, panel.y, panel.w, panel.h);
    else this.drawPanel(ctx, { ...panel, radius: 24 });

    this.drawText(ctx, invite ? invite.title : '把今日图发给好友', w / 2, panel.y + panel.h * 0.42, {
      size: 16,
      bold: true,
    });
    this.drawText(ctx, `${key.slice(4, 6)}月${key.slice(6)}日 · ${weekdayName(key)}`, w / 2, panel.y + panel.h * 0.54, {
      size: 14,
    });
    this.drawText(ctx, '同一天所有人打同一张图，比步数和时间', w / 2, panel.y + panel.h * 0.64, {
      size: 12,
      color: '#8B6A5E',
    });
    if (daily.key === key && daily.cleared) {
      this.drawText(ctx, `我的最佳 ${daily.bestMoves} 步 · ${formatClock(daily.bestMs)}`, w / 2, panel.y + panel.h * 0.74, {
        size: 13,
        bold: true,
      });
    } else {
      this.drawText(ctx, '我还没打过这张图', w / 2, panel.y + panel.h * 0.74, { size: 13, color: '#8B6A5E' });
    }

    this.startBtn = { x: w / 2 - 90, y: panel.y + panel.h + 20, w: 180, h: 40 };
    this.drawButton(ctx, {
      ...this.startBtn,
      text: invite ? '接受挑战' : '先打今日图',
      fontSize: 15,
    });
    this.drawText(ctx, '也可以在结算页把本关发给好友', w / 2, this.startBtn.y + 58, {
      size: 12,
      color: '#8B6A5E',
    });
  }
}

module.exports = ChallengePage;
