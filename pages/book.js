const { CollectionPage, box, gradient } = require('./collection');
const LEVELS = require('../data/levels');
const CAT_ROSTER = require('../data/cats');
const { readCodex } = require('../core/progress');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { ensurePacks } = require('../core/packs');
const { playSfx, playCatSfx } = require('../core/audio');
const CAT_PROFILES = require('../data/cat-profiles');
const { readMemory } = require('../core/memory');
const {
  ACC,
  outfitOf,
  unlockedAccessories,
  toggleGlasses,
  setChest,
} = require('../core/outfits');

const staff = require('../data/staff');
const ORDER = staff.map(p=>p.id);
const PORTRAIT = {}, SKILL = {};
staff.forEach(p=>{ PORTRAIT[p.id]=p.image; SKILL[p.id]=p.skill; });
const { readCafe } = require('../core/cafe');

class BookPage extends CollectionPage {
  onLoad() {
    this.codex = readCodex();
    this.memory = readMemory();
    this.bonds = readCafe().bonds;
    this.selected = ORDER.includes(this.query.cat) ? this.query.cat : ORDER.find(type => this.codex[type]) || 'orange';
    ensurePacks(['audio']).catch(() => {});
    return this.loadArt('kit', KIT_ASSET_PATHS, ['studio', ...Object.values(PORTRAIT), 'acc_glasses', 'acc_badge', 'acc_tie']);
  }

  drawOutfit(ctx, px, py, pw) {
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

  scene(ctx, height, unlocked) {
    const { left, width, nav, w } = this.layout;
    const mid = w / 2;
    const cat = CAT_ROSTER[this.selected];
    const img = this.images.studio;
    const portrait = this.images[PORTRAIT[this.selected]];
    ctx.save();
    box(ctx, left, nav, width, height + 20, 22, '#C0EAE2');
    ctx.clip();
    if (img) {
      const scale = Math.max(width / img.width, height / img.height);
      const sw = width / scale;
      const sh = height / scale;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * .76, sw, sh, left, nav, width, height);
    }
    const size = Math.min(height - 40, width * .7);
    const px = mid - size / 2;
    const py = nav + height - size - 21;
    const line = unlocked ? this.talk || cat.catchphrases.idle[0] : '？';
    const bubble = Math.max(60, line.length * 14 + 25);
    box(ctx, mid - bubble / 2, nav + 6, bubble, 25, 13, '#FFFFFA');
    this.text(ctx, line, mid, nav + 18, 13, '#604332');
    box(ctx, mid - size * .31, py + size * .86, size * .62, size * .075, 12, 'rgba(103,50,15,.17)');
    if (portrait) {
      ctx.globalAlpha = unlocked ? 1 : .35;
      ctx.drawImage(portrait, px, py, size, size);
      if (unlocked) this.drawOutfit(ctx, px, py, size);
    }
    ctx.restore();
    if (unlocked) this.addTouchable({ x: px, y: py, w: size, h: size, onTap: () => {
      playCatSfx(staff[ORDER.indexOf(this.selected)].voice);
      const lines = cat.catchphrases.idle.concat(cat.catchphrases.blocked);
      this.talk = lines[(lines.indexOf(line) + 1) % lines.length];
    } });
  }

  wardrobe(ctx, y, caught) {
    const { left, width, small } = this.layout;
    const available = unlockedAccessories(this.selected, caught);
    const outfit = outfitOf(this.selected);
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
      if (open) this.addTouchable({ x, y, w: step - 6, h: 44, onTap: () => {
        playSfx('dress_up');
        if (i) setChest(this.selected, kind);
        else toggleGlasses(this.selected);
      } });
    });
  }

  profile(ctx, y, height, unlocked) {
    const { w, left, width, small } = this.layout;
    const type = this.selected;
    const cat = CAT_ROSTER[type];
    const profile = CAT_PROFILES[type];
    const x = left + 16;
    const right = left + width - 14;
    box(ctx, left, y, width, height, 22, '#FFFDF7');
    if (!unlocked) {
      this.text(ctx, '档案未解锁', w / 2, y + height * .23, 22, '#173F44');
      this.text(ctx, '抓住' + cat.name + '，收集这份员工档案', w / 2, y + height * .40, 15, '#496668');
      const first = LEVELS.find(level => level.cats.some(c => c.type === type));
      if (first) this.text(ctx, '首次出现在主线第 ' + first.id + ' 关', w / 2, y + height * .56, 14, '#1E7969');
      const by = y + height * .79 - 22;
      box(ctx, w / 2 - 78, by, 156, 44, 19, '#FFD275');
      this.text(ctx, first?'去闯关 ›':'去故事关 ›', w / 2, by + 22, 17, '#683712');
      this.addTouchable({ x: w / 2 - 78, y: by, w: 156, h: 44, onTap: () => first?this.go('levels'):this.go('story',type) });
      return;
    }
    const caught = this.memory.catchCount[type] || 0;
    const escaped = this.memory.escapeCount[type] || 0;
    const heading = small ? 56 : 72;
    this.text(ctx, cat.name, x, y + heading * .35, small ? 20 : 25, '#153E44', 'left');
    this.text(ctx, '#' + profile.code, x + cat.name.length * (small ? 20 : 25) + 9, y + heading * .36, 13, '#63807B', 'left');
    const role = profile.job.includes(cat.title) ? profile.job : profile.job + ' · ' + cat.title;
    this.text(ctx, role, x, y + heading * .75, width < 330 ? 12 : 14, '#48706C', 'left');
    box(ctx, right - 103, y + heading / 2 - 21, 103, 42, 16, gradient(ctx, y + heading / 2 - 21, 42, '#FFDF83', '#FFB954'));
    this.text(ctx, '茶水间 ›', right - 51, y + heading / 2 - 8, 14, '#643609');
    this.text(ctx, 'Lv.' + require('../core/cafe').friendship(this.bonds[type] || 0).level + ' · 亲密 ' + (this.bonds[type] || 0), right - 51, y + heading / 2 + 9, 11, '#71390C');
    this.addTouchable({ x: right - 103, y: y + heading / 2 - 22, w: 103, h: 44, onTap: () => this.go('cafe', type) });
    const rows = [
      ['技能', SKILL[type]], ['性格', cat.personalityTags.join(' · ')],
      ['梦想', profile.dream], ['秘密', profile.hidden], ['战绩', '抓住 ' + caught + ' 次     逃走 ' + escaped + ' 次'],
    ];
    const row = (height - heading - 53) / rows.length;
    box(ctx, x - 5, y + heading, width - 22, row, 9, '#D7F5E8');
    rows.forEach(([key, value], i) => {
      const cy = y + heading + row * (i + .5);
      this.text(ctx, key, x + 4, cy, small ? 12 : 13, '#187566', 'left');
      this.text(ctx, value, x + 49, cy, small ? 12 : 14, '#25464C', 'left', !i);
    });
    this.wardrobe(ctx, y + height - 50, caught);
  }

  render(ctx) {
    const { left, width, nav, space, small } = this.layout;
    this.header(ctx, '猫咪员工图鉴', () => this.go('home'), '#103E49', '#17746B');
    const size = Math.min((width - 24) / 5, space * .105);
    const bottom = nav + space - size;
    const height = Math.min(small ? 242 : 300, space * .44);
    const photo = bottom - 48 - height - nav;
    const unlocked = !!this.codex[this.selected];
    this.scene(ctx, photo + 20, unlocked);
    this.profile(ctx, nav + photo, height, unlocked);
    const count = ORDER.filter(t => this.codex[t]).length;
    this.text(ctx, '图鉴 '+count+'/15 ›',left+43,bottom-24,13,'#D9FFF5');
    const group=Math.floor(ORDER.indexOf(this.selected)/5);
    this.addTouchable({x:left,y:bottom-46,w:88,h:44,onTap:()=>{
      this.selected=ORDER[(group+1)%3*5]; this.talk='';
    }});
    box(ctx,left+91,bottom-41,width-196,33,16,'#BCFFDF');
    this.text(ctx,'故事关 ›',left+91+(width-196)/2,bottom-25,14,'#175444');
    this.addTouchable({x:left+91,y:bottom-46,w:width-196,h:44,onTap:()=>this.go('story',this.selected)});
    box(ctx, left + width - 102, bottom - 41, 102, 33, 17, '#FFDA84');
    this.text(ctx, '成就墙 ›', left + width - 51, bottom - 25, 15, '#693710');
    this.addTouchable({ x: left + width - 102, y: bottom - 46, w: 102, h: 44, onTap: () => this.go('achievements', this.selected) });
    ORDER.slice(group*5,group*5+5).forEach((type, i) => {
      const x = left + i * (width - size) / 4;
      const active = this.selected === type;
      const image = this.images[PORTRAIT[type]];
      box(ctx, x, bottom, size, size, 15, active ? '#FFB444' : '#438980');
      box(ctx, x + 3, bottom + 3, size - 6, size - 6, 12, active ? '#FFF3CE' : '#D9F3E9');
      ctx.save();
      if (!this.codex[type]) ctx.globalAlpha = .37;
      if (image) ctx.drawImage(image, x + 3, bottom + 3, size - 6, size - 6);
      else this.text(ctx, CAT_ROSTER[type].name, x + size / 2, bottom + size / 2, 12, '#203D41');
      ctx.restore();
      if (!this.codex[type]) {
        box(ctx, x + size - 18, bottom + size - 18, 18, 18, 9, '#28515E');
        this.text(ctx, '?', x + size - 9, bottom + size - 10, 13, '#FFFFFF');
      }
      this.addTouchable({ x, y: bottom, w: size, h: size, onTap: () => {
        this.selected = type;
        this.talk = '';
        playSfx('click');
      } });
    });
  }
}

module.exports = BookPage;
