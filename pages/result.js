const duel = require('../core/duel');
const BasePage = require('./base');
const { chapterOf } = require('../data/chapters');
const LEVELS = require('../data/levels');
const { loadImages, resolveSrc } = require('../core/assets');
const { tryTurn } = require('../core/turn-review');
const { GameEngine } = require('../core/game-engine');
const { MATCH_ASSET_PATHS, CAT_SPRITE_KEY } = require('../data/match-assets');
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
    this.turns = this.query.turns || [];
    this.turnIndex = this.turns.length - 1;
    this.review = this.turns[this.turnIndex];
    const reviewAssets = {};
    if (this.review) {
      this.portals = new GameEngine(this.review.level, { simulate: true }).portals;
      ['box', 'steel_box', 'exit', 'desk', 'coffee_tool', 'fish_tool'].forEach(key => {
        reviewAssets[key] = MATCH_ASSET_PATHS[key];
      });
      this.review.before.cats.forEach(cat => {
        const key = 'portrait_' + CAT_SPRITE_KEY[cat.type];
        reviewAssets[key] = KIT_ASSET_PATHS[key];
      });
    }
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
      ...reviewAssets,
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
    const safe = this.app.systemInfo.safeArea || {};
    const top = (safe.top || 0) + 40;
    const bottom = (safe.bottom || h) - 12;
    const footer = this.review ? (this.mode === 'challenge' || this.query.target ? 164 : 116) : 128;
    const popupW = Math.min(w * 0.82, (bottom - top - footer) * image.width / image.height);
    const popupH = popupW * (image.height / image.width);
    this.popup = {
      x: (w - popupW) / 2,
      y: top + (bottom - top - footer - popupH) / 2,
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

    if (this.review) {
      this.reviewBtn = { x: w * 0.12, y: this.popup.y + this.popup.h + 10, w: w * 0.76, h: 44 };
      this.layoutReview();
    }
    this.homeBtn = {
      x: w * 0.12,
      y: this.popup.y + this.popup.h + (this.review ? 66 : 14),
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
    if (this.mode === 'campaign' || this.status !== 'won') {
      return this.mode === 'daily' ? '今日挑战 · 一起来围猫' : `第 ${this.levelId} 关 · 同关比拼`;
    }
    const sec = Math.max(0, this.elapsed || 0);
    if (this.mode === 'daily') return `今日挑战 · ${this.moves} 步 · ${sec} 秒`;
    const shown = this.levelId > 50 ? `${chapterOf(this.levelId).name} ${this.levelId}` : `第 ${this.levelId} 关`;
    return `${shown} · ${this.moves} 步 · ${sec} 秒`;
  }

  sharePayload(imageUrl) {
    const route = { mode: this.mode, levelId: this.levelId, seed: this.seed };
    const moves = this.status === 'won' && ['daily', 'challenge'].includes(this.mode) ? this.moves : 0;
    return { ...duel.share(route, moves), imageUrl: imageUrl || resolveSrc(KIT_ASSET_PATHS.share) };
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
    if (this.trial) return this.reviewTap(x, y);
    if (this.inRect(x, y, this.reviewBtn)) return this.testPlacement();
    if (this.inRect(x, y, this.actionBtn)) {
      playSfx('click');
      if (this.mode === 'daily') {
        if (this.seed !== todayKey()) {
          this.app.navigateTo('daily', { replace: true });
          return;
        }
        this.app.navigateTo('game', { query: { mode: 'daily', seed: this.seed, target: this.query.target }, replace: true });
        return;
      }
      if (this.mode === 'challenge' || this.mode === 'trial') {
        this.app.navigateTo('game', { query: { levelId: this.levelId, mode: this.mode, target: this.query.target }, replace: true });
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
    if (this.inRect(x, y, this.shareBtn) && this.mode === 'trial') {
      this.app.navigateTo('levels', { query: { chapter: 3, trialId: this.levelId }, replace: true });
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

  layoutReview() {
    const { w, h } = this.layout;
    const safe = this.app.systemInfo.safeArea || {};
    const top = (safe.top || 0) + 44;
    const available = (safe.bottom || h) - top - 12;
    const { rows, cols } = this.review.level;
    const cell = Math.floor(Math.min((w - 48) / cols, (available - 218) / rows, 72));
    const y = top + (available - rows * cell - 218) / 2;
    this.board = { x: (w - cell * cols) / 2, y: y + 78, w: cell * cols, h: cell * rows, cell };
    this.stepButtons = [-1, 1].map(delta => ({
      x: delta === -1 ? 10 : w - 80, y: this.board.y - 80, w: 70, h: 44, delta,
    }));
    const controlsY = this.board.y + this.board.h + 92;
    this.resetBtn = { x: 18, y: controlsY, w: (w - 46) / 2, h: 44 };
    this.closeBtn = { ...this.resetBtn, x: w / 2 + 5 };
  }

  testPlacement(place) {
    const trial = tryTurn(this.review, place);
    this.invalid = trial.ok ? '' : trial.reason;
    if (trial.ok) this.trial = trial;
    this.app.render();
  }

  reviewTap(x, y) {
    const step = this.stepButtons.find(btn => this.inRect(x, y, btn));
    if (step && this.turns[this.turnIndex + step.delta]) {
      this.turnIndex += step.delta;
      this.review = this.turns[this.turnIndex];
      this.testPlacement();
    } else if (this.inRect(x, y, this.closeBtn)) {
      this.trial = null;
      this.turnIndex = this.turns.length - 1;
      this.review = this.turns[this.turnIndex];
      this.app.render();
    } else if (this.inRect(x, y, this.resetBtn)) {
      this.testPlacement();
    } else if (this.inRect(x, y, this.board)) {
      const b = this.board;
      this.testPlacement([Math.floor((y - b.y) / b.cell), Math.floor((x - b.x) / b.cell)]);
    }
  }

  drawReview(ctx) {
    const { w, h } = this.layout;
    const b = this.board;
    const { level, before, tool } = this.review;
    const { place, route, status, message } = this.trial;
    const tools = { box: '纸箱', steel: '加固箱', fish: '小鱼干', coffee: '咖啡' };
    const icons = { box: 'box', steel: 'steel_box', fish: 'fish_tool', coffee: 'coffee_tool' };
    const c = b.cell;
    const color = status === 'lost' ? '#B63721' : '#076D58';
    this.drawBackground(ctx, w, h);
    this.stepButtons.forEach(btn => {
      const enabled = this.turns[this.turnIndex + btn.delta];
      this.drawText(ctx, btn.delta < 0 ? '‹ 上一步' : '下一步 ›', btn.x + 35, btn.y + 22,
        { size: 14, color: enabled ? '#9F421A' : '#B4A28D', bold: true });
    });
    this.drawText(ctx, `复盘 · 第 ${before.turn + 1} 步`, w / 2, b.y - 58, { size: 19, bold: true });
    this.drawText(ctx, `点空格换个位置放${tools[tool]}，不消耗库存`, w / 2, b.y - 28, { size: 14 });
    this.drawPanel(ctx, { x: b.x - 7, y: b.y - 7, w: b.w + 14, h: b.h + 14,
      radius: 16, fill: '#C5EEDC', border: '#67B194' });
    const center = ([r, col]) => [b.x + (col + 0.5) * c, b.y + (r + 0.5) * c];
    const sprite = (key, pos) => {
      const [x, y] = center(pos);
      ctx.drawImage(this.images[key], x - c * 0.44, y - c * 0.44, c * 0.88, c * 0.88);
    };
    const mark = (label, pos) => {
      const [x, y] = center(pos);
      this.drawText(ctx, label, x, y, { size: c * 0.38, bold: true, color: '#116754' });
    };
    for (let r = 0; r < level.rows; r += 1) {
      for (let col = 0; col < level.cols; col += 1) {
        ctx.fillStyle = '#FFFAED';
        ctx.beginPath();
        ctx.roundRect(b.x + col * c + 1, b.y + r * c + 1, c - 2, c - 2, 6);
        ctx.fill();
      }
    }
    (level.boosts || []).forEach(pos => mark('»', pos));
    if (level.shift) level.shift.cells.forEach(({ row, col }) => {
      if (!before.spentTiles.includes(`${row},${col}`)) mark(level.shift.mark, [row, col]);
    });
    Object.keys(this.portals).forEach(key => mark('梯', key.split(',').map(Number)));
    level.walls.forEach(pos => sprite('desk', pos));
    level.exits.forEach(pos => sprite('exit', pos));
    before.movers.forEach(m => mark('移', [m.row, m.col]));
    if (before.jam) mark('堵', [before.jam.row, before.jam.col]);
    if (before.fish && !before.fish.eaten) sprite('fish_tool', [before.fish.row, before.fish.col]);
    before.playerBlocks.forEach(key => sprite(before.steelBlocks.includes(key) ? 'steel_box' : 'box', key.split(',').map(Number)));
    before.cats.forEach(cat => sprite('portrait_' + CAT_SPRITE_KEY[cat.type], [cat.row, cat.col]));
    sprite(icons[tool], place);
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E98117';
    ctx.strokeRect(b.x + place[1] * c + 2, b.y + place[0] * c + 2, c - 4, c - 4);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    route.forEach(step => {
      const [x, y] = center(step.from);
      const [tx, ty] = center(step.to);
      const angle = Math.atan2(ty - y, tx - x);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      for (const a of [angle - 0.55, angle + 0.55]) ctx.lineTo(tx - 10 * Math.cos(a), ty - 10 * Math.sin(a));
      ctx.fill();
    });
    ctx.restore();
    const foot = b.y + b.h;
    this.drawText(ctx, this.invalid || message, w / 2, foot + 32, { size: 15, bold: true, color: this.invalid ? '#B63721' : color });
    this.drawText(ctx, '橙框为试放位置，箭头为本回合路线', w / 2, foot + 59, { size: 13 });
    this.drawButton(ctx, { ...this.resetBtn, text: '查看原走法', variant: 'secondary', fontSize: 15 });
    this.drawButton(ctx, { ...this.closeBtn, text: '返回结算', fontSize: 15 });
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
    if (this.trial) return this.drawReview(ctx);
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
    if (this.status === 'won') {
      this.drawWinStars(ctx);
      if (this.mode !== 'campaign' || this.levelId >= LEVELS.length) {
        const btn = this.actionBtn;
        this.drawPanel(ctx, { x: btn.x - 2, y: btn.y - 2, w: btn.w + 4, h: btn.h + 4,
          radius: btn.h / 2, fill: '#8DE0A7', border: '#478657' });
        this.drawText(ctx, this.mode === 'campaign' ? '返回选关' : '再挑战一次',
          w / 2, btn.y + btn.h / 2, { size: 20, bold: true, color: '#17432D' });
      }
    }
    if (this.status !== 'won') this.drawFailCaption(ctx);
    if (this.reviewBtn) this.drawButton(ctx, { ...this.reviewBtn, text: '逐步复盘  ›', fontSize: 16 });
    this.drawButton(ctx, { ...this.homeBtn, text: '返回首页', variant: 'secondary', fontSize: 15 });
    this.drawButton(ctx, { ...this.shareBtn, text: this.mode === 'trial' ? '夜班选关' : '发给好友', variant: 'primary', fontSize: 15 });
    const duelResult = this.mode === 'challenge' || this.query.target;
    const stats = [];
    if (this.query.newMedal) stats.push('夜班金章');
    if (this.status === 'won' && this.coins) stats.push(`+${this.coins} 金币`);
    if (this.status === 'won' && this.bestMoves) stats.push(`最佳 ${this.bestMoves} 步`);
    if (this.status === 'won' && this.query.shortfall) stats.push(`三星还差 ${this.query.shortfall} 箱`);
    if (duelResult) {
      this.drawPanel(ctx, { x: 16, y: this.homeBtn.y + 46, w: w - 32, h: this.review ? 44 : 62,
        radius: 19, fill: '#FFF6E5', border: '#EBBA72' });
      const line = this.status === 'won' ? duel.compare(this.moves, this.query.target)
        : (this.query.target ? '好友 ' + this.query.target + ' 步 · 本局未围住' : '本局未围住，再试一次');
      this.drawText(ctx, line, w / 2, this.homeBtn.y + 59, { size: 14, bold: true });
      if (this.mode === 'challenge' && this.bestMoves) {
        this.drawText(ctx, '同关比拼最佳 ' + this.bestMoves + ' 步', w / 2, this.homeBtn.y + 81, { size: 13 });
      }
    } else if (stats.length) this.drawText(ctx, stats.join('  ·  '), w / 2, this.homeBtn.y + 59,
      { size: 14, bold: true });
    if (this.query.target && this.mode === 'daily' && this.status === 'won') {
      const badge = this.badge ? ' · ' + this.badge : '';
      this.drawText(ctx, stats.slice(0, 2).join(' · ') + badge, w / 2, this.homeBtn.y + 79, { size: 12, bold: true });
    }
    const reward = this.query.friendReward;
    if (reward && reward.points) {
      const letters = reward.cards ? ` · 来信 ×${reward.cards} · 金币 +${reward.coins}` : '';
      this.drawText(ctx, `茶水间亲密度 +${reward.points}${letters}`, w / 2, this.homeBtn.y + (this.badge || this.query.target ? 99 : 81),
        { size: 13, color: '#166853', bold: true });
    }
    if (this.badge && !this.query.target) this.drawText(ctx, `成就解锁 · ${this.badge}`, w / 2, this.homeBtn.y + 81,
      { size: 13, bold: true });
  }
}

module.exports = ResultPage;
