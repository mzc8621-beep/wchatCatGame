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
const {toys}=require('../core/playground');
const company = require('../core/company');
const {camera, Visitor} = require('../core/room');
const life = require('../core/room-life');
const Storage = require('../core/storage');
const {readSettings} = require('../core/settings');

class DecorPage extends BasePage {
  constructor(app, query) {
    super(app, query);
    this.alive = true;
    this.images = {};
    this.angle = .39;
    this.owner=require('../core/owner').profile();
    this.stats = company.growth();
    this.index = Number.isInteger(this.query.room) && this.query.room >= 0 && this.query.room < this.stats.count ? this.query.room : 0;
    this.room = company.load(this.index);
    this.crowned=require("../core/boss").progress().crowned;
    this.street=require('../core/street').display();
    this.crystals=require('../core/mirror').scores().every(Boolean);
    this.undo = [];
    this.visitor = new Visitor(this.room);
    this.still = readSettings().reducedMotion;
    this.clock = 0;
    this.moved = require('../core/season').progress().count;
    this.badge = require('../core/weekly').read().wear;
    this.catIndex = 0;
    this.residents=life.residents(this.index);
    this.pinned=life.pinned(this.stats.count);
    this.themePage=0;
    this.playMode=!!this.query.play;
    this.high=require('../core/sprint').best();
    this.guest = PEOPLE.find(p => p.id === this.query.guest);
  }

  onLoad() {
    this.refresh();
    this.onResize();
    const photo=require('../data/staff').find(p=>p.id===require('../core/storage').get('deskPhoto'));
    const paths={...HOME_FURNITURE_PATHS};
    if(photo) paths.photo=require('../data/kit-assets').KIT_ASSET_PATHS[photo.image];
    if(this.moved===5)paths.moving=require('../data/kit-assets').KIT_ASSET_PATHS.moving;
    const assets = (packs,map) => ensurePacks(packs).then(()=>loadImages(map)).catch(()=>({}));
    return Promise.all([assets(photo||paths.moving?['home','kit']:['home'],paths),life.loadResidents(this.residents).catch(()=>({}))]).then(([art,cats])=>{
      if (!this.alive) return;
      this.images = {...art,...cats};
      this.ready = true;
      let last = Date.now();
      if(!this.still) this.timer=setInterval(()=>{
        const now=Date.now(), delta=Math.min(120,now-last);
        last=now;
        if(!this.alive||this.press||this.app.hidden||this.app.currentPage!==this)return;
        this.clock+=delta;
        this.visitor.tick(delta);
        const news=require('../core/crew').meeting(this.index,this.residents,this.catIndex,this.visitor);
        if(news){
          this.stats=company.growth();
          this.crewNews=news;
          this.newsUntil=this.clock+2800;
        }
        this.app.render();
      },85);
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

  onUnload() { clearInterval(this.timer); this.alive = false; }

  change(next,undo=false) {
    if(!company.valid(next)) {this.notice='位置被占用或超出房间';return;}
    if(!undo&&!company.accessible(next)&&company.accessible(this.room)){
      this.notice='通道被堵 · 请给猫咪留条路';return;
    }
    if(!company.save(this.index,next)) {this.notice='保存失败，请重试';return;}
    if(undo)this.undo.pop();
    else this.undo=this.undo.concat(this.room).slice(-30);
    const same=JSON.stringify({...next,night:false})===JSON.stringify({...this.room,night:false});
    this.room=next;
    if(!same)this.visitor=new Visitor(next);
    this.notice='';
    playSfx('dress_up');
  }

  rotate(){
    const [x,z,r]=this.room[this.slot];
    this.change({...this.room,[this.slot]:[x,z,(r+1)%4]});
  }

  sharePayload(){
    const list=this.residents.slice(this.catIndex).concat(this.residents.slice(0,this.catIndex));
    return require('../core/room-card').payload({
      room:this.room,slots:this.decor.slots,residents:list,crowned:this.crowned
    });
  }

  shareRoom(){
    this.notice='点右上角菜单，分享已保存的工位';
    try{
      if(wx.shareAppMessage){
        wx.shareAppMessage(this.sharePayload());
        this.notice='';
      }
    }catch(_){ /* The system menu also uses sharePayload. */ }
  }

  openToys(){
    this.playMode=true;
    this.slot=null;
    this.preview=null;
    this.notice='';
  }

  setToy(toy){
    if(toy&&this.high<toy.score){
      this.notice='限时抓猫单局抓 '+toy.score+' 只解锁';
      return;
    }
    const next=company.withToy(this.room,toy&&toy.id);
    if(!next){this.notice='请先留出 2 × 2 空地';return;}
    if(toy&&this.room.play===toy.id)return this.invite();
    if(!toy&&!this.room.toy){this.notice='还没摆放玩具';return;}
    this.change(next);
    if(this.room===next&&toy&&!this.still)this.invite();
  }

  invite(){
    if(!this.room.toy){this.notice='先选一件玩具';return;}
    if(this.still){this.notice='已开启减弱动效';return;}
    if(this.visitor.playTime!==null){this.notice='猫咪正在玩耍';return;}
    this.notice=this.visitor.play()?'猫咪来啦！':'留出一条通往玩具的路吧';
  }

  select(slot) {
    this.playMode=false;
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
    const hit=super.findTouchTarget(x,y);
    if(this.picker)return hit&&hit.name.startsWith('pick-')?hit:null;
    if(hit&&!hit.slot)return hit;
    let closest=null, distance=Infinity;
    for(const t of this.hotspots||[]){
      const dx=x-t.x-t.w/2,dy=y-t.y-t.h/2;
      if(Math.abs(dx)<=t.w/2&&Math.abs(dy)<=t.h/2&&dx*dx+dy*dy<distance){
        closest=t;
        distance=dx*dx+dy*dy;
      }
    }
    return closest;
  }

  onTouchStart(event) {
    const t=(event.changedTouches||event.touches||[])[0];
    if(!t||!this.cam)return;
    const {clientX:x,clientY:y}=t;
    const target=this.findTouchTarget(x,y);
    this.press={x,y,target,angle:this.angle,floor:this.cam.floor(x,y),
      slot:target&&company.sizes[target.slot]?target.slot:null};
  }

  onTouchMove(event) {
    const p=this.press,t=(event.changedTouches||event.touches||[])[0];
    if(!p||!t)return;
    const dx=t.clientX-p.x,dy=t.clientY-p.y;
    if(Math.abs(dx)+Math.abs(dy)>8)p.moved=true;
    if(!p.moved||this.preview||this.picker)return;
    if(p.slot){
      const [x,z,r]=this.room[p.slot],pos=this.cam.floor(t.clientX,t.clientY);
      const move=[x+Math.round(pos[0]-p.floor[0]),z+Math.round(pos[1]-p.floor[1]),r];
      this.drag={...this.room,[p.slot]:move};
      this.invalid=!company.valid(this.drag)||(!company.accessible(this.drag)&&company.accessible(this.room));
      this.playMode=p.slot.startsWith('toy');
      this.dragSlot=p.slot;
      this.slot=this.playMode?null:p.slot;
      this.notice=this.invalid?'位置不可用 · 松手还原':'松手放置';
    }else if(this.photo||!p.target||p.target.slot){
      this.angle=Math.max(.12,Math.min(1.33,p.angle+dx/this.layout.w*1.85));
    }
    this.app.render();
  }

  onTouchCancel(){
    this.press=null;
    this.drag=null;
    this.notice='';
  }

  onTouchEnd(event){
    const p=this.press,t=(event.changedTouches||[])[0];
    this.press=null;
    if(!t||!p){this.onTouchCancel();return;}
    if(this.picker){
      if(!p.moved&&p.target&&p.target===this.findTouchTarget(t.clientX,t.clientY))p.target.onTap();
      this.picker=false;
    }else if(this.drag){
      const next=this.drag;
      this.drag=null;
      this.change(this.playMode?company.withToy(next,next[company.kindKey(this.dragSlot)]):next);
    }else if(!p.moved){
      if(p.target&&p.target===this.findTouchTarget(t.clientX,t.clientY))p.target.onTap();
      else if(!p.target&&!this.preview){
        const [x,z]=p.floor.map(Math.floor);
        if(x>=0&&x<10&&z>=0&&z<8&&!this.still){
          this.notice=this.visitor.call(z*10+x)?'猫咪过来啦':'这里过不去';
        }else this.select(null);
      }
    }
    if(this.alive)this.app.render();
  }

  render(ctx){
    this.clearTouchables();
    this.hotspots=[];
    const {w,h}=this.layout,safe=this.app.systemInfo.safeArea||{};
    let menu;
    try{menu=wx.getMenuButtonBoundingClientRect();}catch(_){}
    const top=Math.max(safe.top||0,menu?menu.top-5:0)+2;
    const line=Math.max(top+50,menu?menu.bottom+8:0);
    const bottom=Math.min(h,safe.bottom||h)-8;
    const left=12,width=w-24,mid=w/2;
    const compact=h<700;
    const bar=bottom-46,themeY=bar-(compact?62:76);
    const slots={...this.decor.slots},preview=this.preview;
    if(preview)(this.slot?[this.slot]:SLOTS).forEach(k=>slots[k]=preview.id);
    const dark=life.darkRoom(slots,this.room);
    const cam=this.cam=camera(w,h,this.angle,this.photo?h*.92:themeY-17,this.room.toy||this.photo);
    cam.dark=dark;
    if(this.room.autoLight)cam.daylight=life.daylight();
    cam.crowned=this.crowned;
    cam.owner=this.owner;
    cam.street=preview&&(!this.slot||this.slot==='wall')?null:this.street;
    cam.crystals=this.crystals;
    cam.grid=this.drag&&(this.playMode?this.dragSlot:this.slot);
    cam.invalid=this.invalid;
    if(!this.drag)life.populate(cam,this.images,this.residents,this.catIndex,this.visitor,this.clock,
      this.clock<this.waveUntil?'cat':null,this.reactionBond);
    const points=drawOffice(ctx,{camera:cam,x:0,y:0,w,h},slots,this.angle,this.drag||this.room,{sleep:false});
    if(this.moved>=3){
      const [x,y]=points.wall;
      for(let i=-3;i<=3;i++){
        const px=x+i*15,py=y-34-Math.abs(i)*3;
        ctx.fillStyle=['#FF7868','#FFDA68','#58D1B4'][Math.abs(i)%3];
        ctx.beginPath();ctx.moveTo(px-7,py);ctx.lineTo(px+7,py);ctx.lineTo(px,py+14);ctx.fill();
      }
    }
    if(this.images.moving&&!cam.street){
      const [x,y]=points.wall;
      ctx.drawImage(this.images.moving,x-44,y-22,88,44);
    }
    if(Number.isInteger(this.badge)){
      const [x,y]=points.wall;
      box(ctx,x-19,y+22,38,20,9,'#FFE08B');
      this.drawText(ctx,require('../core/weekly').medals[this.badge],x,y+32,{size:12,bold:true});
    }
    if(this.images.photo){
      const [x,y]=points.desk;
      box(ctx,x+29,y+6,34,36,4,'#FFF2CA');
      ctx.drawImage(this.images.photo,x+30,y+7,32,32);
    }
    life.light(ctx,w,h,cam);
    if(this.photo){
      this.addTouchable({name:'exitPhoto',x:0,y:0,w,h,onTap:()=>{this.photo=false;}});
      return;
    }
    const text=(s,x,y,size=14,color='#54321E')=>this.drawText(ctx,s,x,y,{size,color,bold:true});
    const tap=(name,x,y,w,h,onTap)=>this.addTouchable({name,x,y,w,h,onTap});
    const pill=(key,label,x,y,bw,action,primary=false)=>{
      const down=this.press&&this.press.target&&this.press.target.name===key;
      box(ctx,x,y+5,bw,38,18,'rgba(87,41,23,.48)');
      box(ctx,x,y+(down?4:1),bw,38,18,primary?gradient(ctx,y,40,'#FFE591','#FFAA42'):'#FFF8E9');
      text(label,x+bw/2,y+(down?23:20),bw<80?13:15);
      tap(key,x,y,bw,44,action);
    };
    if(!preview){
      for(const slot of [...SLOTS,...company.toySlots.filter(k=>points[k])]){
        const [x,y]=points[slot];
        const size=Math.min(w*.2,slot==='floor'?46:72);
        const hit={slot,name:slot,x:Math.max(0,Math.min(w-size,x-size/2)),
          y:Math.max(line+(x>=w-178?96:46)-size/2,Math.min(themeY-48-size/2,y-size/2)),w:size,h:size,onTap:()=>{
            if(!slot.startsWith('toy'))return this.select(slot);
            this.openToys();
            this.setToy(toys.find(t=>t.id===this.room[company.kindKey(slot)]));
          }};
        this.hotspots.push(hit);
        this.touchables.push(hit);
        if(this.slot===slot&&!this.drag){
          box(ctx,x-12,y-12,24,24,12,'#FFAF38');
          text('✓',x,y,15,'white');
        }
      }
      if(points.cat&&!this.hotspots.some(t=>t.slot!=='floor'&&Math.abs(points.cat[0]-t.x-t.w/2)<t.w/2&&Math.abs(points.cat[1]-t.y-t.h/2)<t.h/2)){
        const [x,y]=points.cat;
        tap('cat',Math.max(0,Math.min(w-50,x-25)),Math.max(top,Math.min(bottom-50,y-25)),50,50,()=>{
          this.notice=life.greet(this.residents[this.catIndex]);
          this.reactionBond=life.bond(this.residents[this.catIndex]);
          this.refresh();
          if(!this.still)this.waveUntil=this.clock+1100;
        });
      }
    }
    pill('back','‹ 返回',left,top,64,()=>{
      if(preview){this.preview=null;this.notice='';}
      else if(this.guest)this.goCafe();
      else this.app.navigateTo('home',{replace:true});
    });
    const coinsW=Math.min(116,(menu?menu.left:w-96)-left-76);
    box(ctx,left+72,top+2,coinsW,36,18,'rgba(75,42,36,.78)');
    text('金币 '+this.coins,left+72+coinsW/2,top+20,14,'#FFE5A2');
    if(!preview)pill('company','Lv.'+this.stats.level+'  '+company.rooms[this.index]+' ›',left,line,146,()=>{
      if(!preview)this.app.navigateTo('company',{replace:true,query:{directory:true,room:this.index}});
    });
    if(!preview){
      if(!this.undo.length&&w>=310)pill('street','猫街共建',left+152,line,Math.min(100,w-246),()=>{
        this.app.navigateTo('street',{replace:true,query:{room:this.index}});
      },true);
      pill('crew','搭班',w-178,line+47,74,()=>{
        this.app.navigateTo('crew',{replace:true,query:{room:this.index,play:this.playMode,guest:this.guest?.id}});
      },true);
      pill('photo','取景',left,line+47,64,()=>{
        this.photo=true;
        if(wx.showToast)wx.showToast({title:'横滑换角度，轻点退出',icon:'none',duration:1400});
      });
      pill('lighting',this.room.autoLight?'随时间':this.room.night?'自动光':dark?'日光':'夜灯',w-76,line,64,()=>{
        if(this.room.autoLight){
          const {autoLight,...normal}=this.room;
          this.change({...normal,night:false});
        }else if(this.room.night)this.change({...this.room,autoLight:true});
        else this.change({...this.room,night:true});
      });
      pill('pin',this.pinned===this.index?'还原首页':'设为首页',w-94,line+47,82,()=>{
        const next=this.pinned===this.index?-1:this.index;
        if(!Storage.set('roomOnHome',next)){this.notice='保存失败，请重试';return;}
        this.pinned=next;
        this.notice=next===-1?'已恢复经典首页':'已设为首页 · 布局同步更新';
      });
      if(this.undo.length)pill('undo','撤销',w-145,line,61,()=>this.change(this.undo[this.undo.length-1],true));
    }
    const news=this.clock<this.newsUntil&&!preview&&!this.drag?this.crewNews:'';
    if(this.playMode){
      const gap=7,bw=(width-gap*2)/3,bh=bar-themeY-9;
      box(ctx,left,themeY-39,width-79,32,16,'rgba(63,35,37,.8)');
      box(ctx,w-left-73,themeY-39,73,32,16,'#26634A');
      text('换猫 ›',w-left-36,themeY-23,13,'white');
      tap('cycle',w-left-73,themeY-45,73,44,()=>{
        if(this.residents.length===1){this.notice='在主线认识更多猫咪吧';return;}
        const next=(this.catIndex+1)%this.residents.length;
        const key=this.residents[next];
        if(!require('../core/crew').assign(this.index,0,key,true)){this.notice='保存失败，请重试';return;}
        this.catIndex=next;
        this.visitor.cancelVisit();
        this.notice='已换猫 · 亲密度 '+life.bond(key);
        this.waveUntil=0;
        require('../core/audio').playCatSfx(key);
      });
      text(news||this.notice||(this.room.toy?'拖动摆放 · 点玩具呼唤猫咪':'限时抓猫最佳 '+this.high+' 只'),mid-39,themeY-23,12,'#fff6e4');
      toys.forEach((toy,i)=>{
        const x=left+i*(bw+gap),active=this.room.play===toy.id,locked=this.high<toy.score;
        box(ctx,x,themeY+4,bw,bh,15,active?'#a34b12':'#694731');
        box(ctx,x,themeY,bw,bh,15,active?gradient(ctx,themeY,bh,'#ffed98','#ffb54b'):locked?'#ebdfd5':'#fffae8');
        text(toy.name,x+bw/2,themeY+bh*.32,16);
        const placed=company.toySlots.some(k=>this.room[company.kindKey(k)]===toy.id);
        text(active?'玩一次 ›':placed?'已摆放 ›':locked?'抓 '+toy.score+' 只解锁':'摆放 ›',x+bw/2,themeY+bh*.72,12,locked?'#764e38':'#235745');
        tap(toy.id,x,themeY,bw,bh,()=>this.setToy(toy));
      });
      pill('styles','‹ 换装',left,bar,bw,()=>{this.playMode=false;this.notice='';});
      pill('stow',this.room.play?'收起'+toys.find(t=>t.id===this.room.play).name:'收纳',mid-bw/2,bar,bw,()=>this.setToy(null));
      pill('sprint','限时抓猫 ›',left+2*(bw+gap),bar,bw,()=>this.app.navigateTo('sprint',{replace:true}),true);
      return;
    }
    const movable=!!company.sizes[this.slot];
    const hint=news||this.notice||(preview?'预览 · '+preview.name+(this.slot?' · 单买'+NAMES[this.slot]:' · 整套'):
      this.slot?NAMES[this.slot]+(movable?' · 拖动摆放，点下方换款':' · 点下方换款'):
      this.guest?this.guest.name+'喜欢'+STYLES[this.guest.style]+NAMES[this.guest.slot]:'拖家具布置 · 滑空处转视角');
    const group=THEMES.slice(this.themePage*3,this.themePage*3+3);
    const gap=7,tw=(width-2*gap)/3;
    const banner=width-92;
    const label=hint.length*12>banner-6?11:12;
    box(ctx,left,themeY-39,banner,32,16,'rgba(63,35,37,.78)');
    text(hint,left+banner/2,themeY-23,Math.min(label,(banner-6)/hint.length),'#FFF8E8');
    box(ctx,w-left-86,themeY-39,86,32,16,'#286454');
    text('主题 '+(this.themePage+1)+'/3 ›',w-left-43,themeY-23,13,'#fff7dc');
    tap('nextThemes',w-left-86,themeY-45,86,44,()=>{
      this.themePage=(this.themePage+1)%Math.ceil(THEMES.length/3);
      this.preview=null;this.notice='';
    });
    group.forEach((theme,i)=>{
      const x=left+(i+(3-group.length)/2)*(tw+gap),pal=palettes[theme.id],bh=bar-themeY-9;
      const price=priceFor(this.decor,theme,this.slot);
      const active=this.slot?slots[this.slot]===theme.id:SLOTS.every(k=>slots[k]===theme.id);
      box(ctx,x,themeY+3,tw,bh,16,'rgba(65,33,25,.55)');
      box(ctx,x,themeY,tw,bh,16,active?'#FFB02D':'#FFF7DE');
      box(ctx,x+3,themeY+3,tw-6,bh-6,13,gradient(ctx,themeY,bh,pal.wall,pal.side));
      const ink=['space','arcade','night'].includes(theme.id)?'#FFFFFF':pal.ink;
      text(theme.name,x+tw/2,themeY+bh*.33,compact?14:16,ink);
      text(preview&&preview.id===theme.id?'预览中':price?price+' 金币':active?'✓ 使用中':'换上',x+tw/2,themeY+bh*.71,12,ink);
      tap(theme.id,x,themeY,tw,bh,()=>this.choose(theme));
    });
    if(preview){
      const bw=(width-gap)/2;
      pill('cancel','取消预览',left,bar,bw,()=>{this.preview=null;this.notice='';});
      pill('buy','购买 · '+preview.price+' 金币',left+bw+gap,bar,bw,()=>this.purchase(),true);
    }else{
      const bw=(width-gap*2)/3;
      pill('slot',this.slot?NAMES[this.slot]+' ›':'选家具 ›',left,bar,bw,()=>{this.picker=true;});
      pill('rotate',movable?'旋转 90°':'猫咪玩具',mid-bw/2,bar,bw,()=>{
        if(!movable)this.openToys();
        else this.rotate();
      });
      pill('cafe',this.guest?'去邀请':'茶水间 ›',left+2*(bw+gap),bar,bw,()=>this.goCafe(),true);
      if(this.picker){
        ctx.fillStyle='rgba(30,18,38,.32)';
        ctx.fillRect(0,0,w,h);
        box(ctx,6,bar-182,w-12,h-bar+210,24,'#FFF2D9');
        text('布置工位',mid,bar-160,16);
        pill('pick-reset','恢复布局',left,bar-131,bw,()=>{this.change(company.defaults());this.slot=null;});
        pill('pick-toys','猫咪玩具',mid-bw/2,bar-131,bw,()=>this.openToys());
        pill('pick-share','邀请参观',left+2*(bw+gap),bar-131,bw,()=>this.shareRoom(),true);
        [null,...SLOTS].forEach((slot,i)=>{
          pill('pick-'+i,NAMES[slot]||'整套',left+i%3*(bw+gap),bar-74+Math.floor(i/3)*50,bw,()=>{
            this.slot=slot;
            this.notice='';
          },slot===(this.slot||null));
        });
      }
    }
  }

  goCafe(){
    this.app.navigateTo('cafe',{query:{cat:this.query.guest},replace:true});
  }
}
module.exports=DecorPage;
