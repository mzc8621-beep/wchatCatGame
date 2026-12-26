const BasePage = require('./base');
const { readCoins, spendCoins } = require('../core/wallet');
const { readInventory, addItem } = require('../core/inventory');
const { playSfx } = require('../core/audio');
const { loadImage } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');

const GOODS = [
  { id: 'fish', name: '小鱼干', price: 20, desc: '引诱橘猫改道', tint: '#FFD398', ink: '#964518' },
  { id: 'coffee', name: '咖啡', price: 25, desc: '本步猫不动，消耗一步', tint: '#FFBECA', ink: '#923955' },
  { id: 'steel', name: '加固纸箱', price: 30, desc: '虎哥也撞不碎', tint: '#9CE6E0', ink: '#11635E' },
  { id: 'hint', name: '灵感提示', price: 15, desc: '点提示查看推荐落点', tint: '#CCC1FF', ink: '#584195' },
];

function box(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, h / 2));
  ctx.fill();
}

function wash(ctx, y, h, from, to) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}

function coin(ctx, x, y) {
  function dot(dx, dy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  dot(0, 1, 11, '#BC5C0F');
  dot(0, 0, 10, '#FFF599');
  dot(0, 0, 8.3, '#FFC01B');
  dot(0, 2.5, 3.6, '#CB660F');
  for (let i = -1; i <= 1; i++) dot(i * 4, Math.abs(i) * 2 - 4.5, 1.7, '#CB660F');
}

class ShopPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    this.pressed = -1;
  }

  onLoad() {
    this.refresh();
    this.onResize();
    ensurePacks(['kit']).then(() => Promise.all(['goods', 'shopkeeper'].map(async key => {
      try { this.images[key] = await loadImage(KIT_ASSET_PATHS[key]); } catch (_) { /* Text remains usable offline. */ }
    }))).catch(() => {}).then(() => {
      if (!this.alive) return;
      this.ready = true;
      this.app.render();
    });
  }

  onUnload() {
    this.alive = false;
  }

  refresh() {
    this.coins = readCoins();
    this.bag = readInventory();
  }

  onResize() {
    const { windowWidth: w, windowHeight: h, safeArea = {}, statusBarHeight } = this.app.systemInfo;
    let menu;
    try { menu = wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top = Math.max(safeArea.top || statusBarHeight || 0, menu && menu.top ? menu.top - 6 : 0);
    const nav = Math.max(top + 46, menu && menu.bottom || 0);
    const bottom = Math.min(h, safeArea.bottom || h) - 8;
    const space = bottom - nav;
    const width = Math.min(w, 480);
    const gap = space < 560 ? 10 : 14;
    const hero = Math.min(space * .205, width * .39);
    const footer = Math.min(64, space * .092);
    const cardH = Math.min(314, (space - hero - footer - gap * 2) / 2);
    const cardW = (width - 3 * gap) / 2;
    this.layout = { w, h, top, nav, bottom, width, gap, hero, footer, cardH, cardW };
    this.pressed = -1;
  }

  select(item) {
    this.refresh();
    this.item = item;
    this.qty = 1;
    this.notice = '';
  }

  buy() {
    const item = this.item;
    if (!item) return;
    if (!spendCoins(item.price * this.qty)) {
      this.refresh();
      this.qty = 1;
      return;
    }
    addItem(item.id, this.qty);
    this.refresh();
    this.notice = item.name + ' × ' + this.qty + ' 已入库';
    this.item = null;
    playSfx('click');
  }

  hit(event) {
    const t = (event.changedTouches || event.touches || [])[0];
    return t ? this.touchables.indexOf(this.findTouchTarget(t.clientX, t.clientY)) : -1;
  }

  onTouchStart(event) {
    this.pressed = this.hit(event);
    this.app.render();
  }

  onTouchMove(event) {
    if (this.pressed !== -1 && this.pressed !== this.hit(event)) this.onTouchCancel();
  }

  onTouchCancel() {
    this.pressed = -1;
    this.app.render();
  }

  onTouchEnd(event) {
    const index = this.pressed;
    this.pressed = -1;
    if (index !== -1 && index === this.hit(event)) this.touchables[index].onTap();
    this.app.render();
  }

  label(ctx, text, x, y, size, color, bold = true) {
    this.drawText(ctx, text, x, y, { size, color, bold });
  }

  icon(ctx, item, x, y, size) {
    const img = this.images.goods;
    const index = GOODS.indexOf(item);
    if (!img) {
      this.label(ctx, item.name[0], x, y, size * .52, item.ink);
      return;
    }
    const sw = img.width / 2;
    const sh = img.height / 2;
    ctx.drawImage(img, index % 2 * sw, index < 2 ? 0 : sh, sw, sh, x - size / 2, y - size / 2, size, size);
  }

  gold(ctx, x, y, w, h, amount) {
    box(ctx, x, y + 3, w, h, 22, '#C66418');
    box(ctx, x, y, w, h, 22, wash(ctx, y, h, '#FFE984', '#FFAA24'));
    coin(ctx, x + w / 2 - 18, y + h / 2);
    this.label(ctx, amount, x + w / 2 + 11, y + h / 2, 19, '#703409');
  }

  card(ctx, item, x, y) {
    const { cardW: w, cardH: h } = this.layout;
    if (!this.item) {
      const down = this.pressed === this.touchables.length;
      this.addTouchable({ x, y, w, h, onTap: () => this.select(item) });
      if (down) y += 3;
    }
    const cx = x + w / 2;
    const compact = h < 210;
    const buttonH = compact ? 32 : 41;
    const priceY = y + h - buttonH - (compact ? 10 : 14);
    const titleY = priceY - (compact ? 36 : 46);
    const size = Math.min(w * .76, titleY - y - 37);
    box(ctx, x, y + 4, w, h, 21, '#112F3B');
    box(ctx, x, y, w, h, 21, '#FFFDF8');
    box(ctx, x + 3, y + 3, w - 6, h - 6, 18, wash(ctx, y, h * .68, item.tint, '#FFFDF8'));
    const count = this.bag[item.id];
    const badge = 39 + String(count).length * 7;
    box(ctx, x + 8, y + 6, badge, 18, 11, '#FFFFFFCC');
    this.label(ctx, '库存 ' + count, x + 8 + badge / 2, y + 15, 11, item.ink);
    const cy = titleY - 12 - size / 2;
    box(ctx, cx - size * .34, cy + size * .38, size * .68, 7, 4, '#522A311A');
    this.icon(ctx, item, cx, cy, size);
    this.label(ctx, item.name, cx, titleY, compact ? 16 : 19, '#213748');
    this.label(ctx, item.desc, cx, priceY - (compact ? 15 : 20), compact ? 12 : 13, '#4B5F6C', false);
    this.gold(ctx, x + 13, priceY, w - 26, buttonH, item.price);
  }

  button(ctx, x, y, w, text, action, primary = false) {
    const down = action && this.pressed === this.touchables.length;
    if (action) this.addTouchable({ x, y, w, h: 46, onTap: action });
    if (down) y += 2;
    const fill = primary ? wash(ctx, y, 42, '#FFE583', '#FFAD23') : '#DCEFEF';
    box(ctx, x, y + 3, w, 42, 17, primary ? '#C66418' : '#ACCECC');
    box(ctx, x, y, w, 42, 17, fill);
    this.label(ctx, text, x + w / 2, y + 21, text.length === 1 ? 24 : 15, !action ? '#91ADAB' : primary ? '#69360D' : '#174655');
  }

  dialog(ctx) {
    const { w, h, nav, bottom } = this.layout;
    const item = this.item;
    const cost = this.qty * item.price;
    const low = cost > this.coins;
    const width = Math.min(w - 32, 342);
    const x = (w - width) / 2;
    const y = (nav + bottom - 356) / 2;
    const mid = w / 2;
    this.clearTouchables();
    ctx.fillStyle = 'rgba(4,18,30,.76)';
    ctx.fillRect(0, 0, w, h);
    box(ctx, x, y, width, 356, 26, '#FFFDF9');
    box(ctx, x + 4, y + 4, width - 8, 165, 22, wash(ctx, y, 165, item.tint, '#FFFDF9'));
    this.icon(ctx, item, mid, y + 61, 100);
    this.label(ctx, item.name, mid, y + 128, 22, '#153C48');
    this.label(ctx, item.desc + '  ·  库存 ' + this.bag[item.id], mid, y + 156, 14, item.ink);
    if (low) {
      this.label(ctx, '还差 ' + (cost - this.coins) + ' 金币', mid, y + 207, 21, '#AD4425');
    } else {
      this.button(ctx, mid - 96, y + 185, 48, '−', this.qty > 1 && (() => this.qty--));
      this.label(ctx, this.qty, mid, y + 206, 23, '#153C48');
      this.button(ctx, mid + 48, y + 185, 48, '+', cost + item.price <= this.coins && (() => this.qty++));
    }
    this.label(ctx, '合计 ' + cost + ' 金币   ·   ' + (low ? '现有 ' + this.coins : '购买后剩 ' + (this.coins - cost)), mid, y + 261, 15, '#375760');
    this.button(ctx, x + 16, y + 291, 88, '取消', () => { this.item = null; });
    this.button(ctx, x + 114, y + 291, width - 130, low ? '闯关赚金币' : '确认购买', () => low ? this.levels() : this.buy(), true);
  }

  levels() {
    this.app.navigateTo('levels', { replace: true });
  }

  render(ctx) {
    this.clearTouchables();
    const { w, h, top, nav, width, gap, hero, footer, cardH, cardW } = this.layout;
    const left = (w - width) / 2;
    ctx.fillStyle = wash(ctx, 0, h, '#103544', '#166768');
    ctx.fillRect(0, 0, w, h);
    this.addTouchable({ x: left + 8, y: top, w: 74, h: 44, onTap: () => this.app.navigateTo('home', { replace: true }) });
    box(ctx, left + 12, top + 5, 66, 34, 17, this.pressed === 0 ? '#50848D' : '#305C68');
    this.label(ctx, '‹ 返回', left + 45, top + 21, 15, '#FFFFFF');
    const wallet = Math.max(92, String(this.coins).length * 11 + 44);
    box(ctx, left + 90, top + 5, wallet, 34, 17, '#082633');
    coin(ctx, left + 109, top + 22);
    this.label(ctx, this.coins, left + 102 + wallet / 2, top + 21, 17, '#FFE688');
    const img = this.images.shopkeeper;
    if (img) {
      const scale = Math.max(width / img.width, hero / img.height);
      const sw = width / scale;
      const sh = hero / scale;
      ctx.drawImage(img, (img.width - sw) * .65, (img.height - sh) / 2, sw, sh, left, nav, width, hero);
    }
    const shade = ctx.createLinearGradient(left, nav, left + width * .56, nav);
    shade.addColorStop(0, 'rgba(0,24,25,.12)');
    shade.addColorStop(.74, 'rgba(0,24,25,.42)');
    shade.addColorStop(1, 'rgba(0,24,25,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(left, nav, width * .56, hero);
    const tx = left + width * .246;
    this.label(ctx, '猫爪补给站', tx, nav + hero * .47, width * .073, '#FFE592');
    this.label(ctx, '带点好东西再出发喵！', tx, nav + hero * .72, width * .033, '#FFFFFF', false);
    GOODS.forEach((item, i) => this.card(ctx, item, left + gap + i % 2 * (cardW + gap),
      nav + hero + gap + Math.floor(i / 2) * (cardH + gap)));
    const fy = nav + hero + 2 * (gap + cardH) + footer / 2 + 3;
    this.label(ctx, this.notice || '主线自动带入，用掉才扣库存', left + (width - 90) / 2, fy, width < 360 ? 12 : 14, this.notice ? '#FFE589' : '#ECFFFC');
    const bx = left + width - 96;
    box(ctx, bx, fy - 17, 84, 34, 17, '#ADFFDA');
    this.label(ctx, '去闯关 ›', bx + 42, fy, 14, '#154943');
    this.addTouchable({ x: bx, y: fy - 22, w: 84, h: 44, onTap: () => this.levels() });
    if (this.item) this.dialog(ctx);
  }
}

module.exports = ShopPage;
