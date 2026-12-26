const { CollectionPage, box, gradient } = require('./collection');
const { listAchievements, BADGE_COINS, readStats } = require('../core/achievements');
const { readCodex } = require('../core/progress');
const { playSfx } = require('../core/audio');
const { EXTRA_ASSET_PATHS, ACHIEVEMENT_BADGE } = require('../data/extra-assets');

class AchievementsPage extends CollectionPage {
  onLoad() {
    this.items = listAchievements();
    this.earned = this.items.filter(item => item.unlocked);
    this.selected = this.earned.reduce((latest, item) => item.unlockedAt > latest.unlockedAt ? item : latest, this.items[0]);
    const codex = readCodex();
    const count = ['orange', 'black', 'milk', 'snow', 'tiger'].filter(type => codex[type]).length;
    this.progress = {
      streak_10: '当前连胜 ' + (readStats().winStreak || 0) + '/10',
      codex_all: '已收集 ' + count + '/5',
    };
    return this.loadArt('extra', EXTRA_ASSET_PATHS, Object.values(ACHIEVEMENT_BADGE));
  }

  badge(ctx, item, x, y, size, dim) {
    const img = this.images[ACHIEVEMENT_BADGE[item.id]];
    ctx.save();
    if (dim) ctx.globalAlpha = .48;
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    else this.text(ctx, '★', x, y, size * .7, '#FFD670');
    ctx.restore();
  }

  showcase(ctx, height) {
    const { w, left, width, nav, small } = this.layout;
    const item = this.selected;
    const mid = w / 2;
    const size = Math.min(height * .51, 144);
    const cy = nav + size * .55;
    ctx.save();
    box(ctx, left, nav, width, height, 22, gradient(ctx, nav, height, '#6245BC', '#352F79'));
    ctx.clip();
    ctx.translate(mid, cy);
    ctx.fillStyle = 'rgba(209,179,255,.09)';
    for (let i = 0; i < 20; i++) {
      ctx.rotate(Math.PI / 10);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-15, width);
      ctx.lineTo(34, width);
      ctx.fill();
    }
    ctx.restore();
    for (const sign of [-1, 1]) {
      this.text(ctx, '✦', mid + sign * size * .78, cy - size * .16, 22, '#FFE399');
      this.text(ctx, '✦', mid + sign * size * 1.05, cy + size * .21, 13, '#FFEDCC');
    }
    this.badge(ctx, item, mid, cy, size, false);
    const end = nav + height;
    const row = (height - size * 1.05) / 3;
    this.text(ctx, item.title, mid, end - 2.52 * row, small ? 18 : 23, '#FFF3C4');
    this.text(ctx, item.desc, mid, end - 1.53 * row, small ? 13 : 15, '#FFFFFF', 'center', false);
    const date = new Date(item.unlockedAt);
    const stamp = date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日';
    const status = item.unlocked ? stamp + ' 点亮' : '尚未点亮';
    this.text(ctx, status + '   ·   ' + (item.unlocked ? '已获 ' : '奖励 ') + BADGE_COINS + ' 金币',
      mid, end - .62 * row, small ? 12 : 14, '#FFDF88');
  }

  render(ctx) {
    const { left, width, nav, space, small } = this.layout;
    this.header(ctx, '成就墙', () => this.go('book', this.query.cat), '#262358', '#141835');
    const gap = small ? 4 : 10;
    const hero = Math.min(278, space * (small ? .32 : .36));
    const progressH = small ? 42 : 54;
    const barY = nav + hero + progressH / 2;
    this.showcase(ctx, hero);
    this.text(ctx, '已点亮  ' + this.earned.length + ' / ' + this.items.length, left + 3, barY, 15, '#FFDF91', 'left');
    const length = width - 124;
    box(ctx, left + 120, barY - 6, length, 12, 6, '#080F2C');
    if (this.earned.length) box(ctx, left + 122, barY - 4, (length - 4) * this.earned.length / this.items.length, 8, 4, '#FFCB54');

    const rows = Math.ceil(this.items.length / 2);
    const cw = (width - gap) / 2;
    const ch = (space - hero - progressH - (rows - 1) * gap) / rows;
    const icon = Math.min(ch - 9, cw * .36);
    this.items.forEach((item, i) => {
      const x = left + i % 2 * (cw + gap);
      const y = nav + hero + progressH + Math.floor(i / 2) * (ch + gap);
      const active = item === this.selected;
      const on = item.unlocked;
      const fill = on ? gradient(ctx, y, ch, '#FFF6D6', '#FFD797') : '#343962';
      box(ctx, x, y, cw, ch, 15, active ? '#FF9F28' : fill);
      if (active) box(ctx, x + 3, y + 3, cw - 6, ch - 6, 12, on ? '#FFE297' : '#54488A');
      this.badge(ctx, item, x + 6 + icon / 2, y + ch / 2, icon, !on && !active);
      const tx = x + icon + 10;
      this.text(ctx, item.title, tx, y + ch / 2 - 10, Math.min(15, (cw - icon - 16) / 6), on ? '#653414' : '#F6F4FF', 'left');
      const state = on ? '✓ 已点亮' : this.progress[item.id] || '待点亮';
      this.text(ctx, state, tx, y + ch / 2 + 11, small ? 11 : 12, on ? '#8F510F' : '#CECFF2', 'left');
      this.addTouchable({ x, y, w: cw, h: ch, onTap: () => {
        this.selected = item;
        playSfx('click');
      } });
    });
  }
}

module.exports = AchievementsPage;
