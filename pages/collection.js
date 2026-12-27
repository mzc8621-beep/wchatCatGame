const BasePage = require('./base');
const { loadImage } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { playSfx } = require('../core/audio');

function box(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
}

function gradient(ctx, y, h, from, to) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}

class CollectionPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
  }

  async loadArt(pack, paths, keys) {
    this.onResize();
    try {
      await ensurePacks([pack]);
      await Promise.all(keys.map(async key => {
        try { this.images[key] = await loadImage(paths[key]); } catch (_) { /* Keep text and other art. */ }
      }));
    } catch (_) { /* Collection remains accessible without the art pack. */ }
    if (this.alive) {
      this.ready = true;
      this.app.render();
    }
  }

  onUnload() { this.alive = false; }

  onResize() {
    const { windowWidth: w, windowHeight: h, safeArea, statusBarHeight } = this.app.systemInfo;
    let menu;
    try { menu = wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const safe = safeArea || {};
    const top = Math.max(safe.top || statusBarHeight || 0, menu ? menu.top - 6 : 0);
    const nav = Math.max(top + 48, menu ? menu.bottom + 4 : 0);
    const width = Math.min(w - 24, 450);
    const space = Math.min(900, Math.min(h, safe.bottom || h) - nav - 10);
    this.layout = { w, h, width, left: (w - width) / 2, top, nav, space, small: space < 590 };
    this.onTouchCancel();
  }

  hit(event) {
    const t = (event.changedTouches || event.touches || [])[0];
    return t && this.findTouchTarget(t.clientX, t.clientY);
  }

  onTouchStart(event) { this.down = this.hit(event); }
  onTouchCancel() { this.down = null; }
  onTouchMove(event) {
    if (this.hit(event) !== this.down) this.onTouchCancel();
  }

  onTouchEnd(event) {
    const target = this.down;
    this.onTouchCancel();
    if (target && target === this.hit(event)) {
      target.onTap();
      if (this.alive) this.app.render();
    }
  }

  go(route, cat) {
    playSfx('click');
    const query = { cat };
    if (route === 'book' && this.query.album) query.album = this.query.album;
    this.app.navigateTo(route, { replace: true, query });
  }

  text(ctx, value, x, y, size, color, align = 'center', bold = true) {
    this.drawText(ctx, String(value), x, y, { size, color, align, bold });
  }

  header(ctx, title, back, from, to) {
    this.clearTouchables();
    const { w, h, left, top } = this.layout;
    ctx.fillStyle = gradient(ctx, 0, h, from, to);
    ctx.fillRect(0, 0, w, h);
    box(ctx, left, top + 5, 64, 34, 17, 'rgba(255,255,255,.16)');
    this.text(ctx, '‹ 返回', left + 32, top + 21, 15, '#FFFFFF');
    this.addTouchable({ x: left, y: top, w: 66, h: 44, onTap: back });
    this.text(ctx, title, left + 76, top + 21, w < 350 ? 18 : 21, '#FFFFFF', 'left');
  }
}

module.exports = { CollectionPage, box, gradient };
