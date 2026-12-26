const BasePage = require('./base');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS, drawTallCover } = require('../data/extra-assets');
const { HOME_ASSET_PATHS } = require('../data/home-layout');

class LoadingPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.needsAnimation = true;
    this.progress = 0.04;
    this.label = '正在开门...';
    this.failed = false;
    this.images = {};
    this.target = 0.08;
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.retryBtn = { x: w * 0.28, y: h * 0.62, w: w * 0.44, h: 42 };
    this.startLoad();
  }

  onUnload() {
    this.alive = false;
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
    this.retryBtn = {
      x: this.layout.w * 0.28,
      y: this.layout.h * 0.62,
      w: this.layout.w * 0.44,
      h: 42,
    };
  }

  setProgress(value, label) {
    this.target = Math.max(this.target, value);
    this.progress = Math.max(this.progress, Math.min(value, this.target));
    if (label) this.label = label;
    this.app.render();
  }

  startLoad() {
    this.failed = false;
    this.progress = 0.06;
    this.target = 0.18;
    this.label = '正在搬家具...';
    this.app.render();
    ensurePacks(['home']).then(() => {
      if (!this.alive) return null;
      this.setProgress(0.28, '正在擦玻璃...');
      return loadImages({ loading: EXTRA_ASSET_PATHS.loading });
    }).then((images) => {
      if (!this.alive) return null;
      if (images) this.images = { ...this.images, ...images };
      this.setProgress(0.42, '正在叫醒猫咪...');
      return ensurePacks(['cats', 'kit', 'audio', 'extra']);
    }).then(() => {
      if (!this.alive) return null;
      this.setProgress(0.72, '正在摆工位...');
      return loadImages({
        logo: HOME_ASSET_PATHS.logo,
        office: HOME_ASSET_PATHS.office,
      });
    }).then((images) => {
      if (!this.alive) return;
      if (images) this.images = { ...this.images, ...images };
      this.progress = 1;
      this.target = 1;
      this.label = '马上开始';
      this.app.render();
      setTimeout(() => {
        if (!this.alive) return;
        this.app.finishLaunch();
      }, 180);
    }).catch(() => {
      if (!this.alive) return;
      this.failed = true;
      this.label = '加载失败，点下面重试';
      this.app.render();
    });
  }

  update() {
    if (this.failed || this.progress >= 1) return;
    if (this.progress < this.target) {
      this.progress = Math.min(this.target, this.progress + 0.012);
    }
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.failed) return;
    const { x, y } = { x: touch.clientX, y: touch.clientY };
    if (
      x >= this.retryBtn.x && x <= this.retryBtn.x + this.retryBtn.w
      && y >= this.retryBtn.y && y <= this.retryBtn.y + this.retryBtn.h
    ) {
      this.startLoad();
    }
  }

  render(ctx) {
    const { w, h } = this.layout;
    drawTallCover(ctx, this.images.loading, w, h, '#F6E2C8');

    const bar = { x: w * 0.16, y: Math.min(h * 0.88, h - 48), w: w * 0.68, h: 14 };
    ctx.save();
    ctx.fillStyle = 'rgba(255, 246, 232, 0.82)';
    ctx.beginPath();
    ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 8);
    ctx.fill();
    ctx.fillStyle = '#FF9147';
    ctx.beginPath();
    ctx.roundRect(bar.x + 2, bar.y + 2, Math.max(8, (bar.w - 4) * this.progress), bar.h - 4, 6);
    ctx.fill();
    ctx.restore();
    this.drawText(ctx, `${this.label}  ${Math.round(this.progress * 100)}%`, w / 2, bar.y + 26, {
      size: 14,
      color: '#603D32',
      bold: true,
    });
    if (this.failed) {
      this.drawButton(ctx, { ...this.retryBtn, text: '重新加载', fontSize: 16 });
    }
  }
}

module.exports = LoadingPage;
