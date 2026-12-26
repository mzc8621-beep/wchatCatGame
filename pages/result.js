const BasePage = require('./base');
const LEVELS = require('../data/levels');
const { loadImages, resolveSrc } = require('../core/assets');
const { MATCH_ASSET_PATHS } = require('../data/match-assets');
const { KIT_ASSET_PATHS, WIN_STAR_LAYOUT } = require('../data/kit-assets');
const { playBgm, playSfx, duckBgm } = require('../core/audio');
const { ensurePacks } = require('../core/packs');
const { todayKey } = require('../data/daily');
const { readSettings } = require('../core/settings');
const { EXTRA_ASSET_PATHS } = require('../data/extra-assets');

class ResultPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.needsAnimation = true;
    this.images = {};
    this.starStart = 0;
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.levelId = parseInt(this.query.levelId || '1', 10);
    this.status = this.query.status || 'lost';
    this.moves = parseInt(this.query.moves || '0', 10);
    this.stars = Math.max(0, Math.min(3, parseInt(this.query.stars || '0', 10)));
    this.mode = this.query.mode || 'campaign';
    this.seed = this.query.seed || (this.mode === 'daily' ? todayKey() : '');
    this.escaped = parseInt(this.query.escaped || '0', 10);
    this.trapped = parseInt(this.query.trapped || '0', 10);
    this.failReview = this.query.failReview || '';
    this.coins = parseInt(this.query.coins || '0', 10);
    this.elapsed = parseInt(this.query.elapsed || '0', 10);
    this.bestMoves = parseInt(this.query.bestMoves || '0', 10);
    this.badge = this.query.badge || '';
    this.reducedMotion = !!readSettings().reducedMotion;
    playBgm('home');
    duckBgm(true);
    playSfx(this.status === 'won' ? 'win' : 'lose');
    ensurePacks(['kit', 'match', 'extra']).then(() => loadImages({
      win: MATCH_ASSET_PATHS.win,
      lose: MATCH_ASSET_PATHS.lose,
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
      escape_card: EXTRA_ASSET_PATHS.escape_card,
      pretend_card: EXTRA_ASSET_PATHS.pretend_card,
      share: KIT_ASSET_PATHS.share,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.starStart = Date.now();
      this.layoutPopup();
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.loadError = '结算素材加载失败';
      this.app.render();
    });
  }

  onUnload() {
    this.alive = false;
    duckBgm(false);
    this.starStart = 0;
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
    if (this.ready) this.layoutPopup();
  }

  layoutPopup() {
    const { w, h } = this.layout;
    const image = this.status === 'won' ? this.images.win : this.images.lose;
    const popupW = w * 0.8;
    const popupH = popupW * (image.height / image.width);
    this.popup = {
      x: (w - popupW) / 2,
      y: Math.max(36, (h - popupH) / 2),
      w: popupW,
      h: popupH,
    };

    const hot = this.status === 'won'
      ? WIN_STAR_LAYOUT.hotzone
      : { x: 0.14, y: 0.79, w: 0.72, h: 0.16 };
    this.actionBtn = {
      x: this.popup.x + this.popup.w * hot.x,
      y: this.popup.y + this.popup.h * hot.y,
      w: this.popup.w * hot.w,
      h: this.popup.h * hot.h,
    };

    this.homeBtn = {
      x: w * 0.12,
      y: Math.min(h - 56, this.popup.y + this.popup.h + 16),
      w: w * 0.34,
      h: 40,
    };
    this.shareBtn = {
      x: w * 0.54,
      y: this.homeBtn.y,
      w: w * 0.34,
      h: 40,
    };
  }

  scoreLine() {
    const sec = Math.max(0, this.elapsed || 0);
    if (this.mode === 'daily') return `今日挑战 · ${this.moves} 步 · ${sec} 秒`;
    const shown = this.levelId > 50 ? `大厂 ${this.levelId - 50}` : `第 ${this.levelId} 关`;
    return `${shown} · ${this.moves} 步 · ${sec} 秒`;
  }

  sharePayload(imageUrl) {
    const fallback = resolveSrc(KIT_ASSET_PATHS.share);
    if (this.mode === 'daily') {
      return {
        title: `今日挑战我用了 ${this.moves} 步，你行吗？`,
        query: `seed=${this.seed || todayKey()}`,
        imageUrl: imageUrl || fallback,
      };
    }
    return {
      title: this.status === 'won'
        ? `我用 ${this.moves} 步抓住了这群猫，你行吗？`
        : (this.escaped ? `这只猫已经从我手里逃走了 ${this.escaped} 次，你来试试？` : '纸箱用完了，你来试试？'),
      query: `levelId=${this.levelId}`,
      imageUrl: imageUrl || fallback,
    };
  }

  composeShare(done) {
    const card = this.images.share || (this.status === 'won' ? this.images.pretend_card : this.images.escape_card);
    if (!card || typeof wx === 'undefined' || typeof wx.createCanvas !== 'function') {
      done('');
      return;
    }
    try {
      const canvas = wx.createCanvas();
      canvas.width = 1000;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(card, 0, 0, 1000, 800);
      ctx.fillStyle = '#603D32';
      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.scoreLine(), 500, 742, 860);
      if (typeof canvas.toTempFilePath === 'function') {
        canvas.toTempFilePath({
          destWidth: 1000,
          destHeight: 800,
          success: (res) => done((res && res.tempFilePath) || ''),
          fail: () => done(''),
        });
        return;
      }
    } catch (error) {
      // fall through
    }
    done('');
  }

  shareResult() {
    playSfx('click');
    this.composeShare((imageUrl) => {
      const payload = this.sharePayload(imageUrl);
      if (typeof wx !== 'undefined' && wx.shareAppMessage) {
        wx.shareAppMessage(payload);
        return;
      }
      if (typeof wx !== 'undefined' && wx.showToast) {
        wx.showToast({ title: '请点右上角分享给好友', icon: 'none' });
      }
    });
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.ready) return;
    const x = touch.clientX;
    const y = touch.clientY;
    if (this.inRect(x, y, this.actionBtn)) {
      playSfx('click');
      if (this.mode === 'daily') {
        this.app.navigateTo('game', { query: { mode: 'daily', seed: this.seed }, replace: true });
        return;
      }
      if (this.mode === 'challenge') {
        this.app.navigateTo('game', { query: { levelId: this.levelId, mode: 'challenge' }, replace: true });
        return;
      }
      if (this.status === 'won') {
        if (this.levelId >= LEVELS.length) {
          this.app.navigateTo('levels', { replace: true });
          return;
        }
        const nextId = this.levelId + 1;
        this.app.navigateTo('game', { query: { levelId: nextId, mode: this.mode }, replace: true });
      } else {
        this.app.navigateTo('game', { query: { levelId: this.levelId, mode: this.mode }, replace: true });
      }
      return;
    }
    if (this.inRect(x, y, this.shareBtn)) {
      this.shareResult();
      return;
    }
    if (this.inRect(x, y, this.homeBtn)) {
      this.app.navigateTo('home', { replace: true });
    }
  }

  failHint() {
    if (this.escaped === 1) return '就差这一只！';
    if (this.escaped > 1) return `跑掉了 ${this.escaped} 只`;
    return '纸箱用完了';
  }

  wrapText(ctx, text, maxWidth) {
    const chars = String(text || '').split('');
    const lines = [];
    let line = '';
    chars.forEach((ch) => {
      const next = line + ch;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = ch;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  drawFailCaption(ctx) {
    const popup = this.popup;
    const hint = this.failHint();
    const review = this.failReview || '';
    const maxTextW = popup.w * 0.72;
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    const reviewLines = review ? this.wrapText(ctx, review, maxTextW) : [];
    ctx.font = 'bold 16px sans-serif';
    let boxW = ctx.measureText(hint).width + 36;
    ctx.font = 'bold 13px sans-serif';
    reviewLines.forEach((line) => {
      boxW = Math.max(boxW, ctx.measureText(line).width + 28);
    });
    boxW = Math.min(popup.w * 0.86, Math.max(168, boxW));
    const lineH = 18;
    const boxH = 12 + 22 + (reviewLines.length ? 4 + reviewLines.length * lineH : 0) + 10;
    const boxX = popup.x + (popup.w - boxW) / 2;
    const boxY = this.actionBtn.y - boxH - 8;
    ctx.fillStyle = 'rgba(96, 61, 50, 0.16)';
    ctx.beginPath();
    ctx.roundRect(boxX + 1, boxY + 3, boxW, boxH, 16);
    ctx.fill();
    this.drawPanel(ctx, {
      x: boxX,
      y: boxY,
      w: boxW,
      h: boxH,
      radius: 16,
      fill: '#FFF6E8',
      border: '#F1DFCE',
    });
    this.drawText(ctx, hint, popup.x + popup.w / 2, boxY + 22, {
      size: 16,
      bold: true,
      color: '#C45A2A',
    });
    reviewLines.forEach((line, index) => {
      this.drawText(ctx, line, popup.x + popup.w / 2, boxY + 42 + index * lineH, {
        size: 13,
        bold: true,
        color: '#603D32',
      });
    });
    ctx.restore();
  }

  inRect(x, y, rect) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  starScale(index) {
    if (this.reducedMotion || !this.starStart) return 1;
    const local = Date.now() - this.starStart - index * 120;
    if (local <= 0) return 0.2;
    if (local >= 180) return 1;
    const t = local / 180;
    return 0.2 + 0.9 * t - 0.1 * t * t;
  }

  drawWinStars(ctx) {
    const p = this.popup;
    const size = p.w * WIN_STAR_LAYOUT.size;
    WIN_STAR_LAYOUT.centers.forEach((center, index) => {
      const icon = index < this.stars ? this.images.star : this.images.empty;
      if (!icon) return;
      const scale = this.starScale(index);
      const dw = size * scale;
      ctx.drawImage(
        icon,
        p.x + p.w * center.x - dw / 2,
        p.y + p.h * center.y - dw / 2,
        dw,
        dw
      );
    });
  }

  render(ctx) {
    const { w, h } = this.layout;
    this.drawBackground(ctx, w, h);
    ctx.fillStyle = 'rgba(96, 61, 50, 0.38)';
    ctx.fillRect(0, 0, w, h);

    if (this.loadError) {
      this.drawText(ctx, this.loadError, w / 2, h / 2, { size: 18, bold: true, color: '#FFFFFF' });
      return;
    }
    if (!this.ready) {
      this.drawText(ctx, '正在结算...', w / 2, h / 2, { size: 18, bold: true, color: '#FFFFFF' });
      return;
    }

    const image = this.status === 'won' ? this.images.win : this.images.lose;
    ctx.drawImage(image, this.popup.x, this.popup.y, this.popup.w, this.popup.h);
    if (this.status === 'won') this.drawWinStars(ctx);
    if (this.status !== 'won') this.drawFailCaption(ctx);
    this.drawButton(ctx, { ...this.homeBtn, text: '返回首页', variant: 'secondary', fontSize: 15 });
    this.drawButton(ctx, { ...this.shareBtn, text: '发给好友', variant: 'primary', fontSize: 15 });
    if (this.status === 'won' && this.coins) {
      this.drawText(ctx, `+${this.coins} 金币`, w / 2, Math.min(h - 28, this.homeBtn.y + 54), {
        size: 14,
        bold: true,
        color: '#D85B25',
      });
    }
    if (this.status === 'won' && this.bestMoves) {
      this.drawText(ctx, `本关最少 ${this.bestMoves} 步`, w / 2, Math.min(h - 12, this.homeBtn.y + (this.coins ? 74 : 54)), {
        size: 13,
        color: '#603D32',
      });
    }
    if (this.badge) {
      this.drawText(ctx, `成就解锁：${this.badge}`, w / 2, Math.min(h - 12, this.homeBtn.y + 72), {
        size: 13,
        color: '#603D32',
      });
    }
  }
}

module.exports = ResultPage;
