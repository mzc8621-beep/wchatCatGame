const Boss=require('./boss');
const {box,gradient}=require('./collection');
const {GameEngine}=require('../core/game-engine');
const {stages,scores,record}=require('../core/mirror');
const {playSfx}=require('../core/audio');
const modes=['左右镜像','上下镜像','中心对称'];
class Mirror extends Boss{
  onLoad(){
    this.best=scores();
    return super.onLoad();
  }
  start(i){
    if(!stages[i]||(i&&!this.best[i-1]))return;
    this.index=i;
    this.engine=new GameEngine(stages[i],{simulate:true});
    this.unsaved=false;
    this.notice='';
  }
  save(){
    this.unsaved=!record(this.engine);
    if(!this.unsaved)this.best=scores();
  }
  place(r,c){
    const e=this.engine;
    if(e.status!=='playing')return;
    const res=e.placeObstacle(r,c);
    this.notice=res.ok?res.bonus:res.reason;
    if(e.status==='won')this.save();
    if(res.ok)playSfx(e.status==='won'?'win':e.status==='lost'?'lose':'place');
  }
  onTouchStart(event){
    super.onTouchStart(event);
    const i=this.touchables.indexOf(this.down)-1;
    if(!this.engine||this.engine.status!=='playing'||i<0||i>=25)return;
    const r=Math.floor(i/5),c=i%5;
    if(!this.engine.canPlaceOn(r,c).ok)return;
    this.preview=[[r,c],this.engine.mirrorCell(r,c)].filter(Boolean);
    this.app.render();
    this.down=this.touchables[i+1];
  }
  onTouchCancel(){
    const repaint=this.preview;
    this.preview=null;
    super.onTouchCancel();
    if(repaint&&this.alive)this.app.render();
  }
  onTouchEnd(event){
    // CollectionPage compares the pressed and released hit objects by identity.
    const pending=this.preview;
    this.preview=null;
    super.onTouchEnd(event);
    if(pending&&this.alive)this.app.render();
  }
  render(ctx){
    const {w,nav,space,left,width,small}=this.layout,mid=w/2;
    const e=this.engine,bottom=nav+space-50;
    this.header(ctx,'镜像仓库',()=>{
      if(e)this.engine=null;
      else this.app.navigateTo('levels',{replace:true,query:this.query.origin||{}});
    },'#213B67','#11263F');
    if(!this.ready)return;
    if(!e){
      const h=Math.min(205,space*.26),n=this.best.filter(Boolean).length;
      box(ctx,left,nav,width,h,21,gradient(ctx,nav,h,'#4BAFAE','#20667F'));
      const size=Math.min(width*.36,h*.91);
      if(this.images.portrait_flash)ctx.drawImage(this.images.portrait_flash,left+width-size,nav+h-size,size,size);
      this.text(ctx,n===9?'全仓通关！':'一箱变两箱',left+16,nav+h*.32,small?20:25,'#FFEA9A','left');
      this.text(ctx,'按住预览 · 松手放箱',left+16,nav+h*.61,14,'#FFFFFF','left');
      this.text(ctx,'通关 '+n+' / 9',left+16,nav+h*.82,14,'#D2FFF3','left');
      const gap=(space-h-48)/3,bw=(width-16)/3;
      modes.forEach((label,row)=>{
        const y=nav+h+row*gap+4;
        this.text(ctx,label,mid,y+16,15,'#FFE394');
        for(let col=0;col<3;col++){
          const i=row*3+col,x=left+col*(bw+8),open=!i||this.best[i-1],bh=gap-39;
          box(ctx,x,y+34,bw,bh,14,open?'#BF7842':'#233552');
          box(ctx,x,y+31,bw,bh,14,open?'#FFF0D0':'#375174');
          this.text(ctx,stages[i].name,x+bw/2,y+31+bh*.33,small?14:16,open?'#633919':'#EBF2FF');
          this.text(ctx,this.best[i]?'最佳 '+this.best[i]+' 步':open?'挑战 ›':'未解锁',x+bw/2,y+31+bh*.72,13,open?'#176655':'#D4DDEF');
          if(open)this.addTouchable({name:'stage'+i,x,y:y+31,w:bw,h:bh,onTap:()=>this.start(i)});
        }
      });
      this.text(ctx,n===9?'已解锁工位双晶吊饰 · 点击查看':'九关全通，解锁工位双晶吊饰',mid,bottom+32,13,'#C1E3F4');
      if(n===9)this.addTouchable({name:'reward',x:left,y:bottom+6,w:width,h:44,onTap:()=>this.go('decor')});
      return;
    }
    const playing=e.status==='playing',won=e.status==='won',bw=(width-10)/2;
    const size=Math.min(width-12,space-194),y=nav+79,step=size/5,ox=mid-size/2;
    this.text(ctx,e.level.name+'  ·  '+e.turn+' 步  ·  余 '+e.obstaclesLeft+' 箱',mid,nav+18,18,'#FFE398');
    this.text(ctx,modes[Math.floor(this.index/3)]+' · 镜像格被占时只放一箱',mid,nav+50,small?13:15,'#FFF3D1');
    this.board(ctx,y,size);
    ctx.save();
    ctx.strokeStyle='#6A38AB';ctx.lineWidth=3;
    ctx.beginPath();
    // Leave a gap over each token along the axis.
    if(this.index<6){
      for(let i=0;i<=5;i++){
        const t=i*step,d=step*.13;
        if(this.index<3){ctx.moveTo(mid,y+t-d);ctx.lineTo(mid,y+t+d);}
        else{ctx.moveTo(ox+t-d,y+size/2);ctx.lineTo(ox+t+d,y+size/2);}
      }
    }else{
      for(const a of [-1,1])for(const b of [-1,1]){
        ctx.moveTo(mid+a*step*.25,y+size/2+b*step*.4);
        ctx.lineTo(mid+a*step*.4,y+size/2+b*step*.4);
        ctx.lineTo(mid+a*step*.4,y+size/2+b*step*.25);
      }
    }
    ctx.stroke();
    for(const [r,c] of this.preview||[]){
      box(ctx,ox+c*step+2,y+r*step+2,step-4,step-4,6,'#116D77');
      if(this.images.box){
        const inset=step*.1;
        ctx.drawImage(this.images.box,ox+c*step+inset,y+r*step+inset,step-2*inset,step-2*inset);
      }else this.text(ctx,'箱',ox+(c+.5)*step,y+(r+.5)*step,19,'white');
    }
    ctx.restore();
    const hint=this.preview?'松手放 '+this.preview.length+' 箱，滑出取消':this.notice||'按住空格预览，围住所有猫';
    this.text(ctx,playing?hint:won?(this.unsaved?'保存失败，请重试':'成功围住！用时 '+e.turn+' 步'):e.message,mid,(y+size+bottom)/2,small?14:16,'#FFE4A2');
    this.button(ctx,left,bottom,bw,playing?'撤回 '+e.undoLeft():'选关',()=>{
      if(playing)this.notice=e.undo()?'':'暂无可撤回操作';
      else this.engine=null;
    });
    this.button(ctx,left+bw+10,bottom,bw,!won?'重来':this.unsaved?'重试保存':this.index===8?'查看成绩':'下一关',()=>{
      if(!won)this.start(this.index);
      else if(this.unsaved)this.save();
      else if(this.index===8)this.engine=null;
      else this.start(this.index+1);
    },true);
  }
}
module.exports=Mirror;
