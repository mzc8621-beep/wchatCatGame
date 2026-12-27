const { CollectionPage, box, gradient } = require('./collection');
const { playSfx } = require('../core/audio');
const { friendship } = require('../core/cafe');
const { PEOPLE } = require('../data/cafe');
const staff = require('../data/staff');
const levels = require('../data/levels');

const mint = PEOPLE.find(p => p.id === 'mint');
const firstLevel = {};
for (const level of levels) {
  for (const cat of level.cats) if (!firstLevel[cat.type]) firstLevel[cat.type] = level.id;
}
const colors = ['#FFCE76', '#9DCEED', '#F7AFAB', '#BDE8D6', '#FFB577', '#FFE28C',
  '#CABCF6', '#FFCE98', '#FFADA2', '#F8C8DA', '#ABE4EB', '#F9BC8D', '#A1BDE8', '#FED478', '#B1DEC1'];

function sparkle(ctx, x, y, r) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, d = i % 2 ? r * .34 : r;
    if (!i) ctx.moveTo(x + r, y);
    else ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
}

function stamp(ctx, x, y, open) {
  box(ctx, x - 10, y - 10, 20, 20, 10, open ? '#11745B' : '#565567');
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.beginPath();
  if (open) {
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x - 1, y + 4);
    ctx.lineTo(x + 5, y - 4);
  } else {
    ctx.arc(x, y, 3, Math.PI, 2 * Math.PI);
  }
  ctx.stroke();
  if (!open) box(ctx, x - 5, y - 1, 10, 7, 2, '#FFFFFF');
  ctx.restore();
}

class Album extends CollectionPage {
  initAlbum() {
    const state = this.query.album || {};
    this.filter = [1, 2].includes(state.filter) ? state.filter : 0;
    this.scroll = Number.isFinite(state.scroll) ? state.scroll : 0;
    this.selected = [...staff, mint].some(p => p.id === this.query.cat) ? this.query.cat : null;
    this.items = [...staff, mint];
    this.count = staff.filter(p => this.codex[p.id]).length;
    this.reveal = !!this.selected && (!this.query.album || !this.matches(this.selected));
    if (this.reveal) this.filter = 0;
  }

  matches(id) {
    if (!this.filter) return true;
    return id !== mint.id && !!this.codex[id] === (this.filter === 1);
  }

  openDetail(id, reveal = false) {
    playSfx('click');
    this.selected = id;
    this.talk = '';
    this.reveal = reveal;
    if (!this.matches(id)) this.filter = 0;
  }

  leaveDetail() {
    playSfx('click');
    this.focus = this.selected;
    this.selected = null;
  }

  visit(route) {
    playSfx('click');
    const query = { cat: this.selected, fromBook: true };
    if (route === 'levels') query.focusLevel = firstLevel[this.selected];
    if (!this.reveal) query.album = { filter: this.filter, scroll: this.scroll };
    this.app.navigateTo(route, { replace: true, query });
  }

  onTouchStart(e) {
    super.onTouchStart(e);
    const t = (e.changedTouches || e.touches || [])[0];
    if (!this.selected && t && t.clientY >= this.gridTop) {
      this.drag = { start: t.clientY, offset: this.scroll };
    }
  }

  onTouchMove(e) {
    const t = (e.changedTouches || e.touches || [])[0];
    if (!this.drag || !t) return super.onTouchMove(e);
    const dy = t.clientY - this.drag.start;
    if (!this.drag.moved && Math.abs(dy) <= 7) return;
    this.drag.moved = true;
    this.down = null;
    this.scroll = Math.max(0, Math.min(this.limit, this.drag.offset - dy));
    this.app.render();
  }

  onTouchCancel() {
    super.onTouchCancel();
    this.drag = null;
  }

  card(ctx, p, x, y, w, h) {
    const open = !!this.codex[p.id], cx = x + w / 2;
    const foot = this.layout.small ? 44 : 49;
    const art = h - foot;
    const size = Math.min(w - 6, art + 1);
    const color = colors[p.index % colors.length];
    box(ctx, x, y + 4, w, h, 17, '#093C40');
    box(ctx, x, y, w, h, 17, open ? '#FFCC63' : '#DEE6E1');
    box(ctx, x + 2, y + 2, w - 4, h - 4, 15, open ? '#FFF6D9' : '#FFFCF5');
    box(ctx, x + 4, y + 4, w - 8, art - 3, 12, gradient(ctx, y, art, color, '#FFF5DC'));
    sparkle(ctx, x + 14, y + art * .36, 5);
    sparkle(ctx, x + w - 14, y + art * .68, 4);
    box(ctx, cx - size * .29, y + art - 9, size * .58, 7, 4, 'rgba(95,46,23,.14)');
    const image = this.images[p.image];
    if (image) {
      ctx.drawImage(image, cx - size / 2, y + art - size + 1, size, size);
      if (open) this.drawOutfit(ctx, cx - size / 2, y + art - size + 1, size, p.id);
    } else this.text(ctx, p.name[0], cx, y + art / 2, 26, '#5E4033');
    stamp(ctx, x + w - 14, y + 14, open);
    this.text(ctx, p.name, cx, y + art + foot * .31, w < 100 ? 15 : 17, '#4D3024');
    const first = firstLevel[p.id];
    const note = open ? '亲密 Lv.' + friendship(this.bonds[p.id] || 0).level :
      (first ? '主线第 ' + first + ' 关' : '故事关解锁');
    this.text(ctx, note, cx, y + art + foot * .72, 12, open ? '#116854' : '#70564B');
  }

  album(ctx) {
    const { w, nav, left, width, space, small } = this.layout;
    this.header(ctx, '猫咪图鉴', () => this.go('home'), '#103C46', '#207668');
    const right = left + width;
    this.text(ctx, '员工收集  ' + this.count + ' / ' + staff.length, left + 4, nav + 16, 16, '#FFF7D8', 'left');
    box(ctx, left + 4, nav + 32, width - 120, 8, 4, '#062E34');
    if (this.count) box(ctx, left + 4, nav + 32, (width - 120) * this.count / staff.length, 8, 4, '#FFCC61');
    box(ctx, right - 96, nav + 4, 96, 38, 18, '#B46527');
    box(ctx, right - 96, nav + 1, 96, 38, 18, gradient(ctx, nav, 38, '#FFE599', '#FFB84C'));
    this.text(ctx, '成就墙 ›', right - 48, nav + 20, 16, '#60310E');
    this.addTouchable({ name: 'wall', x: right - 96, y: nav, w: 96, h: 44, onTap: () => this.visit('achievements') });

    const tabs = nav + 52, step = width / 3;
    box(ctx, left, tabs, width, 42, 20, '#0B343B');
    ['全部', '已收集', '未收集'].forEach((label, i) => {
      const x = left + i * step;
      if (this.filter === i) box(ctx, x + 3, tabs + 3, step - 6, 36, 18, '#FFF5DB');
      this.text(ctx, label, x + step / 2, tabs + 21, 15, this.filter === i ? '#503225' : '#D1F4ED');
      this.addTouchable({ name: 'filter-' + i, x, y: tabs - 1, w: step, h: 44, onTap: () => {
        this.filter = i;
        this.scroll = 0;
        playSfx('click');
      } });
    });

    const top = this.gridTop = tabs + 52;
    const bottom = nav + space, view = bottom - top;
    const gap = small ? 8 : 10, cw = (width - 2 * gap) / 3, ch = Math.round(cw * 1.32);
    const list = staff.filter(p => this.matches(p.id));
    const rows = Math.ceil(list.length / 3);
    const end = rows * (ch + gap);
    const height = end + (!this.filter ? 86 : 0);
    this.limit = Math.max(0, height - view);
    if (this.reveal) {
      const index = list.findIndex(p => p.id === this.focus);
      this.scroll = index < 0 ? this.limit : Math.floor(index / 3) * (ch + gap) - (view - ch) / 2;
      this.reveal = false;
    }
    this.scroll = Math.max(0, Math.min(this.limit, this.scroll));

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, view);
    ctx.clip();
    const card = (p, x, y, width, h) => {
      const start = Math.max(top, y), visible = Math.min(bottom, y + h) - start;
      if (visible <= 0) return;
      if (p === mint) {
        box(ctx, x, y, width, h, 18, '#D6F7E6');
        if (this.images.mint) ctx.drawImage(this.images.mint, x + 5, y + 2, 74, 74);
        this.text(ctx, '薄荷 · 茶水间店长', x + 85, y + 26, 16, '#124C43', 'left');
        this.text(ctx, '特邀卡 · 不计入员工收集', x + 85, y + 52, 12, '#36645A', 'left');
        this.text(ctx, '›', right - 20, y + h / 2, 24, '#166453');
      } else this.card(ctx, p, x, y, width, h);
      if (visible >= 44) this.addTouchable({ name: p.id, x, y: start, w: width, h: visible,
        onTap: () => this.openDetail(p.id) });
    };
    list.forEach((p, i) => card(p, left + (i % 3) * (cw + gap),
      top + Math.floor(i / 3) * (ch + gap) - this.scroll, cw, ch));
    if (!this.filter) card(mint, left, top + end - this.scroll, width, 78);
    if (!list.length) {
      const y = top + view / 2;
      this.text(ctx, this.filter === 1 ? '还没收集到员工卡' : '员工卡已集齐！', w / 2, y - 40, 20, '#FFF5CC');
      box(ctx, w / 2 - 80, y - 6, 160, 44, 22, '#FFD575');
      this.text(ctx, '查看全部猫咪', w / 2, y + 16, 16, '#583510');
      this.addTouchable({ name: 'all', x: w / 2 - 80, y: y - 6, w: 160, h: 44, onTap: () => { this.filter = 0; } });
    }
    ctx.restore();
    if (this.limit) box(ctx, right + 4, top + view * this.scroll / height, 3, view * view / height, 2, '#96D7BC');
  }
}

module.exports = { Album, mint, firstLevel };
