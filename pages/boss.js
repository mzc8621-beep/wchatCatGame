const Story=require('./story');
const {box,gradient}=require('./collection');
const {GameEngine}=require('../core/game-engine');
const {stages,progress,record}=require('../core/boss');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {MATCH_ASSET_PATHS}=require('../data/match-assets');
const {ensurePacks}=require('../core/packs');
const {loadImages}=require('../core/assets');
const {playSfx}=require('../core/audio');

class Boss extends Story {
  async onLoad(){
    this.stats=progress();
    this.onResize();
    const {box,plant,chair,exit}=MATCH_ASSET_PATHS;
    try{
      await ensurePacks(['match']);
      this.images=await loadImages({box,plant,chair,exit});
    }catch(_){ /* Use labels if the scenery pack is offline. */ }
    if(this.alive)return this.loadArt('kit',KIT_ASSET_PATHS,['portrait_tiger','portrait_flash','champion']);
  }

  start(index){
    if(index && !this.stats.scores[index-1])return;
    this.index=index;
    this.engine=new GameEngine(stages[index],{simulate:true});
    this.notice='';
    this.unsaved=false;
    playSfx('boss');
  }

  save(){
    this.unsaved=!record(this.engine);
    if(!this.unsaved)this.stats=progress();
  }

  place(row,col){
    const e=this.engine;
    if(e.status!=='playing')return;
    const result=e.placeObstacle(row,col);
    if(!result.ok){this.notice=result.reason;return;}
    const has=kind=>result.events.some(ev=>ev.kind===kind);
    this.notice=has('backup')?'黑闪到场，每逢第 4 步连走两格':
      has('blockedBackup')?'增援已拦截！':has('smash')?'虎哥撞碎了箱子，技能已用完':'';
    if(e.status==='won')this.save();
    playSfx(e.status==='won'?'win':e.status==='lost'?'lose':has('smash')?'smash':'place');
  }

  board(ctx,y,size){
    const e=this.engine,step=size/e.rows,ox=(this.layout.w-size)/2;
    const backup=e.level.reinforcement;
    box(ctx,ox-6,y-6,size+12,size+14,16,'#B55F3A');
    for(let r=0;r<e.rows;r++)for(let c=0;c<e.cols;c++){
      const k=r+','+c,x=ox+c*step,top=y+r*step;
      const cat=e.cats.find(a=>a.row===r&&a.col===c);
      const alert=backup&&e.turn<backup.turn&&k===backup.pos.join(',');
      const [color,icon,label]=cat?['#ffcc74',cat.type==='black'?'portrait_flash':'portrait_tiger',cat.type==='black'?'闪':'虎']:
        e.walls.has(k)?['#c58a60',(r+c)%2?'plant':'chair','墙']:
        e.playerBlocks.has(k)?['#ffc77a','box','箱']:
        e.exitSet.has(k)?['#6de4b6','exit','出口']:
        alert?['#ba91ff',null,'援 '+(backup.turn-e.turn)]:['#ffeac6',null,''];
      box(ctx,x+1,top+1,step-2,step-2,6,color);
      if(this.images[icon])ctx.drawImage(this.images[icon],x+1,top+1,step-2,step-2);
      else this.text(ctx,label,x+step/2,top+step/2,Math.min(15,step*.3),'#482143');
      if(e.status==='playing')this.addTouchable({x,y:top,w:step,h:step,onTap:()=>this.place(r,c)});
    }
  }

  render(ctx){
    const {w,nav,space,left,width,small}=this.layout;
    const mid=w/2,bottom=nav+space-50,bw=(width-10)/2;
    const e=this.engine;
    this.header(ctx,'猫王挑战',()=>{if(e)this.engine=null;else this.go('arcade');},'#401E50','#1C1838');
    if(!this.ready){
      this.text(ctx,'准备擂台…',mid,nav+space/2,18,'#FFF2BF');
      return;
    }
    if(!e){
      const h=space*.33;
      box(ctx,left,nav,width,h,24,gradient(ctx,nav,h,'#A84C46','#783455'));
      const size=Math.min(h,width*.44);
      if(this.images.portrait_tiger)ctx.drawImage(this.images.portrait_tiger,left+width-size,nav+(h-size)/2,size,size);
      this.text(ctx,'虎哥守擂',left+18,nav+h*.33,small?23:28,'#FFDB80','left');
      this.text(ctx,'三场全胜',left+18,nav+h*.58,16,'#FFF4CD','left');
      this.text(ctx,'解锁工位金冠',left+18,nav+h*.76,14,'#FFF4CD','left');
      const gap=(bottom-nav-h-14)/3;
      stages.forEach((stage,i)=>{
        const y=nav+h+8+i*gap,locked=i&&!this.stats.scores[i-1];
        box(ctx,left,y,width,gap-8,17,locked?'#463650':'#FFF1CD');
        this.text(ctx,'0'+(i+1)+'   '+stage.name,left+18,y+(gap-8)*.34,17,locked?'#D7BFD7':'#67292C','left');
        this.text(ctx,['堵住两处出口','提防一次破箱','阻止黑闪增援'][i],left+18,y+(gap-8)*.7,13,locked?'#D7BFD7':'#935F32','left');
        const best=this.stats.scores[i];
        this.text(ctx,best?'最佳 '+best+' 步':locked?'未解锁':'挑战 ›',left+width-18,y+(gap-8)/2,14,locked?'#DAC5CC':'#9C412D','right');
        if(!locked)this.addTouchable({name:'stage'+i,x:left,y,w:width,h:gap-8,onTap:()=>this.start(i)});
      });
      if(this.stats.crowned)this.button(ctx,left,bottom,width,'金冠已到手 · 去工位',()=>this.go('decor'),true);
      else this.text(ctx,'每场独立存成绩 · 不消耗仓库道具',mid,bottom+22,14,'#FFDCB0');
      return;
    }
    const size=Math.min(space-194,width-12),top=nav+79,won=e.status==='won',playing=e.status==='playing';
    this.text(ctx,e.level.name+'   ·   '+e.turn+' 步   ·   余 '+e.obstaclesLeft+' 箱',mid,nav+18,18,'#FFDC83');
    this.text(ctx,e.level.tip,mid,nav+50,small?13:16,'#FFF1CF');
    this.board(ctx,top,size);
    const hint=e.cats[0].charging?'虎哥正在蓄力，留意纸箱！':'点空格放箱，围住全部猫咪';
    const msg=playing?this.notice||hint:won?(this.unsaved?'保存失败，请重试':this.index===2?'挑战成功！工位已挂上金冠':'成功守住出口！'):e.message;
    const center=(top+size+bottom)/2;
    box(ctx,left,center-23,width,46,18,'#503057');
    this.text(ctx,msg,mid,center,small?13:16,'#FFE3A8');
    this.button(ctx,left,bottom,bw,playing?'撤回 '+e.undoLeft():'选场',()=>{
      if(playing)this.notice=e.undo()?'':'暂无可撤回操作';
      else this.engine=null;
    });
    this.button(ctx,left+bw+10,bottom,bw,!won?'重来':this.unsaved?'重试保存':this.index===2?'去工位':'下一场',()=>{
      if(!won)this.start(this.index);
      else if(this.unsaved)this.save();
      else if(this.index===2)this.go('decor');
      else this.start(this.index+1);
    },true);
  }
}
module.exports=Boss;
