const BasePage = require('./base');
const { listAchievements } = require('../core/achievements');
const { playSfx } = require('../core/audio');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS, ACHIEVEMENT_BADGE } = require('../data/extra-assets');

class AchievementsPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.images = {};
    this.scroll = 0;
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.items = listAchievements();
    this.backBtn = { x: 16, y: 18, w: 72, h: 36 };
    ensurePacks(['extra']).then(() => loadImages({
      badge_paw: EXTRA_ASSET_PATHS.badge_paw,
      badge_box: EXTRA_ASSET_PATHS.badge_box,
      badge_speed: EXTRA_ASSET_PATHS.badge_speed,
      badge_fish: EXTRA_ASSET_PATHS.badge_fish,
      badge_streak: EXTRA_ASSET_PATHS.badge_streak,
      badge_smash: EXTRA_ASSET_PATHS.badge_smash,
      badge_heart: EXTRA_ASSET_PATHS.badge_heart,
      badge_night: EXTRA_ASSET_PATHS.badge_night,
      badge_calendar: EXTRA_ASSET_PATHS.badge_calendar,
      badge_crown: EXTRA_ASSET_PATHS.badge_crown,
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

  onUnload() {
    this.alive = false;
  }

  onTouchMove(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.lastY) return;
    const dy = this.lastY - touch.clientY;
    this.lastY = touch.clientY;
    this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + dy));
    this.app.render();
  }

  onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (touch) this.lastY = touch.clientY;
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
      this.app.navigateTo('book', { replace: true });
    }
  }

  maxScroll() {
    const rowH = 62;
    const top = 86;
    const visible = this.layout.h - top - 16;
    return Math.max(0, this.items.length * rowH - visible);
  }

  drawBadge(ctx, item, x, y, size) {
    const image = this.images[ACHIEVEMENT_BADGE[item.id]];
    ctx.save();
    if (!item.unlocked) ctx.globalAlpha = 0.38;
    if (image) {
      ctx.drawImage(image, x, y, size, size);
    } else {
      this.drawText(ctx, item.unlocked ? '★' : '☆', x + size / 2, y + size / 2, {
        size: 18,
        bold: true,
        color: item.unlocked ? '#FF9147' : '#B7A79F',
      });
    }
    ctx.restore();
  }

  render(ctx) {
    const { w, h } = this.layout;
    this.drawBackground(ctx, w, h);
    this.drawButton(ctx, { ...this.backBtn, text: '返回', variant: 'secondary', fontSize: 14 });
    this.drawText(ctx, '成就墙', w / 2, 38, { size: 22, bold: true });
    const unlocked = this.items.filter((item) => item.unlocked).length;
    this.drawText(ctx, `${unlocked} / ${this.items.length}`, w / 2, 64, { size: 14, color: '#8B6A5E' });

    if (!this.ready) {
      this.drawText(ctx, '正在擦亮徽章...', w / 2, h / 2, { size: 15, bold: true });
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 80, w, h - 80);
    ctx.clip();
    this.items.forEach((item, index) => {
      const y = 86 + index * 62 - this.scroll;
      if (y > h || y + 56 < 80) return;
      this.drawPanel(ctx, { x: 18, y, w: w - 36, h: 56, radius: 14 });
      this.drawBadge(ctx, item, 28, y + 6, 44);
      this.drawText(ctx, item.title, 82, y + 20, {
        size: 15,
        bold: true,
        align: 'left',
        color: item.unlocked ? '#603D32' : '#8B6A5E',
      });
      this.drawText(ctx, item.desc, 82, y + 38, {
        size: 12,
        align: 'left',
        color: '#8B6A5E',
      });
    });
    ctx.restore();
  }
}

module.exports = AchievementsPage;
