const {CollectionPage,box,gradient}=require('./collection');
const {camera,Visitor}=require('../core/room');
const life=require('../core/room-life');
const {drawOffice}=require('../core/office');
const {readSettings}=require('../core/settings');
const {playCatSfx}=require('../core/audio');
const cards=require('../core/room-card');

class Visit extends CollectionPage{
  async onLoad(){
    this.card=cards.parse(this.query.room);
    this.onResize();
    if(!this.card)return;
    this.visitor=new Visitor(this.card.room);
    this.angle=.39;
    this.clock=0;
    this.still=readSettings().reducedMotion;
    try{this.images=await life.loadResidents(this.card.residents);}
    catch(_){this.notice='猫咪暂时没到，先看看房间吧';}
    if(!this.alive)return;
    this.ready=true;
    if(!this.still){
      let last=Date.now();
      this.timer=setInterval(()=>{
        const now=Date.now(),dt=Math.min(now-last,120);
        last=now;
        if(this.app.hidden||this.down||!this.alive)return;
        this.clock+=dt;
        this.visitor.tick(dt);
        this.app.render();
      },85);
    }
    this.app.render();
  }
  onUnload(){super.onUnload();clearInterval(this.timer);}
  render(ctx){
    const {w,h,top,left,width,nav,space}=this.layout;
    this.clearTouchables();
    const y=nav+space-52,mid=w/2;
    const button=(x,py,bw,title,onTap,primary=false)=>{
      box(ctx,x,py+4,bw,42,21,'rgba(51,24,16,.28)');
      box(ctx,x,py,bw,42,21,primary?gradient(ctx,py,42,'#FFE187','#FFA43F'):'#FFF7E5');
      this.text(ctx,title,x+bw/2,py+21,15,'#532A18');
      this.addTouchable({x,y:py,w:bw,h:46,onTap});
    };
    ctx.fillStyle='#FFE3C0';
    ctx.fillRect(0,0,w,h);
    if(!this.ready){
      this.text(ctx,this.card?'猫咪正在开门…':'这张工位卡片无法打开',mid,h/2,18,'#683E28');
    }else{
      const {room,slots,residents,crowned}=this.card;
      const cam=camera(w,h,this.angle,y-52,room.toy);
      cam.dark=life.darkRoom(slots,room);
      if(room.autoLight)cam.daylight=life.daylight();
      cam.crowned=crowned;
      life.populate(cam,this.images,residents,0,this.visitor,this.clock,
        !this.still&&this.clock<this.until?this.reaction:null);
      const points=drawOffice(ctx,{x:0,y:0,w,h,camera:cam},slots,this.angle,room,{sleep:false});
      life.light(ctx,w,h,cam);
      for(const [i,name] of ['cat','napper','helper'].entries()){
        if(!points[name])continue;
        const [x,cy]=points[name];
        this.addTouchable({x:x-29,y:cy-29,w:58,h:58,onTap:()=>{
          this.reaction=name;
          this.until=this.clock+1150;
          playCatSfx(residents[i]);
          this.notice='喵！欢迎来玩';
        }});
      }
      box(ctx,left,y-51,width,38,19,'rgba(57,35,36,.78)');
      this.text(ctx,this.notice||'好友的工位 · 点猫咪打招呼',mid,y-32,14,'#FFF3D9');
      const bw=(width-8)/2;
      button(left,y,bw,'换个角度',()=>{this.angle=this.angle===.39 ? .83:this.angle===.83?1.14:.39;});
      button(left+bw+8,y,bw,'布置我的工位',()=>this.go('decor'),true);
    }
    button(left,top,88,'‹ 回首页',()=>this.go('home'));
  }
}
module.exports=Visit;
