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

  choose(theme) {
    if (this.decor.owned.indexOf(theme.id) >= 0) {
      useTheme(theme.id);
      this.refresh();
      this.notice = `已换成${theme.name}`;
      playSfx('dress_up');
      return;
    }
    if (!spendCoins(theme.price)) {
      this.notice = '金币不够';
      return;
    }
    unlockTheme(theme.id);
    this.refresh();
    this.notice = `已解锁${theme.name}`;
    playSfx('dress_up');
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
    (this.themeBtns || []).forEach((btn) => {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) this.choose(btn.theme);
    });
    (this.slotBtns || []).forEach((btn) => {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        cycleSlot(btn.slot);
        this.refresh();
        this.notice = `${SLOT_NAME[btn.slot]}已换成${STYLE_NAME[this.decor.slots[btn.slot]]}`;
        playSfx('dress_up');
      }
    });
    this.app.render();
  }

  render(ctx) {
    const { w, h } = this.layout;
    ctx.fillStyle = '#F6E7D4';
    ctx.fillRect(0, 0, w, h);
    this.backBtn = { x: 16, y: 18, w: 64, h: 32 };
    this.drawText(ctx, '返回', 48, 34, { size: 14, bold: true });
    this.drawText(ctx, '办公室装修', w / 2, 36, { size: 22, bold: true });
    this.drawText(ctx, `金币 ${this.coins}`, w / 2, 64, { size: 14, color: '#8B6A5E' });

    if (this.ready && this.images.office) {
      const previewH = Math.min(220, h * 0.30);
      const scale = previewH / HOME_DESIGN.height;
      const previewW = HOME_DESIGN.width * scale;
      const px = (w - previewW) / 2;
      const py = 82;
      ctx.drawImage(this.images.office, px, py, previewW, previewH);
      drawFurniture(ctx, this.images, this.decor.slots, px, py, scale);
    }

    this.themeBtns = [];
    THEMES.forEach((theme, index) => {
      const y = 312 + index * 52;
      const owned = this.decor.owned.indexOf(theme.id) >= 0;
      const current = this.decor.current === theme.id;
      ctx.fillStyle = current ? '#FFE2C4' : '#FFF8EE';
      ctx.beginPath();
      ctx.roundRect(18, y, w - 36, 46, 12);
      ctx.fill();
      this.drawText(ctx, theme.name, 34, y + 18, { size: 14, bold: true, align: 'left' });
      this.drawText(ctx, owned ? (current ? '整套使用中' : '点击整套切换') : `${theme.price} 金币解锁`, 34, y + 34, {
        size: 11,
        color: '#8B6A5E',
        align: 'left',
      });
      this.themeBtns.push({ x: 18, y, w: w - 36, h: 46, theme });
    });

    this.slotBtns = [];
    const slotTop = 478;
    SLOTS.forEach((slot, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const btn = {
        x: 18 + col * ((w - 42) / 2 + 6),
        y: slotTop + row * 44,
        w: (w - 42) / 2,
        h: 38,
        slot,
      };
      ctx.fillStyle = '#FFF8EE';
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      this.drawText(ctx, `${SLOT_NAME[slot]} · ${STYLE_NAME[this.decor.slots[slot]]}`, btn.x + btn.w / 2, btn.y + 20, {
        size: 12,
        bold: true,
      });
      this.slotBtns.push(btn);
    });
    if (this.notice) this.drawText(ctx, this.notice, w / 2, h - 28, { size: 13, color: '#C45A2A' });
  }
}

module.exports = DecorPage;
