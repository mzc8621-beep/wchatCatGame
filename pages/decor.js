const { PEOPLE } = require('../data/cafe');
const BasePage = require('./base');
const { readCoins, spendCoins } = require('../core/wallet');
const { THEMES, SLOTS, readDecor, unlockTheme, useTheme, cycleSlot, drawFurniture } = require('../core/decor');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { HOME_ASSET_PATHS, HOME_FURNITURE_PATHS, HOME_DESIGN } = require('../data/home-layout');
const { playSfx } = require('../core/audio');

const SLOT_NAME = {
  wall: '挂画',
  floor: '地毯',
  desk: '中景桌',
  chair: '椅子',
  bed: '猫窝',
};
const STYLE_NAME = { wood: '原木', night: '夜色', plant: '绿植' };

class DecorPage extends BasePage {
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
    this.refresh();
    ensurePacks(['home', 'audio']).then(() => loadImages({
      office: HOME_ASSET_PATHS.office,
      ...HOME_FURNITURE_PATHS,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.notice = '装修素材加载失败';
      this.app.render();
    });
  }

  refresh() {
    this.coins = readCoins();
    this.decor = readDecor();
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  onUnload() { this.alive = false; }

  choose(theme) {
    this.notice = '';
    this.preview = null;
    if (!this.decor.owned.includes(theme.id)) {
      this.preview = theme;
      return;
    }
    useTheme(theme.id);
    this.refresh();
    playSfx('dress_up');
  }

  purchase() {
    const theme = this.preview;
    if (!theme || readDecor().owned.includes(theme.id)) return;
    if (!spendCoins(theme.price)) {
      this.notice = '金币不足，通关或调饮可获得金币';
      return;
    }
    unlockTheme(theme.id);
    this.preview = null;
    this.refresh();
    this.notice = '已解锁' + theme.name;
    playSfx('dress_up');
  }

  render(ctx) {
    this.clearTouchables();
    const { w, h } = this.layout;
    const safe = this.app.systemInfo.safeArea || {};
    const top = (safe.top || 0) + 4;
    const k = Math.min(1.3, ((safe.bottom || h) - top - 8) / 600);
    const width = Math.min(w - 28, 420);
    const left = (w - width) / 2;
    const mid = w / 2;
    const guest = PEOPLE.find(p => p.id === this.query.guest);
    const toCafe = () => this.app.navigateTo('cafe', { query: { cat: this.query.guest }, replace: true });
    const y = v => top + v * k;
    const text = (label, x, v, size = 14, color = '#613C28') =>
      this.drawText(ctx, label, x, y(v), { bold: true, size, color });
    const tile = (x, v, bw, bh, fill, onTap) => {
      ctx.beginPath();
      ctx.roundRect(x, y(v), bw, bh * k, 14);
      ctx.fillStyle = fill;
      ctx.fill();
      if (onTap) this.addTouchable({ x, y: y(v), w: bw, h: bh * k, onTap });
    };
    ctx.fillStyle = '#FFF6E8';
    ctx.fillRect(0, 0, w, h);
    tile(left, 0, 62, 42, '#FFF6E8', () => {
      if (this.preview) { this.preview = null; this.notice = ''; }
      else if (guest) toCafe();
      else this.app.navigateTo('home', { replace: true });
    });
    text(this.preview ? '‹ 取消' : '‹ 返回', left + 29, 21);
    text('工位装扮', mid, 21, 19);
    const slots = { ...this.decor.slots };
    if (this.preview) SLOTS.forEach(slot => { slots[slot] = this.preview.id; });
    ctx.save();
    tile(left, 51, width, 218, '#F2E3CB');
    ctx.clip();
    if (this.images.office) {
      const scale = Math.min(width / HOME_DESIGN.width, 218 * k / 810);
      const px = mid - HOME_DESIGN.width * scale / 2;
      const py = y(160) - 840 * scale;
      ctx.drawImage(this.images.office, px, py, HOME_DESIGN.width * scale, HOME_DESIGN.height * scale);
      drawFurniture(ctx, this.images, slots, px, py, scale);
    }
    ctx.restore();
    tile(left + 7, 58, 98, 29, '#FFFDF5');
    text('金币 ' + this.coins, left + 56, 73, 13);
    const pref = guest && guest.name + '喜欢' + STYLE_NAME[guest.style] + SLOT_NAME[guest.slot];
    text(this.notice || pref || '选择套装预览，点击单件混搭', mid, 289, 14, '#166853');
    const tw = (width - 12) / 3;
    THEMES.forEach((theme, i) => {
      const owned = this.decor.owned.includes(theme.id);
      const active = SLOTS.every(slot => slots[slot] === theme.id);
      const x = left + i * (tw + 6);
      tile(x, 310, tw, 62, active ? '#AEE5CF' : '#FFEBCE', () => this.choose(theme));
      text(theme.name, x + tw / 2, 330);
      text(owned ? (active ? '使用中' : '整套换上') : (active ? '预览中' : theme.price + ' 金币'), x + tw / 2, 354, 12);
    });
    const half = (width - 8) / 2;
    if (this.preview) {
      text('正在预览 · ' + this.preview.name, mid, 425, 19);
      text('购买后会换上整套，也可单独搭配', mid, 465, 13);
      tile(left, 530, half, 54, '#FFE5C1', () => { this.preview = null; this.notice = ''; });
      text('取消预览', left + half / 2, 557);
      tile(mid + 4, 530, half, 54, '#FFAC55', () => this.purchase());
      text('购买 · ' + this.preview.price + ' 金币', mid + 4 + half / 2, 557);
      return;
    }
    SLOTS.forEach((slot, i) => {
      const x = left + (i % 2) * (half + 8);
      const v = 386 + Math.floor(i / 2) * 52;
      tile(x, v, half, 45, guest && guest.slot === slot ? '#C2ECDA' : '#FFEACF', () => {
        cycleSlot(slot);
        this.refresh();
        this.notice = this.decor.owned.length === 1 ? '解锁新套装后可混搭' : '';
        playSfx('dress_up');
      });
      text(SLOT_NAME[slot] + ' · ' + STYLE_NAME[slots[slot]] + '  ›', x + half / 2, v + 22, 13);
    });
    text('点击单件切换风格', mid + 4 + half / 2, 512, 12, '#865A40');
    tile(left, 547, width, 49, '#FFAC55', toCafe);
    text(guest && guest.style === slots[guest.slot] ? '布置好了，去邀请' + guest.name : '去茶水间', mid, 571, 16);
  }
}

module.exports = DecorPage;
