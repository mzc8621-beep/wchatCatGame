const {CollectionPage,box}=require('./collection');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const game=require('../core/escape');
class Escape extends CollectionPage{
  onLoad(){
    return this.loadArt('kit',KIT_ASSET_PATHS,['portrait_flash','portrait_gold']);
  }
  start(l,path){
    this.level=l;
    this.tip='';
    this.frames=path?game.replay(l,path):null;
    this.index=0;
    this.path=[];
    this.dash=false;
    this.state=game.initial(l);
  }
  move(d){
    const m=this.dash?2*d:d;
    const n=game.turn(this.level,this.state,m);
    if(!n){this.tip='此处无法通过';return;}
    this.tip='';
    this.path.push(m);
    this.state=n;
    this.dash=false;
    if(n.status==='won')game.record(this.level.id,this.path);
  }
  undo(){
    this.path.pop();
    const frames=game.replay(this.level,this.path);
    this.state=frames[frames.length-1];
    this.dash=false;
    this.tip='';
  }
  render(ctx){
    const {nav,left,width,w,space,small}=this.layout;
    const mid=w/2,y=nav+space-48,l=this.level;
    this.header(ctx,'反向逃脱',()=>l?this.level=null:this.go('arcade'),'#103349','#22675F');
    const row=(labels,actions,top,active=0)=>{
      const step=(width+6)/labels.length;
      labels.forEach((label,i)=>{
        const x=left+i*step;
        box(ctx,x,top,step-6,44,15,i===active?'#FFCE75':'#164353');
        this.text(ctx,label,x+(step-6)/2,top+22,small?14:16,i===active?'#6B3217':'#FFEFD4');
        this.addTouchable({x,y:top,w:step-6,h:44,onTap:actions[i]});
      });
    };
    if(!l){
      const rules=['黑闪先走一步，可等待或每局冲刺一次。','金总随后沿蓝格巡逻，碰面即被抓。','双数回合在原位留箱，主管可跨箱。','拿到文件、到达指定回合后才可出门。'];
      rules.forEach((t,i)=>this.text(ctx,t,mid,nav+17+i*26,small?13:15,i?'white':'#FFDF85'));
      const group=this.advanced?1:0;
      row(['常规巡逻','交替闸机'],[()=>this.advanced=false,()=>this.advanced=true],nav+111,group);
      const step=(space-169)/5;
      game.levels.slice(group*5,group*5+5).forEach((level,j)=>{
        const i=level.id,best=game.best(i);
        const top=nav+169+j*step;
        const names=[(i+1)+' · '+level.name+(best?'':'   '+level.limit+' 回合')];
        const actions=[()=>{this.start(level);this.tip='';}];
        if(best){names.push('回放 '+best.length+' 步');actions.push(()=>this.start(level,best));}
        row(names,actions,top);
      });
      return;
    }
    const s=this.frames?this.frames[this.index]:this.state;
    this.text(ctx,l.name+'   '+s.time+' / '+l.limit+' 回合',mid,nav+18,18,'#FFDF89');
    const goal=(!s.file?'先取文件  ':'')+(l.hold>s.time?'第 '+l.hold+' 回合起可离开':'');
    this.text(ctx,s.status==='playing'?goal||'避开金总，前往出口':s.status==='won'?'成功下班！':s.status,mid,nav+47,15,'white');
    const size=Math.min(width,space-204);
    const step=size/5;
    for(let i=0;i<25;i++){
      const x=mid-size/2+i%5*step,top=nav+70+Math.floor(i/5)*step;
      const [color,label]=l.walls.includes(i)?['#4C3D45','']:s.boxes.includes(i)?['#E69F59','箱']:
        i===l.exit?['#76DDA2','出口']:i===l.file&&!s.file?['#FFE186','文件']:l.route.includes(i)?['#86CDEE','巡']:['#FFE4C1',''];
      const gate=l.gates.includes(i)&&!s.boxes.includes(i);
      const closed=game.closed(l,i,s.time+1);
      box(ctx,x+1,top+1,step-2,step-2,9,gate?(closed?'#FC916D':'#9EE8D9'):color);
      const img=i===s.boss?this.images.portrait_gold:i===s.cat?this.images.portrait_flash:null;
      if(img)ctx.drawImage(img,x+2,top+2,step-4,step-4);
      else this.text(ctx,i===s.boss?'主管':i===s.cat?'我':gate?(closed?'关':'开'):label,x+step/2,top+step/2,14,'#553226');
    }
    const cy=(nav+70+size+y-48)/2;
    if(this.frames){
      this.text(ctx,'个人最佳 · 第 '+this.index+' 步',mid,cy,15,'white');
      row(['上一步','下一步'],[()=>this.index=Math.max(0,this.index-1),()=>this.index=Math.min(this.frames.length-1,this.index+1)],y-48);
      row(['亲自挑战'],[()=>this.start(l)],y);
    }else if(s.status==='playing'){
      this.text(ctx,this.tip||(this.dash?'选择方向，直走两格':l.gates.length?'闸门每步切换 · 红关绿开，可等待':'选择方向移动一格'),mid,cy,14,'#FFEEBD');
      row(['左','上','下','右'],[-1,-5,5,1].map(d=>()=>this.move(d)),y-48,-1);
      row(['等待',s.used?'已冲刺':this.dash?'取消':'冲刺','撤回'],[()=>this.move(0),()=>{this.dash=!s.used&&!this.dash;this.tip='';},()=>this.undo()],y,1);
    }else{
      row(['重试','返回选关'],[()=>this.start(l),()=>this.level=null],y);
      if(s.status!=='won')row(['撤回最后一步'],[()=>this.undo()],y-48);
    }
  }
}
module.exports=Escape;
