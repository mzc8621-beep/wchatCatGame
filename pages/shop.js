const BasePage = require('./base');
const { readCoins, spendCoins } = require('../core/wallet');
const { readInventory, addItem } = require('../core/inventory');
const { playSfx } = require('../core/audio');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');

const GOODS = [
  { id: 'fish', name: '小鱼干', price: 20, desc: '闯关时全部带入，橘猫会改道' },
  { id: 'coffee', name: '咖啡', price: 25, desc: '闯关时全部带入，猫咪停一回合' },
  { id: 'steel', name: '加固纸箱', price: 30, desc: '闯关时全部带入，虎哥撞不碎' },
  { id: 'hint', name: '灵感提示', price: 15, desc: '对局里标出推荐落点' },
];

class ShopPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.notice = '';
    this.images = {};
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.refresh();
    ensurePacks(['kit']).then(() => loadImages({
      fish_tool: KIT_ASSET_PATHS.fish_tool,
      coffee_tool: KIT_ASSET_PATHS.coffee_tool,
      steel_tool: KIT_ASSET_PATHS.steel_tool,
      hint_tool: KIT_ASSET_PATHS.hint_tool,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.app.render();
    }).catch(() => {});
  }

  refresh() {
    this.coins = readCoins();
    this.bag = readInventory();
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  buy(item) {
    if (!spendCoins(item.price)) {
      this.notice = '金币不够';
      return;
    }
    addItem(item.id, 1);
    this.refresh();
    this.notice = `已放入仓库：${item.name}`;
    playSfx('click');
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
    (this.buyBtns || []).forEach((btn) => {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) this.buy(btn.item);
    });
    this.app.render();
  }

  render(ctx) {
    const { w, h } = this.layout;
    ctx.fillStyle = '#F6E7D4';
    ctx.fillRect(0, 0, w, h);
    this.backBtn = { x: 16, y: 18, w: 64, h: 32 };
    this.drawText(ctx, '返回', 48, 34, { size: 14, bold: true });
    this.drawText(ctx, '加班仓库', w / 2, 36, { size: 22, bold: true });
    this.drawText(ctx, `金币 ${this.coins} · 仓库道具会全部带入闯关`, w / 2, 64, { size: 13, color: '#603D32' });
    this.buyBtns = [];
    GOODS.forEach((item, index) => {
      const y = 92 + index * 92;
      ctx.fillStyle = '#FFF8EE';
      ctx.beginPath();
      ctx.roundRect(18, y, w - 36, 80, 16);
      ctx.fill();
      const icon = this.images[`${item.id}_tool`];
      const textX = icon ? 92 : 36;
      if (icon) ctx.drawImage(icon, 28, y + 14, 52, 52);
      this.drawText(ctx, item.name, textX, y + 26, { size: 16, bold: true, align: 'left' });
      this.drawText(ctx, item.desc, textX, y + 50, { size: 12, color: '#8B6A5E', align: 'left' });
      this.drawText(ctx, `仓库 ${this.bag[item.id] || 0}`, w - 118, y + 26, { size: 12, color: '#8B6A5E' });
      const btn = { x: w - 108, y: y + 40, w: 78, h: 28, item };
      this.buyBtns.push(btn);
      ctx.fillStyle = '#FF9147';
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
      ctx.fill();
      this.drawText(ctx, `${item.price} 金币`, btn.x + btn.w / 2, btn.y + 15, { size: 12, bold: true, color: '#603D32' });
    });
    if (this.notice) this.drawText(ctx, this.notice, w / 2, h - 36, { size: 13, color: '#C45A2A' });
  }
}

module.exports = ShopPage;
