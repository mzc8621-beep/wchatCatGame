const duel = require('../core/duel');
const BasePage = require('./base');
const { chapterOf } = require('../data/chapters');
const LEVELS = require('../data/levels');
const { loadImage, resolveSrc } = require('../core/assets');
const { tryTurn } = require('../core/turn-review');
const { GameEngine } = require('../core/game-engine');
const { MATCH_ASSET_PATHS, CAT_SPRITE_KEY } = require('../data/match-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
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
    this.owner=require('../core/owner').profile();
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
    const won = this.status === 'won';
    const paths = {
      ...reviewAssets,
      scene: won ? 'assets/match/scene/caught.png' : 'assets/match/scene/escaped.png',
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
      share: won ? EXTRA_ASSET_PATHS.pretend_card : EXTRA_ASSET_PATHS.escape_card,
    };
    this.layoutPopup();
    this.ready = true;
    ensurePacks(['kit', 'match', 'extra']).then(() => Promise.all(Object.entries(paths).map(async ([key, path]) => {
      try { this.images[key] = await loadImage(path); } catch (_) { /* Use the text fallback. */ }
    }))).catch(() => {}).then(() => {
      if (!this.alive) return;
      this.starStart = Date.now();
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
    const safe = this.app.systemInfo.safeArea || {};
    let menu;
    try { menu = wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top = Math.max((safe.top || 0) + 42, menu && menu.bottom || 0) + 6;
    const available = (safe.bottom || h) - top - 12;
    const width = Math.min(w - 32, 420, available * 0.63);
    const left = (w - width) / 2;
    const artH = width * 2 / 3;
    const k = Math.min(1.25, (available - artH) / 350);
    const y = top + (available - artH - 350 * k) / 2;
    const base = y + artH;
    this.card = { x: left, y, w: width, artH, base, k };
    const inset = left + 16;
    const inner = width - 32;
    const half = (inner - 10) / 2;
    this.streetBtn=(this.query.streetNote||this.query.wishNote)?{x:inset,y:base+146*k,w:inner,h:32*k}:null;
    this.actionBtn = { x: inset, y: base + 221 * k, w: inner, h: 52 * k };
    if (this.review) {
      this.reviewBtn = { ...this.actionBtn, w: half };
      this.actionBtn.x += half + 10;
      this.actionBtn.w = half;
      this.layoutReview();
    }
    this.homeBtn = { x: inset, y: base + 299 * k, w: half, h: 48 * k };
    this.shareBtn = { ...this.homeBtn, x: w / 2 + 5 };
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
    const card = this.images.share;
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
      ctx.fillText(this.scoreLine(), 500, 570, 860);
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

  onTouchStart(event) {
    if (this.trial) return;
    const t = event.changedTouches[0];
    this.pressed = t && [this.actionBtn, this.streetBtn, this.reviewBtn, this.homeBtn, this.shareBtn]
      .find(b => this.inRect(t.clientX, t.clientY, b));
    this.app.render();
  }

  onTouchCancel() {
    this.pressed = null;
    this.app.render();
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.ready) return;
    const x = touch.clientX;
    const y = touch.clientY;
    if (this.trial) return this.reviewTap(x, y);
    const pressed = this.pressed;
    this.onTouchCancel();
    if (!this.inRect(x, y, pressed)) return;
    if (this.inRect(x,y,this.streetBtn)) return this.app.navigateTo(this.query.streetNote?'street':'wishes',{replace:true});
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
    const tools = { box: '纸箱', steel: '加固箱', fish: '小鱼干', coffee: '咖啡', coffeeBox: '咖啡纸箱', legacyCoffee: '咖啡' };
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
      if (this.images[key]) ctx.drawImage(this.images[key], x - c * 0.44, y - c * 0.44, c * 0.88, c * 0.88);
      else this.drawText(ctx, key.startsWith('portrait') ? '猫' : key === 'exit' ? '出' : '■', x, y);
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
    (level.glass || []).forEach(pos => mark('禁', pos));
    (level.gates || []).forEach(pos => mark('闸', pos));
    if (level.plate && !before.spentTiles.includes(level.plate.join(','))) mark('压', level.plate);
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

  summaryLines() {
    const q = this.query;
    if (q.timedOut) return ['没能在步数内围住全部猫', '放箱和使用道具都会消耗步数'];
    if (this.status !== 'won') {
      const cause = (this.failReview || this.failHint()).split('。');
      if (!this.escaped && cause[1]) cause.shift();
      return [cause[0], q.target ? `好友用了 ${q.target} 步` : this.badge ? '成就 · ' + this.badge : cause[1] || '换个位置试试吧'];
    }
    const rewards = [];
    const r = q.friendReward || {};
    if (q.newMedal) rewards.push('夜班金章');
    if (r.points) rewards.push('亲密度 +' + r.points);
    if (r.cards) rewards.push('来信 ×' + r.cards);
    if (this.badge) rewards.push(q.achievementCount > 1 ? '新成就 ×' + q.achievementCount : '成就 · ' + this.badge);
    const goal = q.target ? duel.compare(this.moves, q.target)
      : q.shortfall ? `再省 ${q.shortfall} 个纸箱就能拿三星` : '三星通关，干得漂亮！';
    const note = this.mode === 'trial' ? '试玩不计入主线成绩'
      : this.mode === 'challenge' ? '同关比拼 · 仅记录最佳步数'
      : '猫咪们决定就地打个盹';
    return [goal, rewards.join('  ·  ') || note];
  }

  render(ctx) {
    if (this.trial) return this.drawReview(ctx);
    const { w, h } = this.layout;
    const { x, y, w: width, artH, base, k } = this.card;
    const mid = w / 2;
    const won = this.status === 'won';
    const ink = '#2A2452';
    const accent = won ? '#14735A' : '#6044B7';
    const text = (str, cx, cy, size, color = ink, max = width - 30) => {
      ctx.save();
      ctx.font = 'bold ' + size + 'px sans-serif';
      const measured = ctx.measureText(str).width;
      ctx.restore();
      this.drawText(ctx, str, cx, cy, { size: Math.min(size, size * max / Math.max(1, measured)), color, bold: true });
    };
    const panel = (left, top, bw, bh, radius, fill) => {
      ctx.beginPath();
      ctx.roundRect(left, top, bw, bh, Math.min(bh / 2, radius));
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, won ? '#392D83' : '#222656');
    sky.addColorStop(1, won ? '#7460CE' : '#4B498D');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 58; i++) {
      const cx = (i * 127 + 13) % w;
      const cy = (i * 239 + 11) % h;
      const r = i % 4 === 0 ? 2 : 1;
      ctx.fillStyle = i % 3 ? '#B9B3FF' : '#FFDC89';
      ctx.fillRect(cx, cy, r, r);
    }
    const title = { daily: '每日挑战', challenge: '好友比拼', trial: '夜班试玩' }[this.mode] || '主线闯关';
    const stage = this.mode === 'daily' ? this.seed.slice(4, 6) + '月' + this.seed.slice(6) + '日' : '第 ' + this.levelId + ' 关';
    text(title + '  ·  ' + stage, mid, y - 24, 15, '#FFFFFF', Math.max(110, w - 206));
    const cardEnd = base + 287 * k;
    panel(x, y + 5, width, cardEnd - y, 26, '#30286B');
    ctx.save();
    panel(x, y, width, cardEnd - y, 26, '#FFFFFF');
    ctx.clip();
    if (this.images.scene) ctx.drawImage(this.images.scene, x, y, width, artH);
    else {
      ctx.fillStyle = '#E8E6FF';
      ctx.fillRect(x, y, width, artH);
      text(won ? '全员原地躺平' : '老板，明天见！', mid, y + artH / 2, 24, accent);
    }
    ctx.restore();
    const badge=this.query.ownerNote;
    panel(x+8,y+8,badge?Math.min(width-16,212):48,46,23,'#164F53');
    const elapsed=this.starStart&&!this.reducedMotion?Math.min(1,(Date.now()-this.starStart)/950):1;
    const pop=Math.sin(Math.PI*elapsed);
    require('../core/owner-art')(ctx,this.owner,x+32,y+11+(won?-5:5)*pop,40,won?'won':'lost',elapsed*2);
    if(badge&&badge.startsWith('升级')&&elapsed<1){
      ctx.save();
      ctx.globalAlpha=1-elapsed*elapsed;
      for(let i=0;i<30;i++){
        const u=i*1.618%1;
        ctx.fillStyle=['#FFE262','#6AFFCE','#FF82AC'][i%3];
        ctx.fillRect(x+8+(width-16)*u,y+4+artH*elapsed*(.5+i%5*.12),4,7);
      }
      ctx.restore();
    }
    if(badge)text(badge,x+128,y+31,14,'#FFF2BB',150);
    if (won) {
      for (let i = 0; i < 3; i++) {
        const size = Math.min(62, 53 * k) * (i === 1 ? 1.12 : .9) * this.starScale(i);
        const icon = i < this.stars ? this.images.star : this.images.empty;
        const cx = mid + (i - 1) * Math.min(60, 54 * k);
        const cy = base - (i === 1 ? 10 : 1) * k;
        if (icon) ctx.drawImage(icon, cx - size / 2, cy - size / 2, size, size);
        else text(i < this.stars ? '★' : '☆', cx, cy, size, '#F6AC21');
      }
    }
    const headline = won ? '猫咪全被围住啦！' : this.query.timedOut ? '步数用完啦！' : this.escaped ? '猫咪溜走啦！' : '纸箱用完啦！';
    text(headline, mid, base + (won ? 48 : 35) * k, k < 1 ? 23 : 26);
    const reward = this.coins;
    const third = reward ? ['获得金币', '+' + reward] : ['剩余纸箱', (this.query.boxesLeft || 0) + ' 个'];
    const stats = [['本局步数', this.moves + ' 步'], this.bestMoves ? ['最佳纪录', this.bestMoves + ' 步']
      : ['本局用时', this.elapsed + ' 秒'], third];
    const band = base + (won ? 75 : 62) * k;
    panel(x + 16, band, width - 32, 66 * k, 15, '#F1F0FC');
    stats.forEach(([name, value], i) => {
      const col = (width - 32) / 3;
      const cx = x + 16 + col * (i + .5);
      if (i) panel(cx - col / 2, band + 16 * k, 1, 34 * k, 0, '#D7D5ED');
      text(name, cx, band + 18 * k, 12, '#625E80');
      text(value, cx, band + 44 * k, 18, i === 2 && reward ? '#AA4A08' : ink, col - 6);
    });
    const [first, second] = this.summaryLines();
    if(this.streetBtn){
      const b=this.streetBtn;
      panel(b.x,b.y,b.w,b.h,14,'#CBF1E4');
      text((this.query.streetNote||this.query.wishNote)+'  ›',mid,base+162*k,15,'#14584B',b.w-12);
    }else text(first, mid, base + (won ? 164 : 155) * k, 15, accent);
    text(this.query.streetNote&&this.query.wishNote?this.query.wishNote:second, mid, base + 191 * k, 13, '#625E80');
    const button = (b, label, primary) => {
      const down = b === this.pressed;
      panel(b.x, b.y + 3, b.w, b.h - 3, 22, primary ? '#D96C25' : '#CDC7ED');
      panel(b.x, b.y + (down ? 3 : 0), b.w, b.h - 3, 22, primary ? '#FFB64E' : '#ECE9FF');
      text(label, b.x + b.w / 2, b.y + b.h / 2 + (down ? 2 : -1), primary ? 18 : 15,
        primary ? '#552911' : '#443490', b.w - 10);
    };
    const next = won && this.mode === 'campaign';
    button(this.actionBtn, next ? (this.levelId >= LEVELS.length ? '返回选关' : '下一关  ›') : (won ? '再挑战一次' : '再试一次'), true);
    if (this.reviewBtn) button(this.reviewBtn, '逐步复盘', false);
    button(this.homeBtn, '返回首页', false);
    button(this.shareBtn, this.mode === 'trial' ? '夜班选关' : '发给好友', false);
    if (this.reducedMotion || (this.starStart && Date.now() - this.starStart > 950)) this.needsAnimation = false;
  }
}

module.exports = ResultPage;
