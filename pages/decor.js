const { PEOPLE } = require('../data/cafe');
const BasePage = require('./base');
const { box, gradient } = require('./collection');
const { readCoins } = require('../core/wallet');
const { THEMES, SLOTS, readDecor, buy, priceFor, useTheme, setSlot } = require('../core/decor');
const { drawOffice, palettes } = require('../core/office');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { HOME_FURNITURE_PATHS } = require('../data/home-layout');
const { playSfx } = require('../core/audio');

const NAMES = { wall: '挂画', floor: '地毯', desk: '书桌', chair: '椅子', bed: '猫窝' };
const STYLES = { wood: '原木', night: '夜色', plant: '绿植' };
const SKY = {
  wood: ['#245363','#77ADAB','#173947'],
  plant: ['#124E4F','#92CFA4','#143F40'],
  night: ['#24234E','#7267AA','#252141'],
};

class DecorPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    this.angle = .59;
    this.guest = PEOPLE.find(p => p.id === this.query.guest);
  }

  onLoad() {
    this.refresh();
    this.onResize();
    const photo=require('../data/staff').find(p=>p.id===require('../core/storage').get('deskPhoto'));
    const paths={...HOME_FURNITURE_PATHS};
    if(photo) paths.photo=require('../data/kit-assets').KIT_ASSET_PATHS[photo.image];
    ensurePacks(photo?['home','kit']:['home']).then(() => loadImages(paths)).catch(() => ({})).then(images => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    });
  }

  refresh() {
    this.coins = readCoins();
    this.decor = readDecor();
  }

  onResize() {
    const { windowWidth: w, windowHeight: h } = this.app.systemInfo;
    this.layout = { w, h };
    this.onTouchCancel();
  }

  onUnload() { this.alive = false; }

  select(slot) {
    this.preview = null;
    this.notice = '';
    this.slot = this.slot === slot ? null : slot;
    playSfx('click');
  }

  choose(theme) {
    this.notice = '';
    this.preview = null;
    if (priceFor(this.decor,theme,this.slot)) {
      this.preview = {...theme,price:priceFor(this.decor,theme,this.slot)};
      return;
    }
    if (!(this.slot ? setSlot(this.slot, theme.id) : useTheme(theme.id))) {
      this.notice = '保存失败，请重试';
      return;
    }
    this.refresh();
    playSfx('dress_up');
  }

  purchase() {
    const theme = this.preview;
    if (!theme || readDecor().owned.includes(theme.id)) return;
    if (!buy(theme.id, this.slot)) {
      this.refresh();
      this.notice = this.coins < theme.price ? '还差 ' + (theme.price - this.coins) + ' 金币' : '保存失败，请重试';
      return;
    }
    this.preview = null;
    this.refresh();
    this.notice = '已解锁' + theme.name+(this.slot?NAMES[this.slot]:'');
    playSfx('dress_up');
  }

  findTouchTarget(x,y) {
    // Prefer the nearest projected center when two furniture hit areas overlap.
    let closest = null;
    let distance = Infinity;
    for (const target of this.hotspots || []) {
      const dx = x - target.x - target.w / 2, dy = y - target.y - target.h / 2;
      if (Math.abs(dx) > target.w / 2 || Math.abs(dy) > target.h / 2) continue;
      if (dx*dx + dy*dy < distance) {
        closest = target;
        distance = dx*dx + dy*dy;
      }
    }
    return closest || super.findTouchTarget(x,y);
  }

  onTouchStart(event) {
    const t = (event.changedTouches || event.touches || [])[0];
    if (!t) return;
    const { clientX: x, clientY: y } = t;
    this.press = { x, y, angle: this.angle, scene: y >= this.frame.y && y <= this.frame.y + this.frame.h,
      target: this.findTouchTarget(x,y) };
  }

  onTouchMove(event) {
    const t = (event.changedTouches || event.touches || [])[0];
    const p = this.press;
    if (!t || !p) return;
    const dx = t.clientX - p.x;
    if (Math.abs(dx) + Math.abs(t.clientY - p.y) > 7) p.moved = true;
    if (p.scene && p.moved) {
      this.angle = Math.max(.19, Math.min(1.27, p.angle + dx / this.frame.w * 1.8));
      this.app.render();
    }
  }

  onTouchCancel() { this.press = null; }

  onTouchEnd(event) {
    const p = this.press;
    this.press = null;
    const t = (event.changedTouches || [])[0];
    if (!t || !p || p.moved || !p.target || p.target !== this.findTouchTarget(t.clientX, t.clientY)) return;
    p.target.onTap();
    if (this.alive) this.app.render();
  }

  render(ctx) {
    this.clearTouchables();
    this.hotspots = [];
    const { w, h } = this.layout;
    const info = this.app.systemInfo;
    const safe = info.safeArea || {};
    let menu;
    try { menu = wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top = Math.max(safe.top || info.statusBarHeight || 0, menu ? menu.top - 6 : 0);
    const nav = Math.max(top + 45, menu ? menu.bottom + 4 : 0);
    const bottom = Math.min(h, safe.bottom || h) - 10;
    const width = Math.min(w - 24, 460), left = (w - width) / 2, mid = w / 2;
    const small = bottom - nav < 575;
    const gap = small ? 6 : 10;
    const actionY = bottom - 48;
    const themeH = small ? 56 : 73;
    const themeY = actionY - gap - themeH;
    const cellW = (width - 5 * 5) / 6;
    const cellH = small ? 57 : Math.min(82, cellW + 20);
    const cellY = themeY - gap - cellH;
    const labelH = small ? 32 : 44;
    const frame = this.frame = { x: left, y: nav + 30, w: width, h: cellY - labelH - nav - 30 };
    const slots = { ...this.decor.slots };
    const preview = this.preview;
    if (preview) (this.slot ? [this.slot] : SLOTS).forEach(key => { slots[key] = preview.id; });
    const [dark, light, base] = SKY[slots.wall];
    const text = (t,x,y,size=14,color='#FFFFFF',align='center') =>
      this.drawText(ctx, t, x, y, { size, bold: true, color, align });
    const tap = (x,y,w,h,onTap) => this.addTouchable({ x,y,w,h,onTap });
    const cancel = () => { this.preview = null; this.notice = ''; };
    const guest = this.guest;
    const cafe = () => this.app.navigateTo('cafe', { query: { cat: this.query.guest }, replace: true });
    ctx.fillStyle = gradient(ctx, top, cellY - top, dark, light);
    ctx.fillRect(0,0,w,h);
    box(ctx,left,top+5,66,34,17,'rgba(255,255,255,.16)');
    text('‹ 返回',left+33,top+21,15);
    tap(left,top,66,44,() => {
      if (preview) cancel();
      else if (guest) cafe();
      else this.app.navigateTo('home',{ replace:true });
    });
    text('工位装扮',left+80,top+21,21,'#FFFFFF','left');
    box(ctx,left,nav,98,29,15,'rgba(10,20,39,.43)');
    text('金币  ' + this.coins,left+49,nav+14,14,'#FFDE8F');
    text(preview ? '预览中 · ' + preview.name : '左右拖动旋转视角',left+width-3,nav+14,13,'#FFFFFF','right');
    const sx = frame.x + frame.w/2;
    const sy = frame.y + frame.h*.76;
    ctx.save();
    ctx.translate(sx,sy);
    ctx.scale(1,.39);
    const glow = ctx.createRadialGradient(0,0,0,0,0,frame.w*.52);
    glow.addColorStop(0,'rgba(4,17,34,.63)');
    glow.addColorStop(1,'rgba(4,17,34,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-frame.w,-frame.w,2*frame.w,2*frame.w);
    ctx.restore();
    const points = drawOffice(ctx, frame, slots, this.angle);
    if(this.images.photo) {
      const [x,y]=points.desk;
      const size=Math.min(frame.h*.16,44);
      box(ctx,x-size/2-2,y-size-2,size+4,size+6,4,'#FFF2CA');
      ctx.drawImage(this.images.photo,x-size/2,y-size,size,size);
    }
    const hint = this.notice || (preview ? (this.slot ? '单买' + NAMES[this.slot]+' · 套装自动抵扣' : '解锁剩余家具 · 换上整套') :
      this.slot ? '正在搭配' + NAMES[this.slot] + ' · 选择下方风格' :
        guest ? guest.name + '喜欢' + STYLES[guest.style] + NAMES[guest.slot] : '点家具单独搭配，或直接换整套');
    box(ctx,0,cellY-labelH,w,h-cellY+labelH+30,24,base);
    text(hint,mid,cellY-labelH/2,small?12:14,'#FFF0C3');
    const tw = (width - gap*2)/3;
    THEMES.forEach((theme,i) => {
      const owned = !priceFor(this.decor,theme,this.slot);
      const active = this.slot ? slots[this.slot] === theme.id : SLOTS.every(key => slots[key] === theme.id);
      const x = left+i*(tw+gap);
      const pal = palettes[theme.id];
      box(ctx,x,themeY,tw,themeH,15,active?'#FFCF67':'rgba(255,255,255,.19)');
      box(ctx,x+3,themeY+3,tw-6,themeH-6,12,pal.wall);
      const ink = theme.id==='night'?'#FFFFFF':pal.ink;
      text(theme.name,x+tw/2,themeY+themeH*.34,small?14:16,ink);
      text(owned ? (active?'✓ 使用中':'换上') : priceFor(this.decor,theme,this.slot)+' 金币',x+tw/2,themeY+themeH*.71,small?12:13,ink);
      tap(x,themeY,tw,themeH,() => this.choose(theme));
    });
    [null,...SLOTS].forEach((slot,i) => {
      const x = left+i*(cellW+5);
      const on = slot === (this.slot || null);
      box(ctx,x,cellY,cellW,cellH,12,on?'#FFCF73':'#E8F1EF');
      const img = slot && this.images[slot+'_'+slots[slot]];
      const size = Math.min(cellW-7, cellH-25);
      if (img) {
        const f = size / Math.max(img.width,img.height);
        ctx.drawImage(img,x+(cellW-img.width*f)/2,cellY+(cellH-17-img.height*f)/2,img.width*f,img.height*f);
      } else text(slot?'·':'⌂',x+cellW/2,cellY+(cellH-20)/2,26,'#684523');
      text(NAMES[slot] || '整套',x+cellW/2,cellY+cellH-13,small?11:13,'#203E48');
      tap(x,cellY,cellW,cellH,() => this.select(slot));
    });
    if (!preview) {
      for (const slot of SLOTS) {
        const [x,y] = points[slot];
        tap(x-22,y-22,44,44,() => this.select(slot));
        this.hotspots.push(this.touchables[this.touchables.length - 1]);
        if (this.slot === slot) {
          box(ctx,x-13,y-13,26,26,13,'#FFF9ED');
          box(ctx,x-11,y-11,22,22,11,'#FFAD33');
          text('✓',x,y,14,'#754020');
        }
      }
    }
    const half=(width-gap)/2;
    const button = (x,bw,title,fn,primary) => {
      box(ctx,x,actionY+3,bw,44,19,primary?'#C46A24':'#325A63');
      box(ctx,x,actionY,bw,44,19,primary?gradient(ctx,actionY,44,'#FFE393','#FFB441'):'#40747C');
      text(title,x+bw/2,actionY+21,small?14:16,primary?'#653415':'#FFFFFF');
      tap(x,actionY,bw,48,fn);
    };
    if (preview) {
      button(left,half,'取消预览',cancel,false);
      button(mid+gap/2,half,'购买 · '+preview.price+' 金币',() => this.purchase(),true);
    } else {
      const favorite = guest && guest.style === slots[guest.slot];
      button(left,half,'猫咪公司 ›',()=>this.app.navigateTo('company',{replace:true}),false);
      button(mid+gap/2,half,favorite?'去邀请'+guest.name+' ›':'去茶水间 ›',cafe,true);
    }
  }
}

module.exports = DecorPage;
