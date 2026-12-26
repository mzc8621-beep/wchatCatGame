const BasePage = require('./base');
const LEVELS = require('../data/levels');
const { readSettings } = require('../core/settings');
const { loadImages } = require('../core/assets');
const {
  readProgress,
  isCleared,
  starCount,
  clearedCount,
  bestStarSum,
  currentLevelId,
  markSelected,
  firstIncompleteStarLevel,
  MAX_STARS,
} = require('../core/progress');
const { LEVEL_DESIGN, LEVEL_ASSET_PATHS, LEVEL_LAYOUT } = require('../data/level-assets');
const { EXTRA_ASSET_PATHS, drawTallCover } = require('../data/extra-assets');
const { chestState, claimChest } = require('../core/chests');
const { addCoins } = require('../core/wallet');
const { playSfx } = require('../core/audio');

const PAGE_SIZE = 10;

function captionOf(level) {
  if (!level || !level.name) return '';
  const parts = level.name.split('：');
  return parts[1] || level.name;
}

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
    const current = currentLevelId(this.progress);
    this.chapter = current > 50 ? 2 : 1;
    this.pageCount = Math.max(1, Math.ceil(this.chapterLevels().length / PAGE_SIZE));
    const localIndex = this.chapter === 2 ? Math.max(0, current - 51) : Math.max(0, current - 1);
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
    return LEVELS.filter((level) => (this.chapter === 2 ? level.id > 50 : level.id <= 50));
  }

  pageLevels() {
    const start = this.page * PAGE_SIZE;
    return this.chapterLevels().slice(start, start + PAGE_SIZE);
  }

  chapterUnlocked(chapter) {
    if (chapter === 1) return true;
    return isCleared(this.progress, 50) || (this.progress.unlocked || 1) > 50;
  }

  switchChapter(chapter) {
    if (!this.chapterUnlocked(chapter)) {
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

    this.nodes = this.pageLevels().map((level, index) => this.makeNode(level, index));
    if (this.chapter === 2) {
      this.backRect = { x: 16, y: 18, w: 72, h: 36 };
      return;
    }
    this.backRect = this.mapRect(LEVEL_LAYOUT.back.x, LEVEL_LAYOUT.back.y, LEVEL_LAYOUT.back.w, LEVEL_LAYOUT.back.w * (this.images.back ? this.images.back.height / this.images.back.width : 1));
    if (this.backRect.w < 44) {
      const pad = (44 - this.backRect.w) / 2;
      this.backRect = {
        x: this.backRect.x - pad,
        y: this.backRect.y - pad,
        w: 44,
        h: 44,
      };
    }
  }

  mapPoint(x, y) {
    const { scale, tall, extra } = this.scene;
    let sy;
    if (!tall) {
      sy = this.scene.y + y * scale;
    } else if (y <= LEVEL_DESIGN.sliceTop) {
      sy = y * scale;
    } else if (y >= LEVEL_DESIGN.sliceBottom) {
      sy = LEVEL_DESIGN.sliceTop * scale + extra + (y - LEVEL_DESIGN.sliceBottom) * scale + (LEVEL_DESIGN.sliceBottom - LEVEL_DESIGN.sliceTop) * scale;
    } else {
      const t = (y - LEVEL_DESIGN.sliceTop) / (LEVEL_DESIGN.sliceBottom - LEVEL_DESIGN.sliceTop);
      sy = LEVEL_DESIGN.sliceTop * scale + t * ((LEVEL_DESIGN.sliceBottom - LEVEL_DESIGN.sliceTop) * scale + extra);
    }
    return {
      x: this.scene.x + x * scale,
      y: sy,
    };
  }

  mapRect(x, y, w, h) {
    const p = this.mapPoint(x, y);
    return {
      x: p.x,
      y: p.y,
      w: w * this.scene.scale,
      h: h * this.scene.scale,
    };
  }

  makeNode(level, index) {
    if (this.chapter === 2) {
      const { w, h } = this.layout;
      const isTenthSlot = index === 9;
      const col = isTenthSlot ? 1 : index % 3;
      const row = isTenthSlot ? 3 : Math.floor(index / 3);
      const xs = [0.24, 0.50, 0.76];
      const ys = [0.34, 0.48, 0.62, 0.76];
      const size = Math.min(w * 0.20, h * 0.12);
      const cx = w * xs[col];
      const cy = h * ys[row];
      return {
        level,
        index,
        cx,
        top: cy - size / 2,
        x: cx - size / 2,
        y: cy - size * 0.48,
        w: size,
        h: size * 1.05,
      };
    }
    const isTenthSlot = index === 9;
    const cx = isTenthSlot ? 470 : LEVEL_LAYOUT.cols[index % 3];
    const top = isTenthSlot ? LEVEL_LAYOUT.lastY : LEVEL_LAYOUT.rowTops[Math.floor(index / 3)];
    const rect = this.mapRect(cx - LEVEL_LAYOUT.tileW / 2, top, LEVEL_LAYOUT.tileW, LEVEL_LAYOUT.tileH);
    return {
      level,
      index,
      cx,
      top,
      ...rect,
    };
  }

  nodeState(level) {
    const unlocked = level.id <= (this.progress.unlocked || 1);
    if (!unlocked) return 'locked';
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
    if (!touch || this.busy || !this.ready) return;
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
      if (dx <= -48 && this.page < this.pageCount - 1) this.page += 1;
      if (dx >= 48 && this.page > 0) this.page -= 1;
      this.layoutScene();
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

  hitTest(x, y) {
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
      return { name: 'starHunt', ...this.starHuntBtn, onTap: () => this.openStarHunt() };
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
    const levelId = firstIncompleteStarLevel(this.progress);
    if (!levelId) {
      this.starHuntBtn = null;
      return;
    }
    const y = this.chapter === 2 ? 132 : Math.max(84, (this.chapterTabs && this.chapterTabs[0] ? this.chapterTabs[0].y + 34 : 88));
    this.starHuntBtn = { x: this.layout.w / 2 - 54, y, w: 108, h: 26 };
    this.drawButton(ctx, {
      ...this.starHuntBtn,
      text: '去补三星',
      variant: 'secondary',
      fontSize: 12,
    });
  }

  openStarHunt() {
    const levelId = firstIncompleteStarLevel(this.progress);
    if (!levelId) return;
    const level = LEVELS.find((item) => item.id === levelId);
    if (level) this.openLevel(level);
  }

  drawChapters(ctx) {
    const { w } = this.layout;
    const tabW = 92;
    const y = this.chapter === 2 ? 54 : Math.max(52, (this.backRect ? this.backRect.y + this.backRect.h + 8 : 56));
    this.chapterTabs = [
      { chapter: 1, x: w / 2 - tabW - 6, y, w: tabW, h: 28 },
      { chapter: 2, x: w / 2 + 6, y, w: tabW, h: 28 },
    ];
    this.chapterTabs.forEach((tab) => {
      const on = this.chapter === tab.chapter;
      this.drawButton(ctx, {
        ...tab,
        text: tab.chapter === 1 ? '办公室' : '大厂',
        variant: on ? 'primary' : 'secondary',
        fontSize: 13,
        disabled: !this.chapterUnlocked(tab.chapter),
      });
    });
  }

  drawDesk(ctx) {
    if (this.chapter === 2) {
      drawTallCover(ctx, this.images.ch2_select, this.layout.w, this.layout.h, '#B9DDF2');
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
    if (this.chapter === 2) {
      this.drawButton(ctx, { ...this.backRect, text: '返回', variant: 'secondary', fontSize: 14 });
      this.drawText(ctx, '第二章：互联网大厂', this.layout.w / 2, 96, {
        size: 20,
        bold: true,
        color: '#2F5F86',
      });
      const chapterList = this.chapterLevels();
      const cleared = `${chapterList.filter((level) => isCleared(this.progress, level.id)).length} / ${chapterList.length}`;
      const best = `${chapterList.reduce((sum, level) => sum + starCount(this.progress, level.id), 0)} / ${chapterList.length * MAX_STARS}`;
      this.drawText(ctx, `已通关  ${cleared}    星星  ${best}`, this.layout.w / 2, 120, {
        size: 13,
        color: '#2F5F86',
      });
      return;
    }
    const back = this.mapRect(LEVEL_LAYOUT.back.x, LEVEL_LAYOUT.back.y, LEVEL_LAYOUT.back.w, LEVEL_LAYOUT.back.w);
    this.drawSprite(ctx, this.images.back, back, this.pressScale.back);
    const titleH = LEVEL_LAYOUT.title.w * (this.images.title.height / this.images.title.width);
    const title = this.mapRect(LEVEL_LAYOUT.title.x, LEVEL_LAYOUT.title.y, LEVEL_LAYOUT.title.w, titleH);
    ctx.drawImage(this.images.title, title.x, title.y, title.w, title.h);

    const chapterList = this.chapterLevels();
    const cleared = `${chapterList.filter((level) => isCleared(this.progress, level.id)).length} / ${chapterList.length}`;
    const best = `${chapterList.reduce((sum, level) => sum + starCount(this.progress, level.id), 0)} / ${chapterList.length * MAX_STARS}`;
    const left = this.mapPoint(LEVEL_LAYOUT.clearedX, LEVEL_LAYOUT.progressY);
    const star = this.mapRect(LEVEL_LAYOUT.starX - LEVEL_LAYOUT.starW / 2, LEVEL_LAYOUT.progressY - LEVEL_LAYOUT.starW / 2, LEVEL_LAYOUT.starW, LEVEL_LAYOUT.starW);
    const right = this.mapPoint(LEVEL_LAYOUT.bestX, LEVEL_LAYOUT.progressY);
    this.drawText(ctx, `已通关  ${cleared}`, left.x, left.y, {
      size: Math.max(14, Math.floor(36 * this.scene.scale)),
      bold: true,
      color: '#633722',
    });
    ctx.drawImage(this.images.star, star.x, star.y, star.w, star.h);
    this.drawText(ctx, best, right.x, right.y, {
      size: Math.max(14, Math.floor(36 * this.scene.scale)),
      bold: true,
      color: '#633722',
    });
  }

  drawNode(ctx, node) {
    const state = this.nodeState(node.level);
    const image = this.images[state] || this.images.available;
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

    const numberY = this.chapter === 2
      ? node.y + node.h * 0.42
      : node.y + LEVEL_LAYOUT.numberOffset * this.scene.scale;
    const shown = node.level.chapter === 2 ? node.level.id - 50 : node.level.id;
    this.drawText(ctx, String(shown), node.x + node.w / 2, numberY, {
      size: this.chapter === 2 ? Math.max(18, Math.floor(node.w * 0.34)) : Math.max(22, Math.floor(72 * this.scene.scale)),
      bold: true,
      color: state === 'locked' ? '#645975' : '#633722',
    });

    if (state === 'locked') {
      const lockW = this.chapter === 2 ? node.w * 0.28 : LEVEL_LAYOUT.lockW * this.scene.scale;
      const lockX = node.x + node.w / 2 - lockW / 2;
      const lockY = this.chapter === 2
        ? node.y + node.h * 0.68 - lockW / 2
        : node.y + LEVEL_LAYOUT.lockOffset * this.scene.scale - lockW / 2;
      const shake = this.lockShake[node.level.id];
      const dx = shake ? Math.sin((Date.now() - shake.start) / 28) * 5 * this.scene.scale : 0;
      ctx.drawImage(this.images.lock, lockX + dx, lockY, lockW, lockW);
    } else if (state === 'cleared') {
      const stars = starCount(this.progress, node.level.id);
      LEVEL_LAYOUT.starOffsets.forEach((offset, index) => {
        const size = this.chapter === 2 ? node.w * 0.18 : LEVEL_LAYOUT.starSize * this.scene.scale;
        const cx = node.x + node.w / 2 + (this.chapter === 2 ? (index - 1) * size * 1.15 : offset * this.scene.scale);
        const cy = this.chapter === 2 ? node.y + node.h * 0.72 : node.y + LEVEL_LAYOUT.starY * this.scene.scale;
        const icon = index < stars ? this.images.star : this.images.empty;
        ctx.drawImage(icon, cx - size / 2, cy - size / 2, size, size);
      });
    } else {
      this.drawText(ctx, state === 'current' ? '当前关' : '可挑战', node.x + node.w / 2, this.chapter === 2 ? node.y + node.h * 0.74 : node.y + LEVEL_LAYOUT.statusOffset * this.scene.scale, {
        size: this.chapter === 2 ? 11 : Math.max(12, Math.floor(30 * this.scene.scale)),
        bold: true,
        color: '#633722',
      });
    }
    ctx.restore();
  }

  drawChest(ctx) {
    this.chestBtn = null;
    const pageLevels = this.pageLevels();
    const chapterLast = pageLevels[pageLevels.length - 1];
    const chapterList = this.chapterLevels();
    if (!chapterLast || !chapterList.length || chapterLast.id !== chapterList[chapterList.length - 1].id) return;
    const state = chestState(this.chapter, this.progress);
    const size = 72;
    const x = this.layout.w - size - 18;
    const y = this.layout.h * 0.78;
    const image = state.claimed ? this.images.chest_open : this.images.chest_closed;
    if (image) ctx.drawImage(image, x, y, size, size);
    this.drawText(ctx, state.claimed ? '已领取' : (state.ready ? '开宝箱' : '通关后开启'), x + size / 2, y + size + 12, {
      size: 11,
      bold: true,
      color: this.chapter === 2 ? '#2F5F86' : '#633722',
    });
    this.chestBtn = { x, y, w: size, h: size + 16 };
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
    const pageLevels = this.pageLevels();
    const chapterLast = pageLevels[pageLevels.length - 1];
    const chapterList = this.chapterLevels();
    const showChapterEnd = chapterLast && chapterList.length && chapterLast.id === chapterList[chapterList.length - 1].id;
    if (!showChapterEnd) {
      if (this.pageCount > 1) {
        const tip = this.chapter === 2
          ? { x: this.layout.w / 2, y: this.layout.h * 0.90 }
          : this.mapPoint(470, 1473);
        this.drawText(ctx, `${this.page + 1} / ${this.pageCount}`, tip.x, tip.y, {
          size: Math.max(12, Math.floor(28 * this.scene.scale)),
          bold: true,
          color: this.chapter === 2 ? '#2F5F86' : '#633722',
        });
      }
      return;
    }
    if (this.chapter === 2) {
      this.drawText(ctx, captionOf(chapterLast), this.layout.w / 2, this.layout.h * 0.90, {
        size: 14,
        bold: true,
        color: '#2F5F86',
      });
      return;
    }

    const orangeH = LEVEL_LAYOUT.orange.w * (this.images.orange.height / this.images.orange.width);
    const milkH = LEVEL_LAYOUT.milk.w * (this.images.milk.height / this.images.milk.width);
    const orange = this.mapRect(LEVEL_LAYOUT.orange.x, LEVEL_LAYOUT.orange.y, LEVEL_LAYOUT.orange.w, orangeH);
    const milk = this.mapRect(LEVEL_LAYOUT.milk.x, LEVEL_LAYOUT.milk.y, LEVEL_LAYOUT.milk.w, milkH);
    ctx.drawImage(this.images.orange, orange.x, orange.y, orange.w, orange.h);
    ctx.drawImage(this.images.milk, milk.x, milk.y, milk.w, milk.h);
    const caption = this.mapPoint(470, LEVEL_LAYOUT.captionY);
    this.drawText(ctx, captionOf(chapterLast), caption.x, caption.y, {
      size: Math.max(13, Math.floor(30 * this.scene.scale)),
      bold: true,
      color: '#633722',
    });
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
