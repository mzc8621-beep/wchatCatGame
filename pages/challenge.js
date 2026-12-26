const BasePage = require('./base');
const LEVELS = require('../data/levels');
const { readProgress } = require('../core/progress');
const { loadImages, resolveSrc } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { CAT_SPRITE_KEY } = require('../data/match-assets');
const { todayKey, shiftFor, buildDailyLevel } = require('../data/daily');
const MatchSave = require('../core/match-save');
const duel = require('../core/duel');

class ChallengePage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    const saved = MatchSave.read('challenge');
    this.max = Math.min(readProgress().unlocked, LEVELS.length);
    this.invited = !!(this.query.seed || this.query.levelId);
    this.route = duel.invite(this.query) || { mode: 'challenge', levelId: this.max };
    if (!this.invited && saved && LEVELS[saved.levelId - 1] && MatchSave.matches(saved, 'challenge', LEVELS[saved.levelId - 1])) {
      this.route = { mode: 'challenge', levelId: saved.levelId, target: saved.target };
    }
  }

  onLoad() {
    if (this.route.seed) this.dailyLevel = buildDailyLevel(this.route.seed);
    const paths = {};
    Object.keys(CAT_SPRITE_KEY).forEach(type => {
      paths[type] = KIT_ASSET_PATHS['portrait_' + CAT_SPRITE_KEY[type]];
    });
    ensurePacks(['kit']).then(() => loadImages(paths)).then(images => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.ready = true;
      this.app.render();
    });
  }

  onUnload() { this.alive = false; }

  start() {
    if (!duel.invite(this.route)) {
      this.app.navigateTo('daily', { replace: true });
      return;
    }
    this.app.navigateTo('game', { query: { ...this.route }, replace: true });
  }

  sharePayload() {
    return { ...duel.share(this.route, duel.best(this.route)), imageUrl: resolveSrc(KIT_ASSET_PATHS.share) };
  }

  render(ctx) {
    this.clearTouchables();
    const { windowWidth: w, windowHeight: h, safeArea = {} } = this.app.systemInfo;
    const top = (safeArea.top || 0) + 4;
    const k = Math.min(1.34, ((safeArea.bottom || h) - top - 8) / 600);
    const y = v => top + k * v;
    const mid = w / 2;
    const width = Math.min(408, w - 32);
    const x = mid - width / 2;
    const ink = '#36294E';
    const paper = '#FFF7E5';
    const gold = '#FFD074';
    const text = (str, cx, v, size, color = ink) =>
      this.drawText(ctx, str, cx, y(v), { size, bold: true, color });
    const box = (left, v, bw, bh, fill, r = 18) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(left, y(v), bw, bh * k, r);
      ctx.fill();
    };
    const tap = (left, v, bw, bh, onTap) => {
      const b = { x: left, y: y(v), w: bw, h: bh * k, onTap };
      this.addTouchable(b);
      return b;
    };
    const daily = this.route.mode === 'daily';
    const level = LEVELS[this.route.levelId - 1];
    const best = duel.best(this.route);
    const expired = daily && this.route.seed !== todayKey();
    const saved = MatchSave.read(this.route.mode);
    const resume = MatchSave.matches(saved, this.route.mode, level, this.route.seed);
    const replacing = !daily && !resume && saved && MatchSave.snapshotOk(saved.snapshot);
    ctx.fillStyle = '#26224A';
    ctx.fillRect(0, 0, w, h);
    if (this.picker) {
      const start = this.picker;
      const end = Math.min(start + 14, this.max);
      text('‹ 返回', x + 26, 21, 15, paper);
      tap(x, 0, 64, 44, () => { this.picker = 0; });
      text('选择比拼关卡', mid, 21, 17, paper);
      text('同关比拼最佳步数', mid, 75, 15, gold);
      const bw = (width - 16) / 3;
      for (let id = start; id <= end; id++) {
        const left = x + (id - start) % 3 * (bw + 8);
        const v = 110 + Math.floor((id - start) / 3) * 81;
        const score = duel.best({ levelId: id });
        box(left, v, bw, 73, id === this.route.levelId ? gold : paper);
        text('第 ' + id + ' 关', left + bw / 2, v + 23, 15);
        text(score ? score + ' 步' : '未通关', left + bw / 2, v + 50, 12, '#735A69');
        tap(left, v, bw, 73, () => {
          this.route = { mode: 'challenge', levelId: id };
          this.picker = 0;
          this.confirm = false;
        });
      }
      text(Math.ceil(start / 15) + ' / ' + Math.ceil(this.max / 15), mid, 556, 14, paper);
      if (start > 1) {
        text('‹ 上一页', x + 45, 556, 15, gold);
        tap(x, 530, 90, 52, () => { this.picker -= 15; });
      }
      if (end < this.max) {
        text('下一页 ›', w - x - 45, 556, 15, gold);
        tap(w - x - 90, 530, 90, 52, () => { this.picker += 15; });
      }
      return;
    }
    text('‹ 返回', x + 26, 21, 15, paper);
    tap(x, 0, 64, 44, () => this.app.navigateTo('daily', { replace: true }));
    text('好友挑战', mid, 21, 19, paper);
    box(x, 57, width, 216, '#494080', 24);
    text(daily ? '今日 · ' + shiftFor(this.route.seed).name : '第 ' + level.id + ' 关', mid, 89, 23, gold);
    const cats = (daily ? this.dailyLevel : level).cats.map(cat => cat.type);
    const size = Math.min((width - 32) / cats.length, 104 * k);
    cats.forEach((type, i) => {
      const cx = mid + (i - (cats.length - 1) / 2) * size;
      const img = this.images[type];
      if (!img) return;
      const scale = size / Math.max(img.width, img.height);
      ctx.drawImage(img, cx - img.width * scale / 2, y(211) - img.height * scale, img.width * scale, img.height * scale);
    });
    text(daily ? '今天有效 · 每日成绩同步记录' : level.name.replace(/^.*?[：:]/, ''), mid, 233, 16, paper);
    if (!this.invited) {
      text('换关', mid + 76, 89, 12, paper);
      tap(mid - 80, 61, 170, 52, () => {
        this.picker = Math.floor((Math.min(this.max, level.id) - 1) / 15) * 15 + 1;
      });
      [-1, 1].forEach(dir => {
        const next = Math.min(this.max, level.id + dir);
        if (next < 1 || next === level.id || (dir > 0 && next < level.id)) return;
        const cx = mid + dir * (width / 2 - 30);
        text(dir < 0 ? '‹' : '›', cx, 87, 31, gold);
        tap(cx - 24, 61, 48, 52, () => {
          this.route = { mode: 'challenge', levelId: next };
          this.confirm = false;
        });
      });
    }
    box(x, 259, width, 184, paper, 22);
    const offset = width * 0.24;
    text('好友成绩', mid - offset, 289, 13, '#735A69');
    text('我的最佳', mid + offset, 289, 13, '#735A69');
    text(this.route.target ? this.route.target + ' 步' : '待应战', mid - offset, 324, 22);
    text(best ? best + ' 步' : '未通关', mid + offset, 324, 22, '#13705E');
    text('VS', mid, 315, 14, '#B26832');
    box(x + 18, 352, width - 36, 2, '#EBD8BA', 1);
    text('围住全部猫咪，步数少的一方获胜', mid, 377, 14);
    text(daily ? '同一天同一张图 · 每局一次提示' : '只用关卡道具 · 无提示 · 不推进主线', mid, 408, 13, '#735A69');
    const warning = this.confirm && replacing ? '将替换第 ' + saved.levelId + ' 关的好友局进度' :
      (resume ? '已走 ' + saved.snapshot.turn + ' 步，继续上次的对局' : '成绩仅供好友比拼，不影响排行榜');
    text(expired ? '邀请已过期，请重新选择今日挑战' : warning, mid, 465, 13, gold);
    box(x, 491, width, 50, '#B85935', 24);
    box(x, 486, width, 50, gold, 24);
    text(expired ? '返回每日挑战' : this.confirm ? '确认替换并开局' : resume ? '继续挑战' : this.invited ? '接受挑战' : '开始比拼', mid, 511, 18);
    this.startBtn = tap(x, 486, width, 52, () => {
      if (replacing && !this.confirm) this.confirm = true;
      else this.start();
    });
    if (!expired) {
      text(this.confirm ? '取消' : best ? '发出我的最佳成绩  ›' : '邀请好友来挑战  ›', mid, 572, 15, paper);
      tap(x, 550, width, 45, () => {
        if (this.confirm) this.confirm = false;
        else if (wx.shareAppMessage) wx.shareAppMessage(this.sharePayload());
      });
    }
  }
}

module.exports = ChallengePage;
