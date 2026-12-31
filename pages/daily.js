const BasePage = require('./base');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS, formatClock } = require('../data/extra-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { resolveSrc } = require('../core/assets');
const { readDaily } = require('../core/progress');
const { todayKey, weekdayName, shiftFor } = require('../data/daily');
const { taskList, readTasks, canClaim, claimReward, REWARD } = require('../core/tasks');
const { playSfx, playBgm, stopOffice } = require('../core/audio');

class DailyPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    stopOffice();
    playBgm('daily');
    ensurePacks(['kit', 'extra', 'audio']).then(() => loadImages({
      escape: EXTRA_ASSET_PATHS.escape,
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
      task_icon_clear: EXTRA_ASSET_PATHS.task_icon_clear,
      task_icon_star: EXTRA_ASSET_PATHS.task_icon_star,
      task_icon_daily: EXTRA_ASSET_PATHS.task_icon_daily,
      task_chest: EXTRA_ASSET_PATHS.task_chest,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.images = {};
      this.app.render();
    });
  }

  onUnload() {
    this.alive = false;
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const x = touch.clientX;
    const y = touch.clientY;
    const b=this.weekBtn;
    if(b&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return this.app.navigateTo('weekly',{replace:true});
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
      if(!result.ok&&wx.showToast)wx.showToast({title:'未领取，请重试',icon:'none'});
      playSfx(result.ok ? 'task_reward' : 'click');
      this.app.render();
    }
  }

  render(ctx) {
    const { w, h } = this.layout;
    const safe = this.app.systemInfo.safeArea || {};
    const top = (safe.top || 0) + 48;
    const bottom = Math.min(h, safe.bottom || h) - 12;
    const width = Math.min(430, w - 28);
    const x = (w - width) / 2;
    const mid = w / 2;
    const available = bottom - top;
    const scale = Math.min(1.18, available / 600);
    const banner = Math.min(width * 0.32, available - 440 * scale);
    const gap = (available - banner - 440 * scale) / 4;
    const key = todayKey();
    const shift = shiftFor(key);
    const daily = readDaily();
    const cleared = daily.key === key && daily.cleared;
    const tasks = taskList();
    const done = tasks.filter(task => task.done).length;
    const claimed = readTasks().claimed;
    const ink = '#543327';
    const muted = '#805E4C';
    const mint = '#156855';
    const text = (label, cx, cy, size, color = ink, align = 'center', bold = true) =>
      this.drawText(ctx, label, cx, cy, { size, color, align, bold });
    const rect = (left, y, rw, rh, radius, fill) => {
      ctx.beginPath();
      ctx.roundRect(left, y, rw, rh, radius);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const button = (left, y, bw, bh, label, primary = false) => {
      rect(left, y + 3, bw, bh, bh / 2, primary ? '#BB4E29' : '#E7C6A3');
      rect(left, y, bw, bh, bh / 2, primary ? '#FF994D' : '#FFFDF6');
      text(label, left + bw / 2, y + bh / 2, primary ? 18 : 14, primary ? '#55240F' : ink);
      return { x: left, y, w: bw, h: bh };
    };

    this.drawBackground(ctx, w, h);
    this.backBtn = { x, y: top - 46, w: 64, h: 44 };
    text('‹ 返回', x + 28, top - 24, 15);
    text('每日挑战', mid, top - 24, 19);

    // Keep the illustration optional so a missing pack never blocks play.
    const infoH = 124 * scale;
    rect(x, top + 4, width, banner + infoH, 20, '#E8CCAE');
    rect(x, top, width, banner + infoH, 20, '#FFFEF9');
    ctx.save();
    ctx.clip();
    const art = this.images.escape;
    if (art) {
      const ratio = Math.max(width / art.width, banner / art.height);
      ctx.beginPath();
      ctx.rect(x, top, width, banner);
      ctx.clip();
      ctx.drawImage(art, mid - art.width * ratio / 2, top + (banner - art.height * ratio) / 2,
        art.width * ratio, art.height * ratio);
    } else {
      rect(x, top, width, banner, 0, '#FFE1AC');
      text(shift.name, mid, top + banner / 2, 22);
    }
    ctx.restore();

    this.weekBtn=button(x+8,top+banner-48,104,44,'周活动 ›');
    let y = top + banner;
    text(weekdayName(key), x + 16, y + 23 * scale, 19, ink, 'left');
    text(key.slice(4, 6) + ' 月 ' + key.slice(6) + ' 日', x + width - 16, y + 23 * scale, 13, muted, 'right');
    rect(x + 12, y + 43 * scale, width - 24, 35 * scale, 10, '#DDF5E9');
    text(shift.tip, mid, y + 61 * scale, w < 350 ? 12 : 14, mint);
    text(cleared ? '最佳 ' + daily.bestMoves + ' 步 · ' + formatClock(daily.bestMs) : '全员同图 · 可反复挑战',
      x + 16, y + 101 * scale, 13, muted, 'left');
    for (let i = 0; i < 3; i += 1) {
      const star = this.images[cleared && i < daily.stars ? 'star' : 'empty'];
      if (star) ctx.drawImage(star, x + width - 87 + 24 * i, y + 101 * scale - 10, 21, 21);
    }

    y += infoH + gap;
    this.startBtn = button(x, y, width, 50 * scale, cleared ? '再挑战一次' : '开始挑战', true);
    y += 50 * scale + gap;
    const half = (width - 10) / 2;
    this.friendBtn = button(x, y, half, 44 * scale, '好友挑战');
    this.shareBtn = button(mid + 5, y, half, 44 * scale, '发给好友');
    y += 44 * scale + gap;

    rect(x, y, width, 222 * scale, 20, '#FFFEF9');
    text('今日任务', x + 16, y + 23 * scale, 17, ink, 'left');
    text(done + ' / 3', x + width - 18, y + 23 * scale, 15, mint, 'right');
    tasks.forEach((task, index) => {
      const cy = y + (62 + index * 39) * scale;
      const icon = this.images[task.icon];
      if (icon) ctx.drawImage(icon, x + 14, cy - 15, 30, 30);
      text(index === 1 ? '主线拿到 1 次三星' : task.name, x + 52, cy, 14, ink, 'left', false);
      text(task.done ? '✓ 已完成' : '待完成', x + width - 18, cy, 12, task.done ? mint : muted, 'right');
    });
    const claimY = y + 167 * scale;
    const active = canClaim();
    rect(x + 10, claimY, width - 20, 45 * scale, 14, active ? '#A4EFCC' : '#FFEDD1');
    if (this.images.task_chest) ctx.drawImage(this.images.task_chest, x + 18, claimY + 22 * scale - 18, 36, 36);
    const reward = claimed ? '已领取 ' + REWARD + ' 金币' : (active ? '领取 ' : '完成三项可领 ') + REWARD + ' 金币';
    text(reward, mid + 10, claimY + 23 * scale, 14, active ? mint : ink);
    this.claimBtn = active ? { x: x + 10, y: claimY, w: width - 20, h: 45 * scale } : null;
  }

  sharePayload() {
    const daily = readDaily();
    const key = todayKey();
    const moves = daily.key === key && daily.cleared ? daily.bestMoves : 0;
    return {
      title: moves ? `${shiftFor(key).name}我用了 ${moves} 步，你行吗？` : `今日${shiftFor(key).name}，你能拦住这些猫吗？`,
      query: require('../core/duel').share({ mode: 'daily', seed: key }, moves).query,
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
