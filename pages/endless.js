const { CollectionPage, box, gradient } = require('./collection');
const tower = require('../core/endless');
const { KIT_ASSET_PATHS } = require('../data/kit-assets');
const { playSfx } = require('../core/audio');

const ivory = '#FFF7E5';
const gold = '#FFDA85';
const lilac = '#D3D5FF';
const ink = '#302453';

class EndlessPage extends CollectionPage {
  onLoad() {
    this.state = tower.read();
    this.run = this.state.active;
    if (this.state.failed) this.error = '存档不可用，点击重试';
    this.choice = null;
    return this.loadArt('kit',KIT_ASSET_PATHS,['tower','goods','star','champion']);
  }

  sharePayload() {
    return {
      title: '无尽挑战 · 我守住了 ' + this.state.best + ' 层办公室，你能守几层？',
      query: 'endless=1',
    };
  }

  enter() {
    if (this.state.failed) return this.go('endless');
    let state = this.state;
    if (!this.run || this.run.phase === 'over') state = tower.start();
    else if (this.run.phase === 'pick') {
      if (!this.choice) return;
      state = tower.choose(this.run,this.choice);
    }
    if (!state) {
      this.error = '保存失败，请重试';
      return;
    }
    playSfx('click');
    this.app.navigateTo('game',{ query:{ mode:'endless' }, replace:true });
  }

  button(ctx,x,y,w,label,press,primary=true) {
    box(ctx,x,y+4,w,44,18,primary?'#B46722':'#161337');
    box(ctx,x,y,w,44,18,primary?gradient(ctx,y,44,'#FFE791','#FFAC3F'):'#49437A');
    this.text(ctx,label,x+w/2,y+21,w>160?17:14,primary?'#593213':ivory);
    if (press) this.addTouchable({x,y,w,h:48,onTap:press});
  }

  perk(ctx,id,x,y,width,h) {
    const [name,desc,cap,icon] = tower.perks[id];
    const selected = this.choice === id;
    const compact = width < 345 || h < 84;
    box(ctx,x,y,width,h,17,selected?'#FFC159':'#7469A5');
    box(ctx,x+3,y+3,width-6,h-6,14,selected?'#FFF3D9':'#383260');
    const size = Math.min(compact?43:60,h-14);
    const sheet = this.images.goods;
    const pos = ['fish','coffee','steel','box'].indexOf(icon);
    if (sheet && pos >= 0) {
      const sw = sheet.width/2, sh = sheet.height/2;
      ctx.drawImage(sheet,(pos%2)*sw,Math.floor(pos/2)*sh,sw,sh,x+9,y+(h-size)/2,size,size);
    } else this.text(ctx,'↶',x+9+size/2,y+h/2,31,selected?ink:gold);
    const tx=x+size+18;
    this.text(ctx,name,tx,y+h*.34,compact?16:19,selected?ink:ivory,'left');
    this.text(ctx,desc,tx,y+h*.69,compact?12:14,selected?'#67492C':lilac,'left',false);
    const status=cap?'强化 '+((this.run.buffs[id]||0)+1)+'/'+cap:'单层';
    this.text(ctx,status,x+width-14,y+h*.33,12,selected?'#93410F':gold,'right');
    this.addTouchable({x,y,w:width,h,onTap:()=>{this.choice=id;playSfx('click');}});
  }

  render(ctx) {
    const { nav, w, width, left, space, small } = this.layout;
    this.header(ctx,'无尽挑战',()=>this.go('arcade'),'#130F34','#322054');
    const mid=w/2;
    const run=this.run;
    const pick=run && run.phase==='pick';
    const over=run && run.phase==='over';
    const playing=run && run.phase==='playing';
    const hero=Math.min(width*.415,space*.233);
    const cy=nav+hero;
    const gap=small?7:11;
    const next = tower.template(run?run.seed:1, pick?run.floor+1:playing?run.floor:1);
    const bottom=nav+space-50;
    ctx.save();
    box(ctx,left,nav,width,hero,20,'#241B50');
    ctx.clip();
    const img=this.images.tower;
    if (img) {
      const scale=Math.max(width/img.width,hero/img.height);
      const sw=width/scale,sh=hero/scale;
      ctx.drawImage(img,(img.width-sw)*.65,(img.height-sh)/2,sw,sh,left,nav,width,hero);
    }
    ctx.restore();
    const heading=pick?'守住第 '+run.floor+' 层':over?'本轮结束':playing?'第 '+run.floor+' 层':'今晚谁也';
    const sub=pick?'选择一项强化':over?'守住 '+(run.floor-1)+' 层':playing?run.zone:'别想走！';
    this.text(ctx,heading,left+16,nav+hero*.34,small?22:26,ivory,'left');
    this.text(ctx,sub,left+16,nav+hero*.68,small?20:24,gold,'left');
    const lineH=small?37:53;
    const start=cy+lineH;
    const end=bottom-gap;
    if (pick) {
      const line=run.newTitle?'解锁称号 · '+tower.title(this.state.best):
        '下层 · '+next.zone+(next.boss?'主管战':'')+'    携带 '+run.carry+' 箱';
      this.text(ctx,line,mid,cy+lineH/2,small?13:15,gold);
      const cardH=(end-start-gap*2)/3;
      run.options.forEach((id,i)=>this.perk(ctx,id,left,start+i*(cardH+gap),width,cardH));
      this.button(ctx,left,bottom,width,this.error || (this.choice?'带上强化，前往第 '+(run.floor+1)+' 层':'请先选择一项强化'),
        this.choice?()=>this.enter():null,!!this.choice);
      return;
    }
    const info=over?run.reason:playing?'已走 '+(run.match?run.match.snapshot.turn:0)+' 步 · 额外携带 '+run.carry+' 箱':'每 5 层主管战 · 每 10 层换区域';
    this.text(ctx,info,mid,cy+lineH/2,small?13:15,gold);
    const bh=end-start;
    box(ctx,left,start,width,bh,20,'#443875');
    if(this.records) {
      this.text(ctx,'本机前五名',mid,start+bh*.12,19,gold);
      for(let i=0;i<5;i++) {
        const r=this.state.records[i],y=start+bh*(.28+i*.15);
        this.text(ctx,'#'+(i+1),left+32,y,15,i<3?gold:lilac);
        this.text(ctx,r?'第 '+r.id+' 轮    守住 '+r.cleared+' 层    '+r.moves+' 步':'等待挑战',mid+11,y,small?13:15,ivory);
      }
    } else {
      const tx=left+width*.62;
      const size=Math.min(width*.25,bh*.32);
      if (this.images.champion) ctx.drawImage(this.images.champion,left+width*.2-size/2,start+bh*.21-size/2,size,size);
      this.text(ctx,'最高守住 '+this.state.best+' 层',tx,start+bh*.15,small?19:23,ivory);
      this.text(ctx,tower.title(this.state.best),tx,start+bh*.29,15,gold);
      const lines=playing?[
        ['本层目标',run.map.limit?run.map.limit+' 步内围住所有猫':run.map.boss?'拦住主管和同事':'围住全部猫咪'],
        ['本轮强化',Object.keys(run.buffs).length>3 ? Object.keys(run.buffs).length+' 种常驻强化' : Object.entries(run.buffs).map(([id,n])=>tower.perks[id][0].slice(0,2)+n).join(' ') || '通关后选择'],
        ['临时补给',run.once?tower.perks[run.once][1]:'暂无单层强化'],
      ]:over?[
        ['挑战记录','第 '+run.id+' 轮 · 共 '+run.moves+' 步'],
        ['最后区域',run.zone+' · 第 '+run.floor+' 层'],
        ['重新出发','新地图，重新选择强化'],
      ]:[
        ['逐层围堵','三选一强化，最多带走 2 箱'],
        ['独立补给','不消耗背包，退出可续玩'],
        ['专属称号','守住 5、10、20、30 层解锁'],
      ];
      lines.forEach(([key,value],i)=>{
        const y=start+bh*(.49+i*.19);
        box(ctx,left+10,y-bh*.08,width-20,bh*.16,12,'#30295A');
        this.text(ctx,key,left+20,y,small?12:14,gold,'left');
        const size=Math.min(small?12:14,Math.floor((width-106)/value.replace(/[ 0-9]/g,'').length));
        this.text(ctx,value,left+width-19,y,Math.max(10,size),ivory,'right',false);
      });
    }
    const bw=small?92:104;
    this.button(ctx,left,bottom,bw,this.records?'返回大厅':'本机排行',()=>{this.records=!this.records;},false);
    this.button(ctx,left+bw+gap,bottom,width-bw-gap,this.error || (playing?'继续挑战':over?'再来一轮':'从第 1 层开始'),()=>this.enter());
  }
}
module.exports = EndlessPage;
