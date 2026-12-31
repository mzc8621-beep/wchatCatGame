const { reviewTurns, applyTool } = require('../core/turn-review');
const { drawSkyline, drawBoost } = require('../core/night');
const drawOfficeTile = require('./office-tiles');
const BasePage = require('./base');
const LEVELS = require('../data/levels');
const { recordWin, recordDaily, unlockCats, readProgress, isCleared, readDaily, bestMovesOf, starCount } = require('../core/progress');
const { winReward } = require('../core/wallet');
const { evaluateResult, BADGE_COINS } = require('../core/achievements');
const { peekBonuses, consumeBonus } = require('../core/checkin');
const { todayKey } = require('../data/daily');
const CAT_ROSTER = require('../data/cats');
const { GameEngine } = require('../core/game-engine');
const { loadImages } = require('../core/assets');
const { MATCH_ASSET_PATHS, CAT_SPRITE_KEY, FURNITURE_KEYS } = require('../data/match-assets');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { LEVEL_ASSET_PATHS } = require('../data/level-assets');
const { computeMatchLayout, cellFromPoint, rectsOverlap } = require('../core/match-layout');
const {
  MATCH_MOTION_PATHS,
  WALK_FRAMES,
  BREATH_FRAMES,
  WALK_CELL_MS,
  BREATH_FRAME_MS,
  FOOT_ANCHOR,
} = require('../data/cat-assets');
const { calcStars, defaultStarCuts } = require('../core/stars');
const { buildDailyLevel } = require('../data/daily');
const { shouldShow, markDone, stepsOf, currentStep } = require('../core/tutorial');
const { pendingBriefing, markBriefing } = require('../core/briefing');
const duel = require('../core/duel');
const Endless = require('../core/endless');
const MatchSave = require('../core/match-save');
const { peekMatchBonus, readInventory, consumeItem, addItem } = require('../core/inventory');
const { hasMercyBox, consumeMercyBox, startNotice } = require('../core/easter');
const { playBgm, playSfx, playCatSfx, stopOffice } = require('../core/audio');
const { readSettings } = require('../core/settings');
const { ensurePacks } = require('../core/packs');
const { EXTRA_ASSET_PATHS } = require('../data/extra-assets');

const SPRINT_CELL_MS = 152;
const BLINK_MS = 95;
const FLASH_SKILL_MS = [160, 90, 100, 130];
const FLASH_SKILL_TOTAL = FLASH_SKILL_MS.reduce((sum, item) => sum + item, 0);

function orderRadius(cell) {
  return Math.max(9, Math.min(13, cell * 0.22));
}

function easeMove(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.22) return 0.18 * (t / 0.22) * (t / 0.22);
  if (t > 0.82) {
    const u = (t - 0.82) / 0.18;
    return 0.86 + 0.14 * (1 - (1 - u) * (1 - u));
  }
  return 0.18 + 0.68 * ((t - 0.22) / 0.6);
}

class GamePage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.paused = false;
    this.needsAnimation = true;
    this.images = {};
    this.notice = '';
    this.animating = false;
    this.visual = {};
    this.fx = [];
    this.blinkAt = {};
    this.blinkUntil = {};
    this.displayBlocks = new Set();
    this.displayFish = null;
    this.displayCoffee = null;
    this.selectedTool = 'box';
    this.hintCell = null;
    this.hintUntil = 0;
    this.tutorial = null;
    this.guideFinger = null;
    this.briefing = null;
    this.hoverCell = null;
    this.exitConfirm = false;
    this.lastActionAt = Date.now();
    this.idleSpoken = false;
    this.breathPhase = {};
    this.playback = null;
    this.escapeShow = null;
    this.resultDue = 0;
    this.resultSent = false;
    this.undoing = false;
    this.startedAt = Date.now();
    this.playMs = 0;
    this.lastClock = Date.now();
    this.lastWorldName = '';
    this.lastReward = { coins: 0, achievements: [] };
  }

  onLoad() {
    this.mode = this.query.mode || 'campaign';
    if (this.mode === 'endless') {
      this.run = Endless.read().active;
      if (!this.run || this.run.phase !== 'playing') {
        this.app.navigateTo('endless', { replace:true });
        return;
      }
      this.level = Endless.levelFor(this.run);
    } else if (this.mode === 'daily') {
      const seed = this.query.seed ? String(this.query.seed) : todayKey();
      if (seed !== todayKey()) {
        this.expiredDaily = true;
        this.level = buildDailyLevel();
      } else {
        this.level = buildDailyLevel(seed);
      }
    } else {
      const levelId = parseInt(this.query.levelId || '1', 10);
      this.level = LEVELS.find((item) => item.id === levelId) || LEVELS[0];
    }
    const saved = this.run ? this.run.match : MatchSave.read(this.mode);
    if (this.mode === 'campaign' && MatchSave.snapshotOk(saved && saved.snapshot)) {
      this.level = LEVELS.forSave(this.level, saved);
    }
    this.engine = new GameEngine(this.level);
    this.personal = this.mode === 'campaign';
    this.hintStock=this.personal?readInventory().hint:0;
    this.extras = { fish: 0, coffee: 0, steel: 0, checkinFish: 0, checkinCoffee: 0, mercy: false };
    this.levelQuota = {
      fish: this.engine.fishCount,
      coffee: this.engine.coffeeCount,
      steel: this.engine.steelCount,
    };
    this.pool = {
      fishLevel: this.levelQuota.fish,
      coffeeLevel: this.levelQuota.coffee,
      steelLevel: this.levelQuota.steel,
      fishCheckin: 0,
      coffeeCheckin: 0,
      fishBag: 0,
      coffeeBag: 0,
      steelBag: 0,
    };
    let canResume = (this.run ? MatchSave.snapshotOk(saved && saved.snapshot) : MatchSave.matches(saved, this.mode, this.level, this.query.seed))
      && (saved.snapshot.turn > 0 || saved.snapshot.undoUsed > 0);
    if (canResume && !this.engine.importState(saved.snapshot)) {
      canResume = false;
      this.engine = new GameEngine(this.level);
    }
    if (canResume) {
      if (MatchSave.restoreTurns(this.engine, saved.turns) && saved.refund && this.personal) {
        this.poolBeforeUndo = saved.refund.pool;
        this.lastSpend = saved.refund.source;
        this.lastSpendKind = saved.refund.kind;
      }
      this.playMs = saved.playMs || 0;
      this.freeHint = this.mode === 'challenge' ? 0 : (saved.freeHint || 0);
      if (!this.expiredDaily && !this.query.target && saved.target) this.query.target = saved.target;
      this.extras = saved.extras || this.extras;
      this.levelQuota = saved.levelQuota || this.levelQuota;
      this.pool = saved.pool || this.pool;
      this.costsCommitted = !!saved.costsCommitted;
      this.trayHasSteel = !!saved.trayHasSteel;
    } else {
      if (!this.run) MatchSave.clear(this.mode);
      if (this.personal) {
        const bonus = peekBonuses();
        const bag = peekMatchBonus();
        this.extras = {
          fish: bag.fish,
          coffee: bag.coffee,
          steel: bag.steel,
          checkinFish: bonus.fish,
          checkinCoffee: bonus.coffee,
          mercy: hasMercyBox(),
        };
        this.engine.fishCount += bonus.fish + bag.fish;
        this.engine.coffeeCount += bonus.coffee + bag.coffee;
        this.engine.steelCount += bag.steel;
        this.pool.fishCheckin = bonus.fish;
        this.pool.coffeeCheckin = bonus.coffee;
        this.pool.fishBag = bag.fish;
        this.pool.coffeeBag = bag.coffee;
        this.pool.steelBag = bag.steel;
        if (this.extras.mercy) {
          this.engine.obstaclesLeft += 1;
          this.notice = '连输三次，猫咪偷偷递来一个纸箱';
        } else {
          this.notice = startNotice();
        }
      } else {
        this.notice = this.level.shift ? this.level.shift.tip : startNotice();
        this.freeHint = this.mode === 'challenge' ? 0 : 1;
      }
      this.playMs = 0;
    }
    if (this.level.chapter === 3 && !canResume) {
      this.notice = this.level.shift ? this.level.shift.tip : '紫色加速带可用纸箱封住';
    }
    if (this.level.medalMoves && this.personal && !canResume) {
      this.notice = `金章目标：${this.level.medalMoves} 步内三星通关`;
    }
    if (this.level.revision==='office1') this.notice = this.level.plate ? '箱压开关落闸，闸口有猫时不可压'
      : this.level.glass.length ? '蓝色禁格能走猫，不能放东西' : '每次放箱或用道具都算一步';
    if (this.run) {
      this.freeHint = 0;
      const mechanic = this.level.plate ? '箱压开关锁闸' : this.level.glass && this.level.glass.length ? '蓝色禁格不能放道具'
        : this.level.boss ? '主管带队' : this.run.zone;
      this.notice = mechanic + ' · 通关最多带走 2 箱';
    }
    if (this.query.target) this.notice = `好友用了 ${this.query.target} 步，试试更少步围住它们`;
    if (this.expiredDaily) {
      delete this.query.target;
      this.notice = '这场挑战已结束，已换成今天的图';
    }
    this.startedAt = Date.now();
    this.lastClock = Date.now();
    this.lastActionAt = Date.now();
    this.furnitureMap = {};
    this.level.walls.forEach(([row, col], index) => {
      this.furnitureMap[`${row},${col}`] = FURNITURE_KEYS[index % FURNITURE_KEYS.length];
    });
    this.reducedMotion = !!readSettings().reducedMotion;
    if (!canResume && shouldShow(this.level.id, this.mode)) {
      this.tutorial = { steps: stepsOf(this.level.id), index: 0 };
      this.syncTutorialHint();
    } else if (!canResume) {
      this.briefing = this.mode === 'trial'
        ? { key: 'trial', title: '夜班试玩 · 不计成绩', text: '停在紫色箭头上多走一格，黑闪多走两格。' }
        : pendingBriefing(this.level, this.mode);
    }
    stopOffice();
    playBgm(this.mode === 'daily' ? 'daily' : 'game');
    if (!canResume) playSfx('clock');
    this.trayHasSteel = this.showSteelSlot();
    this.refreshLayout();
    this.syncVisualFromEngine();
    const gameAssets = {
      ...MATCH_ASSET_PATHS,
      ...MATCH_MOTION_PATHS,
      steel_tool: KIT_ASSET_PATHS.steel_tool,
      hint_tool: KIT_ASSET_PATHS.hint_tool,
      portrait_orange: KIT_ASSET_PATHS.portrait_orange,
      portrait_flash: KIT_ASSET_PATHS.portrait_flash,
      portrait_milk: KIT_ASSET_PATHS.portrait_milk,
      portrait_rice: KIT_ASSET_PATHS.portrait_rice,
      portrait_tiger: KIT_ASSET_PATHS.portrait_tiger,
      match_desk: LEVEL_ASSET_PATHS.desk,
      ch2_game: EXTRA_ASSET_PATHS.ch2_game,
      ch2_board7: EXTRA_ASSET_PATHS.ch2_board7,
      ch2_tile: EXTRA_ASSET_PATHS.ch2_tile,
      elevator_closed: EXTRA_ASSET_PATHS.elevator_closed,
      elevator_open: EXTRA_ASSET_PATHS.elevator_open,
      mover_desk: EXTRA_ASSET_PATHS.mover_desk,
      event_boss: EXTRA_ASSET_PATHS.event_boss,
      event_delivery: EXTRA_ASSET_PATHS.event_delivery,
      event_printer: EXTRA_ASSET_PATHS.event_printer,
    };
    delete gameAssets.win;
    delete gameAssets.lose;
    ensurePacks(['match', 'cats', 'anim', 'kit', 'audio', 'extra', 'level']).then(() => loadImages(gameAssets))
      .then((images) => {
        if (!this.alive) return;
        this.images = images;
        this.ready = true;
        this.refreshLayout();
        this.app.render();
      })
      .catch(() => {
        if (!this.alive) return;
        this.loadError = '对局素材加载失败';
        this.app.render();
      });
  }

  onUnload() {
    this.persistMatch();
    this.alive = false;
    this.playback = null;
    this.escapeShow = null;
    this.guideFinger = null;
    this.tutorial = null;
    this.briefing = null;
  }

  persistMatch() {
    if (this.skipPersist) return;
    if (this.run) {
      if (!this.engine || this.persisted || this.resultSent) return;
      if (this.engine.status !== 'playing') this.persistResult();
      else if (!Endless.commit(this.run,this.engine,this.playMs)) this.notice = '存档失败，请检查可用空间';
      return;
    }
    if (!this.engine || this.resultSent || this.engine.status !== 'playing') {
      if (this.persisted && this.engine && this.engine.status !== 'playing') MatchSave.clear(this.mode);
      return;
    }
    if (!this.engine.undoUsed && (this.engine.turn || 0) <= 0 && !(this.engine.playerBlocks && this.engine.playerBlocks.size)) {
      return;
    }
    this.commitPersonalCosts();
    const saved=MatchSave.write({
      id: MatchSave.matchId(this.mode, this.level, this.level.dailyKey || this.query.seed),
      mode: this.mode,
      levelId: this.level.id,
      seed: this.level.dailyKey || this.query.seed || '',
      playMs: this.playMs,
      target: this.query.target || 0,
      freeHint: this.freeHint || 0,
      extras: this.extras,
      levelQuota: this.levelQuota,
      pool: this.pool,
      costsCommitted: !!this.costsCommitted,
      trayHasSteel: !!this.trayHasSteel,
      turns: MatchSave.saveTurns(this.engine),
      refund: this.poolBeforeUndo && this.personal ? {
        pool: this.poolBeforeUndo, source: this.lastSpend, kind: this.lastSpendKind,
      } : null,
      snapshot: this.engine.exportState(),
    });
    if(!saved)this.notice='进度未保存，请检查存储空间';
  }

  commitPersonalCosts() {
    if (!this.personal || this.costsCommitted) return;
    this.costsCommitted = true;
    if (this.extras && this.extras.mercy) consumeMercyBox();
  }

  syncClock() {
    this.lastClock = Date.now();
  }

  spendExtra(kind) {
    if (!this.personal || !this.pool) return '';
    const levelKey = `${kind}Level`;
    if ((this.pool[levelKey] || 0) > 0) {
      this.pool[levelKey] -= 1;
      return '';
    }
    if (kind !== 'steel') {
      const checkinKey = `${kind}Checkin`;
      if ((this.pool[checkinKey] || 0) > 0) {
        if(consumeBonus(kind,1)!==1)return null;
        this.pool[checkinKey] -= 1;
        return 'checkin';
      }
    }
    const bagKey = `${kind}Bag`;
    if ((this.pool[bagKey] || 0) > 0 && consumeItem(kind, 1)) {
      this.pool[bagKey] -= 1;
      return 'bag';
    }
    return null;
  }

  refundSpend(source, kind) {
    if (!source) return true;
    if (source === 'bag') return !!addItem(kind, 1);
    if (source === 'checkin') {
      const checkin = require('../core/checkin');
      const data = checkin.readCheckin(true);
      if(!data)return false;
      if (kind === 'fish') data.bonusFish = (data.bonusFish || 0) + 1;
      if (kind === 'coffee') data.bonusCoffee = (data.bonusCoffee || 0) + 1;
      return !!checkin.saveCheckin(data);
    }
  }

  onResize() {
    this.refreshLayout();
  }

  spriteKey(cat) {
    return CAT_SPRITE_KEY[cat.type] || 'orange';
  }

  syncVisualFromEngine() {
    this.displayBlocks = new Set(this.engine.playerBlocks);
    this.displayFish = this.engine.fish && !this.engine.fish.eaten
      ? { row: this.engine.fish.row, col: this.engine.fish.col }
      : null;
    this.displayCoffee = this.engine.coffee
      ? { row: this.engine.coffee.row, col: this.engine.coffee.col }
      : null;
    this.engine.cats.forEach((cat, index) => {
      this.visual[cat.id] = {
        row: cat.row,
        col: cat.col,
        fromRow: cat.row,
        fromCol: cat.col,
        toRow: cat.row,
        toCol: cat.col,
        moveStart: 0,
        moveDur: 0,
        facing: cat.facing,
        pose: cat.charging ? 'charge' : (cat.sleeping ? 'sleep' : 'idle'),
        skill: cat.charging || cat.sleeping ? 2 : 0,
        sleeping: !!cat.sleeping,
        telegraph: cat.telegraph || null,
        gone: false,
      };
      if (!this.blinkAt[cat.id]) {
        this.blinkAt[cat.id] = Date.now() + 2600 + (index * 370) % 1800;
      }
      if (this.breathPhase[cat.id] == null) {
        this.breathPhase[cat.id] = index * 180;
      }
    });
  }

  skillCardVisible() {
    return !!(this.tutorial || this.briefing);
  }

  showSteelSlot() {
    if (this.trayHasSteel) return true;
    if (!this.engine) return false;
    if (this.engine.steelCount > 0) return true;
    if (this.levelQuota && this.levelQuota.steel > 0) return true;
    if (this.pool && ((this.pool.steelLevel || 0) > 0 || (this.pool.steelBag || 0) > 0)) return true;
    const items = (this.level && this.level.items) || {};
    if (items.steel > 0) return true;
    const hasTiger = ((this.level && this.level.cats) || []).some((cat) => cat.type === 'tiger');
    return hasTiger && (this.level.id || 0) >= 10;
  }

  refreshLayout() {
    this.layout = this.computeLayout();
    this.tutorialSkip = this.layout && this.layout.skip ? this.layout.skip : null;
  }

  computeLayout() {
    let menu = null;
    try {
      menu = wx.getMenuButtonBoundingClientRect();
    } catch (error) {
      menu = null;
    }
    const layout = computeMatchLayout({
      info: this.app.systemInfo || {},
      rows: this.level ? this.level.rows : 5,
      cols: this.level ? this.level.cols : 5,
      skillVisible: this.skillCardVisible(),
      showSteel: this.showSteelSlot(),
      menu,
    });
    this.tutorialSkip = layout.skip;
    return layout;
  }

  update() {
    const clock = Date.now();
    const counting = this.lastClock && this.ready && !this.paused && !this.app.hidden
      && !this.briefing && !this.tutorial && this.engine && this.engine.status === 'playing';
    if (counting) this.playMs += clock - this.lastClock;
    this.lastClock = clock;
    if (!this.ready || this.paused || this.app.hidden) return;
    const now = Date.now();
    this.now = now;
    this.updateBlink(this.now);
    this.updateVisualMoves(this.now);
    this.updateFx(this.now);
    this.updatePlayback(this.now);
    this.updateEscape(this.now);
    this.updateIdleMood(this.now);
    this.clearExpiredWaves(this.now);
    this.noteTutorialProgress();
    if (this.resultDue && this.now >= this.resultDue) {
      this.resultDue = 0;
      this.gotoResult();
    }
  }

  updateBlink(now) {
    this.engine.cats.forEach((cat) => {
      const vis = this.visual[cat.id];
      if (!vis || vis.gone || vis.pose !== 'idle' || cat.trapped || cat.sleeping) return;
      if (now >= this.blinkAt[cat.id] && !this.blinkUntil[cat.id]) {
        this.blinkUntil[cat.id] = now + BLINK_MS;
      }
      if (this.blinkUntil[cat.id] && now >= this.blinkUntil[cat.id]) {
        this.blinkUntil[cat.id] = 0;
        this.blinkAt[cat.id] = now + 2600 + Math.floor(Math.random() * 2400);
      }
    });
  }

  updateVisualMoves(now) {
    Object.keys(this.visual).forEach((id) => {
      const vis = this.visual[id];
      if (!vis.moveDur) return;
      const t = Math.min(1, (now - vis.moveStart) / vis.moveDur);
      const k = easeMove(t);
      vis.row = vis.fromRow + (vis.toRow - vis.fromRow) * k;
      vis.col = vis.fromCol + (vis.toCol - vis.fromCol) * k;
      if (t >= 1) {
        vis.row = vis.toRow;
        vis.col = vis.toCol;
        vis.moveDur = 0;
        if (vis.pose === 'walk' || vis.pose === 'sprint') vis.pose = 'idle';
        if (vis.pose === 'flashSkill' && Date.now() >= (vis.flashSkillUntil || 0)) vis.pose = 'idle';
      }
    });
  }

  updateFx(now) {
    this.fx = this.fx.filter((item) => now < item.until);
  }

  updatePlayback(now) {
    if (!this.playback) return;
    if (now < this.playback.until) return;
    this.playNextEvent();
  }

  playEvents(events) {
    this.animating = true;
    this.playback = {
      queue: (events || []).slice(),
      until: Date.now(),
    };
    this.playNextEvent();
  }

  playNextEvent() {
    if (!this.playback) return;
    const event = this.playback.queue.shift();
    if (!event) {
      this.playback = null;
      this.finishTurnPlayback();
      return;
    }
    const now = Date.now();
    const cat = this.engine.cats.find((item) => item.id === event.id);
    const vis = cat ? this.visual[cat.id] : null;
    let wait = 80;

    if (event.kind === 'look' && vis) {
      vis.pose = 'look';
      if (!this.playback.lookSfx) {
        this.playback.lookSfx = true;
        playCatSfx(cat.type);
      }
      wait = this.reducedMotion ? 80 : 350;
    } else if (event.kind === 'feint' && vis) {
      vis.pose = 'feint';
      vis.skill = 1;
      playSfx('feint');
      vis.facing = 'right';
      this.playback.queue.unshift(
        { kind: 'feintFrame', id: event.id, skill: 2, wait: 160, to: event.to },
        { kind: 'feintFrame', id: event.id, skill: 3, wait: 100, to: event.to },
        { kind: 'feintFrame', id: event.id, skill: 4, wait: 200, to: event.to }
      );
      wait = 120;
    } else if (event.kind === 'feintFrame' && vis) {
      vis.pose = 'feint';
      vis.skill = event.skill;
      if (event.skill === 2) this.addFx('paws', event.to[0], event.to[1], now + 360, 0.42);
      wait = event.wait;
    } else if (event.kind === 'wake' && vis) {
      vis.pose = 'smell';
      vis.skill = 3;
      vis.sleeping = false;
      wait = 160;
    } else if (event.kind === 'smell' && vis) {
      vis.pose = 'smell';
      vis.skill = 3;
      vis.sleeping = false;
      wait = 200;
    } else if (event.kind === 'eat' && vis) {
      vis.pose = 'eat';
      vis.skill = 4;
      this.displayFish = null;
      wait = 260;
    } else if (event.kind === 'sleep' && vis) {
      vis.pose = 'sleep';
      vis.skill = 2;
      vis.sleeping = true;
      wait = 180;
    } else if (event.kind === 'yawn' && vis) {
      vis.pose = 'yawn';
      vis.skill = 1;
      playSfx('yawn');
      wait = 330;
    } else if (event.kind === 'sprintReady' && vis) {
      vis.telegraph = 'bolt';
      if (this.images.flash_skill_1) {
        vis.pose = 'flashSkill';
        vis.flashSkillStart = now;
        vis.flashSkillUntil = now + FLASH_SKILL_TOTAL;
        wait = this.reducedMotion ? 80 : FLASH_SKILL_MS[0];
      } else {
        vis.pose = 'ready';
        this.addFx('bolt', vis.row, vis.col, now + 180, 0.3);
        wait = 120;
      }
    } else if (event.kind === 'boost' && vis) {
      this.addFx('bolt', event.at[0], event.at[1], now + 260, 0.58);
      this.notice = '踩中加速带，猫咪加速了！';
      playSfx('flash');
      wait = this.reducedMotion ? 0 : 110;
    } else if (event.kind === 'dust' && vis) {
      this.addFx('dust', event.at[0], event.at[1], now + 180, 0.36);
      wait = 40;
    } else if (event.kind === 'teleport' && vis) {
      vis.row = event.to[0];
      vis.col = event.to[1];
      vis.fromRow = vis.row;
      vis.fromCol = vis.col;
      vis.toRow = vis.row;
      vis.toCol = vis.col;
      wait = 160;
    } else if (event.kind === 'world') {
      this.notice = event.bubble || event.notice || '';
      this.lastWorldName = event.name || '';
      const sfx = event.name === 'boss' ? 'boss' : (event.name === 'printer' ? 'printer' : 'delivery');
      playSfx(sfx);
      this.syncVisualFromEngine();
      wait = 220;
    } else if (event.kind === 'move' && vis) {
      vis.fromRow = event.from[0];
      vis.fromCol = event.from[1];
      vis.toRow = event.to[0];
      vis.toCol = event.to[1];
      vis.row = vis.fromRow;
      vis.col = vis.fromCol;
      vis.facing = event.to[1] < event.from[1] ? 'left' : (event.to[1] > event.from[1] ? 'right' : vis.facing);
      vis.pose = event.reason === 'follow'
        ? 'follow'
        : (event.sprint && vis.flashSkillUntil && now < vis.flashSkillUntil ? 'flashSkill' : (event.sprint ? 'sprint' : 'walk'));
      vis.skill = event.reason === 'follow' ? 3 : vis.skill;
      vis.sleeping = false;
      vis.moveStart = now;
      vis.moveDur = event.sprint ? SPRINT_CELL_MS : WALK_CELL_MS;
      wait = vis.moveDur;
    } else if (event.kind === 'stare' && vis) {
      vis.pose = 'stare';
      vis.skill = 1;
      wait = 200;
    } else if (event.kind === 'charge' && vis) {
      vis.pose = 'charge';
      vis.skill = 2;
      wait = 220;
    } else if (event.kind === 'smash' && vis) {
      vis.pose = 'smash';
      vis.skill = 3;
      playSfx('smash');
      this.addFx('dent', event.box[0], event.box[1], now + 135, 0.9);
      this.displayBlocks.delete(`${event.box[0]},${event.box[1]}`);
      wait = 135;
      this.playback.queue.unshift({ kind: 'smashFollow', id: event.id, box: event.box });
    } else if (event.kind === 'smashFollow' && vis) {
      vis.pose = 'dizzy';
      vis.skill = 4;
      this.addFx('debris', event.box[0], event.box[1], now + 210, 0.9);
      wait = 260;
    } else if (event.kind === 'fear' && vis) {
      vis.pose = 'fear';
      vis.skill = 1;
      wait = 140;
    } else if (event.kind === 'spotFriend' && vis) {
      vis.pose = 'follow';
      vis.skill = 2;
      wait = 140;
    } else if (event.kind === 'wave' && vis) {
      vis.pose = 'thanks';
      vis.skill = 4;
      wait = 180;
    } else if (event.kind === 'thanks' && vis) {
      vis.pose = 'thanks';
      vis.skill = 4;
      this.addFx('heart', vis.row, vis.col, now + 420, 0.32);
      wait = 220;
    } else if (event.kind === 'tiptoe' && vis) {
      vis.pose = 'tiptoe';
      wait = 180;
    } else if (event.kind === 'coffee' && vis) {
      vis.pose = 'idle';
      if (this.displayCoffee) vis.brewUntil = now + 650;
      wait = this.displayCoffee ? 300 : 90;
    } else if (event.kind === 'trapped' && vis) {
      vis.pose = 'blocked';
      playCatSfx(cat.type);
      wait = 80;
    } else if (event.kind === 'escape' && cat) {
      this.startEscape(cat, event);
      wait = 0;
    } else if (event.kind === 'sprint' && vis) {
      const remain = Math.max(0, (vis.flashSkillUntil || 0) - Date.now());
      vis.pose = remain > 0 ? 'flashSkill' : 'idle';
      wait = remain;
    } else if (event.kind === 'telegraph' || event.kind === 'cancelCharge' || event.kind === 'blocked') {
      wait = 0;
    }

    this.playback.until = Date.now() + wait;
    if (wait === 0) this.playNextEvent();
  }

  addFx(name, row, col, until, scale) {
    this.fx.push({ name, row, col, until, scale: scale || 0.32 });
  }

  finishTurnPlayback() {
    this.engine.cats.forEach((cat) => {
      const vis = this.visual[cat.id];
      if (!vis || vis.gone) return;
      vis.row = cat.row;
      vis.col = cat.col;
      vis.facing = cat.facing;
      if (cat.escaped) return;
      vis.sleeping = !!cat.sleeping;
      vis.telegraph = cat.telegraph || null;
      if (cat.sleeping) {
        vis.pose = 'sleep';
        vis.skill = 2;
      } else if (cat.charging) {
        vis.pose = 'charge';
        vis.skill = 2;
      } else if (cat.trapped) {
        vis.pose = 'blocked';
      } else if (cat.yawning) {
        vis.pose = 'yawn';
        vis.skill = 1;
      } else if (cat.telegraph === 'bolt') {
        vis.pose = 'ready';
        vis.skill = 0;
      } else {
        vis.pose = 'idle';
        vis.skill = 0;
      }
      this.noteWave(cat, vis);
    });
    this.displayBlocks = new Set(this.engine.playerBlocks);
    this.displayFish = this.engine.fish && !this.engine.fish.eaten
      ? { row: this.engine.fish.row, col: this.engine.fish.col }
      : null;
    this.displayCoffee = null;

    if (this.engine.status === 'lost' && this.engine.cats.some((cat) => cat.escaped)) {
      const escaped = this.engine.cats.find((cat) => cat.escaped);
      if (escaped && !this.escapeShow) this.startEscape(escaped, { to: [escaped.row, escaped.col] });
      return;
    }

    this.animating = false;
    if (this.engine.status !== 'playing') {
      this.persistResult();
      this.resultDue = Date.now() + 420;
    } else {
      this.persistMatch();
    }
  }

  startEscape(cat, event) {
    const vis = this.visual[cat.id];
    if (!vis) return;
    vis.pose = 'ready';
    vis.row = event.to ? event.to[0] : cat.row;
    vis.col = event.to ? event.to[1] : cat.col;
    this.escapeShow = {
      id: cat.id,
      phase: 'ready',
      start: Date.now(),
      fromRow: vis.row,
      fromCol: vis.col,
      toRow: vis.row,
      toCol: vis.col,
    };
    this.animating = true;
  }

  updateEscape(now) {
    if (!this.escapeShow) return;
    const show = this.escapeShow;
    const vis = this.visual[show.id];
    const cat = this.engine.cats.find((item) => item.id === show.id);
    const elapsed = now - show.start;
    if (show.phase === 'ready' && elapsed >= 120) {
      show.phase = 'jump';
      show.start = now;
      if (vis) vis.pose = 'jump';
    } else if (show.phase === 'jump') {
      const t = Math.min(1, elapsed / 260);
      if (vis) {
        vis.row = show.fromRow - 0.18 * Math.sin(Math.PI * t);
        vis.col = show.fromCol;
        vis.pose = 'jump';
      }
      if (t >= 1) {
        show.phase = 'dust';
        show.start = now;
        this.addFx('dust', show.toRow, show.toCol, now + 220, 0.5);
        if (cat && cat.type === 'black') this.addFx('bolt', show.toRow, show.toCol, now + 220, 0.32);
        if (cat && cat.type === 'tiger') this.addFx('dust', show.toRow, show.toCol, now + 260, 0.55);
        if (vis) vis.gone = cat && cat.type !== 'milk' && cat.type !== 'orange' && cat.type !== 'snow';
      }
    } else if (show.phase === 'dust' && elapsed >= 160) {
      if (vis) {
        if (cat && cat.type === 'milk') {
          vis.pose = 'feint';
          vis.skill = 4;
          vis.gone = false;
        } else if (cat && cat.type === 'orange') {
          vis.pose = 'eat';
          vis.skill = 4;
          vis.gone = false;
        } else if (cat && cat.type === 'snow') {
          vis.pose = 'thanks';
          vis.skill = 4;
          vis.gone = false;
        } else {
          vis.gone = true;
        }
      }
      show.phase = 'flourish';
      show.start = now;
    } else if (show.phase === 'flourish' && elapsed >= 210) {
      if (vis) vis.gone = true;
      this.escapeShow = null;
      this.animating = false;
      this.persistResult();
      this.resultDue = Date.now() + 160;
    }
  }

  skipEscape() {
    if (!this.escapeShow && !(this.engine.status === 'lost' && this.animating)) return false;
    this.escapeShow = null;
    this.playback = null;
    this.animating = false;
    this.engine.cats.forEach((cat) => {
      if (this.visual[cat.id] && cat.escaped) this.visual[cat.id].gone = true;
    });
    this.persistResult();
    this.gotoResult();
    return true;
  }

  handleBoardTap(event) {
    if (!this.ready || this.paused) return;
    if (this.escapeShow) {
      this.skipEscape();
      return;
    }
    if (this.animating) return;
    if (this.engine.status !== 'playing') return;
    if (this.briefing) return;

    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;

    const hit = cellFromPoint(this.layout, touch.clientX, touch.clientY, this.level.rows, this.level.cols);
    if (!hit) return;
    const row = hit.row;
    const col = hit.col;

    const step = currentStep(this.tutorial);
    if (step && step.require === 'selectFish') {
      this.notice = '先点底部的小鱼干';
      this.app.render();
      return;
    }
    if (step && step.require === 'placeFish' && this.selectedTool !== 'fish') {
      this.notice = '先选小鱼干，再点空格';
      this.app.render();
      return;
    }
    const beforeBlocks = new Set(this.engine.playerBlocks);
    const poolBefore = this.pool ? { ...this.pool } : null;
    // Validate paid moves before debiting, so failed writes cannot advance the real engine.
    const kind=this.selectedTool;
    const paid=this.personal&&['fish','coffee','steel'].includes(kind)&&this.pool[kind+'Level']<=0;
    let source='';
    if(paid){
      const probe=new GameEngine(this.level,{simulate:true});
      probe.importState(this.engine.exportState());
      const valid=this.applyTool(probe,row,col);
      if(!valid.ok){this.notice=valid.reason;this.app.render();return;}
      source=this.spendExtra(kind);
      if(!source){this.notice='道具未扣除，请检查库存或存储空间';this.app.render();return;}
    }
    const result = this.applyTool(this.engine, row, col);
    if(!result.ok&&source){
      if(!this.refundSpend(source,kind))result.reason='道具退回失败，请检查存储空间';
      this.pool=poolBefore;
    }
    this.notice = result.ok ? (result.bonus || '') : result.reason;
    if (result.ok) {
      this.lastSpend = '';
      this.poolBeforeUndo = null;
      if (this.selectedTool === 'fish' || this.selectedTool === 'coffee' || this.selectedTool === 'steel') {
        this.poolBeforeUndo = poolBefore;
        this.lastSpend = source || this.spendExtra(this.selectedTool);
        this.lastSpendKind = this.selectedTool;
      }
      playSfx(this.selectedTool === 'fish' ? 'fish' : (this.selectedTool === 'coffee' ? 'coffee' : 'place'));
      this.hintCell = null;
      this.buzz();
      this.lastActionAt = Date.now();
      this.idleSpoken = false;
      if (step && step.require === 'place' && ['box','coffee'].includes(this.selectedTool)) this.advanceTutorialStep();
      if (step && step.require === 'placeFish' && this.selectedTool === 'fish') this.advanceTutorialStep();
      if (result.bonus) this.engine.playerBlocks.forEach(id => beforeBlocks.add(id));
      this.displayBlocks = beforeBlocks;
      this.engine.gates.forEach(id => {
        if (this.engine.playerBlocks.has(id)) this.displayBlocks.add(id);
      });
      if (this.selectedTool === 'box' || this.selectedTool === 'steel') this.displayBlocks.add(`${row},${col}`);
      if (this.selectedTool === 'fish') this.displayFish = { row, col };
      if (this.selectedTool === 'coffee') this.displayCoffee = { row, col };
      this.playEvents(result.events || this.engine.events);
      if (this.selectedTool === 'fish' && this.engine.fishCount <= 0) this.selectedTool = 'box';
      if (this.selectedTool === 'coffee') this.selectedTool = 'box';
      if (this.selectedTool === 'steel' && this.engine.steelCount <= 0) this.selectedTool = 'box';
      this.persistMatch();
    }
    this.app.render();
  }

  persistResult() {
    if (this.resultSent || this.persisted) return;
    if (this.run) {
      this.persisted = !!Endless.commit(this.run,this.engine,this.playMs);
      return;
    }
    if(this.mode==='trial'||this.mode==='challenge'){
      this.persisted=true;
      MatchSave.clear(this.mode);
    }
    if (this.mode === 'trial') {
      this.lastReward = { coins: 0, achievements: [] };
      return;
    }
    if (this.mode === 'challenge') {
      if (this.engine.status === 'won') duel.record(this.level.id, this.engine.turn);
      this.lastReward = { coins: 0, achievements: [] };
      return;
    }
    const before=require('../core/owner').profile();
    const escaped = this.engine.cats.filter(cat=>cat.escaped).length;
    let coins=0;
    const stars=this.currentStars();
    const daily=this.mode==='daily'&&this.level.dailyKey===todayKey();
    const campaign=this.mode==='campaign'&&this.level.id;
    if(this.engine.status==='won'){
      if(daily){
        const saved=recordDaily(this.level.dailyKey,this.engine.turn,stars,this.playMs,first=>{
          coins=winReward({stars,daily:true,dailyFirst:first});
          return coins;
        });
        if(!saved)return;
      }else if(campaign){
        const saved=recordWin(campaign,stars,this.engine.turn,(prev,next)=>{
          this.wishNote=require('../core/wishes').advance(next,campaign,stars,this.engine.itemsUsed);
          const firstClear=!isCleared(prev,campaign),prevStars=starCount(prev,campaign);
          this.newMedal=!!next.medals[campaign]&&!prev.medals[campaign];
          coins=winReward({stars,firstClear,prevStars});
          if(before.role===0&&firstClear)coins+=5;
          if(before.role===2&&stars===3&&prevStars<3&&!this.engine.itemsUsed)coins+=15;
          if(this.newMedal)coins+=20;
          return coins;
        });
        if(!saved)return;
      }
    }
    // Only apply one-off side effects once the score and payout have committed.
    this.persisted=true;
    MatchSave.clear(this.mode);
    this.engine.personality.save();
    if(this.engine.status==='won'){
      const types=this.engine.cats.map(cat=>cat.type);
      unlockCats(types);
      if(daily||campaign)this.friendReward=require('../core/cafe').matchBond(types,this.mode,undefined,before.role===1);
      if(daily){
        require('../core/tasks').noteDailyWin();
        require('../core/weekly').note(this.engine,stars);
      }else if(campaign){
        this.streetNote=require('../core/street').win(stars);
        require('../core/tasks').noteCampaignWin(stars);
      }
    }
    const judged = evaluateResult({
      status: this.engine.status,
      stars,
      mode: this.mode,
      levelId: this.level.id,
      itemsUsed: this.engine.itemsUsed,
      elapsedMs: this.playMs,
      boss: !!this.level.boss,
      escaped,
      catCount: this.engine.cats.length,
    });
    const after=require('../core/owner').profile();
    if(after.xp>before.xp)this.ownerNote=after.level>before.level?'升级！Lv.'+after.level+' '+after.title:'老板经验 +'+(after.xp-before.xp);
    this.lastReward = { coins, achievements: judged.unlocked || [] };
  }

  currentStars() {
    return this.engine.status === 'won' ? calcStars(this.engine, this.level) : 0;
  }

  gotoResult() {
    if (!this.alive || this.resultSent) return;
    if (this.run || !this.persisted) {
      this.persistResult();
      if (!this.persisted) {
        this.resultDue = Date.now() + 1500;
        this.notice = '保存失败，正在重试';
        return;
      }
      if(this.run){
        this.resultSent=true;
        this.app.navigateTo('endless',{replace:true});
        return;
      }
    }
    this.resultSent = true;
    const escaped = this.engine.cats.filter((cat) => cat.escaped).length;
    const trapped = this.engine.cats.filter((cat) => !cat.escaped && cat.trapped).length;
    this.app.navigateTo('result', {
      replace: true,
      query: {
        levelId: this.level.id,
        status: this.engine.status,
        moves: this.engine.turn,
        stars: this.currentStars(),
        wishNote:this.wishNote,
        streetNote:this.streetNote,
        ownerNote:this.ownerNote,
        shortfall: Math.max(0, (this.level.star3 != null ? this.level.star3 : defaultStarCuts(this.level).star3)
          - this.engine.obstaclesLeft),
        mode: this.mode,
        seed: this.level.dailyKey || this.query.seed || '',
        escaped,
        trapped,
        timedOut: this.engine.message === '围堵超时',
        boxesLeft: this.engine.obstaclesLeft,
        turns: reviewTurns(this.engine),
        newMedal: this.newMedal,
        friendReward: this.friendReward,
        failReview: this.engine.status === 'won' ? '' : this.failReview(),
        coins: (this.lastReward.coins || 0) + this.lastReward.achievements.length * BADGE_COINS
          + (this.friendReward ? this.friendReward.coins : 0),
        achievementCount: this.lastReward.achievements.length,
        elapsed: Math.max(0, Math.round(this.playMs / 1000)),
        target: this.query.target,
        bestMoves: this.mode === 'trial' ? 0 : this.mode === 'challenge' ? duel.best(this.query) : this.mode === 'daily'
          ? (readDaily().bestMoves || 0)
          : bestMovesOf(readProgress(), this.level.id),
        badge: (this.lastReward.achievements[0] && this.lastReward.achievements[0].title) || '',
      },
    });
  }

  undoMove() {
    if (!this.ready || this.paused || this.animating || this.resultDue || this.resultSent) return;
    if (this.engine.status !== 'playing' || this.animating || this.resultDue || this.resultSent) {
      this.notice = '现在不能撤回';
      this.app.render();
      return;
    }
    if (this.engine.undoLeft() <= 0) {
      this.notice = '本局撤回次数已用完';
      this.app.render();
      return;
    }
    if (!this.engine.canUndo()) {
      this.notice = '现在不能撤回';
      this.app.render();
      return;
    }
    if(this.poolBeforeUndo&&!this.refundSpend(this.lastSpend,this.lastSpendKind)){
      this.notice='道具未退回，撤回已取消，请重试';
      this.app.render();
      return;
    }
    this.engine.undo();
    if (this.poolBeforeUndo) {
      this.pool = { ...this.poolBeforeUndo };
      this.poolBeforeUndo = null;
      this.lastSpend = '';
    }
    this.playback = null;
    this.escapeShow = null;
    this.fx = [];
    this.animating = false;
    this.syncVisualFromEngine();
    this.notice = '';
    this.persistMatch();
    playSfx('click');
    this.app.render();
  }

  cellFromTouch(touch) {
    if (!touch || !this.layout) return null;
    return cellFromPoint(this.layout, touch.clientX, touch.clientY, this.level.rows, this.level.cols);
  }

  previewCell(cell) {
    this.hoverCell = cell;
    this.forecast = null;
    if (!cell) return;
    const engine = this.engine;
    const tool = this.selectedTool === 'coffee' ? 'box' : this.selectedTool;
    const { row, col } = cell;
    const check = engine.canPlaceOn(row, col);
    let reason = check.reason;
    let linked = null;
    if (check.ok) {
      if ((tool === 'box' || tool === 'steel') && engine.plateBlocked(row,col)) reason = '闸口有猫，暂时不能落闸';
      if (tool === 'box' && !engine.obstaclesLeft) reason = '纸箱用完了';
      if (this.selectedTool === 'coffee' && this.level.shift && this.level.shift.kind === 'pause' &&
          engine.activeTiles().some(t => t.row === row && t.col === col)) reason = '本步已有暂停，换普通纸箱即可';
      if (tool === 'fish' && engine.fish && !engine.fish.eaten) reason = '场上已经有小鱼干了';
      if (tool !== 'box' && !engine[tool + 'Count']) reason = '该道具已用完';
      if (!reason && tool === 'box' && this.level.shift && this.level.shift.kind === 'pair') {
        const tiles = engine.activeTiles();
        if (tiles.some(t => t.row === row && t.col === col)) {
          linked = tiles.find(t => (t.row !== row || t.col !== col) && engine.canPlaceOn(t.row, t.col).ok);
        }
      }
    }
    const label = this.selectedTool === 'coffee' ? '咖啡纸箱' : { box: '纸箱', steel: '加固箱', fish: '小鱼干', coffee: '咖啡' }[tool];
    this.forecast = {
      valid: !reason, linked,
      text: reason || (linked ? '联动放两箱，滑出棋盘取消' : '松手放' + label + '，滑出棋盘取消'),
    };
  }

  applyTool(engine, row, col) {
    return applyTool(engine, this.selectedTool, row, col);
  }

  onTouchStart(event) {
    if (!this.ready || this.paused || this.briefing || this.engine.status !== 'playing' || this.animating) return;
    const cell = this.cellFromTouch(event.changedTouches && event.changedTouches[0]);
    this.draggingBoard = !!cell;
    if (cell) {
      this.previewCell(cell);
      this.app.render();
    }
  }

  onTouchMove(event) {
    if (!this.draggingBoard) return;
    const next = this.cellFromTouch(event.changedTouches && event.changedTouches[0]);
    const prev = this.hoverCell;
    if ((prev && next && (prev.row !== next.row || prev.col !== next.col)) || (!!prev !== !!next)) {
      this.previewCell(next);
      this.app.render();
    }
  }

  onTouchCancel() {
    this.draggingBoard = false;
    this.previewCell(null);
    this.app.render();
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (this.draggingBoard && !this.cellFromTouch(touch)) {
      this.onTouchCancel();
      return;
    }
    this.draggingBoard = false;
    this.previewCell(null);
    if (!touch || !this.ready) return;
    const x = touch.clientX;
    const y = touch.clientY;

    if (this.engine.status !== 'playing') {
      if (this.resultDue) this.gotoResult();
      else if (this.escapeShow) this.skipEscape();
      return;
    }
    if (this.briefing) {
      if (this.mode !== 'trial') markBriefing(this.briefing.key);
      this.briefing = pendingBriefing(this.level, this.mode);
      this.refreshLayout();
      this.app.render();
      return;
    }

    if (this.paused) {
      if (this.restartConfirm) {
        if (this.inRect(x, y, this.restartStay)) {
          this.restartConfirm = false;
          this.app.render();
          return;
        }
        if (this.inRect(x, y, this.restartGo)) this.confirmRestart();
        return;
      }
      if (this.exitConfirm) {
        if (this.inRect(x, y, this.exitStay)) {
          this.exitConfirm = false;
          this.app.render();
          return;
        }
        if (this.inRect(x, y, this.exitLeave)) {
          this.persistMatch();
          this.app.navigateTo(this.run ? 'endless' : 'home', { replace: true });
        }
        return;
      }
      if (this.inRect(x, y, this.pauseContinue)) {
        this.paused = false;
        this.app.render();
        return;
      }
      if (this.restartConfirm) {
        if (this.inRect(x, y, this.restartStay)) {
          this.restartConfirm = false;
          this.app.render();
          return;
        }
        if (this.inRect(x, y, this.restartGo)) this.confirmRestart();
        return;
      }
      if (this.inRect(x, y, this.pauseRestart)) {
        this.askRestart();
        return;
      }
      if (this.inRect(x, y, this.pauseHome)) {
        this.exitConfirm = true;
        this.app.render();
      }
      return;
    }

    if (this.tutorial && this.tutorialSkip && this.inRect(x, y, this.tutorialSkip)) {
      this.finishTutorial();
      this.app.render();
      return;
    }

    if (this.inRect(x, y, this.layout.pause)) {
      this.paused = true;
      this.app.render();
      return;
    }
    if (this.inRect(x, y, this.layout.restart)) {
      this.askRestart();
      return;
    }
    if (this.layout.undo && this.inRect(x, y, this.layout.undo.hit || this.layout.undo)) {
      this.undoMove();
      return;
    }
    if (this.layout.hint && this.inRect(x, y, this.layout.hint.hit || this.layout.hint)) {
      this.useHint();
      return;
    }
    const tool = (this.layout.tools || []).find((item) => this.inRect(x, y, item.hit || item));
    if (tool) {
      this.selectTool(tool.id);
      return;
    }

    this.handleBoardTap(event);
  }

  fishHint() {
    return this.engine.cats.some(c=>!c.escaped&&this.engine.abilityOn('orangeSleep',c))
      ? '小鱼干只吸引三步内的橘猫' : '本局没有能被鱼干吸引的猫';
  }

  selectTool(id) {
    if ((id==='fish'||id==='steel')&&id===this.selectedTool) id='box';
    if (id === 'fish' && this.engine.fishCount <= 0) {
      this.notice = this.level.id < 4 && this.mode === 'campaign' ? '第 4 关解锁小鱼干' : '小鱼干用完了';
      this.app.render();
      return;
    }
    if (id === 'coffee' && this.engine.coffeeCount <= 0) {
      this.notice = this.level.id < 7 && this.mode === 'campaign' ? '第 7 关解锁咖啡' : '咖啡用完了';
      this.app.render();
      return;
    }
    if (id === 'steel' && this.engine.steelCount <= 0) {
      this.notice = '加固纸箱用完了';
      this.app.render();
      return;
    }
    if (id === 'coffee' && this.selectedTool === 'coffee') id = 'box';
    if (id === 'coffee' && (!this.engine.obstaclesLeft || this.engine.coffeeSkip)) {
      this.notice = !this.engine.obstaclesLeft ? '咖啡需要搭配普通纸箱' : '本步已有暂停，留着咖啡吧';
      this.app.render();
      return;
    }
    this.selectedTool = id;
    this.notice = id === 'fish'
      ? this.fishHint()
      : (id === 'coffee' ? '点空格放纸箱，猫休息一次 · 再点取消' : (id === 'steel' ? '点空格放下加固纸箱，虎哥撞不碎' : ''));
    const step = currentStep(this.tutorial);
    if (step && step.require === 'selectFish' && id === 'fish') this.advanceTutorialStep();
    playSfx('click');
    this.app.render();
  }

  failReview() {
    if (this.engine.message === '围堵超时') return '步数耗尽。回看前几步，试试少用一次道具';
    const escaped = this.engine.cats.find((cat) => cat.escaped);
    if (escaped) {
      const name = (CAT_ROSTER[escaped.type] && CAT_ROSTER[escaped.type].name) || '猫咪';
      return `${name}从第 ${escaped.row + 1} 行第 ${escaped.col + 1} 列逃走了。试试提前封路。`;
    }
    const cat = this.priorityCat();
    const name = (cat && CAT_ROSTER[cat.type] && CAT_ROSTER[cat.type].name) || '最近的猫';
    return `纸箱用完了。下次先截住${name}的最短路线。`;
  }

  recommendCell() {
    const tryCell = (row, col) => {
      if (row < 0 || col < 0 || row >= this.level.rows || col >= this.level.cols) return null;
      const check = this.engine.canPlaceOn(row, col);
      return check.ok && !this.engine.plateBlocked(row,col) ? { row, col } : null;
    };
    const cat = this.priorityCat();
    if (!cat) return null;
    const path = this.engine.findExitPath(cat);
    if (path && path.length >= 2) {
      const next = tryCell(path[1][0], path[1][1]);
      if (next) return next;
    }
    return null;
  }

  priorityCat() {
    const living = this.engine.cats.filter((cat) => !cat.escaped);
    living.sort((a, b) => {
      const pa = this.engine.findExitPath(a);
      const pb = this.engine.findExitPath(b);
      const da = pa ? pa.length : 99;
      const db = pb ? pb.length : 99;
      return da - db;
    });
    return living[0] || this.engine.cats[0];
  }

  syncTutorialHint() {
    const step = currentStep(this.tutorial);
    if (!step) {
      this.guideFinger = null;
      return;
    }
    if (step.require === 'selectFish') {
      this.guideFinger = null;
      return;
    }
    if (step.hint === 'fish' || step.require === 'placeFish') {
      this.guideFinger = this.recommendFishCell();
      return;
    }
    this.guideFinger = step.hint === 'ahead' || step.require === 'place' ? this.recommendCell() : null;
  }

  recommendFishCell() {
    const orange = this.engine.cats.find((cat) => cat.type === 'orange' && !cat.escaped);
    if (!orange) return this.recommendCell();
    const spots = [
      [orange.row, orange.col + 1],
      [orange.row, orange.col - 1],
      [orange.row + 1, orange.col],
      [orange.row - 1, orange.col],
    ];
    for (let i = 0; i < spots.length; i += 1) {
      const [row, col] = spots[i];
      if (this.engine.canPlaceOn(row, col).ok) return { row, col };
    }
    return this.recommendCell();
  }

  noteTutorialProgress() {
    if (!this.tutorial || this.animating) return;
    const step = currentStep(this.tutorial);
    if (!step) return;
    if (step.require === 'waitBolt') {
      const flash = this.engine.cats.find((cat) => cat.type === 'black' && cat.telegraph === 'bolt');
      if (flash) this.advanceTutorialStep();
    }
    if (step.require === 'win' && this.engine.status === 'won') {
      this.finishTutorial();
    }
  }

  advanceTutorialStep() {
    if (!this.tutorial) return;
    this.tutorial.index += 1;
    if (this.tutorial.index >= this.tutorial.steps.length) {
      this.finishTutorial();
      return;
    }
    this.syncTutorialHint();
    this.refreshLayout();
  }

  finishTutorial() {
    if (this.level && this.level.id) markDone(this.level.id);
    this.tutorial = null;
    this.guideFinger = null;
    this.refreshLayout();
  }

  updateIdleMood(now) {
    if (!this.engine || this.engine.status !== 'playing' || this.paused || this.animating) return;
    if (this.tutorial || this.briefing) return;
    if (this.idleSpoken || now - this.lastActionAt < 8000) return;
    this.idleSpoken = true;
    this.engine.cats.forEach((cat) => {
      if (cat.escaped || cat.sleeping) return;
      cat.yawning = cat.type === 'orange';
      cat.pose = cat.type === 'orange' ? 'yawn' : 'idle';
      this.engine.speak(cat, 'bored');
    });
    this.syncVisualFromEngine();
  }

  buzz() {
    if (!readSettings().vibrate) return;
    try {
      if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });
    } catch (error) {
      // ignore
    }
  }

  inRect(x, y, rect) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  render(ctx) {
    const layout = this.layout || this.computeLayout();
    const { w, h } = layout;
    const desk = this.level && this.level.chapter === 2 ? this.images.ch2_game : this.images.match_desk;
    if (this.level && this.level.chapter === 3) {
      drawSkyline(ctx, w, h);
    } else if (desk) {
      const ratio = Math.max(w / desk.width, h / desk.height);
      const dw = desk.width * ratio;
      const dh = desk.height * ratio;
      ctx.drawImage(desk, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      this.drawBackground(ctx, w, h);
    }

    if (this.loadError) {
      this.drawText(ctx, this.loadError, w / 2, h / 2, { size: 18, bold: true });
      return;
    }
    if (!this.ready) {
      this.drawText(ctx, '正在布置办公室...', w / 2, h / 2, { size: 18, bold: true });
      return;
    }

    this.drawHud(ctx);
    if (this.level.chapter === 3 && !this.skillCardVisible()) {
      const gap = layout.boardFrame.y - layout.navBottom;
      if (gap > 46) {
        const caption = this.level.name.split('：').pop();
        const label = this.personal ? `${caption}  ·  金章 ≤ ${this.level.medalMoves} 步` : caption;
        this.drawText(ctx, label, w / 2, layout.navBottom + gap / 2,
          { size: 15, bold: true, color: '#FFF1C5' });
      }
    }
    if (this.skillCardVisible()) this.drawSkillCard(ctx);
    this.drawBoard(ctx);
    if (this.engine.status === 'playing') {
      this.drawTurnStats(ctx);
      this.drawHintBar(ctx);
      this.drawTray(ctx);
      if (this.guideFinger) this.drawFinger(ctx);
    }
    if (this.paused) this.drawPause(ctx);
  }

  drawMintFrame(ctx, frame, innerFill) {
    if (!frame) return;
    ctx.save();
    ctx.fillStyle = 'rgba(96, 61, 50, 0.18)';
    ctx.beginPath();
    ctx.roundRect(frame.x + 2, frame.y + 6, frame.w, frame.h, 22);
    ctx.fill();
    const grad = ctx.createLinearGradient(frame.x, frame.y, frame.x, frame.y + frame.h);
    const night = this.level.chapter === 3;
    grad.addColorStop(0, night ? '#E6DCFF' : '#9BE7C8');
    grad.addColorStop(0.45, night ? '#BFA2FC' : '#62D6A4');
    grad.addColorStop(1, night ? '#8660C4' : '#2CA478');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(frame.x, frame.y, frame.w, frame.h, 22);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.roundRect(frame.x + 4, frame.y + 3, frame.w - 8, Math.max(8, frame.h * 0.18), 16);
    ctx.fill();
    ctx.fillStyle = innerFill || '#F6E2C2';
    ctx.beginPath();
    ctx.roundRect(frame.x + 6, frame.y + 6, frame.w - 12, frame.h - 12, 16);
    ctx.fill();
    ctx.restore();
  }

  drawCreamCard(ctx, rect, radius) {
    ctx.save();
    ctx.fillStyle = 'rgba(96, 61, 50, 0.16)';
    ctx.beginPath();
    ctx.roundRect(rect.x + 1, rect.y + 5, rect.w, rect.h, radius);
    ctx.fill();
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius);
    ctx.fill();
    ctx.strokeStyle = '#F0D7BE';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.roundRect(rect.x + 8, rect.y + 4, rect.w - 16, 10, 8);
    ctx.fill();
    ctx.restore();
  }

  wrapText(ctx, text, maxWidth, maxLines) {
    const source = String(text || '');
    const lines = [];
    let current = '';
    for (let i = 0; i < source.length; i += 1) {
      const next = current + source[i];
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = source[i];
        if (lines.length >= maxLines) break;
      } else {
        current = next;
      }
    }
    if (lines.length < maxLines && current) lines.push(current);
    if (lines.length === maxLines && source.length > lines.join('').length) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = `${last.slice(0, Math.max(0, last.length - 1))}…`;
    }
    return lines;
  }

  skillKeywords() {
    return ['连走两格', '小鱼干', '加固纸箱', '加固箱', '假动作', '出口', '闪电', '咖啡', '纸箱', '电梯'];
  }

  drawMarkedLine(ctx, text, x, y, maxWidth, size) {
    const keywords = this.skillKeywords();
    const parts = [];
    let rest = String(text || '');
    while (rest) {
      let hit = null;
      let hitAt = rest.length;
      keywords.forEach((word) => {
        const at = rest.indexOf(word);
        if (at >= 0 && at < hitAt) {
          hit = word;
          hitAt = at;
        }
      });
      if (!hit) {
        parts.push({ text: rest, hot: false });
        break;
      }
      if (hitAt > 0) parts.push({ text: rest.slice(0, hitAt), hot: false });
      parts.push({ text: hit, hot: true });
      rest = rest.slice(hitAt + hit.length);
    }
    ctx.save();
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cursor = x;
    parts.forEach((part) => {
      ctx.font = `bold ${size}px sans-serif`;
      ctx.fillStyle = part.hot ? '#C45A2A' : '#603D32';
      ctx.fillText(part.text, cursor, y);
      cursor += ctx.measureText(part.text).width;
      if (cursor - x > maxWidth) return;
    });
    ctx.restore();
  }

  skillCardContent() {
    if (this.tutorial) {
      const step = currentStep(this.tutorial) || {};
      return {
        title: step.title || '技能教学',
        text: step.text || '',
        catType: this.tutorialCatType(),
        badge: this.tutorialBadge(),
        skip: '跳过',
      };
    }
    if (this.briefing) {
      return {
        title: this.briefing.title || '新情况',
        text: this.briefing.text || '',
        catType: this.briefingCatType(),
        badge: this.briefingBadge(),
        skip: '继续',
      };
    }
    return null;
  }

  tutorialCatType() {
    const id = this.level && this.level.id;
    const step = currentStep(this.tutorial);
    if (id === 5 || (id === 4 && step && /黑闪|闪电/.test(`${step.title}${step.text}`))) return 'black';
    const first = this.engine && this.engine.cats && this.engine.cats[0];
    return (first && first.type) || 'orange';
  }

  tutorialBadge() {
    const type = this.tutorialCatType();
    if (type === 'black') return this.images.fx_bolt;
    if (type === 'orange') return this.images.fish_tool;
    return this.images.fx_bolt;
  }

  briefingCatType() {
    const key = this.briefing && this.briefing.key;
    if (key === 'tiger' || key === 'steel' || key === 'boss_pack') return 'tiger';
    if (key === 'snow') return 'snow';
    if (key === 'milk') return 'milk';
    const first = this.engine && this.engine.cats && this.engine.cats[0];
    return (first && first.type) || 'orange';
  }

  briefingBadge() {
    const key = this.briefing && this.briefing.key;
    if (key === 'coffee') return this.images.coffee_tool;
    if (key === 'steel') return this.images.steel_tool;
    if (key === 'tiger' || key === 'boss_pack') return this.images.steel_tool || this.images.fx_bolt;
    return this.images.fx_bolt;
  }

  portraitImage(catType) {
    const key = CAT_SPRITE_KEY[catType] || 'orange';
    return this.images[`portrait_${key}`] || this.images[`${key}_idle`];
  }

  drawSkillCard(ctx) {
    const card = this.layout.skill;
    const content = this.skillCardContent();
    if (!card || !content) return;
    this.drawCreamCard(ctx, card, 20);
    const portrait = this.portraitImage(content.catType);
    const box = Math.min(card.h - 12, this.layout.compact ? 62 : 72);
    const px = card.x + 8;
    const py = card.y + (card.h - box) / 2;
    if (portrait) {
      const scale = Math.min(box / portrait.width, box / portrait.height);
      const dw = portrait.width * scale;
      const dh = portrait.height * scale;
      ctx.drawImage(portrait, px + (box - dw) / 2, py + (box - dh) / 2, dw, dh);
    }
    if (content.badge) {
      const badge = Math.max(18, box * 0.32);
      this.drawContain(ctx, content.badge, { x: px + box - badge + 2, y: py - 2, w: badge, h: badge });
    }
    const textX = px + box + 8;
    const skip = this.layout.skip;
    const textW = (skip ? skip.x : card.x + card.w) - textX - 8;
    ctx.save();
    ctx.font = `bold ${this.layout.compact ? 15 : 17}px sans-serif`;
    const titleLine = this.wrapText(ctx, content.title, textW, 1)[0] || content.title;
    ctx.restore();
    this.drawText(ctx, titleLine, textX, card.y + (this.layout.compact ? 22 : 24), {
      size: this.layout.compact ? 15 : 17,
      bold: true,
      color: '#603D32',
      align: 'left',
    });
    ctx.save();
    ctx.font = `bold ${this.layout.compact ? 12 : 13}px sans-serif`;
    const lines = this.wrapText(ctx, content.text, textW, 2);
    ctx.restore();
    lines.forEach((line, index) => {
      this.drawMarkedLine(ctx, line, textX, card.y + (this.layout.compact ? 44 : 50) + index * 16, textW, this.layout.compact ? 12 : 13);
    });
    if (skip) {
      this.tutorialSkip = skip;
      this.drawText(ctx, content.skip, skip.x + skip.w / 2, skip.y + skip.h / 2, {
        size: 12,
        color: '#B7A79F',
      });
    }
  }

  hintContent() {
    if (this.forecast) return { text: this.forecast.text, icon: this.images.tool };
    if (this.notice) {
      return { text: this.notice, icon: this.hintIconForNotice() };
    }
    const step = currentStep(this.tutorial);
    if (step) {
      if (step.require === 'selectFish') return { text: '先点底部的小鱼干', icon: this.images.fish_tool };
      if (step.require === 'placeFish') return { text: '点空格放下小鱼干', icon: this.images.fish_tool };
      if (step.require === 'waitBolt') return { text: '先放纸箱，等黑闪亮起闪电', icon: this.images.fx_bolt };
      if (step.require === 'place') return { text: '点空格放下纸箱', icon: this.images.tool };
      return { text: step.text || '继续拦截猫咪', icon: this.images.tool };
    }
    if (this.briefing) {
      return { text: '看完说明后点击继续', icon: this.briefingBadge() };
    }
    if (this.selectedTool === 'fish') return { text: this.fishHint(), icon: this.images.fish_tool };
    if (this.selectedTool === 'coffee') return { text: '点空格放纸箱，猫休息一次 · 再点取消', icon: this.images.coffee_tool };
    if (this.selectedTool === 'steel') return { text: '点空格放下加固纸箱，虎哥撞不碎', icon: this.images.steel_tool };
    const skillHint = this.skillHintText();
    if (skillHint) {
      const flash = this.engine.cats.find((cat) => cat.type === 'black' && cat.telegraph === 'bolt');
      return { text: skillHint, icon: flash ? this.images.fx_bolt : this.images.steel_tool };
    }
    if (this.engine.eventBubble || this.engine.pendingEvent) {
      const kind = this.engine.pendingEvent || this.lastWorldName || '';
      return {
        text: this.engine.eventBubble || this.engine.eventNotice,
        icon: (kind && this.images[`event_${kind}`]) || this.images.tool,
      };
    }
    if (this.hintCell && Date.now() < this.hintUntil) {
      return { text: '试试发光的格子', icon: this.images.hint_tool };
    }
    if (this.engine.activeTiles().length) return { text: this.level.shift.tip, icon: this.images.tool };
    if (this.level.boosts) return { text: '紫色箭头多走一格，黑闪多走两格', icon: this.images.fx_bolt };
    return { text: '按住选格，松手放箱，滑出取消', icon: this.images.tool };
  }

  hintIconForNotice() {
    const text = this.notice || '';
    if (/鱼/.test(text)) return this.images.fish_tool;
    if (/咖啡/.test(text)) return this.images.coffee_tool;
    if (/加固/.test(text)) return this.images.steel_tool;
    if (/提示/.test(text)) return this.images.hint_tool;
    if (/闪电|黑闪/.test(text)) return this.images.fx_bolt;
    return this.images.tool;
  }

  drawHintBar(ctx) {
    const bar = this.layout.hintBar;
    if (!bar) return;
    this.drawCreamCard(ctx, bar, bar.h / 2);
    const content = this.hintContent();
    const icon = content.icon;
    const iconSize = Math.min(26, bar.h - 8);
    const iconX = bar.x + 10;
    const iconY = bar.y + (bar.h - iconSize) / 2;
    if (icon) this.drawContain(ctx, icon, { x: iconX, y: iconY, w: iconSize, h: iconSize });
    const textX = iconX + iconSize + 8;
    const textW = bar.x + bar.w - textX - 10;
    ctx.save();
    ctx.font = `bold ${this.layout.compact ? 12 : 13}px sans-serif`;
    const line = this.wrapText(ctx, content.text, textW, 1)[0] || '';
    ctx.restore();
    this.drawMarkedLine(ctx, line, textX, bar.y + bar.h / 2, textW, this.layout.compact ? 12 : 13);
  }

  trayItemState(id) {
    if (id === 'undo') {
      const enabled = this.engine.canUndo() && !this.animating && !this.resultDue;
      return { count: this.engine.undoLeft(), disabled: !enabled, selected: false, name: '撤回' };
    }
    if (id === 'hint') {
      const left = this.personal ? this.hintStock : (this.freeHint || 0);
      return { count: left, disabled: left <= 0 || this.animating, selected: false, name: '提示' };
    }
    if (id === 'box') {
      return {
        count: this.engine.obstaclesLeft,
        disabled: this.engine.obstaclesLeft <= 0,
        selected: this.selectedTool === 'box',
        name: '纸箱',
      };
    }
    if (id === 'fish') {
      return {
        count: this.engine.fishCount,
        disabled: this.engine.fishCount <= 0,
        selected: this.selectedTool === 'fish',
        name: '小鱼干',
      };
    }
    if (id === 'coffee') {
      return {
        count: this.engine.coffeeCount,
        disabled: this.engine.coffeeCount <= 0,
        selected: this.selectedTool === 'coffee',
        name: '咖啡',
      };
    }
    return {
      count: this.engine.steelCount,
      disabled: this.engine.steelCount <= 0,
      selected: this.selectedTool === 'steel',
      name: '加固箱',
    };
  }

  trayItemIcon(id) {
    if (id === 'box') return this.images.tool;
    if (id === 'fish') return this.images.fish_tool;
    if (id === 'coffee') return this.images.coffee_tool;
    if (id === 'steel') return this.images.steel_tool || this.images.tool;
    if (id === 'hint') return this.images.hint_tool;
    if (id === 'undo') return this.images.undo_tool || null;
    return null;
  }

  drawUndoGlyph(ctx, item, disabled) {
    ctx.save();
    ctx.globalAlpha = disabled ? 0.45 : 1;
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const r = item.w * 0.46;
    const grad = ctx.createLinearGradient(item.x, item.y, item.x, item.y + item.h);
    grad.addColorStop(0, '#A3DFFF');
    grad.addColorStop(0.5, '#68BDF5');
    grad.addColorStop(1, '#368DD4');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy + 1, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.4, item.w * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.42, Math.PI * 0.15, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.18, cy - r * 0.42);
    ctx.lineTo(cx - r * 0.48, cy - r * 0.18);
    ctx.lineTo(cx - r * 0.08, cy - r * 0.08);
    ctx.stroke();
    ctx.restore();
  }

  drawCountBadge(ctx, item, count, disabled) {
    const r = Math.max(10, Math.min(13, item.w * 0.24));
    const cx = item.x + item.w - 3;
    const cy = item.y + item.h - 3;
    ctx.save();
    ctx.globalAlpha = disabled ? 0.7 : 1;
    ctx.fillStyle = disabled ? '#E7DDD4' : '#FFE0B8';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = disabled ? '#B7A79F' : '#E07A2F';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = `bold ${Math.max(11, Math.floor(r + 1))}px sans-serif`;
    ctx.fillStyle = disabled ? '#6E625C' : '#603D32';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), cx, cy + 0.5);
    ctx.restore();
  }

  drawTray(ctx) {
    const tray = this.layout.tray;
    if (!tray) return;
    this.drawMintFrame(ctx, tray, '#FFF8EE');
    (this.layout.trayItems || []).forEach((item) => {
      const state = this.trayItemState(item.id);
      const scale = state.selected ? 1.06 : 1;
      const dw = item.w * scale;
      const dh = item.h * scale;
      const dx = item.x - (dw - item.w) / 2;
      const dy = item.y - (dh - item.h) / 2;
      ctx.save();
      ctx.globalAlpha = state.disabled ? 0.45 : 1;
      if (state.selected) {
        ctx.strokeStyle = '#FF9147';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(dx - 3, dy - 3, dw + 6, dh + 6, 14);
        ctx.stroke();
      }
      const icon = this.trayItemIcon(item.id);
      if (icon) {
        this.drawContain(ctx, icon, { x: dx, y: dy, w: dw, h: dh });
      } else if (item.id === 'undo') {
        this.drawUndoGlyph(ctx, { x: dx, y: dy, w: dw, h: dh }, state.disabled);
      }
      ctx.restore();
      this.drawCountBadge(ctx, { x: dx, y: dy, w: dw, h: dh }, state.count, state.disabled);
      this.drawText(ctx, state.name, item.x + item.w / 2, item.nameY, {
        size: this.layout.compact ? 10 : 11,
        bold: true,
        color: state.disabled ? '#B7A79F' : '#603D32',
      });
    });
  }

  drawOrderBadge(ctx, x, y, cell, value) {
    const r = orderRadius(cell);
    ctx.save();
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E07A2F';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `bold ${Math.max(12, Math.floor(r * 1.2))}px sans-serif`;
    ctx.fillStyle = '#603D32';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), x, y + 0.5);
    ctx.restore();
  }

  levelTitleText() {
    if (this.run) return this.run.floor + '层 · ' + (this.level.limit ? '余' + Math.max(0,this.level.limit-this.engine.turn) + '步' : this.level.boss ? '主管' : '无尽');
    if (this.level.limit) return this.level.id + '关 · 余' + Math.max(0,this.level.limit - this.engine.turn) + '步';
    if (this.mode === 'trial') return `试玩 ${this.level.id}`;
    if (this.level.chapter === 3 && this.mode === 'campaign') return `夜班 ${this.level.id}`;
    const chapterTitle = this.level.chapter === 2
      ? `大厂 ${this.level.id}`
      : `第 ${this.level.id} 关`;
    if (this.mode === 'daily') return '今日挑战';
    if (this.mode === 'challenge') return '比拼 ' + this.level.id;
    if (this.level.boss) return `${chapterTitle}`;
    return chapterTitle;
  }

  drawTurnStats(ctx) {
    const { w, boardFrame, hintBar } = this.layout;
    const base = boardFrame.y + boardFrame.h;
    const space = hintBar.y - base;
    if (space < 46) return;
    const cy = base + space / 2;
    const target = this.level.star3 != null ? this.level.star3 : defaultStarCuts(this.level).star3;
    const untilEvent = 4 - this.engine.turn % 4;
    const eventNames = { boss: '巡查', delivery: '外卖', printer: '卡纸', supply: '补给' };
    const upcoming = this.engine.eventsOn && eventNames[this.engine.eventKindAt(this.engine.turn + untilEvent)];
    const labels = [
      this.level.medalMoves && this.personal ? `金章 ${this.engine.turn}/${this.level.medalMoves} 步` : `已走 ${this.engine.turn} 步`,
      this.run ? '已过 ' + (this.run.floor - 1) + ' 层' : this.query.target ? `好友 ${this.query.target} 步` : `三星留 ${target} 箱`,
      this.engine.eventsOn ? `${untilEvent} 步后${upcoming || '事件'}` : `剩余 ${this.engine.obstaclesLeft} 箱`,
    ];
    const width = Math.min(324, w - 46);
    this.drawCreamCard(ctx, { x: (w - width) / 2, y: cy - 16, w: width, h: 32 }, 16);
    labels.forEach((label, i) => {
      this.drawText(ctx, label, w / 2 + (i - 1) * width / 3, cy, {
        size: w < 360 ? 11 : 13, bold: true,
        color: i === 1 ? (this.engine.obstaclesLeft >= target ? '#11634E' : '#AE4026') : '#603D32',
      });
    });
  }

  drawHud(ctx) {
    const { pause, restart, title } = this.layout;
    this.drawContain(ctx, this.images.pause, pause);
    this.drawContain(ctx, this.images.restart, restart);
    this.drawContain(ctx, this.images.level, title);
    const titleText = this.levelTitleText();
    const titleSize = title.w < 120 ? 13 : (this.level.boss ? 14 : 16);
    this.drawText(ctx, titleText, title.x + title.w * 0.5, title.y + title.h * 0.64, {
      size: titleSize,
      bold: true,
      color: '#603D32',
    });
  }

  askRestart() {
    if (this.animating || this.resultDue || this.resultSent) return;
    this.paused = true;
    this.restartConfirm = true;
    this.app.render();
  }

  confirmRestart() {
    if (this.run) {
      if (!Endless.abandon(this.run,this.engine.turn)) {
        this.restartConfirm = this.paused = false;
        this.notice = '保存失败，请重试';
        return;
      }
      this.skipPersist = true;
      this.app.navigateTo('endless', { replace:true });
      return;
    }
    this.skipPersist = true;
    MatchSave.clear(this.mode);
    this.app.restartCurrent();
  }

  useHint() {
    if (this.animating || this.paused || this.engine.status !== 'playing') return;
    if (this.run || this.mode === 'challenge') {
      this.notice = this.run ? '无尽挑战不提供提示' : '同关比拼不提供提示';
      this.app.render();
      return;
    }
    const cell = this.recommendCell();
    if (!cell) {
      this.notice = '暂时没找到安全落点，本次不扣次数';
      this.app.render();
      return;
    }
    if (this.personal) {
      if (!consumeItem('hint', 1)) {
        this.hintStock=readInventory().hint;
        this.notice = this.hintStock?'保存失败，请重试':'提示用完了，去仓库补充';
        this.app.render();
        return;
      }
      this.hintStock=readInventory().hint;
    } else if ((this.freeHint || 0) <= 0) {
      this.notice = '本局提示已经用过了';
      this.app.render();
      return;
    } else {
      this.freeHint -= 1;
    }
    this.persistMatch();
    this.hintCell = cell;
    this.hintUntil = Date.now() + 4000;
    this.notice = '试试发光的格子';
    playSfx('click');
    this.app.render();
  }

  drawBoard(ctx) {
    const { boardX, boardY, boardW, boardH, cell, boardFrame } = this.layout;
    ctx.save();
    this.drawMintFrame(ctx, boardFrame, this.level.chapter === 3 ? '#D9D0FA' : (this.level.chapter === 2 ? '#D7F3EA' : '#F4E2C4'));

    const boardImage = this.level.chapter === 2 ? (this.images.ch2_board7 || this.images.board7) : this.images.board7;
    const tileImage = this.level.chapter === 2 ? (this.images.ch2_tile || this.images.tile) : this.images.tile;
    if (this.level.chapter === 3) {
      for (let row = 0; row < this.level.rows; row += 1) {
        for (let col = 0; col < this.level.cols; col += 1) {
          const x = boardX + cell * col + 1.5;
          const y = boardY + cell * row + 1.5;
          ctx.fillStyle = (row + col) % 2 ? '#FFF4DD' : '#FFFBF2';
          ctx.beginPath();
          ctx.roundRect(x, y, cell - 3, cell - 3, 7);
          ctx.fill();
        }
      }
    } else if (this.level.rows === 7 && this.level.cols === 7 && boardImage) {
      ctx.drawImage(boardImage, boardX, boardY, boardW, boardH);
    } else {
      const gap = 4;
      for (let row = 0; row < this.level.rows; row += 1) {
        for (let col = 0; col < this.level.cols; col += 1) {
          ctx.drawImage(
            tileImage,
            boardX + col * cell + gap / 2,
            boardY + row * cell + gap / 2,
            cell - gap,
            cell - gap
          );
        }
      }
    }

    for (let row = 0; row < this.level.rows; row += 1) {
      for (let col = 0; col < this.level.cols; col += 1) {
        const cellKey = `${row},${col}`;
        const cx = boardX + col * cell + cell / 2;
        const cy = boardY + row * cell + cell / 2;
        if (this.engine.glass.has(cellKey)) drawOfficeTile(ctx, 'glass', cx, cy, cell);
        if (this.engine.plate === cellKey && !this.engine.spentTiles.has(cellKey)) drawOfficeTile(ctx, 'plate', cx, cy, cell);
        if (this.engine.gates.has(cellKey)) drawOfficeTile(ctx, this.displayBlocks.has(cellKey) ? 'closed' : 'gate', cx, cy, cell);
        if (this.engine.boosts.has(cellKey) && !this.displayBlocks.has(cellKey)) {
          drawBoost(ctx, cx, cy, cell);
        }
        if (this.engine.exitSet.has(cellKey)) {
          this.drawCentered(ctx, this.images.exit, cx, cy, cell * 0.92);
        }
        if (this.furnitureMap[cellKey]) {
          this.drawCentered(ctx, this.images[this.furnitureMap[cellKey]], cx, cy, cell * 0.9);
        }
        if (this.engine.portals[cellKey]) {
          const open = this.engine.elevatorOpen(row, col);
          const sprite = open ? (this.images.elevator_open || this.images.elevator_closed) : this.images.elevator_closed;
          if (sprite) {
            this.drawCentered(ctx, sprite, cx, cy, cell * 0.92);
          } else {
            ctx.save();
            ctx.fillStyle = 'rgba(104, 189, 245, 0.35)';
            ctx.beginPath();
            ctx.arc(cx, cy, cell * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            this.drawText(ctx, '梯', cx, cy, { size: Math.max(11, Math.floor(cell * 0.28)), bold: true, color: '#2F6FA8' });
          }
        }
      }
    }

    (this.engine.movers || []).forEach((mover) => {
      const target = this.engine.plannedMoverTarget(mover);
      if (target && !target.wait) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 196, 72, 0.9)';
        ctx.lineWidth = 3;
        ctx.strokeRect(
          boardX + target.col * cell + 3,
          boardY + target.row * cell + 3,
          cell - 6,
          cell - 6
        );
        ctx.restore();
      }
      const cx = boardX + mover.col * cell + cell / 2;
      const cy = boardY + mover.row * cell + cell / 2;
      this.drawCentered(ctx, this.images.mover_desk || this.images.cabinet, cx, cy, cell * 0.9);
    });
    this.engine.activeTiles().forEach(({ row, col }) => {
      if (!this.engine.canPlaceOn(row, col).ok) return;
      const cx = boardX + (col + 0.5) * cell;
      const cy = boardY + (row + 0.5) * cell;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - cell * 0.32, cy - cell * 0.32, cell * 0.64, cell * 0.64, cell * 0.19);
      ctx.fillStyle = '#197864';
      ctx.fill();
      ctx.strokeStyle = '#CDFFE7';
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawText(ctx, this.level.shift.mark, cx, cy, { size: cell * 0.34, bold: true, color: '#FFFFFF' });
      ctx.restore();
    });
    if (this.engine.pendingEventCell) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 196, 72, 0.28)';
      ctx.fillRect(
        boardX + this.engine.pendingEventCell.col * cell + 2,
        boardY + this.engine.pendingEventCell.row * cell + 2,
        cell - 4,
        cell - 4
      );
      ctx.restore();
    }
    if (this.engine.jam) {
      const cx = boardX + this.engine.jam.col * cell + cell / 2;
      const cy = boardY + this.engine.jam.row * cell + cell / 2;
      this.drawCentered(ctx, this.images.event_printer || this.images.printer, cx, cy, cell * 0.72);
    }

    for (let row = 0; row < this.level.rows; row += 1) {
      for (let col = 0; col < this.level.cols; col += 1) {
        const cellKey = `${row},${col}`;
        const cx = boardX + col * cell + cell / 2;
        const cy = boardY + row * cell + cell / 2;
        if (this.displayBlocks.has(cellKey) && !this.engine.gates.has(cellKey)) {
          const tiger = this.engine.cats.find((cat) => cat.charging && cat.smashTarget && cat.smashTarget[0] === row && cat.smashTarget[1] === col);
          const steel = this.engine.isSteelBox(row, col);
          const image = tiger
            ? (this.images.fx_box || this.images.box)
            : (steel ? (this.images.steel_box || this.images.box) : this.images.box);
          this.drawCentered(ctx, image, cx, cy, cell * 0.86);
        }
      }
    }

    if (this.displayFish) {
      const fx = boardX + this.displayFish.col * cell + cell / 2;
      const fy = boardY + this.displayFish.row * cell + cell / 2;
      this.drawCentered(ctx, this.images.fx_fish, fx, fy, cell * 0.42);
    }
    if (this.displayCoffee) {
      const cx = boardX + this.displayCoffee.col * cell + cell / 2;
      const cy = boardY + this.displayCoffee.row * cell + cell / 2;
      this.drawCentered(ctx, this.images.coffee_board, cx+cell*.23, cy-cell*.24, cell * 0.48);
    }

    if (this.hintCell && Date.now() < this.hintUntil) {
      ctx.save();
      ctx.fillStyle = 'rgba(88, 196, 122, 0.42)';
      ctx.fillRect(
        boardX + this.hintCell.col * cell + 2,
        boardY + this.hintCell.row * cell + 2,
        cell - 4,
        cell - 4
      );
      ctx.restore();
    }
    if (this.hoverCell) {
      this.drawHoverCell(ctx, this.hoverCell.row, this.hoverCell.col, boardX, boardY, cell);
    }

    this.fx.forEach((item) => {
      const image = this.images[`fx_${item.name}`];
      if (!image) return;
      const cx = boardX + item.col * cell + cell / 2;
      const cy = boardY + item.row * cell + cell / 2;
      const fade = Math.max(0.2, Math.min(1, (item.until - Date.now()) / 210));
      ctx.save();
      ctx.globalAlpha = item.name === 'debris' ? fade : 1;
      this.drawCentered(ctx, image, cx, cy - (item.name === 'sleep' ? cell * 0.28 : 0), cell * item.scale);
      ctx.restore();
    });

    const speakers = [];
    const occupied = this.engine.cats.some(cat => cat.taunt) ? [] : null;
    const reach = cell * 0.36 + orderRadius(cell) + 1;
    const order = this.engine.sortCats(this.engine.cats.filter((cat) => !cat.escaped && cat.type !== 'tiger' && cat.type !== 'snow'))
      .concat(this.engine.sortCats(this.engine.cats.filter((cat) => cat.type === 'tiger' && !cat.escaped)))
      .concat(this.engine.sortCats(this.engine.cats.filter((cat) => cat.type === 'snow' && !cat.escaped)));
    for (const cat of this.engine.cats) {
      const vis = this.visual[cat.id];
      if (!vis || vis.gone) continue;
      const cx = boardX + vis.col * cell + cell / 2;
      const cy = boardY + vis.row * cell + cell / 2;
      this.drawCat(ctx, cx, cy, cell, cat, vis);
      if (occupied) occupied.push({ x: cx - reach, y: cy - reach, w: 2 * reach, h: reach + cell * 0.46 });
      if (cat.taunt) speakers.push({ cx, cy, text: cat.taunt });
      if (vis.brewUntil > Date.now() && this.images.coffee_tool) {
        this.drawCentered(ctx, this.images.coffee_tool, cx - cell*.29, cy - cell*.36, cell*.42);
      }
      const index = order.findIndex((item) => item.id === cat.id);
      if (index >= 0) {
        this.drawOrderBadge(ctx, cx + cell * 0.34, cy - cell * 0.36, cell, index + 1);
      }
    }
    for (const speaker of speakers) this.drawBubble(ctx, speaker, occupied);
    ctx.restore();
  }

  skillHintText() {
    const flash = this.engine.cats.find((cat) => cat.type === 'black' && cat.telegraph === 'bolt');
    if (flash) return '黑闪下回合会连走两格';
    const tiger = this.engine.cats.find((cat) => cat.charging);
    if (tiger) return '虎哥正在蓄力，下回合会撞箱';
    return '';
  }

  drawHoverCell(ctx, row, col, boardX, boardY, cell) {
    const valid = this.forecast && this.forecast.valid;
    ctx.save();
    ctx.fillStyle = valid ? 'rgba(255, 196, 72, 0.38)' : 'rgba(196, 90, 42, 0.32)';
    ctx.fillRect(boardX + col * cell + 2, boardY + row * cell + 2, cell - 4, cell - 4);
    if (!valid) {
      this.drawText(ctx, '×', boardX + col * cell + cell / 2, boardY + row * cell + cell / 2, {
        size: Math.max(14, Math.floor(cell * 0.36)),
        bold: true,
        color: '#C45A2A',
      });
    } else if (this.selectedTool === 'fish' || this.selectedTool === 'coffee') {
      if (this.selectedTool === 'coffee' && this.images.box) {
        this.drawCentered(ctx, this.images.box, boardX + (col + .46)*cell, boardY + (row + .55)*cell, cell*.8);
        this.drawCentered(ctx, this.images.coffee_tool, boardX + (col + .72)*cell, boardY + (row + .28)*cell, cell*.45);
        ctx.restore();
        return;
      }
      const icon = this.images[this.selectedTool + '_tool'];
      if (icon) this.drawCentered(ctx, icon, boardX + (col + 0.5) * cell, boardY + (row + 0.5) * cell, cell * 0.7);
    } else if ((this.selectedTool === 'box' && this.images.box) || (this.selectedTool === 'steel' && (this.images.steel_box || this.images.box))) {
      ctx.globalAlpha = 0.55;
      const preview = this.selectedTool === 'steel' ? (this.images.steel_box || this.images.box) : this.images.box;
      this.drawCentered(ctx, preview, boardX + col * cell + cell / 2, boardY + row * cell + cell / 2, cell * 0.72);
      const linked = this.forecast.linked;
      if (linked) {
        this.drawCentered(ctx, preview, boardX + (linked.col + 0.5) * cell, boardY + (linked.row + 0.5) * cell, cell * 0.72);
      }
    }
    ctx.restore();
  }

  emotionKey(cat) {
    const key = this.spriteKey(cat);
    return key === 'orange' || key === 'milk' || key === 'rice' || key === 'flash' || key === 'tiger' ? key : null;
  }

  flashSkillImage(vis) {
    if (this.reducedMotion) return this.images.flash_skill_4 || this.images.flash_skill_1;
    const elapsed = Math.max(0, (this.now || Date.now()) - (vis.flashSkillStart || 0));
    let passed = 0;
    for (let i = 0; i < FLASH_SKILL_MS.length; i += 1) {
      passed += FLASH_SKILL_MS[i];
      if (elapsed < passed) return this.images[`flash_skill_${i + 1}`];
    }
    return this.images.flash_skill_4 || this.images.flash_idle;
  }

  catNearExit(cat) {
    if (!this.engine || cat.escaped || cat.trapped || cat.sleeping) return false;
    const path = this.engine.findExitPath(cat);
    return !!(path && path.length >= 2 && path.length <= 3);
  }

  catOneStepFromExit(cat) {
    if (!this.engine || cat.escaped || cat.trapped || cat.sleeping) return false;
    const path = this.engine.findExitPath(cat);
    return !!(path && path.length === 2);
  }

  noteWave(cat, vis) {
    if (!vis) return;
    this.waveZone = this.waveZone || {};
    const oneStep = this.catOneStepFromExit(cat);
    if (!oneStep) {
      this.waveZone[cat.id] = false;
      vis.waveUntil = 0;
      return;
    }
    if (this.waveZone[cat.id]) return;
    this.waveZone[cat.id] = true;
    vis.pose = 'wave';
    vis.waveUntil = Date.now() + (this.reducedMotion ? 120 : 500);
    if (!this.waveSfxAt || Date.now() - this.waveSfxAt > 400) {
      this.waveSfxAt = Date.now();
      playSfx('wave');
    }
  }

  isMonday() {
    return new Date().getDay() === 1;
  }

  clearExpiredWaves(now) {
    Object.keys(this.visual).forEach((id) => {
      const vis = this.visual[id];
      if (!vis || vis.pose !== 'wave') return;
      if (vis.waveUntil && now < vis.waveUntil) return;
      vis.pose = 'idle';
      vis.waveUntil = 0;
    });
  }

  catImage(cat, vis) {
    const key = this.spriteKey(cat);
    const emotion = this.emotionKey(cat);
    const now = this.now || Date.now();
    if (vis.pose === 'blocked') {
      if (emotion && this.images[`${emotion}_trapped`]) return this.images[`${emotion}_trapped`];
      return this.images[`${key}_blocked`] || this.images[`${key}_idle`];
    }
    if (vis.pose === 'look' && emotion && this.images[`${emotion}_look`]) {
      return this.images[`${emotion}_look`];
    }
    if ((vis.pose === 'wave' || (vis.waveUntil && now < vis.waveUntil)) && emotion && this.images[`${emotion}_wave`]) {
      return this.images[`${emotion}_wave`];
    }
    if (vis.pose === 'sleep' || vis.sleeping) return this.images.orange_skill_2;
    if (vis.pose === 'yawn') return this.images.orange_skill_1;
    if (vis.pose === 'smell') return this.images.orange_skill_3;
    if (vis.pose === 'eat') return this.images.orange_skill_4;
    if (vis.pose === 'feint') return this.images[`milk_skill_${vis.skill || 2}`];
    if (vis.pose === 'fear') return this.images.rice_skill_1;
    if (vis.pose === 'follow') return this.images[`rice_skill_${vis.skill || 3}`];
    if (vis.pose === 'thanks') return this.images.rice_skill_4;
    if (vis.pose === 'flashSkill') return this.flashSkillImage(vis);
    if (vis.pose === 'stare') return this.images.tiger_skill_1;
    if (vis.pose === 'charge') return this.images.tiger_skill_2;
    if (vis.pose === 'smash') return this.images.tiger_skill_3;
    if (vis.pose === 'dizzy') return this.images.tiger_skill_4;
    if (vis.pose === 'ready') return this.images[`${key}_ready`];
    if (vis.pose === 'jump') return this.images[`${key}_jump`];
    if (vis.pose === 'walk' || vis.pose === 'sprint' || vis.pose === 'tiptoe' || (vis.pose === 'follow' && vis.moveDur)) {
      if (this.reducedMotion) return this.images[`${key}_walk_1`] || this.images[`${key}_idle`];
      const span = Math.max(1, vis.moveDur || WALK_CELL_MS);
      const frame = vis.moveDur
        ? Math.min(WALK_FRAMES, Math.floor(((now - vis.moveStart) / span) * WALK_FRAMES) + 1)
        : 1;
      return this.images[`${key}_walk_${frame}`] || this.images[`${key}_idle`];
    }
    if (emotion && this.idleSpoken && this.images[`${emotion}_sleepy`]) {
      return this.images[`${emotion}_sleepy`];
    }
    if (emotion && this.catNearExit(cat) && this.images[`${emotion}_near`]) {
      return this.images[`${emotion}_near`];
    }
    if (this.isMonday() && emotion && this.images[`${emotion}_monday`]) {
      return this.images[`${emotion}_monday`];
    }
    if (this.blinkUntil[cat.id]) return this.images[`${key}_blink`] || this.images[`${key}_idle`];
    if (this.reducedMotion) return this.images[`${key}_breath_1`] || this.images[`${key}_idle`];
    const phase = this.breathPhase[cat.id] || 0;
    const breath = (Math.floor((now + phase) / BREATH_FRAME_MS) % BREATH_FRAMES) + 1;
    return this.images[`${key}_breath_${breath}`] || this.images[`${key}_idle`];
  }

  drawCat(ctx, x, y, cell, cat, vis) {
    const image = this.catImage(cat, vis);
    if (!image) return;
    const size = cell * 1.08;
    const footY = y + cell * 0.42;
    const animFrame = image && image.width === 240;
    const drawY = footY - size * (animFrame ? (1 - FOOT_ANCHOR.y) : 0.97);
    ctx.save();
    if (this.escapeShow && this.escapeShow.id === cat.id && this.escapeShow.phase !== 'ready') {
      ctx.beginPath();
      ctx.rect(x - cell * 0.7, y - cell * 1.1, cell * 1.4, cell * 1.35);
      ctx.clip();
    }
    ctx.fillStyle = 'rgba(96, 61, 50, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, footY - size * 0.02, size * 0.22, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    const skillPose = ['feint', 'fear', 'follow', 'thanks', 'yawn', 'sleep', 'smell', 'eat', 'stare', 'charge', 'smash', 'dizzy', 'look', 'wave'].indexOf(vis.pose) >= 0;
    if (vis.facing === 'left' && !skillPose) {
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, -size / 2, drawY, size, size);
    } else {
      ctx.drawImage(image, x - size / 2, drawY, size, size);
    }
    ctx.restore();

    if (vis.sleeping || vis.pose === 'sleep') {
      this.drawCentered(ctx, this.images.fx_sleep, x + cell * 0.22, y - cell * 0.42, cell * 0.28);
    }
    if ((vis.telegraph === 'bolt' || (vis.pose === 'ready' && cat.type === 'black')) && vis.pose !== 'flashSkill') {
      this.drawCentered(ctx, this.images.fx_bolt, x + cell * 0.28, y - cell * 0.38, cell * 0.28);
    }
    if (vis.pose === 'follow') {
      this.drawCentered(ctx, this.images.fx_paws, x, y + cell * 0.28, cell * 0.26);
    }
  }

  drawCentered(ctx, image, cx, cy, size) {
    if (!image) return;
    const scale = Math.min(size / image.width, size / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  drawContain(ctx, image, rect) {
    if (!image || !rect) return;
    const scale = Math.min(rect.w / image.width, rect.h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, rect.x + (rect.w - dw) / 2, rect.y + (rect.h - dh) / 2, dw, dh);
  }

  drawTool(ctx) {
    this.drawTray(ctx);
  }

  drawFinger(ctx) {
    const image = this.images.finger;
    const cell = this.guideFinger;
    if (!image || !cell) return;
    const { boardX, boardY, cell: size } = this.layout;
    const tipX = boardX + cell.col * size + size / 2;
    const tipY = boardY + cell.row * size + size / 2;
    const wave = this.reducedMotion ? 0 : Math.sin(Date.now() / 280) * 8;
    const drawW = Math.max(54, size * 1.15);
    const drawH = drawW * (image.height / image.width);
    ctx.drawImage(
      image,
      tipX - drawW * 0.15 + wave,
      tipY - drawH * 0.15 + wave,
      drawW,
      drawH
    );
  }

  drawTutorial(ctx) {
    this.drawSkillCard(ctx);
  }

  drawBriefing(ctx) {
    this.drawSkillCard(ctx);
  }

  drawPause(ctx) {
    const { w, h } = this.layout;
    ctx.save();
    ctx.fillStyle = 'rgba(96, 61, 50, 0.45)';
    ctx.fillRect(0, 0, w, h);
    if (this.exitConfirm || this.restartConfirm) {
      const panel = { x: w * 0.12, y: h * 0.34, w: w * 0.76, h: 180 };
      this.drawPanel(ctx, { ...panel, radius: 24 });
      const restart = !!this.restartConfirm;
      this.drawText(ctx, restart ? (this.run ? '结束本轮挑战？' : '重新开始？') : '离开这局？', w / 2, panel.y + 42, { size: 22, bold: true });
      this.drawText(ctx, restart ? (this.run ? '保留最高层，下轮从首层开始' : '本局进度会清掉，未使用的道具不会扣') : '进度会保留，下次还能继续', w / 2, panel.y + 78, { size: 14, color: '#8B6A5E' });
      const stay = { x: w * 0.18, y: panel.y + 112, w: w * 0.3, h: 40 };
      const go = { x: w * 0.52, y: panel.y + 112, w: w * 0.3, h: 40 };
      if (restart) {
        this.restartStay = stay;
        this.restartGo = go;
      } else {
        this.exitStay = stay;
        this.exitLeave = go;
      }
      this.drawButton(ctx, { ...stay, text: '继续本局', variant: 'secondary', fontSize: 14 });
      this.drawButton(ctx, { ...go, text: restart ? (this.run ? '确认结束' : '确认重开') : (this.run ? '回大厅' : '返回首页'), fontSize: 14 });
      ctx.restore();
      return;
    }
    const panel = { x: w * 0.14, y: h * 0.32, w: w * 0.72, h: 220 };
    this.drawPanel(ctx, { ...panel, radius: 28 });
    this.drawText(ctx, '暂停一下', w / 2, panel.y + 42, { size: 24, bold: true });

    this.pauseContinue = { x: w * 0.24, y: panel.y + 78, w: w * 0.52, h: 44 };
    this.pauseRestart = { x: w * 0.24, y: panel.y + 128, w: w * 0.52, h: 40 };
    this.pauseHome = { x: w * 0.24, y: panel.y + 174, w: w * 0.52, h: 36 };
    this.drawButton(ctx, { ...this.pauseContinue, text: '继续抓猫', fontSize: 16 });
    this.drawButton(ctx, { ...this.pauseRestart, text: this.run ? '结束挑战' : '重新开始', variant: 'secondary', fontSize: 15 });
    this.drawButton(ctx, { ...this.pauseHome, text: this.run ? '回大厅' : '返回首页', variant: 'success', fontSize: 15 });
    ctx.restore();
  }

  drawBubble(ctx, { cx, cy, text }, occupied) {
    const { w, cell, boardFrame, compact } = this.layout;
    const size = compact ? 13 : 14;
    const h = size + 16;
    ctx.save();
    ctx.font = `bold ${size}px sans-serif`;
    const width = Math.min(w - 16, Math.ceil(ctx.measureText(text).width) + 20);
    const left = Math.max(8, Math.min(w - 8 - width, Math.round(cx - width / 2)));
    // Reserve the numbered badge and keep the speech inside the play area.
    const offset = cell * 0.36 + orderRadius(cell) + 6;
    const above = Math.floor(cy - offset - h);
    const below = Math.ceil(cy + cell * 0.46 + 5);
    const middle = Math.round(cy - h / 2);
    for (const [x, y] of [[left, above], [left, below],
      [Math.ceil(cx + offset), middle], [Math.floor(cx - offset - width), middle]]) {
      if (x < 8 || x + width > w - 8) continue;
      const rect = { x, y, w: width, h };
      if (y < boardFrame.y || y + h > boardFrame.y + boardFrame.h) continue;
      if (occupied.some(other => rectsOverlap(rect, other, 3))) continue;
      occupied.push(rect);
      this.drawPanel(ctx, { ...rect, radius: 12, fill: '#FFFDF6', border: '#B77A49' });
      // The speech panel is always light, even for cats with dark coats.
      ctx.fillStyle = '#40261D';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + width / 2, y + h / 2, width - 18);
      break;
    }
    ctx.restore();
  }
}

module.exports = GamePage;
