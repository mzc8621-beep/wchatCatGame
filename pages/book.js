const partners = require('./partners');
const { box, gradient } = require('./collection');
const { Album, mint, firstLevel } = require('./album');
const { photos } = require('../core/stories');
const CAT_ROSTER = require('../data/cats');
const { readCodex } = require('../core/progress');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { ensurePacks } = require('../core/packs');
const { playSfx, playCatSfx } = require('../core/audio');
const CAT_PROFILES = require('../data/cat-profiles');
const { readMemory } = require('../core/memory');
const {
  ACC,
  readOutfits,
  unlockedAccessories,
  toggleGlasses,
  setChest,
} = require('../core/outfits');

const { STEPS } = require('../data/cafe');
const { readCafe, friendship, cardsFor } = require('../core/cafe');

class BookPage extends Album {
  onLoad() {
    this.codex = readCodex();
    this.memory = readMemory();
    this.cafe = readCafe();
    this.bonds = this.cafe.bonds;
    this.photos = photos();
    this.outfits = readOutfits();
    this.initAlbum();
    ensurePacks(['audio']).catch(() => {});
    return this.loadArt('kit', KIT_ASSET_PATHS, ['studio', ...this.items.map(p => p.image), 'acc_glasses', 'acc_badge', 'acc_tie']);
  }

  drawOutfit(ctx, px, py, pw, id = this.selected) {
    const spec = ACC[id];
    if (!spec) return;
    const outfit = this.outfits[id];
    if (!outfit) return;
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
    if (outfit.chest === 'bow') {
      const [tx, ty] = spec.chest;
      partners.bow(ctx, px + tx*k, py + ty*k, pw*.24);
    }
    const chestImage = outfit.chest === 'tie' ? this.images.acc_tie : (outfit.chest === 'badge' ? this.images.acc_badge : null);
    if (chestImage) {
      const [tx, ty, width] = spec.chest;
      const dw = (outfit.chest === 'tie' ? width * 0.7 : width) * k;
      const dh = dw * (chestImage.height / chestImage.width);
      ctx.drawImage(chestImage, px + tx * k - dw / 2, py + ty * k, dw, dh);
    }
  }

  scene(ctx, height, person, unlocked) {
    const { left, width, nav, w } = this.layout;
    const mid = w / 2;
    const cat = CAT_ROSTER[this.selected];
    const guest = this.selected === mint.id;
    const img = this.images.studio;
    const portrait = this.images[person.image];
    ctx.save();
    box(ctx, left, nav, width, height + 20, 22, '#C0EAE2');
    ctx.clip();
    if (img) {
      const scale = Math.max(width / img.width, height / img.height);
      const sw = width / scale;
      const sh = height / scale;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * .76, sw, sh, left, nav, width, height);
    }
    const size = Math.min(height - 53, width * .73);
    const px = mid - size / 2;
    const py = nav + height - size - 21;
    const lines = guest ? ['今天想喝点什么？', '老位置给你留着呢。', '来试试薄荷鲜奶吧！'] :
      cat.catchphrases.idle.concat(cat.catchphrases.blocked);
    const line = unlocked ? this.talk || lines[0] : '等你来收集我的员工卡！';
    const bubble = Math.max(60, line.length * 14 + 25);
    box(ctx, mid - bubble / 2, nav + 6, bubble, 25, 13, '#FFFFFA');
    this.text(ctx, line, mid, nav + 18, 13, '#604332');
    box(ctx, mid - size * .31, py + size * .86, size * .62, size * .075, 12, 'rgba(103,50,15,.17)');
    if (portrait) {
      ctx.drawImage(portrait, px, py, size, size);
      if (unlocked) this.drawOutfit(ctx, px, py, size);
    }
    ctx.restore();
    if (unlocked) this.addTouchable({ name: 'portrait', x: px, y: py, w: size, h: size, onTap: () => {
      if (guest) playSfx('click');
      else playCatSfx(person.voice);
      this.talk = lines[(lines.indexOf(line) + 1) % lines.length];
    } });
  }

  wardrobe(ctx, y, caught) {
    const { left, width, small } = this.layout;
    const available = unlockedAccessories(this.selected, caught);
    const outfit = this.outfits[this.selected] || {};
    const step = (width - 16) / 3;
    const labels = ['眼镜', '工牌', '领带'];
    const hints = ['', '工牌·抓3次', '领带·首章宝箱'];
    ['glasses', 'badge', 'tie'].forEach((kind, i) => {
      const x = left + 11 + i * step;
      const open = available[kind];
      const on = i ? outfit.chest === kind : outfit.glasses;
      const label = open ? (on ? '摘' : '戴') + labels[i] : hints[i];
      box(ctx, x, y + 3, step - 6, 38, 13, !open ? '#EDECEA' : on ? '#FFC964' : '#C8F3E6');
      this.text(ctx, label, x + (step - 6) / 2, y + 21, small || !open ? 12 : 14, !open ? '#696364' : on ? '#663510' : '#105C50');
      if (open) this.addTouchable({ name: kind, x, y, w: step - 6, h: 44, onTap: () => {
        playSfx('dress_up');
        if (i) setChest(this.selected, kind);
        else toggleGlasses(this.selected);
        this.outfits = readOutfits();
      } });
    });
  }

  profile(ctx, y, height, person, unlocked) {
    const { w, left, width, small } = this.layout;
    const type = person.id, guest = person === mint;
    const profile = CAT_PROFILES[type];
    const x = left + 15;
    const right = left + width - 14;
    const heading = small ? 60 : 74;
    box(ctx, left, y, width, height, 22, '#FFFDF7');
    this.text(ctx, person.name, x, y + heading * .35, small ? 20 : 24, '#153E44', 'left');
    this.text(ctx, guest ? '特邀卡' : '#' + profile.code, x + person.name.length * (small ? 20 : 24) + 9,
      y + heading * .36, 13, '#53746F', 'left');
    this.text(ctx, guest ? '茶水间店长' : profile.job, x, y + heading * .75, 14, '#466863', 'left');
    const points = this.bonds[type] || 0;
    const friend = friendship(points);
    const chip = y + heading / 2 - 21;
    box(ctx, right - 103, chip, 103, 42, 15, unlocked ? '#D0F2E6' : '#F5E8D3');
    if (unlocked) {
      this.text(ctx, 'Lv.' + friend.level + ' ' + friend.title, right - 51, chip + 13, 13, '#105A4C');
      this.text(ctx, '亲密度 ' + points + (friend.next ? ' / ' + friend.next : ' · 满级'), right - 51, chip + 30, 12, '#165B51');
      this.addTouchable({ name: 'bond', x: right - 103, y: chip - 1, w: 103, h: 44, onTap: () => this.visit('cafe') });
    } else this.text(ctx, '档案未解锁', right - 51, chip + 21, 14, '#74441D');

    if (!unlocked) {
      const row = (height - heading) / 5;
      box(ctx, x - 4, y + heading, width - 22, row, 10, '#DBF6E9');
      this.text(ctx, '技能  ' + person.skill, w / 2, y + heading + row / 2, 14, '#155B50');
      this.text(ctx, '收集方式', w / 2, y + heading + row * 1.8, 17, '#583721');
      this.text(ctx, '通关故事《' + person.title + '》任一结局', w / 2, y + heading + row * 2.85, 15, '#543A2F');
      const first = firstLevel[type];
      this.text(ctx, first ? '也可通关主线第 ' + first + ' 关收集' : '通关后还能把纪念照摆上书桌',
        w / 2, y + heading + row * 3.9, 14, '#245F59');
      return;
    }
    if (guest) {
      const row = (height - heading) / 5;
      this.text(ctx, '招牌饮品   ' + mint.drink, x, y + heading + row * .5, 15, '#1D6857', 'left');
      this.text(ctx, '薄荷的来信   ' + cardsFor(this.cafe, type) + ' / 3', x, y + heading + row * 1.45, 16, '#543A2F', 'left');
      mint.cards.forEach(([title], i) => {
        const cy = y + heading + row * (2.4 + i);
        this.text(ctx, title, x, cy, 14, '#304F4B', 'left');
        const threshold = STEPS[i];
        this.text(ctx, points >= threshold ? '已收到' : '亲密度 ' + threshold + ' 解锁', right, cy, 13, '#27665F', 'right');
      });
      return;
    }
    const caught = this.memory.catchCount[type] || 0;
    const escaped = this.memory.escapeCount[type] || 0;
    const rows = [
      ['技能', person.skill], ['性格', profile.traits || CAT_ROSTER[type].personalityTags.join(' · ')],
      ['梦想', profile.dream], ['秘密', profile.hidden], ['战绩', '抓住 ' + caught + ' 次     逃走 ' + escaped + ' 次'],
    ];
    const row = (height - heading - 54) / rows.length;
    box(ctx, x - 4, y + heading, width - 22, row, 9, '#D7F5E8');
    rows.forEach(([key, value], i) => {
      const cy = y + heading + row * (i + .5);
      this.text(ctx, key, x + 4, cy, 13, '#14675A', 'left');
      this.text(ctx, value, x + 46, cy, small || width < 330 ? 13 : 14, '#25464C', 'left', !i);
    });
    this.wardrobe(ctx, y + height - 50, caught);
  }

  render(ctx) {
    if (this.pairs) return partners.render(this, ctx);
    if (!this.selected) return this.album(ctx);
    const { w, left, width, nav, space, small } = this.layout;
    const index = this.items.findIndex(p => p.id === this.selected);
    const person = this.items[index];
    const guest = person === mint;
    const unlocked = guest || !!this.codex[person.id];
    this.header(ctx, '猫咪档案', () => this.leaveDetail(), '#103E49', '#17746B');
    const height = Math.min(small ? 260 : 333, space * .51);
    const photo = space - 58 - height;
    this.scene(ctx, photo + 20, person, unlocked);
    const cy = nav + photo / 2 + 9;
    for (const dir of [-1, 1]) {
      const cx = w / 2 + dir * (width / 2 - 26);
      box(ctx, cx - 18, cy - 18, 36, 36, 18, 'rgba(48,37,26,.69)');
      this.text(ctx, dir < 0 ? '‹' : '›', cx, cy - 2, 26, '#FFFDF4');
      this.addTouchable({ name: dir < 0 ? 'prev' : 'next', x: cx - 22, y: cy - 22, w: 44, h: 44,
        onTap: () => this.openDetail(this.items[(index + dir + this.items.length) % this.items.length].id, true) });
    }
    this.profile(ctx, nav + photo, height, person, unlocked);
    const buttons = [];
    if (!guest) {
      const done = [0, 1].filter(i => this.photos[person.id + '/' + i]).length;
      if (unlocked) buttons.push(['partners','搭档']);
      buttons.push(['story', unlocked ? '故事 ' + done + '/2' : '去故事关解锁 ›']);
    }
    if (unlocked && !guest) buttons.push(['wishes','心愿']);
    if (unlocked) buttons.push(['cafe', guest?'去茶水间 ›':'茶水间']);
    else if (firstLevel[person.id]) buttons.unshift(['levels', '主线选关 ›']);
    const bw = (width - 10 * (buttons.length - 1)) / buttons.length;
    const y = nav + space - 46;
    buttons.forEach(([route, label], i) => {
      const x = left + i * (bw + 10), primary = i === buttons.length - 1;
      box(ctx, x, y + 3, bw, 43, 19, primary ? '#AA5619' : '#0E5342');
      box(ctx, x, y, bw, 43, 19, primary ? gradient(ctx, y, 43, '#FFE18C', '#FFB54D') : '#D4FAE6');
      this.text(ctx, label, x + bw / 2, y + 21, buttons.length===4 && width<340 ? 13 : small ? 14 : 16, primary ? '#65320B' : '#134F45');
      this.addTouchable({ name: route, x, y, w: bw, h: 46, onTap: () => route === 'partners' ? partners.open(this) : this.visit(route) });
    });
  }
}

module.exports = BookPage;
