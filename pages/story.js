const { CollectionPage,box,gradient } = require('./collection');
const staff=require('../data/staff');
const { KIT_ASSET_PATHS }=require('../data/kit-assets');
const { GameEngine }=require('../core/game-engine');
const stories=require('../core/stories');
const { playCatSfx,playSfx }=require('../core/audio');

class Story extends CollectionPage {
  onLoad(){
    this.person=staff.find(p=>p.id===this.query.cat)||staff[0];
    this.album=stories.photos();
    return this.loadArt('kit',KIT_ASSET_PATHS,[this.person.image,'portrait_orange','studio']);
  }

  start(branch){
    this.branch=branch;
    this.engine=new GameEngine(stories.level(this.person,branch),{simulate:true});
    this.notice='';
    playCatSfx(this.person.voice);
  }

  place(row,col){
    const e=this.engine;
    const result=e.placeObstacle(row,col);
    this.notice=result.ok?'':result.reason;
    if(!result.ok) return;
    playSfx('click');
    if(e.status==='won'){
      this.saved=stories.finish(e,this.person,this.branch);
      this.album=stories.photos();
    }
  }

  button(ctx,x,y,w,label,onTap,main=false){
    box(ctx,x,y+4,w,42,16,main?'#B35D1B':'#0C313E');
    box(ctx,x,y,w,42,16,main?gradient(ctx,y,42,'#FFE49C','#FFB142'):'#326572');
    this.text(ctx,label,x+w/2,y+21,15,main?'#67310E':'#FFFFFF');
    this.addTouchable({x,y,w,h:46,onTap});
  }

  board(ctx,y,size){
    const e=this.engine;
    const step=size/e.rows;
    const x=(this.layout.w-size)/2;
    box(ctx,x-5,y-5,size+10,size+10,16,'#9D6544');
    for(let r=0;r<e.rows;r++) for(let c=0;c<e.cols;c++){
      const k=r+','+c;
      const px=x+c*step,py=y+r*step;
      const cat=e.cats.find(a=>a.row===r && a.col===c);
      const sprite=cat && this.images[staff.find(p=>p.id===cat.type).image];
      const belt=e.belts.get(k);
      const arrow=belt&&(belt[0]?belt[0]<0?'↑':'↓':belt[1]<0?'←':'→');
      const [label,fill]=e.exitSet.has(k)?['出口','#78DEB6']:
        e.playerBlocks.has(k)?['箱','#E6A05A']:e.narrow.has(k)?['缝','#D4C4EB']:
        belt?[arrow,'#70D3E4']:e.walls.has(k)?['','#936044']:e.gates.has(k)?['闸','#FEB28B']:
        e.plate===k?['开关','#FFDB55']:e.portals[k]?['电梯','#9ECFFF']:['','#FFE4B9'];
      box(ctx,px+1,py+1,step-2,step-2,8,fill);
      if(sprite)ctx.drawImage(sprite,px+1,py+1,step-2,step-2);
      else this.text(ctx,cat?'猫':label,px+step/2,py+step/2,Math.min(16,step*.28),'#593621');
      this.addTouchable({x:px,y:py,w:step,h:step,onTap:()=>this.place(r,c)});
    }
  }

  render(ctx){
    const p=this.person,e=this.engine;
    const {nav,w,width,left,space,small}=this.layout;
    const mid=w/2,bottom=nav+space-49,bw=(width-10)/2;
    this.header(ctx,'员工故事',()=>this.go('book',p.id),'#11374A','#207766');
    const playing=e&&e.status==='playing';
    const won=e&&e.status==='won';
    this.text(ctx,p.title,mid,nav+21,23,'#FFDF88');
    if(playing){
      this.text(ctx,p.name+' · '+p.skill,mid,nav+52,small?13:15,'white');
      const size=Math.min(width-12,space-185);
      this.board(ctx,nav+75,size);
      this.text(ctx,this.notice || '点击空地放箱围猫 · 剩余 '+e.obstaclesLeft+' 箱',mid,(nav+75+size+bottom)/2,14,'#FFF3D9');
      this.button(ctx,left,bottom,bw,'撤回 '+e.undoLeft(),()=>{this.notice=e.undo()?'':'暂无可撤回操作';});
      this.button(ctx,left+bw+10,bottom,bw,'重新开始',()=>this.start(this.branch),true);
      return;
    }
    const top=nav+49,h=bottom-top-20,photo=h*.68;
    box(ctx,left,top,width,h,20,'#FFF8E7');
    ctx.save();
    box(ctx,left+8,top+8,width-16,photo-8,14,'#C8E9DA');
    ctx.clip();
    const bg=this.images.studio,img=this.images[p.image];
    if(bg){
      const scale=Math.max(width/bg.width,photo/bg.height);
      ctx.drawImage(bg,mid-bg.width*scale/2,top+photo-bg.height*scale,bg.width*scale,bg.height*scale);
    }
    const size=Math.min(width*.8,photo-19);
    if(img)ctx.drawImage(img,mid-size/2,top+photo-size,size,size);
    ctx.restore();
    const label=won?this.saved?'已收藏 · '+p.answers[this.branch]:'照片保存失败':e?'猫咪溜走了':p.name+'   ·   纪念照 '+[0,1].filter(i=>this.album[p.id+'/'+i]).length+'/2';
    this.text(ctx,label,mid,top+h*.78,18,'#166153');
    this.text(ctx,won?p.ends[this.branch]:e?'试试先封住另一边的出口。':p.line,mid,top+h*.91,small?13:15,'#6C482D');
    if(e){
      this.button(ctx,left,bottom,bw,'重选对白',()=>{this.engine=null;});
      this.button(ctx,left+bw+10,bottom,bw,won?'回图鉴':'再试一次',()=>won?this.go('book',p.id):this.start(this.branch),true);
    }else p.answers.forEach((a,i)=>this.button(ctx,left+i*(bw+10),bottom,bw,(this.album[p.id+'/'+i]?'✓ ':'')+a,()=>this.start(i),!!i));
  }
}
module.exports=Story;
