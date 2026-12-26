const BasePage = require('./base');
const CAT_ROSTER = require('../data/cats');
const { loadImages } = require('../core/assets');
const { readCodex } = require('../core/progress');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { ensurePacks } = require('../core/packs');
const { playSfx, playCatSfx } = require('../core/audio');
const CAT_PROFILES = require('../data/cat-profiles');
const { readMemory } = require('../core/memory');
const { EXTRA_ASSET_PATHS } = require('../data/extra-assets');
const {
  ACC,
  outfitOf,
  unlockedAccessories,
  toggleGlasses,
  setChest,
} = require('../core/outfits');

const ORDER = ['orange', 'black', 'milk', 'snow', 'tiger'];
const PORTRAIT = {
  orange: 'portrait_orange',
  black: 'portrait_flash',
  milk: 'portrait_milk',
  snow: 'portrait_rice',
  tiger: 'portrait_tiger',
};
const SKILL = {
  orange: '带薪睡觉，闻到小鱼干会改道',
  black: '极限冲刺，隔回合连走两格',
  milk: '战术欺骗，等距出口先做假动作',
  snow: '跟紧哥哥，会追随附近同伴',
  tiger: '暴力拆箱，每局可撞碎一次纸箱',
};
const UNLOCK = {
  orange: '抓住橘大福后解锁',
  black: '抓住黑闪后解锁',
  milk: '抓住奶盖后解锁',
  snow: '抓住糯米后解锁',
  tiger: '抓住虎哥后解锁',
};

class BookPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.ready = false;
    this.images = {};
    this.selected = query.cat || 'orange';
    this.memory = readMemory();
    this.scroll = 0;
    this.lastY = 0;
    this.talk = '';
    this.portraitRect = null;
    this.accBtns = [];
  }

  onLoad() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.codex = readCodex();
    ensurePacks(['kit', 'extra', 'audio']).then(() => loadImages({
      album: KIT_ASSET_PATHS.album,
      detail: EXTRA_ASSET_PATHS.detail,
      portrait_orange: KIT_ASSET_PATHS.portrait_orange,
      portrait_flash: KIT_ASSET_PATHS.portrait_flash,
      portrait_milk: KIT_ASSET_PATHS.portrait_milk,
      portrait_rice: KIT_ASSET_PATHS.portrait_rice,
      portrait_tiger: KIT_ASSET_PATHS.portrait_tiger,
      acc_glasses: KIT_ASSET_PATHS.acc_glasses,
      acc_badge: KIT_ASSET_PATHS.acc_badge,
      acc_tie: KIT_ASSET_PATHS.acc_tie,
    })).then((images) => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.loadError = '图鉴素材加载失败';
      this.app.render();
    });
  }

  onUnload() {
    this.alive = false;
  }

  onResize() {
    this.layout = {
      w: this.app.systemInfo.windowWidth,
      h: this.app.systemInfo.windowHeight,
    };
  }

  detailRect() {
    const { w, h } = this.layout;
    const image = this.images.detail;
    const ratio = image ? image.height / image.width : 604 / 568;
    const maxW = Math.min(w * 0.86, 360);
    const maxH = h - 168;
    let dw = maxW;
    let dh = dw * ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh / ratio;
    }
    return {
      x: (w - dw) / 2,
      y: Math.max(58, (h - dh - 72) / 2 + 12),
      w: dw,
      h: dh,
    };
  }

  cards() {
    const album = this.detailRect();
    const size = Math.min(52, (this.layout.w - 48) / 5 - 6);
    const total = size * 5 + 8 * 4;
    const startX = (this.layout.w - total) / 2;
    const y = Math.min(this.layout.h - size - 16, album.y + album.h + 48);
    return ORDER.map((type, index) => ({
      type,
      x: startX + index * (size + 8),
      y,
      w: size,
      h: size,
    }));
  }

  introLines() {
    const unlocked = !!this.codex[this.selected];
    const roster = CAT_ROSTER[this.selected] || CAT_ROSTER.orange;
    const profile = CAT_PROFILES[this.selected] || CAT_PROFILES.orange;
    if (!unlocked) return [UNLOCK[this.selected], '抓住这只猫后显示档案'];
    const phrases = roster.catchphrases && roster.catchphrases.idle
      ? roster.catchphrases.idle[0]
      : profile.dream;
    const caught = (this.memory.catchCount && this.memory.catchCount[this.selected]) || 0;
    const escaped = (this.memory.escapeCount && this.memory.escapeCount[this.selected]) || 0;
    return [
      `性格 ${(roster.personalityTags || []).join(' / ')}`,
      `梦想 ${profile.dream}`,
      `口头禅 ${phrases}`,
      `抓住 ${caught} 次 · 逃走 ${escaped} 次`,
      profile.hidden,
    ];
  }

  onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (touch) this.lastY = touch.clientY;
  }

  onTouchMove(event) {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch || !this.lastY) return;
    const dy = this.lastY - touch.clientY;
    this.lastY = touch.clientY;
    this.scroll = Math.max(0, Math.min(this.maxScroll(), this.scroll + dy));
    this.app.render();
  }

  maxScroll() {
    return Math.max(0, this.introLines().length * 20 - 70);
  }

  onTouchEnd(event) {
    this.lastY = 0;
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const x = touch.clientX;
    const y = touch.clientY;
    if (this.backBtn && this.inRect(x, y, this.backBtn)) {
      playSfx('click');
      this.app.navigateTo('home', { replace: true });
      return;
    }
    if (this.cafeBtn && this.inRect(x, y, this.cafeBtn)) {
      this.app.navigateTo('cafe', { query: { cat: this.selected }, replace: true });
      return;
    }
    if (this.achieveBtn && this.inRect(x, y, this.achieveBtn)) {
      playSfx('click');
      this.app.navigateTo('achievements', { replace: true });
      return;
    }
    (this.accBtns || []).forEach((btn) => {
      if (this.inRect(x, y, btn)) {
        playSfx('dress_up');
        if (btn.kind === 'glasses') toggleGlasses(this.selected);
        else setChest(this.selected, btn.kind);
        this.app.render();
      }
    });
    if (this.portraitRect && this.inRect(x, y, this.portraitRect) && this.codex[this.selected]) {
      playCatSfx(this.selected);
      const roster = CAT_ROSTER[this.selected] || CAT_ROSTER.orange;
      const lines = []
        .concat((roster.catchphrases && roster.catchphrases.idle) || [])
        .concat((roster.catchphrases && roster.catchphrases.blocked) || []);
      this.talk = lines[Math.floor(Math.random() * lines.length)] || roster.name;
      this.app.render();
      return;
    }
    this.cards().forEach((card) => {
      if (this.inRect(x, y, card)) {
        playSfx('click');
        this.selected = card.type;
        this.scroll = 0;
        this.talk = '';
        this.memory = readMemory();
        this.app.render();
      }
    });
  }

  inRect(x, y, rect) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  drawOutfit(ctx, px, py, pw, ph) {
    const spec = ACC[this.selected];
    if (!spec) return;
    const outfit = outfitOf(this.selected);
    const k = pw / 528;
    if (outfit.glasses && this.images.acc_glasses) {
      const [cx, cy, width, angle] = spec.glasses;
      const image = this.images.acc_glasses;
      const dw = width * k;
      const dh = dw * (image.height / image.width);
      ctx.save();
      ctx.translate(px + cx * k, py + cy * k);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(image, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }
    const chestImage = outfit.chest === 'tie' ? this.images.acc_tie : (outfit.chest === 'badge' ? this.images.acc_badge : null);
    if (chestImage) {
      const [tx, ty, width] = spec.chest;
      const dw = (outfit.chest === 'tie' ? width * 0.7 : width) * k;
      const dh = dw * (chestImage.height / chestImage.width);
      ctx.drawImage(chestImage, px + tx * k - dw / 2, py + ty * k, dw, dh);
    }
  }

  drawAccButtons(ctx) {
    this.accBtns = [];
    if (!this.codex[this.selected]) return;
    const caught = (this.memory.catchCount && this.memory.catchCount[this.selected]) || 0;
    const unlocked = unlockedAccessories(this.selected, caught);
    const outfit = outfitOf(this.selected);
    const kinds = [
      { kind: 'glasses', label: unlocked.glasses ? (outfit.glasses ? '摘眼镜' : '戴眼镜') : '眼镜未解锁' },
      { kind: 'badge', label: unlocked.badge ? (outfit.chest === 'badge' ? '摘工牌' : '戴工牌') : '抓满3次解锁工牌' },
      { kind: 'tie', label: unlocked.tie ? (outfit.chest === 'tie' ? '摘领带' : '戴领带') : '开章节宝箱解锁领带' },
    ];
    const y = (this.cards()[0] ? this.cards()[0].y : this.layout.h - 90) - 36;
    kinds.forEach((item, index) => {
      const btn = { x: 16 + index * ((this.layout.w - 40) / 3 + 4), y, w: (this.layout.w - 40) / 3, h: 28, kind: item.kind };
      const open = unlocked[item.kind];
      ctx.fillStyle = open ? '#FFE2C4' : '#F0E4D6';
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
      ctx.fill();
      this.drawText(ctx, item.label, btn.x + btn.w / 2, btn.y + 14, { size: 10, color: open ? '#633722' : '#B7A79F' });
      if (open) this.accBtns.push(btn);
    });
  }

  render(ctx) {
    const { w, h } = this.layout;
    this.drawBackground(ctx, w, h);
    this.backBtn = { x: 16, y: 18, w: 72, h: 36 };
    this.achieveBtn = { x: w - 88, y: 18, w: 72, h: 36 };
    this.drawButton(ctx, { ...this.backBtn, text: '返回', variant: 'secondary', fontSize: 14 });
    this.drawButton(ctx, { ...this.achieveBtn, text: '成就', variant: 'secondary', fontSize: 14 });
    this.drawText(ctx, '猫咪员工图鉴', w / 2, 38, { size: 22, bold: true });

    if (this.loadError) {
      this.drawText(ctx, this.loadError, w / 2, h / 2, { size: 16, bold: true });
      return;
    }
    if (!this.ready) {
      this.drawText(ctx, '正在翻档案...', w / 2, h / 2, { size: 16, bold: true });
      return;
    }

    const card = this.detailRect();
    if (this.images.detail) {
      ctx.drawImage(this.images.detail, card.x, card.y, card.w, card.h);
    } else if (this.images.album) {
      ctx.drawImage(this.images.album, card.x, card.y, card.w, card.h);
    }

    const roster = CAT_ROSTER[this.selected] || CAT_ROSTER.orange;
    const unlocked = !!this.codex[this.selected];
    const portrait = this.images[PORTRAIT[this.selected]];
    const area = {
      x: card.x + card.w * 0.12,
      y: card.y + card.h * 0.38,
      w: card.w * 0.76,
      h: card.h * 0.30,
    };

    this.portraitRect = null;
    if (unlocked && portrait) {
      const maxH = area.h * 0.92;
      const maxW = area.w * 0.42;
      const scale = Math.min(maxW / portrait.width, maxH / portrait.height);
      const pw = portrait.width * scale;
      const ph = portrait.height * scale;
      const px = area.x;
      const py = area.y + (area.h - ph) / 2;
      ctx.drawImage(portrait, px, py, pw, ph);
      this.portraitRect = { x: px, y: py, w: pw, h: ph };
      this.drawOutfit(ctx, px, py, pw, ph);
      if (this.talk) {
        this.drawText(ctx, this.talk, px + pw / 2, py - 8, { size: 11, color: '#C45A2A' });
      }
    } else {
      this.drawText(ctx, '？', area.x + area.w * 0.18, area.y + area.h / 2, {
        size: 36,
        bold: true,
        color: '#B7A79F',
      });
    }

    const profile = CAT_PROFILES[this.selected] || CAT_PROFILES.orange;
    const textX = area.x + area.w * 0.48;
    this.drawText(ctx, unlocked ? roster.name : '未解锁', textX, area.y + 16, {
      size: 16,
      bold: true,
      align: 'left',
    });
    this.drawText(ctx, unlocked ? profile.job : UNLOCK[this.selected], textX, area.y + 38, {
      size: 11,
      align: 'left',
      color: '#8B6A5E',
    });
    this.drawText(ctx, unlocked ? (roster.title || profile.years) : '', textX, area.y + 56, {
      size: 11,
      align: 'left',
      color: '#8B6A5E',
    });
    this.cafeBtn = unlocked ? { x: textX, y: area.y + 64, w: 110, h: 25 } : null;
    if (unlocked) {
      const bond = require('../core/cafe').readCafe().bonds[this.selected] || 0;
      this.drawText(ctx, `亲密度 ${bond} · 茶水间 ›`, textX, area.y + 76,
        { size: 11, align: 'left', bold: true, color: '#166853' });
    }

    const skillY = card.y + card.h * 0.70;
    this.drawText(ctx, unlocked ? `技能 ${SKILL[this.selected]}` : '技能未解锁', card.x + card.w * 0.14, skillY, {
      size: 12,
      align: 'left',
      color: '#603D32',
    });

    const introTop = skillY + 18;
    ctx.save();
    ctx.beginPath();
    ctx.rect(card.x + card.w * 0.12, introTop, card.w * 0.70, 72);
    ctx.clip();
    this.introLines().forEach((line, index) => {
      this.drawText(ctx, line, card.x + card.w * 0.14, introTop + 12 + index * 18 - this.scroll, {
        size: 11,
        align: 'left',
        color: '#8B6A5E',
      });
    });
    ctx.restore();

    this.drawAccButtons(ctx);

    this.cards().forEach((item) => {
      const on = this.selected === item.type;
      ctx.save();
      ctx.globalAlpha = this.codex[item.type] ? 1 : 0.45;
      const image = this.images[PORTRAIT[item.type]];
      if (image) ctx.drawImage(image, item.x, item.y, item.w, item.h);
      if (on) {
        ctx.strokeStyle = '#FF9147';
        ctx.lineWidth = 2;
        ctx.strokeRect(item.x - 2, item.y - 2, item.w + 4, item.h + 4);
      }
      ctx.restore();
    });
  }
}

module.exports = BookPage;
