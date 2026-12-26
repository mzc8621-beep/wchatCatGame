const BasePage = require('./base');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS, formatClock } = require('../data/extra-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { resolveSrc } = require('../core/assets');
const { readDaily } = require('../core/progress');
const { todayKey, weekdayName } = require('../data/daily');
const { taskList, canClaim, claimReward, REWARD } = require('../core/tasks');
const { playSfx, playBgm, stopOffice } = require('../core/audio');

class DailyPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.notice = '';
    this.images = {};
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    stopOffice();
    playBgm('daily');
    ensurePacks(['kit', 'extra', 'audio']).then(() => loadImages({
      daily_detail: EXTRA_ASSET_PATHS.daily_detail,
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
      task_icon_clear: EXTRA_ASSET_PATHS.task_icon_clear,
      task_icon_star: EXTRA_ASSET_PATHS.task_icon_star,
      task_icon_daily: EXTRA_ASSET_PATHS.task_icon_daily,
      task_chest: EXTRA_ASSET_PATHS.task_chest,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.notice = '每日素材加载失败';
      this.app.render();
    });
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  panelRect() {
    const { w, h } = this.layout;
    const image = this.images.daily_detail;
    const ratio = image ? image.height / image.width : 1021 / 967;
    const maxW = Math.min(w * 0.86, 340);
    let pw = maxW;
    let ph = pw * ratio;
    if (ph > h * 0.42) {
      ph = h * 0.42;
      pw = ph / ratio;
    }
    return { x: (w - pw) / 2, y: 56, w: pw, h: ph };
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const x = touch.clientX;
    const y = touch.clientY;
    if (this.backBtn && x >= this.backBtn.x && x <= this.backBtn.x + this.backBtn.w && y >= this.backBtn.y && y <= this.backBtn.y + this.backBtn.h) {
      this.app.navigateTo('home', { replace: true });
      return;
    }
    if (this.startBtn && x >= this.startBtn.x && x <= this.startBtn.x + this.startBtn.w && y >= this.startBtn.y && y <= this.startBtn.y + this.startBtn.h) {
      playSfx('click');
      this.app.navigateTo('game', { query: { mode: 'daily' }, replace: true });
      return;
    }
    if (this.shareBtn && x >= this.shareBtn.x && x <= this.shareBtn.x + this.shareBtn.w && y >= this.shareBtn.y && y <= this.shareBtn.y + this.shareBtn.h) {
      playSfx('click');
      this.shareDaily();
      return;
    }
    if (this.friendBtn && x >= this.friendBtn.x && x <= this.friendBtn.x + this.friendBtn.w && y >= this.friendBtn.y && y <= this.friendBtn.y + this.friendBtn.h) {
      playSfx('click');
      this.app.navigateTo('challenge', { replace: true });
      return;
    }
    if (this.claimBtn && x >= this.claimBtn.x && x <= this.claimBtn.x + this.claimBtn.w && y >= this.claimBtn.y && y <= this.claimBtn.y + this.claimBtn.h) {
      const result = claimReward();
      this.notice = result.ok ? `已领取 ${result.coins} 金币` : '三项都完成后可领';
      playSfx(result.ok ? 'task_reward' : 'click');
      this.app.render();
    }
  }

  render(ctx) {
    const { w, h } = this.layout;
    ctx.fillStyle = '#F6E7D4';
    ctx.fillRect(0, 0, w, h);
    this.backBtn = { x: 16, y: 18, w: 64, h: 32 };
    this.drawText(ctx, '返回', 48, 34, { size: 14, bold: true });
    this.drawText(ctx, '每日挑战', w / 2, 36, { size: 22, bold: true });

    if (!this.ready) {
      this.drawText(ctx, this.notice || '正在整理工牌...', w / 2, h / 2, { size: 16, bold: true });
      return;
    }

    const panel = this.panelRect();
    if (this.images.daily_detail) ctx.drawImage(this.images.daily_detail, panel.x, panel.y, panel.w, panel.h);
    const key = todayKey();
    const daily = readDaily();
    const cleared = daily.key === key && daily.cleared;
    this.drawText(ctx, `${key.slice(4, 6)}月${key.slice(6)}日 · ${weekdayName(key)}`, w / 2, panel.y + panel.h * 0.42, {
      size: 15,
      bold: true,
    });
    this.drawText(ctx, '今日全员同一张图，可重复挑战刷成绩', w / 2, panel.y + panel.h * 0.52, {
      size: 12,
      color: '#8B6A5E',
    });
    this.drawText(ctx, '今日固定发小鱼干和咖啡，有虎哥再加加固箱', w / 2, panel.y + panel.h * 0.59, {
      size: 12,
      color: '#8B6A5E',
    });
    this.drawText(ctx, cleared ? `最佳 ${daily.bestMoves || 0} 步 · ${formatClock(daily.bestMs)}` : '今日尚未通关', w / 2, panel.y + panel.h * 0.68, {
      size: 13,
      bold: true,
    });
    const stars = cleared ? daily.stars || 0 : 0;
    for (let i = 0; i < 3; i += 1) {
      const icon = i < stars ? this.images.star : this.images.empty;
      if (icon) ctx.drawImage(icon, w / 2 - 36 + i * 26, panel.y + panel.h * 0.74, 22, 22);
    }

    this.startBtn = { x: 18, y: panel.y + panel.h + 12, w: (w - 48) / 2, h: 40 };
    this.shareBtn = { x: w / 2 + 6, y: this.startBtn.y, w: (w - 48) / 2, h: 40 };
    this.drawButton(ctx, { ...this.startBtn, text: cleared ? '再挑战' : '开始挑战', fontSize: 15 });
    this.drawButton(ctx, { ...this.shareBtn, text: '发给好友', variant: 'secondary', fontSize: 15 });
    this.friendBtn = { x: w / 2 - 90, y: this.startBtn.y + 44, w: 180, h: 26 };
    this.drawButton(ctx, { ...this.friendBtn, text: '好友挑战', variant: 'secondary', fontSize: 12 });

    const tasks = taskList();
    const top = this.friendBtn.y + 32;
    this.drawText(ctx, '今日任务', 28, top, { size: 16, bold: true, align: 'left' });
    tasks.forEach((task, index) => {
      const y = top + 16 + index * 44;
      ctx.fillStyle = '#FFF8EE';
      ctx.beginPath();
      ctx.roundRect(18, y, w - 36, 40, 12);
      ctx.fill();
      const icon = this.images[task.icon];
      if (icon) ctx.drawImage(icon, 28, y + 4, 32, 32);
      this.drawText(ctx, task.name, 70, y + 15, { size: 14, bold: true, align: 'left' });
      this.drawText(ctx, task.done ? '已完成' : `${task.progress}/${task.need}`, 70, y + 30, {
        size: 11,
        color: task.done ? '#3E8B57' : '#8B6A5E',
        align: 'left',
      });
    });

    const chestY = top + 16 + tasks.length * 44 + 4;
    if (this.images.task_chest) ctx.drawImage(this.images.task_chest, w / 2 - 28, chestY, 56, 56);
    this.claimBtn = { x: w / 2 - 80, y: chestY + 60, w: 160, h: 36 };
    this.drawButton(ctx, {
      ...this.claimBtn,
      text: canClaim() ? `领取 ${REWARD} 金币` : '完成三项领取',
      disabled: !canClaim(),
      fontSize: 13,
    });
    if (this.notice) this.drawText(ctx, this.notice, w / 2, h - 24, { size: 12, color: '#C45A2A' });
  }

  sharePayload() {
    const daily = readDaily();
    const key = todayKey();
    const moves = daily.key === key && daily.cleared ? daily.bestMoves : 0;
    return {
      title: moves ? `今日挑战我用了 ${moves} 步，你行吗？` : '今日挑战同一张图，你能拦住这些猫吗？',
      query: `seed=${key}`,
      imageUrl: resolveSrc(KIT_ASSET_PATHS.share),
    };
  }

  shareDaily() {
    const payload = this.sharePayload();
    if (typeof wx !== 'undefined' && wx.shareAppMessage) {
      wx.shareAppMessage(payload);
      return;
    }
    if (typeof wx !== 'undefined' && wx.showToast) {
      wx.showToast({ title: '请点右上角分享给好友', icon: 'none' });
    }
  }
}

module.exports = DailyPage;
