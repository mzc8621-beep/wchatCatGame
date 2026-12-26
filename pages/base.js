const THEME = require('../core/theme');

class BasePage {
  constructor(app, query = {}) {
    this.app = app;
    this.query = query;
    this.touchables = [];
    this.theme = THEME;
  }

  onLoad() {}

  onTouchStart(event) {}

  onTouchMove(event) {}

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const x = touch.clientX;
    const y = touch.clientY;
    const target = this.findTouchTarget(x, y);
    if (target && target.onTap) {
      target.onTap();
      this.app.render();
    }
  }

  findTouchTarget(x, y) {
    for (let i = this.touchables.length - 1; i >= 0; i -= 1) {
      const item = this.touchables[i];
      if (
        x >= item.x &&
        x <= item.x + item.w &&
        y >= item.y &&
        y <= item.y + item.h
      ) {
        return item;
      }
    }
    return null;
  }

  addTouchable({ name, x, y, w, h, onTap }) {
    this.touchables.push({ name, x, y, w, h, onTap });
  }

  clearTouchables() {
    this.touchables = [];
  }

  render(ctx) {}

  drawBackground(ctx, w, h) {
    const { cream } = this.theme.colors;
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, w, h);
    this.drawDecorativeDots(ctx, w, h);
  }

  drawDecorativeDots(ctx, w, h) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = this.theme.colors.primary;
    const size = Math.max(8, Math.floor(w * 0.015));
    for (let y = 40; y < h; y += 120) {
      for (let x = 24; x < w; x += 120) {
        ctx.beginPath();
        ctx.arc(x + ((y / 120) % 2) * 20, y, size * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawPanel(ctx, { x, y, w, h, radius = 24, fill = this.theme.colors.panel, border = this.theme.colors.panelBorder }) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawText(ctx, text, x, y, { size = 16, color = this.theme.colors.text, bold = false, align = 'center', baseline = 'middle' } = {}) {
    ctx.save();
    ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  drawButton(ctx, {
    x,
    y,
    w,
    h,
    text,
    variant = 'primary',
    fg = '#FFFFFF',
    radius = 20,
    fontSize = 18,
    disabled = false,
  }) {
    const colors = this.theme.colors;
    const paletteMap = {
      primary: [colors.primaryLight, colors.primary, colors.primaryDark],
      success: [colors.successLight, colors.success, colors.successDark],
      secondary: [colors.secondaryLight, colors.secondary, colors.secondaryDark],
      warning: [colors.warningLight, colors.warning, colors.warningDark],
      danger: [colors.dangerLight, colors.danger, colors.dangerDark],
      purple: [colors.purpleLight, colors.purple, colors.purpleDark],
    };

    const palette = disabled
      ? ['#E4E5EA', '#BDC1CB', '#9298A5']
      : (paletteMap[variant] || paletteMap.primary);

    const [light, main, dark] = palette;
    const depth = Math.max(4, Math.floor(h * 0.12));

    ctx.save();

    ctx.fillStyle = 'rgba(96, 61, 50, 0.12)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + depth + 3, w, h - depth, radius);
    ctx.fill();

    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.roundRect(x, y + depth, w, h - depth, radius);
    ctx.fill();

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, light);
    grad.addColorStop(0.18, main);
    grad.addColorStop(1, main);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h - depth * 0.4, radius);
    ctx.fill();

    ctx.fillStyle = fg;
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + (h - depth) / 2 + 1);

    ctx.restore();
  }
}

module.exports = BasePage;
