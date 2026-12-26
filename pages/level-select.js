const BasePage = require('./base');
const { chapters, chapterOf } = require('../data/chapters');
const { drawSkyline } = require('../core/night');
const TRIALS = [71, 75, 83];
const LEVELS = require('../data/levels');
const { readSettings } = require('../core/settings');
const { loadImages } = require('../core/assets');
const {
  readProgress,
  isCleared,
  starCount,
  currentLevelId,
  markSelected,
  MAX_STARS,
} = require('../core/progress');
const { LEVEL_DESIGN, LEVEL_ASSET_PATHS } = require('../data/level-assets');
const { EXTRA_ASSET_PATHS, drawTallCover } = require('../data/extra-assets');
const { chestState, claimChest } = require('../core/chests');
const { addCoins } = require('../core/wallet');
const { playSfx } = require('../core/audio');

const PAGE_SIZE = 10;

class LevelSelectPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.busy = false;
    this.needsAnimation = true;
    this.images = {};
    this.nodes = [];
    this.page = 0;
    this.chapter = 1;
    this.pressed = null;
    this.pressScale = {};
    this.lockShake = {};
    this.swipe = null;
    this.reducedMotion = !!readSettings().reducedMotion;
    this.atriumOpen = false;
    this.seenAtrium = false;
  }

  onLoad() {
    this.progress = readProgress();
    const current = this.query.chapter === 3 ? (TRIALS.includes(this.query.trialId) ? this.query.trialId : 71) : currentLevelId(this.progress);
    this.chapter = chapterOf(current).id;
    this.pageCount = Math.max(1, Math.ceil(this.chapterLevels().length / PAGE_SIZE));
    const localIndex = current - chapterOf(current).first;
    this.page = Math.min(this.pageCount - 1, Math.floor(localIndex / PAGE_SIZE));
    this.layoutScene();
    require('../core/packs').ensurePacks(['level', 'kit', 'extra', 'audio']).then(() => loadImages({
      ...LEVEL_ASSET_PATHS,
      ch2_select: EXTRA_ASSET_PATHS.ch2_select,
      ch2_atrium: EXTRA_ASSET_PATHS.ch2_atrium,
      chest_closed: EXTRA_ASSET_PATHS.chest_closed,
      chest_open: EXTRA_ASSET_PATHS.chest_open,
      chest_reward: EXTRA_ASSET_PATHS.chest_reward,
    }))
      .then((images) => {
        if (!this.alive) return;
        this.images = images;
        this.ready = true;
        this.atriumOpen = this.chapter === 2;
        this.seenAtrium = this.atriumOpen;
        this.layoutScene();
        this.app.render();
      })
      .catch(() => {
        if (!this.alive) return;
        this.loadError = '选关素材加载失败';
        this.app.render();
      });
  }

  onUnload() {
    this.alive = false;
    this.busy = true;
  }

  onResize() {
    this.layoutScene();
  }

  chapterLevels() {
    return LEVELS.filter((level) => chapterOf(level.id).id === this.chapter);
  }

  pageLevels() {
    const start = this.page * PAGE_SIZE;
    return this.chapterLevels().slice(start, start + PAGE_SIZE);
  }

  chapterUnlocked(chapter) {
    if (chapter === 1) return true;
    const first = chapters[chapter - 1].first;
    return isCleared(this.progress, first - 1) || (this.progress.unlocked || 1) >= first;
  }

  switchChapter(chapter) {
    if (chapter !== 3 && !this.chapterUnlocked(chapter)) {
      wx.showToast({ title: '先通过第 50 关', icon: 'none' });
      return;
    }
    this.chapter = chapter;
    this.page = 0;
    this.pageCount = Math.max(1, Math.ceil(this.chapterLevels().length / PAGE_SIZE));
    if (chapter === 2 && !this.seenAtrium) {
      this.atriumOpen = true;
      this.seenAtrium = true;
    }
    this.layoutScene();
    this.app.render();
  }

  layoutScene() {
    const info = this.app.systemInfo;
    const w = info.windowWidth;
    const h = info.windowHeight;
    this.layout = { w, h };

    const widthScale = w / LEVEL_DESIGN.width;
    const fitScale = Math.min(widthScale, h / LEVEL_DESIGN.height);
    const tall = LEVEL_DESIGN.height * widthScale < h - 1;
    this.scene = {
      scale: tall ? widthScale : fitScale,
      tall,
      x: tall ? 0 : (w - LEVEL_DESIGN.width * fitScale) / 2,
      y: tall ? 0 : (h - LEVEL_DESIGN.height * fitScale) / 2,
      extra: tall ? h - LEVEL_DESIGN.height * widthScale : 0,
    };

    const safe = info.safeArea || {};
    const top = (safe.top || 0) + 4;
    const bottom = Math.min(h - 12, (safe.bottom || h) - 6, h - (this.chapter === 2 ? 244 : 145) * this.scene.scale);
    this.backRect = { x: 12, y: top, w: 44, h: 44 };
    this.endlessRect = { x: 62, y: top, w: Math.min(132,w-174), h:44 };
    const tabY = Math.max(top + 46, 166 * this.scene.scale);
    const tabW = Math.min(125, (w - 40) / 3);
    this.chapterTabs = chapters.map(({ id: chapter }) => ({
      chapter, x: w / 2 - tabW / 2 + (chapter - 2) * (tabW + 5), y: tabY, w: tabW, h: 40,
    }));
    this.statsY = Math.max(tabY + 64, 461 * this.scene.scale);
    this.footerY = bottom - 44;
    const gridY = this.statsY + 21;
    const rowH = (this.footerY - gridY) / 4;
    const size = Math.min(w * 0.224, (rowH - 5) / 1.07);
    this.nodes = this.pageLevels().map((level, index) => {
      const col = index === 9 ? 1 : index % 3;
      const row = Math.floor(index / 3);
      return {
        level, index, w: size, h: size * 1.07,
        x: w * (0.22 + col * 0.28) - size / 2,
        y: gridY + (row + 0.5) * rowH - size * 0.535,
      };
    });
    this.pageButtons = [-1, 1].map(delta => ({
      delta, x: w * (0.5 + delta * 0.28) - 36, y: this.footerY, w: 72, h: 44,
    }));
    const lastY = gridY + rowH * 3.5;
    const side = Math.min(size, w * 0.23);
    this.sideSlots = [0.22, 0.78].map(cx => ({
      x: w * cx - side / 2, y: lastY - side / 2, w: side, h: side,
    }));
    this.starTarget = this.chapterLevels().find(level =>
      isCleared(this.progress, level.id) && starCount(this.progress, level.id) < MAX_STARS);
    this.starHuntBtn = this.starTarget ? this.sideSlots[0] : null;
    this.chestBtn = this.page === this.pageCount - 1 ? this.sideSlots[1] : null;
  }

  turnPage(delta) {
    this.page = Math.max(0, Math.min(this.pageCount - 1, this.page + delta));
    this.layoutScene();
    this.app.render();
  }

  nodeState(level) {
    const unlocked = level.id <= (this.progress.unlocked || 1);
    if (!unlocked) return TRIALS.includes(level.id) ? 'trial' : 'locked';
    if (isCleared(this.progress, level.id)) return 'cleared';
    if (level.id === currentLevelId(this.progress)) return 'current';
    return 'available';
  }

  update(now) {
    if (!this.ready || this.app.hidden) return;
    const clock = Date.now();
    Object.keys(this.pressScale).forEach((key) => {
      const state = this.pressScale[key];
      const elapsed = clock - state.start;
      if (state.mode === 'down') {
        state.value = 1 - 0.04 * Math.min(1, elapsed / 80);
      } else if (state.mode === 'up') {
        const t = Math.min(1, elapsed / 140);
        state.value = 0.96 + 0.04 * t;
        if (t >= 1) {
          state.value = 1;
          state.mode = 'idle';
        }
      }
    });
    Object.keys(this.lockShake).forEach((key) => {
      if (clock > this.lockShake[key].until) delete this.lockShake[key];
    });
  }

  onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || this.busy || !this.ready || this.atriumOpen) return;
    this.swipe = { x: touch.clientX, y: touch.clientY, moved: false };
    const target = this.hitTest(touch.clientX, touch.clientY);
    if (!target) return;
    this.pressed = target;
    this.pressScale[target.name] = { mode: 'down', start: Date.now(), value: 1 };
  }

  onTouchMove(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.swipe) return;
    if (Math.abs(touch.clientX - this.swipe.x) > 18 || Math.abs(touch.clientY - this.swipe.y) > 18) {
      this.swipe.moved = true;
    }
    if (this.pressed && !this.inRect(touch.clientX, touch.clientY, this.pressed)) {
      this.pressScale[this.pressed.name] = { mode: 'up', start: Date.now(), value: 0.96 };
      this.pressed = null;
    }
  }

  onTouchEnd(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    if (this.atriumOpen) {
      this.atriumOpen = false;
      this.pressed = null;
      this.swipe = null;
      this.app.render();
      return;
    }
    if (this.swipe && this.swipe.moved && this.pageCount > 1) {
      const dx = touch.clientX - this.swipe.x;
      const dy = touch.clientY - this.swipe.y;
      this.onTouchCancel();
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)) this.turnPage(dx < 0 ? 1 : -1);
      return;
    }
    const target = this.pressed;
    this.pressed = null;
    this.swipe = null;
    if (!target) return;
    this.pressScale[target.name] = { mode: 'up', start: Date.now(), value: 0.96 };
    if (this.inRect(touch.clientX, touch.clientY, target) && target.onTap) {
      target.onTap();
    }
  }

  onTouchCancel() {
    if (this.pressed) delete this.pressScale[this.pressed.name];
    this.pressed = null;
    this.swipe = null;
  }

  hitTest(x, y) {
    if (this.chapter !== 3 && this.inRect(x,y,this.endlessRect)) {
      return { name:'endless', ...this.endlessRect, onTap: () => this.app.navigateTo('endless',{ replace:true }) };
    }
    for (const btn of this.pageButtons) {
      if (this.inRect(x, y, btn) && this.page + btn.delta >= 0 && this.page + btn.delta < this.pageCount) {
        return { name: 'page', ...btn, onTap: () => this.turnPage(btn.delta) };
      }
    }
    if (this.inRect(x, y, this.backRect)) {
      return { name: 'back', ...this.backRect, onTap: () => this.goBack() };
    }
    if (this.chapterTabs) {
      for (let i = 0; i < this.chapterTabs.length; i += 1) {
        const tab = this.chapterTabs[i];
        if (this.inRect(x, y, tab)) {
          return { name: `chapter_${tab.chapter}`, ...tab, onTap: () => this.switchChapter(tab.chapter) };
        }
      }
    }
    if (this.starHuntBtn && this.inRect(x, y, this.starHuntBtn)) {
      return { name: 'starHunt', ...this.starHuntBtn, onTap: () => this.openLevel(this.starTarget) };
    }
    if (this.chestBtn && this.inRect(x, y, this.chestBtn)) {
      return { name: 'chest', ...this.chestBtn, onTap: () => this.openChest() };
    }
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const node = this.nodes[i];
      if (this.inRect(x, y, node)) {
        return {
          name: `level_${node.level.id}`,
          ...node,
          onTap: () => this.openLevel(node.level),
        };
      }
    }
    return null;
  }

  inRect(x, y, rect) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  goBack() {
    if (this.busy || !this.alive) return;
    this.busy = true;
    this.app.navigateTo('home', { replace: true });
  }

  openLevel(level) {
    if (this.busy || !this.alive) return;
    const state = this.nodeState(level);
    if (state === 'trial') {
      this.busy = true;
      this.app.navigateTo('game', { query: { levelId: level.id, mode: 'trial' }, replace: true });
      return;
    }
    if (state === 'locked') {
      this.lockShake[level.id] = { start: Date.now(), until: Date.now() + 360 };
      wx.showToast({
        title: `先通过第 ${level.id - 1} 关`,
        icon: 'none',
      });
      return;
    }
    this.busy = true;
    markSelected(level.id);
    this.app.navigateTo('game', { query: { levelId: level.id }, replace: true });
  }

  render(ctx) {
    const { w, h } = this.layout || { w: this.app.systemInfo.windowWidth, h: this.app.systemInfo.windowHeight };
    ctx.fillStyle = this.chapter === 2 ? '#B9DDF2' : '#C9955A';
    ctx.fillRect(0, 0, w, h);

    if (this.loadError) {
      this.drawText(ctx, this.loadError, w / 2, h / 2, { size: 18, bold: true, color: '#633722' });
      return;
    }
    if (!this.ready) {
      this.drawText(ctx, '正在打开关卡夹...', w / 2, h / 2, { size: 18, bold: true, color: '#633722' });
      return;
    }

    this.drawDesk(ctx);
    this.drawHud(ctx);
    this.drawChapters(ctx);
    this.drawStarHunt(ctx);
    this.nodes.forEach((node) => this.drawNode(ctx, node));
    this.drawFooter(ctx);
    this.drawChest(ctx);
    if (this.atriumOpen) this.drawAtrium(ctx);
  }

  drawAtrium(ctx) {
    const { w, h } = this.layout;
    drawTallCover(ctx, this.images.ch2_atrium, w, h, '#B9DDF2');
    this.drawPanel(ctx, { x: w * 0.12, y: h * 0.78, w: w * 0.76, h: 56, radius: 18 });
    this.drawText(ctx, '第二章：互联网大厂', w / 2, h * 0.78 + 20, { size: 18, bold: true });
    this.drawText(ctx, '点击任意处进入选关', w / 2, h * 0.78 + 40, { size: 13, color: '#8B6A5E' });
  }

  drawStarHunt(ctx) {
    const slot = this.sideSlots[0];
    if (!this.starTarget) {
      this.drawSprite(ctx, this.images.orange, slot);
      return;
    }
    const cx = slot.x + slot.w / 2;
    const cy = slot.y + slot.h / 2;
    ctx.drawImage(this.images.star, cx - 15, cy - 23, 30, 30);
    this.drawText(ctx, `补星 · ${this.starTarget.id}关`, cx, cy + 16, { size: 11, bold: true });
  }

  drawChapters(ctx) {
    this.chapterTabs.forEach(tab => {
      const active = this.chapter === tab.chapter;
      const locked = !this.chapterUnlocked(tab.chapter);
      this.drawPanel(ctx, { ...tab, radius: 20, fill: active ? '#FFAC50' : '#FFF8ED',
        border: active ? '#C36123' : '#D9B68B' });
      this.drawText(ctx, tab.chapter === 3 && locked ? '夜班试玩' : chapters[tab.chapter - 1].name,
        tab.x + tab.w / 2, tab.y + 20, { size: 14, bold: true, color: locked && tab.chapter !== 3 ? '#866F60' : '#542B1C' });
    });
  }

  drawDesk(ctx) {
    if (this.chapter === 3) {
      const { w, h } = this.layout;
      drawSkyline(ctx, w, h);
      const y = this.statsY - 28;
      this.drawPanel(ctx, { x: 13, y, w: w - 26, h: this.footerY + 47 - y, radius: 26,
        fill: '#F3ECFF', border: '#AB95EE' });
      return;
    }
    if (this.chapter === 2) {
      const image = this.images.ch2_select;
      const { w, h } = this.layout;
      const cap = Math.floor(image.height * 0.36);
      const end = Math.min(h * 0.4, cap * w / image.width);
      ctx.drawImage(image, 0, 0, image.width, cap, 0, 0, w, end);
      ctx.drawImage(image, 0, cap, image.width, image.height - 2 * cap, 0, end, w, h - 2 * end);
      ctx.drawImage(image, 0, image.height - cap, image.width, cap, 0, h - end, w, end);
      return;
    }
    const image = this.images.desk;
    const { scale, tall, extra, x, y } = this.scene;
    if (!tall) {
      ctx.drawImage(image, x, y, LEVEL_DESIGN.width * scale, LEVEL_DESIGN.height * scale);
      return;
    }
    const topH = LEVEL_DESIGN.sliceTop * scale;
    const midSrcY = LEVEL_DESIGN.sliceTop;
    const midSrcH = LEVEL_DESIGN.sliceBottom - LEVEL_DESIGN.sliceTop;
    const midDstH = midSrcH * scale + extra;
    const botSrcY = LEVEL_DESIGN.sliceBottom;
    const botH = (LEVEL_DESIGN.height - LEVEL_DESIGN.sliceBottom) * scale;
    ctx.drawImage(image, 0, 0, LEVEL_DESIGN.width, LEVEL_DESIGN.sliceTop, 0, 0, LEVEL_DESIGN.width * scale, topH);
    ctx.drawImage(image, 0, midSrcY, LEVEL_DESIGN.width, midSrcH, 0, topH, LEVEL_DESIGN.width * scale, midDstH);
    ctx.drawImage(image, 0, botSrcY, LEVEL_DESIGN.width, LEVEL_DESIGN.height - botSrcY, 0, topH + midDstH, LEVEL_DESIGN.width * scale, botH);
  }

  drawHud(ctx) {
    const { w } = this.layout;
    this.drawSprite(ctx, this.images.back, this.backRect, this.pressScale.back);
    if (this.chapter !== 3) {
      const b = this.endlessRect;
      this.drawPanel(ctx, { ...b, y:b.y+4, h:36, radius:18, fill:'#382663', border:'#FFD776' });
      this.drawText(ctx,'∞  无尽挑战',b.x+b.w/2,b.y+21,{ size:16,bold:true,color:'#FFE190' });
    }
    if (this.chapter === 3) {
      const medals = Object.keys(this.progress.medals || {}).filter(id => this.progress.medals[id]).length;
      const title = this.chapterUnlocked(3) ? `夜班金章  ${medals} / 20` : '第三章 · 夜班';
      this.drawText(ctx, title, (w - 28) / 2, this.backRect.y + 22,
        { size: 16, bold: true, color: '#FFF0BB' });
    }
    if (this.chapter === 3 && !this.chapterUnlocked(3)) {
      this.drawText(ctx, '试玩不计成绩 · 通过第 70 关解锁', w / 2, this.statsY, { size: 13, bold: true });
      return;
    }
    const levels = this.chapterLevels();
    const cleared = levels.filter(level => isCleared(this.progress, level.id)).length;
    const stars = levels.reduce((n, level) => n + starCount(this.progress, level.id), 0);
    const opts = { size: w < 360 ? 13 : 15, bold: true };
    this.drawText(ctx, `已通关  ${cleared} / ${levels.length}`, w * 0.29, this.statsY, opts);
    ctx.drawImage(this.images.star, w * 0.59, this.statsY - 11, 22, 22);
    this.drawText(ctx, `${stars} / ${levels.length * MAX_STARS}`, w * 0.75, this.statsY, opts);
  }

  drawNode(ctx, node) {
    const state = this.nodeState(node.level);
    const image = state === 'trial' ? this.images.current : this.images[state] || this.images.available;
    const scaleState = this.pressScale[`level_${node.level.id}`];
    let scale = scaleState ? scaleState.value : 1;
    if (state === 'current' && !this.reducedMotion) {
      scale *= 1 + 0.025 * Math.sin(Date.now() / 420);
    }
    ctx.save();
    if (scale !== 1) {
      const cx = node.x + node.w / 2;
      const cy = node.y + node.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    ctx.drawImage(image, node.x, node.y, node.w, node.h);

    if (node.level.revision) {
      const x = node.x + node.w * .14, y = node.y + node.h * .14;
      const timed = node.level.limit;
      ctx.fillStyle = timed ? '#A23A59' : node.level.plate ? '#AB4A15' : '#186E85';
      ctx.beginPath();
      ctx.roundRect(x - 13,y - 10,26,20,8);
      ctx.fill();
      this.drawText(ctx, timed ? timed + '步' : node.level.plate ? '闸' : '禁', x, y, { size: 11, bold: true, color:'#FFFFFF' });
    }
    if (this.progress.medals && this.progress.medals[node.level.id]) {
      const x = node.x + node.w * 0.87;
      const y = node.y + node.h * 0.1;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, 2 * Math.PI);
      ctx.fillStyle = '#FFCB47';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#CB781F';
      ctx.stroke();
      this.drawText(ctx, '金', x, y, { size: 12, bold: true, color: '#7A3F0D' });
    }
    const numberY = node.y + node.h * 0.42;
    this.drawText(ctx, String(node.level.id), node.x + node.w / 2, numberY, {
      size: Math.max(16, Math.floor(node.w * 0.34)),
      bold: true,
      color: state === 'locked' ? '#645975' : '#633722',
    });

    if (state === 'locked') {
      const lockW = node.w * 0.28;
      const lockX = node.x + node.w / 2 - lockW / 2;
      const lockY = node.y + node.h * 0.68 - lockW / 2;
      const shake = this.lockShake[node.level.id];
      const dx = shake ? Math.sin((Date.now() - shake.start) / 28) * 5 * this.scene.scale : 0;
      ctx.drawImage(this.images.lock, lockX + dx, lockY, lockW, lockW);
    } else if (state === 'cleared') {
      const stars = starCount(this.progress, node.level.id);
      for (let index = 0; index < 3; index += 1) {
        const size = node.w * 0.22;
        const cx = node.x + node.w / 2 + (index - 1) * size;
        const cy = node.y + node.h * 0.69;
        const icon = index < stars ? this.images.star : this.images.empty;
        ctx.drawImage(icon, cx - size / 2, cy - size / 2, size, size);
      }
    } else {
      this.drawText(ctx, state === 'current' ? '当前关' : state === 'trial' ? '试玩' : '可挑战', node.x + node.w / 2, node.y + node.h * 0.69, {
        size: Math.min(12, node.w * 0.18),
        bold: true,
        color: '#633722',
      });
    }
    ctx.restore();
  }

  drawChest(ctx) {
    const slot = this.sideSlots[1];
    if (!this.chestBtn) {
      this.drawSprite(ctx, this.images.milk, slot);
      return;
    }
    const state = chestState(this.chapter, this.progress);
    const size = slot.w * 0.76;
    const cx = slot.x + slot.w / 2;
    const cy = slot.y + slot.h / 2;
    const image = state.claimed ? this.images.chest_open : this.images.chest_closed;
    ctx.drawImage(image, cx - size / 2, cy - size / 2 - 7, size, size);
    this.drawText(ctx, state.claimed ? '已领取' : (state.ready ? '开宝箱' : '通关后开启'),
      cx, cy + size / 2, { size: 11, bold: true });
  }

  openChest() {
    const state = chestState(this.chapter, this.progress);
    if (!state.ready) {
      wx.showToast({ title: '先完成本章最后一关', icon: 'none' });
      return;
    }
    if (state.claimed) {
      wx.showToast({ title: '宝箱已经领过了', icon: 'none' });
      return;
    }
    const result = claimChest(this.chapter);
    if (result.ok) {
      addCoins(result.reward);
      playSfx('chest_open');
      wx.showToast({ title: `获得 ${result.reward} 金币`, icon: 'none' });
      this.app.render();
    }
  }

  drawFooter(ctx) {
    this.pageButtons.forEach(btn => {
      const enabled = this.page + btn.delta >= 0 && this.page + btn.delta < this.pageCount;
      this.drawText(ctx, btn.delta < 0 ? '‹ 上一页' : '下一页 ›', btn.x + btn.w / 2,
        btn.y + 22, { size: 14, bold: true, color: enabled ? '#8B4016' : '#AB967F' });
    });
    this.drawText(ctx, `${this.page + 1} / ${this.pageCount}`, this.layout.w / 2,
      this.footerY + 22, { size: 14, bold: true });
  }

  drawSprite(ctx, image, rect, press) {
    const scale = press ? press.value : 1;
    ctx.save();
    if (scale !== 1) {
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }
}

module.exports = LevelSelectPage;
