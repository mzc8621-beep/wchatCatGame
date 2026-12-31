const BasePage = require('./base');
const { loadImages } = require('../core/assets');
const { ensurePacks } = require('../core/packs');
const { playSfx } = require('../core/audio');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { PEOPLE, STEPS, INGREDIENTS } = require('../data/cafe');
const cafe = require('../core/cafe');
const { todayKey } = require('../data/daily');
const { readCoins } = require('../core/wallet');

const INK = '#593926';
const GREEN = '#166853';
const MUTED = '#82614D';
const PAPER = '#FFFDF4';
const STYLES = { wood: '原木', plant: '绿植', night: '夜色' };
const SLOTS = { desk: '桌子', bed: '猫窝', chair: '椅子', floor: '地毯' };

class CafePage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    this.person = PEOPLE.find(p => p.id === this.query.cat) || PEOPLE[0];
    this.stage = 'lobby';
    this.notice = '';
  }

  onLoad() {
    const paths = {};
    PEOPLE.forEach(p => { paths[p.image] = KIT_ASSET_PATHS[p.image]; });
    ensurePacks(['kit', 'audio']).then(() => loadImages(paths)).then(images => {
      if (!this.alive) return;
      this.images = images;
      this.ready = true;
      this.app.render();
    }).catch(() => {
      if (!this.alive) return;
      this.notice = '图片加载失败，仍可接单';
      this.app.render();
    });
  }

  onUnload() { this.alive = false; }

  syncClock() {
    if (this.order && this.order.day !== todayKey()) {
      this.lobby();
      this.notice = '新的一天，来接新订单吧';
    }
  }

  lobby() {
    this.stage = 'lobby';
    this.order = null;
    this.notice = '';
  }

  takeOrder() {
    this.order = cafe.orderFor(this.person.id);
    if (!this.order) return;
    this.input = [];
    this.stage = 'memorize';
    this.notice = '';
  }

  chooseIngredient(index) {
    if (this.stage !== 'mix') return;
    this.input.push(index);
    if (this.input.length < this.order.answer.length) return;
    this.result = cafe.serve(this.order, this.input);
    if (this.result.expired) return this.syncClock();
    this.stage = this.result.correct ? 'success' : 'retry';
    playSfx(this.result.correct ? 'task_reward' : 'feint');
  }

  back() {
    if (this.stage === 'lobby') {
      if (this.query.fromWish) return this.app.navigateTo('wishes',{replace:true,query:this.query.fromWish});
      if (this.query.fromBook) this.app.navigateTo('book', { replace: true, query: this.query });
      else this.app.navigateTo('home', { replace: true });
    } else this.lobby();
  }

  render(ctx) {
    this.syncClock();
    this.clearTouchables();
    const info = this.app.systemInfo;
    const w = info.windowWidth;
    const h = info.windowHeight;
    const safe = info.safeArea || {};
    let menu;
    try { menu=wx.getMenuButtonBoundingClientRect(); } catch (_) {}
    const top = Math.max((safe.top || 0) + 4, menu ? menu.bottom + 2 : 0);
    const cw = Math.min(424, w - 28);
    const left = (w - cw) / 2;
    const mid = w / 2;
    const k = Math.min(1.24, ((safe.bottom || h) - top - 8) / 600);
    const y = v => top + v * k;
    const state = cafe.readCafe();
    const person = this.person;
    const id = person.id;
    const available = cafe.available(id);
    const bond = state.bonds[id] || 0;
    const friendship=cafe.friendship(bond);
    const count = cafe.cardsFor(state, id);
    const owned = cafe.collectionSize(state);
    const done = state.done['tea/' + id];
    const event = cafe.service(state.day);
    const text = (label, x, v, size, color = INK, align = 'center') =>
      this.drawText(ctx, label, x, y(v), { size, color, align, bold: true });
    const box = (x, v, width, height, fill, radius = 16) => {
      ctx.beginPath();
      ctx.roundRect(x, y(v), width, height * k, Math.min(radius, height * k / 2));
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const tap = (x, v, width, height, action) => this.addTouchable({
      x, y: y(v), w: width, h: height * k,
      onTap: () => { playSfx('click'); action(); },
    });
    const button = (x, v, width, height, label, action, main = false) => {
      box(x, v + 4, width, height, main ? '#944427' : '#D7B89A', 24);
      box(x, v, width, height, main ? '#FFAC55' : PAPER, 24);
      text(label, x + width / 2, v + height / 2, main ? 17 : 14);
      tap(x, v, width, height, action);
    };
    const portrait = (p, cx, v, size) => {
      const image = this.images[p.image];
      if (!image) return text(p.name.slice(0, 1), cx, v, 18, GREEN);
      const scale = size / Math.max(image.width, image.height);
      const dw = image.width * scale;
      const dh = image.height * scale;
      ctx.drawImage(image, cx - dw / 2, y(v) - dh / 2, dw, dh);
    };

    this.drawBackground(ctx, w, h);
    text('‹ 返回', left + 28, 22, 15);
    tap(left, 0, 66, 45, () => this.back());
    text('猫咪茶水间', mid, 22, w < 360 ? 17 : 19);
    const selecting = this.stage === 'lobby' || this.stage === 'album';
    if (selecting) {
      const group = Math.floor(PEOPLE.indexOf(person)/6);
      text('换组 '+(group+1)+'/3',left+cw-33,22,12,GREEN);
      tap(left+cw-68,0,68,45,()=>{this.person=PEOPLE[(group+1)%3*6];this.notice='';});
      const step = cw / 6;
      PEOPLE.slice(group*6,group*6+6).forEach((p, i) => {
        const x = left + step * i;
        const active = p.id === id;
        box(x + 2, 54, step - 4, 70, active ? '#BCEBD9' : '#FFFDFA', 13);
        ctx.save();
        if (!cafe.available(p.id)) ctx.globalAlpha = 0.36;
        portrait(p, x + step / 2, 79, Math.min(47 * k, step - 6));
        ctx.restore();
        text(p.name, x + step / 2, 112, 11, active ? GREEN : MUTED);
        tap(x, 52, step, 74, () => { this.person = p; this.notice = ''; });
      });
    }

    if (this.stage === 'album') {
      text(`${person.name}的来信  ·  ${count} / 3`, mid, 157, 18, GREEN);
      person.cards.forEach(([title, line], i) => {
        const v = 183 + 106 * i;
        const unlocked = i < count;
        box(left, v + 3, cw, 94, '#E4CAAC');
        box(left, v, cw, 94, unlocked ? PAPER : '#F1E7D9');
        if (unlocked) portrait(person, left + 34, v + 30, 46 * k);
        text(unlocked ? title : '未拆封的信', left + (unlocked ? 64 : 18), v + 28, 16, unlocked ? GREEN : MUTED, 'left');
        text('0' + (i + 1), left + cw - 20, v + 26, 14, MUTED, 'right');
        text(unlocked ? line : `亲密度达到 ${STEPS[i]} 时拆封`, left + 15, v + 68, w < 360 ? 11 : 13, INK, 'left');
      });
      text(`全部明信片  ${owned} / ${PEOPLE.length*3}  ·  每封奖励 15 金币`, mid, 520, 13, MUTED);
      button(left, 545, cw, 48, '回茶水间', () => this.lobby());
      return;
    }

    if(this.stage==='moment'){
      const event=cafe.moment(id,state.day);
      if(!event){this.lobby();return;}
      const {scene,reply,recall}=event;
      box(left,61,cw,395,'#FFEDCB',26);
      text(scene[0],mid,95,22);
      portrait(person,mid,198,Math.min(156*k,170));
      text(person.name+'  ·  Lv.'+friendship.level+' '+friendship.title,mid,295,16,GREEN);
      text(reply||recall||'今天想和你说件小事。',mid,339,14,MUTED);
      text(reply?'今天的小事聊完啦':scene[1],mid,379,w<350?14:16);
      text(this.notice||(reply?(friendship.next?'还差 '+(friendship.next-bond)+' 点升级':'已达最高等级'):'任选一次回应，亲密度 +1'),mid,424,13,GREEN);
      if(reply)button(left,484,cw,52,'回茶水间',()=>this.lobby(),true);
      else [0,1].forEach(i=>button(left,476+i*62,cw,51,scene[i+2][0],()=>{
        const result=cafe.answerMoment(event,i);
        this.notice=!result?'故事已更新':result.failed?'保存失败，请重试':result.cards?'收到来信！金币 +15':'亲密度 +1';
      },i===0));
      return;
    }

    const heroTop = selecting ? 137 : 56;
    box(left, heroTop + 4, cw, 173, '#B7D8BD', 24);
    box(left, heroTop, cw, 173, '#D9F4E7', 24);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 12; i += 1) {
      box(left + i * cw / 12, heroTop - 22, cw / 12 + 0.3, 48, i % 2 ? '#FFEAC3' : '#37957B', 13);
    }
    box(left, heroTop + 148, cw, 34, '#E8AB70', 0);
    portrait(person, left + cw * 0.249, heroTop + 94, Math.min(cw * 0.45, 145 * k));
    ctx.restore();
    const tx = left + cw * 0.49;
    text(person.name, tx, heroTop + 55, 23, GREEN, 'left');
    text(person.drink, tx, heroTop + 85, 16, INK, 'left');
    text(available ? `Lv.${friendship.level} · 亲密度 ${bond}` : '通关遇见后邀请', tx, heroTop + 113, 13, MUTED, 'left');
    box(tx, heroTop + 130, cw * 0.43, 7, '#B8DCCF');
    if (bond) box(tx, heroTop + 130, cw * 0.43 * Math.min(1, bond / 27), 7, GREEN);

    if (selecting) {
      box(left, 327, cw, 111, PAPER);
      text('今日 · ' + event.name, left + 15, 350, 15, GREEN, 'left');
      text(`${readCoins()} 金币`, left + cw - 15, 350, 13, INK, 'right');
      text(event.tip, left + 15, 379, 13, INK, 'left');
      text(available ? (done ? '已送达，今天还可以练习' : '记住配方再调饮，首杯亲密度 +' + (2 + (event.bonus || 0))) : '在主线或每日挑战中抓住这只猫', left + 15, 411, 13, MUTED, 'left');
      text(this.notice || (count < 3 ? `还差 ${STEPS[count] - bond} 点亲密度收到下一封信` : '这位朋友的信已集齐'), mid, 459, 13, GREEN);
      const half = (cw - 10) / 2;
      if(available)button(left+half+10,483,half,49,state.done['moment/'+id]?'今日回忆':'今日小事 ›',()=>{
        this.notice='';this.stage='moment';
      });
      button(left, 483, available?half:cw, 49, available ? (done ? '再练一杯' : '开始接单') : '去选关', () => {
        if (available) this.takeOrder();
        else this.app.navigateTo('levels', { replace: true });
      }, true);
      button(left, 548, half, 44, `明信片 ${owned}/${PEOPLE.length*3}`, () => { this.stage = 'album'; });
      button(left + half + 10, 548, half, 44, state.done['visit/' + id] ? '今天已陪伴' : '邀请到工位', () => {
        if (!available) { this.notice = '先在对局中认识这只猫'; return; }
        const reward = cafe.visit(id);
        if (!reward) {
          this.app.navigateTo('decor', { query: { guest: id }, replace: true });
          return;
        }
        this.notice = reward.points ? (reward.cards ? '收到来信！亲密度 +1，金币 +15' : `${person.name}喜欢${STYLES[person.style]}${SLOTS[person.slot]}，亲密度 +1`) : '明天再来陪伴吧';
      });
      return;
    }

    const show = this.stage !== 'mix';
    const isResult = this.stage === 'success' || this.stage === 'retry';
    const reverse = this.order.event.reverse;
    const recipe = this.order.recipe;
    text(isResult ? (this.result.correct ? '送达成功！' : '顺序不对，再试试') :
      (show ? '记住配料顺序' : `正在调饮  ${this.input.length} / ${recipe.length}`), mid, 262, 20, GREEN);
    text(reverse ? '从右往左，倒序加入' : '从左往右，依次加入', mid, 295, 14, MUTED);
    const drawSequence = (seq, v) => {
      const width = Math.min(58, cw / recipe.length);
      for (let i = 0; i < recipe.length; i += 1) {
        const x = mid + (i - recipe.length / 2) * width;
        const item = INGREDIENTS[seq[i]];
        box(x + 2, v, width - 4, 51, item ? item[1] : '#EDE1CE', 12);
        text(item ? item[0] : '?', x + width / 2, v + 26, 14, item ? item[2] : MUTED);
      }
    };
    drawSequence(show ? recipe : this.input, 318);
    if (isResult) {
      if (this.result.correct) {
        const r = this.result;
        text(r.points ? `亲密度 +${r.points}  ·  金币 +${r.coins}` : '练习完成，今天的奖励已领过', mid, 409, 16, GREEN);
        text(r.cards ? '一封新明信片到了！' : '下次再来喝一杯吧', mid, 451, 15);
      } else {
        text('你加入的顺序', mid, 398, 13, MUTED);
        drawSequence(this.input, 417);
      }
      button(left, 497, cw, 52, this.result.correct ? (this.result.cards ? '拆开来信' : '返回茶水间') : '再调一次', () => {
        if (this.result.correct) { this.lobby(); if (this.result.cards) this.stage = 'album'; }
        else { this.input = []; this.stage = 'memorize'; }
      }, true);
    } else if (show) {
      text('记好再开始，配方会暂时隐藏', mid, 411, 14, MUTED);
      button(left, 478, cw, 54, '记好了，开始调饮', () => { this.stage = 'mix'; }, true);
    } else {
      const half = (cw - 10) / 2;
      INGREDIENTS.forEach(([label, fill, ink], i) => {
        const x = left + (i % 2) * (half + 10);
        const v = 392 + Math.floor(i / 2) * 68;
        box(x, v + 4, half, 56, '#DABF9F');
        box(x, v, half, 56, fill);
        text(label, x + half / 2, v + 28, 18, ink);
        tap(x, v, half, 56, () => this.chooseIngredient(i));
      });
      button(left, 542, cw, 46, '重看配方，重新调饮', () => { this.input = []; this.stage = 'memorize'; });
    }
  }
}

module.exports = CafePage;
