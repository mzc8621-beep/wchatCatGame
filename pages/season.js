const Story=require('./story');
const season=require('../core/season');
const {GameEngine}=require('../core/game-engine');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {box}=require('./collection');

class Season extends Story{
  onLoad(){
    this.stats=season.progress();
    return this.loadArt('kit',KIT_ASSET_PATHS,['moving','portrait_orange','portrait_flash','portrait_milk','portrait_tiger']);
  }
  start(level){
    this.engine=new GameEngine(level,{simulate:true});
    this.notice='';
  }
  place(r,c){
    const e=this.engine;
    if(e.status!=='playing')return;
    const result=e.placeObstacle(r,c);
    this.notice=result.ok?'':result.reason;
    if(e.status==='won'){
      if(!season.finish(e))this.notice='未保存，请检查可用空间';
      this.stats=season.progress();
    }
  }
  sharePayload(){
    return {title:'办公室搬家 · 我已搬完 '+this.stats.count+' 车，来试试传送带！',query:'season=move'};
  }
  render(ctx){
    const {nav,space,w,left,width,small}=this.layout;
    const e=this.engine,mid=w/2,y=nav+space-49,bw=(width-8)/2;
    const {count,scores}=this.stats;
    const edition=season.edition();
    this.header(ctx,edition.title,()=>{
      if(e||this.report){this.engine=null;this.report=false;}
      else this.go('arcade');
    },'#29476C','#115B59');
    if(e){
      const size=Math.min(space-194,width-12);
      const level=e.level;
      this.text(ctx,level.name+' · 余 '+e.obstaclesLeft+' 箱',mid,nav+18,19,'#FFDA85');
      this.text(ctx,'踩到蓝格沿箭头移动一格，遇阻停下',mid,nav+49,small?14:16,'#FFF6DF');
      this.board(ctx,nav+74,size);
      this.text(ctx,this.notice||(e.status==='won'?level.line:e.status==='lost'?'搬家失败，再试一次':'点空地放纸箱，围住全部猫咪'),mid,(nav+74+size+y)/2,small?13:15,'#FFE1A5');
      const next=season.maps[level.id-200];
      this.button(ctx,left,y,bw,e.status==='playing'?'撤回 '+e.undoLeft():'选关',()=>{
        if(e.status==='playing'){e.undo();this.notice='';}else this.engine=null;
      });
      const won=e.status==='won';
      this.button(ctx,left+bw+8,y,bw,won?next?'下一车':'看战报':'重来',()=>{
        if(!won)this.start(level);
        else if(next)this.start(next);
        else {this.engine=null;this.report=true;}
      },true);
      return;
    }
    const photo=this.images.moving;
    const h=Math.min(width/2,space*.31);
    ctx.save();
    box(ctx,left,nav,width,h,18,'#F6BD75');
    ctx.clip();
    if(photo){
      const scale=Math.max(width/photo.width,h/photo.height);
      ctx.drawImage(photo,mid-photo.width*scale/2,nav+(h-photo.height*scale)/2,photo.width*scale,photo.height*scale);
    }else this.text(ctx,'乔迁快乐',mid,nav+h/2,22,'#633317');
    ctx.restore();
    const top=nav+h;
    this.text(ctx,(edition.active?'主题季':'经典复刻')+' · 已搬 '+count+'/5 车',mid,top+23,17,'#FFE6A3');
    if(this.report){
      const total=season.maps.reduce((sum,l)=>sum+(scores[l.id]||0),0);
      const lines=[count===5?'全员到齐 · 乔迁合影已收藏':'传送带上的搬家公司',
        '各关最佳合计 '+total+' 步',count>=3?'公司已挂上乔迁彩旗':'再搬 '+(3-count)+' 车解锁公司彩旗',
        count===5?'新办公室的第一天，没有猫迟到。':'还差 '+(5-count)+' 车解锁纪念照'];
      lines.forEach((str,i)=>this.text(ctx,str,mid,top+45+(y-top-48)*(i+.5)/4,small?15:17,'white'));
      this.button(ctx,left,y,bw,'继续搬家',()=>this.report=false);
      this.button(ctx,left+bw+8,y,bw,'去公司',()=>this.go('company'),true);
      return;
    }
    const step=(y-top-44)/5;
    season.maps.forEach((level,i)=>{
      this.button(ctx,left,top+43+step*i,width,(i+1)+'  '+level.name+'    '+(scores[level.id]?scores[level.id]+' 步':'挑战 ›'),()=>this.start(level),!scores[level.id]);
    });
    this.button(ctx,left,y,width,'查看搬家战报',()=>this.report=true,false);
  }
}
module.exports=Season;
