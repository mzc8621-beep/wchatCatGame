const life = require('../core/room-life');
const company = require('../core/company');
const {camera,Visitor} = require('../core/room');
const {drawOffice} = require('../core/office');
const BasePage = require('./base');
const { chapterOf } = require('../data/chapters');
const MatchSave = require('../core/match-save');
const LEVELS = require('../data/levels');
const { readProgress, currentLevelId, bestStarSum } = require('../core/progress');
const { loadImage, loadImages, getVisibleBounds } = require('../core/assets');
const { HOME_DESIGN, HOME_SPRITES, HOME_ASSET_PATHS, HOME_FURNITURE_PATHS, HOME_FURNITURE_ACTION_PATHS, furnitureActionOf } = require('../data/home-layout');
const { HOME_MOTION_PATHS } = require('../data/cat-assets');
const { readSettings, toggleSetting } = require('../core/settings');
const { playSfx, playCatSfx, playOffice, stopOffice, syncFromSettings } = require('../core/audio');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { readDaily } = require('../core/progress');
const { todayKey, shiftFor } = require('../data/daily');
const { ensurePacks } = require('../core/packs');
const { readCoins } = require('../core/wallet');
const { previewToday, claimToday } = require('../core/checkin');
const Checkin = require('./checkin');
const { readStats } = require('../core/achievements');
const { EXTRA_ASSET_PATHS, formatClock } = require('../data/extra-assets');
const { readDecor, drawFurniture, drawFurnitureSlot, furnitureDrawRect } = require('../core/decor');
const { canClaim } = require('../core/tasks');

class HomePage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.needsAnimation = true;
    this.ready = false;
    this.alive = true;
    this.busy = false;
    this.images = {};
    this.bounds = {};
    this.nodes = {};
    this.pressed = null;
    this.pressScale = {};
    this.noteUntil = 0;
    this.noteText = '我去接水，真的。';
    this.owner=require('../core/owner').profile();
    this.slots=readDecor().slots;
    this.refreshCheckin();
    this.coins = readCoins();
    const progress = readProgress();
    const saved = MatchSave.read('campaign');
    const level = saved && LEVELS.find(item => item.id === saved.levelId && item.id <= progress.unlocked);
    const resume = level && MatchSave.matches(saved, 'campaign', LEVELS.forSave(level, saved)) && (saved.snapshot.turn > 0 || saved.snapshot.undoUsed > 0);
    this.startId = resume ? level.id : currentLevelId(progress);
    this.resume = !!resume;
    this.savedTurn = resume ? saved.snapshot.turn : 0;
    this.stars = bestStarSum(progress);
    this.homeFrame = { orange: 1, milk: 1, rice: 1 };
    this.checkinOpen = false;
    this.dailyOpen = false;
    this.orangePokes = 0;
    this.motionNodes = {};
    this.theater = null;
    this.blinkUntil = 0;
    this.nextBlinkAt = Date.now() + 2600;
    this.idleAt = Date.now() + 8000;
    this.reducedMotion = !!readSettings().reducedMotion;
    this.settingsOpen = false;
    this.orangeTaps = [];
    this.belly = null;
    this.actingNodes = {};
    this.furnitureAct = null;
  }

  greetText() {
    const hour = new Date().getHours();
    const day = new Date().getDay();
    const stats = readStats();
    if (stats.loseStreak >= 3) return '今天猫比你更想下班。';
    if (hour < 5) return '这么晚还在抓猫？';
    if (day === 1) return '周一的猫最难抓。';
    return '我去接水，真的。';
  }

  onLoad() {
    const run = require('../core/endless').read().active;
    this.arcadeHint = run && run.phase !== 'over'
      ? (run.phase === 'pick' ? '无尽 · 待选强化' : '无尽 · 第 ' + run.floor + ' 层')
      : '无尽 · 逃脱 · 创作';
    const growth=company.growth();
    this.companyLevel=growth.level;
    const index=life.pinned(growth.count);
    if(index>=0) {
      this.pinned=index;
      this.frameMs=65;
      this.room=company.load(index);
      this.crowned=require("../core/boss").progress().crowned;
      this.street=require('../core/street').display();
      this.crystals=require('../core/mirror').scores().every(Boolean);

      this.residents=life.residents(index);
      this.visitor=new Visitor(this.room);
      this.roomClock=0;
      this.roomTick=Date.now();
      this.roomImages={};
    }
    this.coins = readCoins();
    this.noteText = this.greetText();
    if (this.noteText !== '我去接水，真的。') this.noteUntil = Date.now() + 2400;
    this.layoutAll();
    return ensurePacks(['home', 'cats', 'kit', 'audio', 'extra']).then(() => loadImages({
      ...HOME_ASSET_PATHS,
      mint: KIT_ASSET_PATHS.mint,
      ...HOME_FURNITURE_PATHS,
      ...HOME_FURNITURE_ACTION_PATHS,
      ...HOME_MOTION_PATHS,
      settings_panel: KIT_ASSET_PATHS.settings_panel,
      daily_panel: EXTRA_ASSET_PATHS.daily_panel,
      star: KIT_ASSET_PATHS.star,
      empty: KIT_ASSET_PATHS.empty,
    }))
      .then(async (images) => {
        if(this.room){
          try{this.roomImages=await life.loadResidents(this.residents);}
          catch(_){this.room=null;}
        }
        if (!this.alive) return;
        this.images = images;
        Object.keys(images).forEach((key) => {
          this.bounds[key] = key === 'office' || key === 'mint'
            ? { x: 0, y: 0, w: 1, h: 1 }
            : getVisibleBounds(images[key]);
        });
        this.ready = true;
        this.layoutAll();
        playOffice();
        this.app.render();
      })
      .catch(() => {
        if (!this.alive) return;
        this.loadError = '首页素材加载失败';
        this.app.render();
      });
  }

  onUnload() {
    this.alive = false;
    this.busy = true;
    this.belly = null;
    this.furnitureAct = null;
    stopOffice();
  }

  refreshCheckin() {
    this.dailyInfo=readDaily();
    this.claimable=canClaim();
    this.checkinInfo = previewToday();
    this.checkinDown = null;
    this.checkinError = '';
  }

  syncClock() {
    this.refreshCheckin();
    this.cancelFurniture();
  }

  onResize() {
    this.layoutAll();
  }

  update(now) {
    if (!this.ready) return;
    if (this.app.hidden) return;
    const clock = Date.now();
    if(this.room){
      const dt=Math.min(120,clock-this.roomTick);
      this.roomTick=clock;
      if(!this.reducedMotion&&!this.pressed&&!this.checkinOpen&&!this.settingsOpen&&!this.dailyOpen){
        this.roomClock+=dt;
        this.visitor.tick(dt);
        const news=require('../core/crew').meeting(this.pinned,this.residents,0,this.visitor);
        if(news){
          this.noteText=news;
          this.noteUntil=clock+2800;
          this.companyLevel=company.growth().level;
        }
      }
    }else this.updateTheater(clock);
    this.updateBelly(clock);
    this.updateFurniture(clock);
    playOffice();
    if (this.checkinInfo.key !== todayKey()) this.refreshCheckin();
    const keys = Object.keys(this.pressScale);
    for (const key of keys) {
      const state = this.pressScale[key];
      const elapsed = clock - state.start;
      if (state.mode === 'down') {
        const t = Math.min(1, elapsed / 80);
        state.value = 1 - 0.04 * t;
      } else if (state.mode === 'up') {
        const t = Math.min(1, elapsed / 140);
        const bounce = t < 0.7 ? 0.96 + 0.06 * (t / 0.7) : 1.02 - 0.02 * ((t - 0.7) / 0.3);
        state.value = bounce;
        if (t >= 1) {
          state.value = 1;
          state.mode = 'idle';
        }
      }
    }
  }

  layoutAll() {
    const info = this.app.systemInfo;
    const w = info.windowWidth;
    const h = info.windowHeight;
    this.layout = { w, h };
    this.onTouchCancel();
    this.checkinPanel = Checkin.layout(this);
    this.checkinDown = null;
    this.clearTouchables();

    const sceneScale = Math.max(w / HOME_DESIGN.width, h / HOME_DESIGN.height);
    this.scene = {
      scale: sceneScale,
      x: (w - HOME_DESIGN.width * sceneScale) / 2,
      y: (h - HOME_DESIGN.height * sceneScale) / 2,
    };

    const uiScale = w / HOME_DESIGN.width;
    const shortScreen = h / w < 1.82;
    const safe = this.getSafeArea(info);
    const menu = this.getMenuButton(w);

    this.nodes = {};
    HOME_SPRITES.forEach((sprite) => {
      const image = this.images[sprite.name];
      const ratio = image ? image.height / image.width : 1;
      let x;
      let y;
      let drawW;

      if (sprite.layer === 'scene') {
        drawW = sprite.w * this.scene.scale;
        x = this.scene.x + sprite.x * this.scene.scale;
        y = this.scene.y + sprite.y * this.scene.scale;
      } else {
        drawW = sprite.w * uiScale;
        x = sprite.x * uiScale;
        y = sprite.y * uiScale;
      }

      const node = {
        ...sprite,
        x,
        y,
        w: drawW,
        h: drawW * ratio,
      };
      this.nodes[sprite.name] = node;
    });

    this.layoutMotionCats();
    this.layoutTopBar(uiScale, safe, menu);
    this.layoutLogo(uiScale, shortScreen, safe);
    this.layoutSideIcons(uiScale, safe);
    this.layoutBottom(uiScale, shortScreen, safe, h);
    this.bindHits();
  }

  layoutTopBar(uiScale, safe, menu) {
    const coins = this.nodes.coins;
    const settings = this.nodes.settings;
    coins.x = Math.max(12, safe.left + 8);
    coins.y = Math.max(safe.top + 6, 10);
    settings.w = Math.max(36, 80 * uiScale);
    settings.h = settings.w;
    const start=coins.x;
    settings.x=menu.left-settings.w-5;
    settings.y=coins.y+2;
    const cw=Math.min(coins.w,Math.max(62,settings.x-start-96));
    coins.h*=cw/coins.w;
    coins.w=cw;
    coins.x=settings.x-cw-3;
    this.ownerBtn={x:start,y:coins.y,w:coins.x-start-4,h:44};
    coins.y+=Math.max(0,(44-coins.h)/2);
    this.cafeBtn={x:0,y:0,w:56,h:58};
  }

  layoutLogo(uiScale, shortScreen, safe) {
    const logo = this.nodes.logo;
    const coins = this.nodes.coins;
    const scale = this.room ? (shortScreen ? .42 : .56) : (shortScreen ? .81 : .9);
    logo.w = 720 * uiScale * scale;
    logo.h = logo.w * (this.images.logo ? this.images.logo.height / this.images.logo.width : 424 / 730);
    logo.x = (this.layout.w - logo.w) / 2;
    logo.y = coins.y + coins.h + (shortScreen ? 6 : 12);
    logo.y = Math.max(logo.y, this.cafeBtn.y + this.cafeBtn.h + 6, safe.top + 4);
  }

  layoutSideIcons(uiScale, safe) {
    const signin = this.nodes.signin;
    const rank = this.nodes.rank;
    const logo = this.nodes.logo;
    signin.x = Math.max(10, safe.left + 6);
    rank.x = this.layout.w - rank.w - Math.max(10, safe.rightPad);
    signin.y = logo.y + logo.h * 0.71;
    rank.y = signin.y;
    this.cafeBtn.x=this.layout.w-this.cafeBtn.w-10;
    this.cafeBtn.y=rank.y+rank.h+4;
  }

  layoutBottom(uiScale, shortScreen, safe, h) {
    const start = this.nodes.start;
    const daily = this.nodes.daily;
    const book = this.nodes.book;
    const decor = this.nodes.decor;
    const shop = this.nodes.shop;
    const bottomPad = Math.max(16, safe.bottomPad + 8);
    const gap = shortScreen ? 8 : 14;

    const icons = [book, decor, shop];
    const iconY = h - bottomPad - book.h;
    const totalIconW = book.w + decor.w + shop.w;
    const side = 28 * uiScale;
    const space = (this.layout.w - side * 2 - totalIconW) / 2;
    book.x = side;
    decor.x = book.x + book.w + space;
    shop.x = decor.x + decor.w + space;
    icons.forEach((icon) => {
      icon.y = iconY;
    });

    const left = Math.max(13, safe.left + 6);
    const right = this.layout.w - Math.max(13, safe.rightPad + 6);
    const width = right - left;
    const gutter = shortScreen ? 9 : 12;
    const levelW = Math.round(width * .29);
    start.x = left;
    start.w = width - levelW - gutter;
    start.h = Math.min(64, Math.max(50, h * .075));
    start.y = iconY - gap - start.h - 6;
    this.levelsBtn = { x: right - levelW, y: start.y, w: levelW, h: start.h };

    daily.w = (width - gutter) / 2;
    daily.h = Math.round(Math.min(70, h * .086, daily.w * .4));
    daily.x = left;
    daily.y = start.y - daily.h - gutter - 3;
    Object.assign(this.nodes.arcade, { x: right - daily.w, y: daily.y, w: daily.w, h: daily.h });
  }

  bindHits() {
    const clickable = HOME_SPRITES.filter((item) => item.clickable);
    if(this.room){
      this.roomHits={};
      for(const slot of company.toySlots){
        if(!this.room[slot]||this.reducedMotion)continue;
        const target={name:slot,x:-100,y:-100,w:48,h:48,onTap:()=>{
          this.noteText=this.visitor.playTime!==null?'等我玩完这一次！':
            this.visitor.play(slot)?'来啦！':'玩具旁边要留条路哦';
          this.noteUntil=Date.now()+1500;
        }};
        this.touchables.push(target);
        this.roomHits[slot]=target;
      }
      for(const [i,name] of ['cat','napper','helper'].entries()){
        if(i>=this.residents.length)break;
        const target={name,x:-100,y:-100,w:56,h:56,onTap:()=>{
          this.noteText=life.greet(this.residents[i]);
          this.reactionBond=life.bond(this.residents[i]);
          this.coins=readCoins();
          this.noteUntil=Date.now()+1700;
          this.reaction=name;
          this.reactionUntil=this.roomClock+1000;
        }};
        this.touchables.push(target);
        this.roomHits[name]=target;
      }
    }
    clickable.filter((sprite) => !this.room && sprite.layer === 'scene').forEach((sprite) => {
      const motion = sprite.name === 'orange' ? this.motionNodes.orange : null;
      const node = motion || this.nodes[sprite.name];
      const bound = motion
        ? (this.bounds.orange_1 || { x: 0.08, y: 0.04, w: 0.84, h: 0.92 })
        : (this.bounds[sprite.name] || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
      const hit = {
        name: sprite.name,
        action: sprite.action,
        x: node.x + node.w * bound.x,
        y: node.y + node.h * bound.y,
        w: node.w * bound.w,
        h: node.h * bound.h,
      };
      this.addTouchable({
        ...hit,
        onTap: () => this.handleAction(sprite.action),
      });
    });
    if(!this.room)this.bindFurnitureHits();
    clickable.filter((sprite) => sprite.layer !== 'scene').forEach((sprite) => {
      const node = this.nodes[sprite.name];
      const bound = ['start', 'arcade', 'daily'].includes(sprite.name) ? { x: 0, y: 0, w: 1, h: 1 } : this.bounds[sprite.name] || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
      if (!node || sprite.name === 'coins') return;
      this.addTouchable({
        name: sprite.name,
        action: sprite.action,
        x: node.x + node.w * bound.x,
        y: node.y + node.h * bound.y,
        w: node.w * bound.w,
        h: node.h * bound.h,
        onTap: () => this.handleAction(sprite.action),
      });
    });

    const coins = this.nodes.coins;
    const plus = {
      name: 'plus',
      action: 'openWallet',
      x: coins.x, y:this.ownerBtn.y, w:coins.w, h:44,
    };
    this.addTouchable({
      ...plus,
      onTap: () => this.handleAction('openWallet'),
    });
    this.plusHit = plus;
    this.addTouchable({name:'owner',...this.ownerBtn,onTap:()=>this.app.navigateTo('owner',{replace:true})});
    this.addTouchable({ name: 'cafe', ...this.cafeBtn, onTap: () => this.handleAction('cafe') });

    if (this.levelsBtn) {
      this.addTouchable({
        name: 'levels',
        action: 'openLevels',
        ...this.levelsBtn,
        onTap: () => this.handleAction('openLevels'),
      });
    }
  }

  getSafeArea(info) {
    const safe = info.safeArea || {
      top: 0,
      left: 0,
      right: info.windowWidth,
      bottom: info.windowHeight,
    };
    return {
      top: safe.top || 0,
      left: safe.left || 0,
      rightPad: Math.max(0, info.windowWidth - (safe.right || info.windowWidth)),
      bottomPad: Math.max(0, info.windowHeight - (safe.bottom || info.windowHeight)),
    };
  }

  getMenuButton(width) {
    try {
      const rect = wx.getMenuButtonBoundingClientRect();
      if (rect && rect.left) return rect;
    } catch (error) {
      // ignore
    }
    return { left: width - 96, right: width - 10, top: 12, bottom: 44, width: 86, height: 32 };
  }

  handleAction(action) {
    if (this.busy || !this.alive) return;
    this.busy = true;

    if (action === 'continueLevel') {
      this.cancelTheater();
      this.app.navigateTo('game', { query: { levelId: this.startId }, replace: true });
      return;
    }

    if (action === 'openArcade') {
      playSfx('click');
      this.app.navigateTo('arcade', { replace: true });
      return;
    }

    if (action === 'dailyChallenge') {
      playSfx('click');
      this.app.navigateTo('daily', { replace: true });
      return;
    }

    if (action === 'pokeMilk') {
      this.cancelFurniture();
      playCatSfx('milk');
      this.noteText = '假装认真工作。';
      this.noteUntil = Date.now() + 1600;
      this.homeFrame.milk = 3;
      this.theater = { kind: 'milk', step: 0, until: Date.now() + 220 };
      this.busy = false;
      this.app.render();
      return;
    }

    if (action === 'pokeRice') {
      this.cancelFurniture();
      playCatSfx('rice');
      this.noteText = '我、我没有想下班。';
      this.noteUntil = Date.now() + 1600;
      this.homeFrame.rice = 2;
      this.theater = { kind: 'rice', step: 0, until: Date.now() + 220 };
      this.busy = false;
      this.app.render();
      return;
    }

    if (action === 'pokeOrange') {
      this.cancelFurniture();
      playCatSfx('orange');
      this.orangePokes += 1;
      const now = Date.now();
      this.orangeTaps = (this.orangeTaps || []).filter((at) => now - at < 1000);
      this.orangeTaps.push(now);
      if (!this.belly && this.orangeTaps.length >= 3 && this.images.orange_belly_1) {
        this.startBelly();
      } else if (!this.belly) {
        this.startOrangeTheater();
      }
      if (this.orangePokes >= 5) {
        this.noteText = '别戳了，我真的在加班。';
        this.noteUntil = Date.now() + 1800;
      }
      this.busy = false;
      return;
    }

    if (action === 'openSettings') {
      playSfx('click');
      this.settingsOpen = true;
      this.busy = false;
      this.app.render();
      return;
    }

    if (action === 'cafe') {
      this.app.navigateTo('cafe', { replace: true });
      return;
    }
    if (action === 'collection') {
      playSfx('click');
      this.app.navigateTo('book', { replace: true });
      return;
    }

    if (action === 'openLevels') {
      playSfx('click');
      this.app.navigateTo('levels', { replace: true });
      return;
    }

    if (action === 'checkIn') {
      playSfx('click');
      this.refreshCheckin();
      this.checkinOpen = true;
      // Additional artwork must not delay or block home screen startup.
      for (const key of ['checkin', 'goods']) {
        if (!this.images[key]) loadImage(KIT_ASSET_PATHS[key]).then(image => {
          if (this.alive) this.images[key] = image;
        }).catch(() => {});
      }
      this.busy = false;
      this.app.render();
      return;
    }

    if (action === 'leaderboard') {
      playSfx('click');
      this.app.navigateTo('rank', { replace: true });
      return;
    }

    if (action === 'decorate') {
      playSfx('click');
      this.app.navigateTo('decor', { replace: true, query:{room:this.pinned} });
      return;
    }
    if (action === 'shop' || action === 'openWallet') {
      playSfx('click');
      this.app.navigateTo('shop', { replace: true });
      return;
    }

    wx.showToast({ title: '即将开放', icon: 'none' });
    this.busy = false;
  }

  onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || this.busy) return;
    if (this.settingsOpen) return;
    if (this.checkinOpen) {
      this.checkinDown = Checkin.hit(this, touch);
      return;
    }
    const target = this.findTouchTarget(touch.clientX, touch.clientY);
    if (!target) return;
    this.pressed = target;
    this.pressScale[target.name] = { mode: 'down', start: Date.now(), value: 1 };
  }

  onTouchCancel() {
    this.checkinDown = null;
    if (this.pressed) delete this.pressScale[this.pressed.name];
    this.pressed = null;
  }

  onTouchMove(event) {
    if (this.checkinOpen) {
      if (this.checkinDown !== Checkin.hit(this, (event.changedTouches || [])[0])) this.checkinDown = null;
      return;
    }
    if (!this.pressed) return;
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    if (!this.inRect(touch.clientX, touch.clientY, this.pressed)) {
      this.pressScale[this.pressed.name] = { mode: 'up', start: Date.now(), value: 0.96 };
      this.pressed = null;
    }
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    if (this.settingsOpen) {
      this.handleSettingsTap(touch.clientX, touch.clientY);
      return;
    }
    if (this.checkinOpen) {
      this.handleCheckinTap(touch);
      return;
    }
    if (this.dailyOpen) {
      this.handleDailyTap(touch.clientX, touch.clientY);
      return;
    }
    const target = this.pressed;
    this.pressed = null;
    if (!target) return;
    this.pressScale[target.name] = { mode: 'up', start: Date.now(), value: 0.96 };
    if (this.inRect(touch.clientX, touch.clientY, target) && target.onTap) {
      target.onTap();
    }
  }

  inRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  render(ctx) {
    const { w, h } = this.layout || { w: this.app.systemInfo.windowWidth, h: this.app.systemInfo.windowHeight };
    ctx.fillStyle = '#FFF6E8';
    ctx.fillRect(0, 0, w, h);

    if (this.loadError) {
      this.drawText(ctx, this.loadError, w / 2, h / 2, { size: 18, color: '#603D32', bold: true });
      return;
    }

    if (!this.ready) {
      this.drawText(ctx, '正在开门...', w / 2, h / 2, { size: 20, color: '#603D32', bold: true });
      return;
    }

    this.drawScene(ctx);
    this.drawUi(ctx);
    this.drawNote(ctx);
    if (this.settingsOpen) this.drawSettings(ctx);
    if (this.checkinOpen) Checkin.draw(this, ctx, this.checkinInfo);
    if (this.dailyOpen) this.drawDailyCard(ctx);
  }

  drawOffice(ctx) {
    ctx.drawImage(this.images.office, this.scene.x, this.scene.y, HOME_DESIGN.width * this.scene.scale, HOME_DESIGN.height * this.scene.scale);
    const skip = this.furnitureAct && this.furnitureAct.phase !== 'in' ? this.furnitureAct.slot : '';
    drawFurniture(ctx, this.images, this.slots, this.scene.x, this.scene.y, this.scene.scale, skip);
  }

  drawRoom(ctx){
    const {w,h}=this.layout, angle=.39;
    const base=this.nodes.daily.y;
    const cam=camera(w,h,angle,base,this.room.toy);
    cam.dark=life.darkRoom(this.slots,this.room);
    if(this.room.autoLight)cam.daylight=life.daylight();
    cam.crowned=this.crowned;
    cam.owner=this.owner;
    cam.street=this.street;
    cam.crystals=this.crystals;
    life.populate(cam,this.roomImages,this.residents,0,this.visitor,this.roomClock,
      !this.reducedMotion&&this.roomClock<this.reactionUntil?this.reaction:null,this.reactionBond);
    const points=drawOffice(ctx,{x:0,y:0,w,h,camera:cam},this.slots,angle,this.room,{sleep:false});
    life.light(ctx,w,h,cam);
    for(const [name,hit] of Object.entries(this.roomHits)){
      const point=points[name];
      if(point){hit.x=point[0]-hit.w/2;hit.y=point[1]-hit.h/2;}
    }
  }

  drawScene(ctx) {
    if(this.room)return this.drawRoom(ctx);
    this.drawOffice(ctx);

    const clipY = this.scene.y + HOME_DESIGN.deskLine * this.scene.scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.layout.w, clipY);
    ctx.clip();
    this.drawHomeCat(ctx, 'milk');
    this.drawHomeCat(ctx, 'rice');
    ctx.restore();

    const orange = this.motionNodes.orange || this.nodes.orange;
    const orangeFade = this.catFade('orange');
    if (orangeFade > 0) {
      ctx.save();
      ctx.globalAlpha = 0.18 * orangeFade;
      ctx.fillStyle = 'rgba(96, 61, 50, 1)';
      ctx.beginPath();
      ctx.ellipse(orange.x + orange.w * 0.52, orange.y + orange.h * 0.93, orange.w * 0.18, orange.h * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.drawHomeCat(ctx, 'orange');
    this.drawFurnitureAction(ctx);
  }

  drawUi(ctx) {
    this.drawSprite(ctx, 'logo');
    this.drawCoins(ctx);
    const o=this.ownerBtn,p=this.owner;
    this.drawPanel(ctx,{...o,radius:22,fill:'#174D51',border:p.level>=60?'#FFB72E':'#FFEDBA'});
    require('../core/owner-art')(ctx,p,o.x+21,o.y+4,36,'portrait');
    if(p.level===60){
      const dx=this.reducedMotion?0:Math.sin(Date.now()/440)*.5+.5;
      ctx.beginPath();ctx.arc(o.x+20+dx*(o.w-40),o.y,3,0,Math.PI*2);ctx.fillStyle='#FFF5B3';ctx.fill();
    }
    const ox=o.x+41,bw=o.w-49;
    this.drawText(ctx,'Lv.'+p.level,ox+bw/2,o.y+16,{size:14,bold:true,color:'#FFF6D3'});
    ctx.fillStyle='#5C8F8F';ctx.fillRect(ox,o.y+29,bw,5);
    ctx.fillStyle='#FFCB58';ctx.fillRect(ox,o.y+29,bw*(p.level===60?1:p.xp%100/100),5);
    this.drawSprite(ctx, 'settings', true);
    const b = this.cafeBtn;
    ctx.save();
    if(this.images.mint)ctx.drawImage(this.images.mint,b.x+4,b.y,48,48);
    this.drawPanel(ctx,{x:b.x,y:b.y+36,w:b.w,h:21,radius:11,fill:'#FFE6B5',border:'#A05B35'});
    this.drawText(ctx,'茶水间',b.x+b.w/2,b.y+47,{size:13,bold:true,color:'#602D1D'});
    ctx.restore();
    this.drawSprite(ctx, 'signin', true);
    if (this.checkinInfo && !this.checkinInfo.claimed && !this.checkinInfo.error) {
      const signin = this.nodes.signin;
      const pulse = this.reducedMotion ? 1 : 1 + 0.06 * Math.sin(Date.now() / 220);
      ctx.save();
      ctx.fillStyle = '#FF626B';
      ctx.beginPath();
      ctx.arc(signin.x + signin.w * 0.82, signin.y + signin.h * 0.18, 7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.drawSprite(ctx, 'rank', true);
    this.drawStart(ctx);
    this.drawLevelsBtn(ctx);
    this.drawModeTickets(ctx);
    if (this.claimable) {
      const daily = this.nodes.daily;
      if (daily) {
        ctx.save();
        ctx.fillStyle = '#FF626B';
        ctx.beginPath();
        ctx.arc(daily.x + daily.w - 5, daily.y + 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    this.drawSprite(ctx, 'book', true);
    this.drawSprite(ctx, 'decor', true);
    const office = this.nodes.decor;
    const lx = office.x + office.w * .84, ly = office.y + 10;
    this.drawPanel(ctx, { x: lx - 19, y: ly - 9, w: 38, h: 18, radius: 9, fill: '#286454', border: '#FFF1BE' });
    this.drawText(ctx, 'Lv.' + this.companyLevel, lx, ly, { size: 11, color: '#FFFBE7', bold: true });
    this.drawSprite(ctx, 'shop', true);
  }

  drawCoins(ctx) {
    const {x,w}=this.nodes.coins;
    const y=this.ownerBtn.y+7;
    this.drawPanel(ctx,{x,y,w,h:30,radius:15,fill:'#FFF3D5',border:'#AD5825'});
    this.drawPanel(ctx,{x:x+4,y:y+4,w:22,h:22,radius:11,fill:'#FFC52E',border:'#E58710'});
    this.drawText(ctx,'★',x+15,y+15,{size:14,bold:true,color:'#93440D'});
    ctx.save();
    ctx.font='bold 15px sans-serif';
    ctx.fillStyle='#522A16';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(String(this.coins),x+11+w/2,y+16,w-33);
    ctx.restore();
  }

  drawLevelsBtn(ctx) {
    const { x, y, w, h } = this.levelsBtn;
    const top = y + (this.pressed && this.pressed.name === 'levels' ? 3 : 0);
    const cx = x + w / 2;
    this.drawPanel(ctx, { x, y: y + 5, w, h, radius: 21, fill: '#B76C32', border: '#87441A' });
    this.drawPanel(ctx, { x, y: top, w, h, radius: 21, fill: '#FFF0C9', border: '#FFFCE4' });
    this.drawText(ctx, '选关 ›', cx, top + h * .31, { size: 17, bold: true, color: '#793B18' });
    ctx.drawImage(this.images.star, cx - 34, top + h * .7 - 9, 18, 18);
    this.drawText(ctx, this.stars + '/' + LEVELS.length * 3, cx + 9, top + h * .7,
      { size: 12, bold: true, color: '#804520' });
  }

  drawStart(ctx) {
    const { x, y, w, h } = this.nodes.start;
    const down = this.pressed && this.pressed.name === 'start';
    const top = y + (down ? 4 : 0);
    const cx = x + w / 2;
    const fill = ctx.createLinearGradient(0, top, 0, top + h);
    fill.addColorStop(0, '#FFCB4C');
    fill.addColorStop(0.56, '#FF9122');
    fill.addColorStop(1, '#F86214');
    this.drawPanel(ctx, { x, y: y + 5, w, h, radius: h / 2, fill: '#B04112', border: '#883315' });
    this.drawPanel(ctx, { x, y: top, w, h, radius: h / 2, fill, border: '#FFE699' });
    const label = this.resume || this.owner.clears ? '继续抓猫' : '开始抓猫';
    const sub = this.resume ? `第 ${this.startId} 关 · 已走 ${this.savedTurn} 步`
      : !this.owner.clears && this.startId===1 ? '第 1 关 · 堵住去路，围住猫咪'
      : `${chapterOf(this.startId).name} · 第 ${this.startId} 关`;
    const size = Math.floor(h * 0.39);
    this.drawText(ctx, label, cx, top + h * 0.36 + 2, { size, bold: true, color: '#A03B0F' });
    this.drawText(ctx, label, cx, top + h * 0.36, { size, bold: true, color: '#FFFFFF' });
    this.drawText(ctx, sub, cx, top + h * 0.76, { size: 12, bold: true, color: '#63240D' });
  }

  drawSprite(ctx, name, animated = false) {
    const node = this.nodes[name];
    const image = this.images[name];
    if (!node || !image) return;
    const scale = animated && this.pressScale[name] ? this.pressScale[name].value : 1;
    ctx.save();
    if (scale !== 1) {
      const cx = node.x + node.w / 2;
      const cy = node.y + node.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    ctx.drawImage(image, node.x, node.y, node.w, node.h);
    ctx.restore();
  }

  layoutMotionCats() {
    this.motionNodes = {};
    ['orange', 'milk', 'rice'].forEach((name) => {
      const node = this.nodes[name];
      const frame = this.images[`${name}_1`];
      if (!node || !frame) return;
      const origBound = this.bounds[name] || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
      const frameBound = this.bounds[`${name}_1`] || { x: 0.08, y: 0.04, w: 0.84, h: 0.92 };
      const footY = node.y + node.h * (origBound.y + origBound.h);
      const charH = Math.max(24, node.h * origBound.h);
      const scale = charH / Math.max(1, frame.height * frameBound.h);
      const drawW = frame.width * scale;
      const drawH = frame.height * scale;
      const charCenterX = node.x + node.w * (origBound.x + origBound.w / 2);
      this.motionNodes[name] = {
        x: charCenterX - drawW * (frameBound.x + frameBound.w / 2),
        y: footY - drawH * (frameBound.y + frameBound.h),
        w: drawW,
        h: drawH,
      };
    });
    this.layoutActingCats();
  }

  layoutActingCats() {
    this.actingNodes = {};
    const keys = ['orange_monday', 'milk_monday', 'rice_monday', 'orange_belly_1', 'orange_belly_2'];
    keys.forEach((key) => {
      const name = key.indexOf('orange') === 0 ? 'orange' : (key.indexOf('milk') === 0 ? 'milk' : 'rice');
      const node = this.nodes[name];
      const frame = this.images[key];
      if (!node || !frame) return;
      const origBound = this.bounds[name] || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
      const frameBound = this.bounds[key] || { x: 0.08, y: 0.04, w: 0.84, h: 0.92 };
      const footY = node.y + node.h * (origBound.y + origBound.h);
      const charH = Math.max(24, node.h * origBound.h);
      const scale = charH / Math.max(1, frame.height * frameBound.h);
      const drawW = frame.width * scale;
      const drawH = frame.height * scale;
      const charCenterX = node.x + node.w * (origBound.x + origBound.w / 2);
      this.actingNodes[key] = {
        x: charCenterX - drawW * (frameBound.x + frameBound.w / 2),
        y: footY - drawH * (frameBound.y + frameBound.h),
        w: drawW,
        h: drawH,
      };
    });
  }

  drawActing(ctx, key) {
    const node = this.actingNodes[key];
    const image = this.images[key];
    if (!node || !image) return false;
    ctx.drawImage(image, node.x, node.y, node.w, node.h);
    return true;
  }

  drawHomeCat(ctx, name) {
    const fade = this.catFade(name);
    if (fade <= 0) return;
    ctx.save();
    ctx.globalAlpha = fade;
    this.drawHomeCatBody(ctx, name);
    ctx.restore();
  }

  drawHomeCatBody(ctx, name) {
    if (name === 'orange' && this.belly) {
      if (this.drawActing(ctx, `orange_belly_${this.belly.frame}`)) return;
    }
    const idle = (this.homeFrame[name] || 1) === 1 && !this.theater;
    if (idle && new Date().getDay() === 1 && this.drawActing(ctx, `${name}_monday`)) return;
    const motion = this.motionNodes[name];
    const frame = this.homeFrame[name] || 1;
    const image = this.images[`${name}_${frame}`];
    if (motion && image) {
      ctx.drawImage(image, motion.x, motion.y, motion.w, motion.h);
      return;
    }
    this.drawSprite(ctx, name);
  }

  bindFurnitureHits() {
    const slots = this.slots;
    ['bed', 'desk'].forEach((slot) => {
      const style = slots[slot] || 'wood';
      const action = furnitureActionOf(slot, style);
      if (!action || !this.images[`${action.id}_1`]) return;
      const rect = furnitureDrawRect(this.images, slot, style, this.scene.x, this.scene.y, this.scene.scale);
      if (!rect) return;
      const bound = this.bounds[`${slot}_${style}`] || { x: 0.04, y: 0.04, w: 0.92, h: 0.92 };
      this.addTouchable({
        name: `furniture_${slot}`,
        action: action.id,
        x: rect.x + rect.w * bound.x,
        y: rect.y + rect.h * bound.y,
        w: rect.w * bound.w,
        h: rect.h * bound.h,
        onTap: () => this.startFurniture(action),
      });
    });
  }

  furnitureActionRect(action) {
    const style = (this.slots[action.slot]) || action.style;
    const furn = furnitureDrawRect(this.images, action.slot, style, this.scene.x, this.scene.y, this.scene.scale);
    const frame = this.images[`${action.id}_1`];
    if (!furn || !frame) return null;
    const w = furn.w;
    const h = w * frame.height / frame.width;
    return {
      x: furn.x + furn.w / 2 - w / 2,
      y: furn.y + furn.h - h,
      w,
      h,
    };
  }

  rectsOverlap(a, b) {
    return a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  catHitRect(name) {
    const motion = name === 'orange' ? this.motionNodes.orange : this.motionNodes[name];
    const node = motion || this.nodes[name];
    if (!node) return null;
    const bound = motion
      ? (this.bounds[`${name}_1`] || { x: 0.08, y: 0.04, w: 0.84, h: 0.92 })
      : (this.bounds[name] || { x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    return {
      x: node.x + node.w * bound.x,
      y: node.y + node.h * bound.y,
      w: node.w * bound.w,
      h: node.h * bound.h,
    };
  }

  startFurniture(action) {
    if (this.busy || !this.alive || this.furnitureAct || !action) return;
    if (![1, 2, 3].every((frame) => this.images[`${action.id}_${frame}`])) return;
    this.cancelTheater();
    this.belly = null;
    const rect = this.furnitureActionRect(action);
    const faded = [action.cat];
    ['orange', 'milk', 'rice'].forEach((name) => {
      if (faded.indexOf(name) < 0 && this.rectsOverlap(this.catHitRect(name), rect)) faded.push(name);
    });
    const now = Date.now();
    const reduced = this.reduced();
    this.furnitureAct = {
      id: action.id,
      slot: action.slot,
      cat: action.cat,
      faded,
      steps: reduced ? [[action.reducedFrame, 900]] : action.steps,
      index: 0,
      frame: reduced ? action.reducedFrame : action.steps[0][0],
      until: now + (reduced ? 900 : action.steps[0][1]),
      fadeStart: now,
      fadeMs: reduced ? 80 : 160,
      phase: 'in',
      sfx: action.sfx,
      sfxPlayed: false,
      note: action.note,
    };
    const reward = require('../core/cafe').visit(action.cat === 'rice' ? 'snow' : action.cat);
    this.noteText = reward && reward.points ? (reward.cards ? '收到来信！金币 +15' : '亲密度 +1') : action.note;
    this.noteUntil = now + 1600;
    this.idleAt = now + 8000;
    this.app.render();
  }

  cancelFurniture() {
    if (!this.furnitureAct) return;
    this.furnitureAct = null;
    this.idleAt = Date.now() + 8000;
  }

  catFade(name) {
    const act = this.furnitureAct;
    if (!act || act.faded.indexOf(name) < 0) return 1;
    const now = Date.now();
    if (act.phase === 'in') {
      const t = Math.min(1, (now - act.fadeStart) / act.fadeMs);
      return 1 - t;
    }
    if (act.phase === 'out') {
      const t = Math.min(1, (now - act.fadeStart) / act.fadeMs);
      return t;
    }
    return 0;
  }

  updateFurniture(now) {
    const act = this.furnitureAct;
    if (!act) return;
    if (act.phase === 'in') {
      if (now - act.fadeStart >= act.fadeMs) {
        act.phase = 'play';
        act.until = now + act.steps[act.index][1];
        this.playFurnitureSfx(act);
      }
      return;
    }
    if (act.phase === 'play') {
      if (now < act.until) return;
      act.index += 1;
      if (act.index >= act.steps.length) {
        act.phase = 'out';
        act.fadeStart = now;
        return;
      }
      act.frame = act.steps[act.index][0];
      act.until = now + act.steps[act.index][1];
      this.playFurnitureSfx(act);
      return;
    }
    if (act.phase === 'out' && now - act.fadeStart >= act.fadeMs) {
      this.furnitureAct = null;
      this.idleAt = now + 8000;
    }
  }

  playFurnitureSfx(act) {
    if (!act || act.sfxPlayed) return;
    if (act.frame === 1 && act.steps.length > 1) return;
    act.sfxPlayed = true;
    if (act.sfx === 'yawn') playSfx('yawn');
    else playCatSfx(act.sfx);
  }

  drawFurnitureAction(ctx) {
    const act = this.furnitureAct;
    if (!act || act.phase === 'in') return;
    const action = furnitureActionOf(act.slot, this.slots[act.slot]);
    if (!action || action.id !== act.id) {
      this.cancelFurniture();
      return;
    }
    const image = this.images[`${act.id}_${act.frame}`];
    const rect = this.furnitureActionRect(action);
    if (!image || !rect) return;
    const alpha = act.phase === 'out' ? Math.max(0, 1 - (Date.now() - act.fadeStart) / act.fadeMs) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
    if (act.slot === 'desk') {
      const slots = this.slots;
      drawFurnitureSlot(ctx, this.images, 'chair', slots.chair || 'wood', this.scene.x, this.scene.y, this.scene.scale);
      if (this.catFade('orange') > 0) this.drawHomeCat(ctx, 'orange');
    }
  }

  startBelly() {
    this.cancelFurniture();
    this.cancelTheater();
    this.belly = { start: Date.now(), frame: 1 };
    this.noteText = '肚皮给你看。';
    this.noteUntil = Date.now() + 900;
    this.orangeTaps = [];
  }

  updateBelly(now) {
    if (!this.belly) return;
    const t = now - this.belly.start;
    if (t >= 840) {
      this.belly = null;
      return;
    }
    if (t >= 680) this.belly.frame = 1;
    else if (t >= 180) {
      if (this.belly.frame !== 2) playCatSfx('orange');
      this.belly.frame = 2;
    } else {
      this.belly.frame = 1;
    }
  }

  reduced() {
    return this.reducedMotion;
  }

  cancelTheater() {
    this.theater = null;
    this.homeFrame = { orange: 1, milk: 1, rice: 1 };
    this.noteUntil = 0;
    this.idleAt = Date.now() + 8000;
  }

  startOrangeTheater() {
    this.idleAt = Date.now() + 8000;
    this.noteUntil = Date.now() + 1400;
    this.noteText = '我去接水，真的。';
    if (this.reduced()) {
      this.homeFrame.orange = 4;
      this.theater = { kind: 'orange', step: 0, until: Date.now() + 280, reduced: true };
      return;
    }
    this.homeFrame.orange = 3;
    this.theater = {
      kind: 'orange',
      step: 0,
      until: Date.now() + 280,
    };
  }

  startIdleTheater() {
    const kinds = ['orangeBlink', 'milk', 'rice'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (kind === 'orangeBlink') {
      this.homeFrame.orange = 2;
      this.theater = { kind: 'orangeBlink', until: Date.now() + 95 };
      return;
    }
    if (kind === 'milk') {
      this.homeFrame.milk = 1;
      this.theater = { kind: 'milk', step: 0, until: Date.now() + 220 };
      return;
    }
    this.homeFrame.rice = 1;
    this.theater = { kind: 'rice', step: 0, until: Date.now() + 220 };
  }

  updateTheater(now) {
    if (this.furnitureAct || this.belly) return;
    if (this.theater && now >= this.theater.until) {
      this.advanceTheater(now);
    } else if (!this.theater) {
      if (!this.reduced() && now >= this.nextBlinkAt && now >= this.blinkUntil) {
        this.homeFrame.orange = 2;
        this.blinkUntil = now + 95;
        this.nextBlinkAt = now + 2600 + Math.floor(Math.random() * 2400);
      }
      if (this.blinkUntil && now >= this.blinkUntil && this.homeFrame.orange === 2 && !this.theater) {
        this.homeFrame.orange = 1;
        this.blinkUntil = 0;
      }
      if (now >= this.idleAt) this.startIdleTheater();
    }
  }

  advanceTheater(now) {
    const show = this.theater;
    if (!show) return;
    if (show.kind === 'orangeBlink') {
      this.homeFrame.orange = 1;
      this.theater = null;
      this.idleAt = now + 8000;
      return;
    }
    if (show.kind === 'orange') {
      if (show.reduced) {
        this.homeFrame.orange = 1;
        this.theater = null;
        return;
      }
      if (show.step === 0) {
        this.homeFrame.orange = 4;
        show.step = 1;
        show.until = now + 950;
        show.milkAt = now + 420;
        return;
      }
      this.homeFrame.orange = 1;
      this.homeFrame.milk = 1;
      this.theater = {
        kind: 'milk',
        step: 0,
        until: now + 220,
      };
      return;
    }
    if (show.kind === 'milk') {
      const frames = [2, 3, 4, 1];
      if (show.step >= frames.length) {
        this.homeFrame.milk = 1;
        this.homeFrame.rice = 1;
        this.theater = {
          kind: 'rice',
          step: 0,
          until: now + 220,
        };
        return;
      }
      this.homeFrame.milk = frames[show.step];
      show.step += 1;
      show.until = now + 220;
      return;
    }
    if (show.kind === 'rice') {
      const frames = [2, 3, 4, 1];
      if (show.step >= frames.length) {
        this.homeFrame.rice = 1;
        this.theater = null;
        this.idleAt = now + 8000;
        return;
      }
      this.homeFrame.rice = frames[show.step];
      show.step += 1;
      show.until = now + 220;
    }
  }

  drawNote(ctx) {
    if (Date.now() > this.noteUntil) return;
    const orange = this.motionNodes.orange || this.nodes.orange;
    const text = this.noteText;
    const x = this.room ? this.layout.w/2 : orange.x + orange.w * 0.58;
    const y = this.room ? this.nodes.daily.y-31 : orange.y + orange.h * 0.18;
    ctx.save();
    ctx.font = 'bold 16px sans-serif';
    const tw = Math.min(180, ctx.measureText(text).width + 24);
    this.drawPanel(ctx, {
      x: x - tw / 2,
      y: y - 18,
      w: tw,
      h: 36,
      radius: 14,
    });
    this.drawText(ctx, text, x, y, { size: 15, bold: true, color: '#603D32' });
    ctx.restore();
  }

  settingsLayout() {
    const { w, h } = this.layout || { w: this.app.systemInfo.windowWidth, h: this.app.systemInfo.windowHeight };
    const panelW = Math.min(300, w * 0.78);
    const panelH = Math.min(h - 48, panelW * (932 / 480));
    const fittedW = panelH * (480 / 932);
    const panel = {
      x: (w - fittedW) / 2,
      y: Math.max(24, (h - panelH) / 2),
      w: fittedW,
      h: panelH,
    };
    return {
      panel,
      music: { x: panel.x + panel.w * 0.16, y: panel.y + panel.h * 0.34, w: panel.w * 0.68, h: 42 },
      sfx: { x: panel.x + panel.w * 0.16, y: panel.y + panel.h * 0.46, w: panel.w * 0.68, h: 42 },
      vibrate: { x: panel.x + panel.w * 0.16, y: panel.y + panel.h * 0.54, w: panel.w * 0.68, h: 38 },
      motion: { x: panel.x + panel.w * 0.16, y: panel.y + panel.h * 0.64, w: panel.w * 0.68, h: 38 },
      close: { x: panel.x + panel.w * 0.22, y: panel.y + panel.h * 0.78, w: panel.w * 0.56, h: 40 },
    };
  }

  handleSettingsTap(x, y) {
    const layout = this.settingsLayout();
    if (this.inRect(x, y, layout.close) || !this.inRect(x, y, layout.panel)) {
      this.settingsOpen = false;
      playSfx('click');
      this.app.render();
      return;
    }
    if (this.inRect(x, y, layout.music)) toggleSetting('music');
    else if (this.inRect(x, y, layout.sfx)) toggleSetting('sfx');
    else if (this.inRect(x, y, layout.vibrate)) toggleSetting('vibrate');
    else if (this.inRect(x, y, layout.motion)) toggleSetting('reducedMotion');
    else return;
    this.reducedMotion = !!readSettings().reducedMotion;
    syncFromSettings();
    playSfx('click');
    this.app.render();
  }

  drawModeTickets(ctx) {
    const key = todayKey();
    const daily = this.dailyInfo;
    const progress = daily.key === key && daily.cleared
      ? '最佳 ' + daily.bestMoves + ' 步'
      : key.slice(4, 6) + '/' + key.slice(6) + ' · ' + shiftFor(key).name;
    this.drawMode(ctx, 'daily', '每日挑战', progress, ['#ECFAFF', '#8DDCFF', '#2376AD', '#164871']);
    this.drawMode(ctx, 'arcade', '特色玩法', this.arcadeHint, ['#FFF1FF', '#D4B6FF', '#8453BD', '#522780']);
  }

  drawMode(ctx, name, title, sub, colors) {
    const { x, y, w, h } = this.nodes[name];
    const top = y + (this.pressed && this.pressed.name === name ? 3 : 0);
    const fill = ctx.createLinearGradient(0, top, 0, top + h);
    fill.addColorStop(0, colors[0]);
    fill.addColorStop(1, colors[1]);
    const radius = Math.round(h * .33);
    this.drawPanel(ctx, { x, y: y + 4, w, h, radius, fill: colors[2], border: colors[2] });
    this.drawPanel(ctx, { x, y: top, w, h, radius, fill, border: colors[0] });
    const icon = Math.min(h * 1.08, w * .39);
    ctx.drawImage(this.images[name], x + 1, top + (h - icon) / 2, icon, icon);
    const cx = x + (w + icon - 6) / 2;
    this.drawText(ctx, title, cx, top + h * .35, { size: w < 160 ? 16 : 18, bold: true, color: colors[3] });
    this.drawText(ctx, sub, cx, top + h * .72, { size: w < 160 ? 10 : 12, color: colors[3] });
  }

  drawSettings(ctx) {
    const { w, h } = this.layout;
    const layout = this.settingsLayout();
    const settings = readSettings();
    ctx.save();
    ctx.fillStyle = 'rgba(96, 61, 50, 0.45)';
    ctx.fillRect(0, 0, w, h);
    if (this.images.settings_panel) {
      ctx.drawImage(this.images.settings_panel, layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h);
    } else {
      this.drawPanel(ctx, { ...layout.panel, radius: 28 });
    }
    this.drawText(ctx, '设置', w / 2, layout.panel.y + layout.panel.h * 0.25, { size: 24, bold: true });
    this.drawSettingRow(ctx, layout.music, '音乐', settings.music);
    this.drawSettingRow(ctx, layout.sfx, '音效', settings.sfx);
    this.drawSettingRow(ctx, layout.vibrate, '振动', settings.vibrate);
    this.drawSettingRow(ctx, layout.motion, '减弱动效', settings.reducedMotion);
    this.drawButton(ctx, { ...layout.close, text: '返回', fontSize: 16 });
    ctx.restore();
  }

  drawSettingRow(ctx, rect, label, on) {
    this.drawText(ctx, label, rect.x + 8, rect.y + rect.h / 2, { size: 16, bold: true, align: 'left' });
    this.drawButton(ctx, {
      x: rect.x + rect.w - 88,
      y: rect.y + 4,
      w: 84,
      h: 34,
      text: on ? '开' : '关',
      variant: on ? 'success' : 'secondary',
      fontSize: 14,
    });
  }

  overlayPanel(image) {
    const { w, h } = this.layout;
    const ratio = image ? image.height / image.width : 1.05;
    const panelW = Math.min(w * 0.86, 340);
    const panelH = Math.min(h * 0.72, panelW * ratio);
    return {
      x: (w - panelW) / 2,
      y: Math.max(28, (h - panelH) / 2 - 18),
      w: panelW,
      h: panelH,
    };
  }

  handleCheckinTap(touch) {
    const action = this.checkinDown;
    this.checkinDown = null;
    if (!action || action !== Checkin.hit(this, touch)) return;
    const now = new Date();
    if (action !== 'action') {
      this.checkinOpen = false;
      playSfx('click');
    } else if (this.checkinInfo.key !== todayKey(now) || this.checkinInfo.error) {
      this.refreshCheckin();
    } else if (this.checkinInfo.claimed) {
      this.checkinOpen = false;
    } else {
      const result = claimToday(now);
      this.checkinInfo = result.data;
      this.checkinError = result.ok ? '' : result.reason;
      if (result.ok) {
        this.owner=require('../core/owner').profile();
        this.coins = readCoins();
        playSfx('task_reward');
      }
    }
    this.app.render();
  }

  handleDailyTap(x, y) {
    const panel = this.overlayPanel(this.images.daily_panel);
    const replay = { x: panel.x + 18, y: panel.y + panel.h + 12, w: panel.w * 0.42, h: 40 };
    const close = { x: panel.x + panel.w * 0.56, y: panel.y + panel.h + 12, w: panel.w * 0.4, h: 40 };
    if (this.inRect(x, y, replay)) {
      this.dailyOpen = false;
      playSfx('click');
      this.app.navigateTo('game', { query: { mode: 'daily' }, replace: true });
      return;
    }
    if (this.inRect(x, y, close) || (!this.inRect(x, y, panel) && y < replay.y)) {
      this.dailyOpen = false;
      playSfx('click');
      this.app.render();
    }
  }

  drawDailyCard(ctx) {
    const { w, h } = this.layout;
    const panel = this.overlayPanel(this.images.daily_panel);
    const daily = this.dailyInfo;
    const key = todayKey();
    ctx.save();
    ctx.fillStyle = 'rgba(96, 61, 50, 0.45)';
    ctx.fillRect(0, 0, w, h);
    if (this.images.daily_panel) {
      ctx.drawImage(this.images.daily_panel, panel.x, panel.y, panel.w, panel.h);
    } else {
      this.drawPanel(ctx, { ...panel, radius: 24 });
    }
    const left = panel.x + panel.w * 0.16;
    const right = panel.x + panel.w * 0.84;
    const mid = (left + right) / 2;
    this.drawText(ctx, `${key.slice(4, 6)}月${key.slice(6)}日`, mid, panel.y + panel.h * 0.44, { size: 16, bold: true });
    this.drawText(ctx, `步数 ${daily.bestMoves || 0}`, mid, panel.y + panel.h * 0.54, { size: 15 });
    this.drawText(ctx, `时间 ${daily.bestMs ? formatClock(daily.bestMs) : '—'}`, mid, panel.y + panel.h * 0.63, { size: 15 });
    const stars = daily.stars || 0;
    for (let i = 0; i < 3; i += 1) {
      const icon = i < stars ? this.images.star : this.images.empty;
      if (!icon) continue;
      const size = 22;
      ctx.drawImage(icon, mid - 36 + i * 26, panel.y + panel.h * 0.70, size, size);
    }
    this.drawButton(ctx, {
      x: panel.x + 18,
      y: panel.y + panel.h + 12,
      w: panel.w * 0.42,
      h: 40,
      text: '再挑战',
      fontSize: 15,
    });
    this.drawButton(ctx, {
      x: panel.x + panel.w * 0.56,
      y: panel.y + panel.h + 12,
      w: panel.w * 0.4,
      h: 40,
      text: '关闭',
      variant: 'secondary',
      fontSize: 15,
    });
    ctx.restore();
  }
}

module.exports = HomePage;
