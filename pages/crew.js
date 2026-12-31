const {CollectionPage,box,gradient}=require('./collection');
const crew=require('../core/crew');
const company=require('../core/company');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {playCatSfx}=require('../core/audio');

class CrewPage extends CollectionPage{
  onLoad(){
    this.room=this.query.room||0;
    this.slot=0;
    this.page=0;
    this.bonds=require('../core/cafe').readCafe().bonds;
    this.refresh();
    this.pool=crew.keys.filter(k=>this.list.includes(k));
    return this.loadArt('kit',KIT_ASSET_PATHS,this.pool.map(k=>crew.person(k).image));
  }
  refresh(){
    this.list=crew.roster(this.room);
    this.done=crew.history();
    this.stats=company.growth();
  }
  choose(key){
    if(!crew.assign(this.room,this.slot,key)){
      this.note='排班未保存，请重试';
      return;
    }
    this.refresh();
    this.note=crew.person(key).name+' 已到岗 · 首次搭班公司经验 +1';
    playCatSfx(crew.person(key).voice);
  }
  work(partner){
    const result=crew.collaborate(this.room,this.list[0],partner);
    if(!result){this.note='搭班未保存，请重试';return;}
    this.refresh();
    this.note=result.job+(result.fresh?'完成 · 公司经验 +1':' · 已经合作过啦');
  }
  back(){
    this.app.navigateTo('decor',{replace:true,query:{room:this.room,play:this.query.play,guest:this.query.guest}});
  }
  render(ctx){
    const {w,left:x,width:b,nav:y,space:h,small}=this.layout;
    const ink='#56341D',green='#125248',gold='#FFD379',paper='#FFF6E4';
    this.header(ctx,'工位搭班',()=>this.back(),'#183753','#116563');
    if(!this.pool)return;
    const txt=(s,c,t,n=14,color=ink)=>this.text(ctx,s,c,t,n,color);
    const hit=(name,x,y,w,h,onTap)=>this.addTouchable({name,x,y,w,h,onTap});
    const image=(k,c,t,size)=>{
      const img=this.images[crew.person(k).image];
      if(img)ctx.drawImage(img,c-size/2,t,size,size);
    };
    const span=(b+6)/3,top=y+33,high=Math.min(176,h*.23);
    txt(company.rooms[this.room]+'  Lv.'+this.stats.level+'    ·    已搭班 '+this.stats.pairs+'/105 组',w/2,y+13,15,'#FFF3C7');
    ['巡场','猫窝','书桌'].forEach((role,i)=>{
      const a=x+i*span,c=a+(span-6)/2,k=this.list[i];
      box(ctx,a,top,span-6,high,18,i===this.slot?gradient(ctx,top,high,'#FFE7A5','#FFB950'):paper);
      txt(role,c,top+18,14,green);
      if(k){
        const size=Math.min(span-12,high-56);
        image(k,c,top+(high-size)/2,size);
        txt(crew.person(k).name,c,top+high-16,small?13:15);
        hit('role'+i,a,top,span-6,high,()=>{this.slot=i;this.note='';});
      }else txt('待入职',c,top+high*.56,13,'#88664B');
    });
    const tasks=top+high+8,half=(b-6)/2;
    for(let i=0;i<2;i++){
      const k=this.list[i+1],a=x+i*(half+6),task=k&&crew.pair(this.list[0],k);
      const done=task&&this.done[task.id];
      box(ctx,a,tasks,half,47,14,task&&!done?'#ABEFCE':'#D1DFD9');
      txt(task?task.job:'等待新员工',a+half/2,tasks+14,14,green);
      txt(task?['巡场 + 猫窝','巡场 + 书桌'][i]+(done?'  ✓':'  ›'):'主线或故事收集',a+half/2,tasks+34,12,green);
      if(task)hit('work'+i,a,tasks,half,47,()=>this.work(k));
    }
    const grid=tasks+87,bottom=y+h-55,step=(bottom-grid)/2;
    txt(this.note||'先选位置再点员工 · 点任务可立即搭班',w/2,grid-20,small?13:15,'#FFF7D9');
    this.pool.slice(this.page*6,this.page*6+6).forEach((k,i)=>{
      const a=x+i%3*span,t=grid+Math.floor(i/3)*step,c=a+(span-6)/2;
      const p=crew.person(k),on=k===this.list[this.slot];
      const size=Math.min(step-33,span-14);
      box(ctx,a,t,span-6,step-6,14,on?gold:paper);
      image(k,c,t+2,size);
      txt(p.name,c,t+step-21,small?12:14);
      const pair=crew.pair(this.list[0],k);
      if(pair&&this.done[pair.id]){
        box(ctx,a+span-31,t+3,22,20,10,green);
        txt('✓',a+span-20,t+13,13,'white');
      }
      if(this.bonds[p.id]){
        box(ctx,a+3,t+3,34,18,9,'#973C45');
        txt('♥'+Math.min(this.bonds[p.id],99),a+20,t+12,11,'white');
      }
      hit('pick'+k,a,t,span-6,step-6,()=>this.choose(k));
    });
    const pages=Math.ceil(this.pool.length/6);
    const button=(name,s,a,width,fn)=>{
      box(ctx,a,bottom+6,width,46,16,paper);
      txt(s,a+width/2,bottom+29,14,green);
      hit(name,a,bottom+6,width,46,fn);
    };
    if(pages>1){
      for(const d of [-1,1])button(d<0?'prev':'next',d<0?'‹':'›',d<0?x:x+b-50,50,()=>{
        this.page=(this.page+pages+d)%pages;this.note='';
      });
      button('return','回工位  ·  '+(this.page+1)+'/'+pages,x+57,b-114,()=>this.back());
    }else button('return','回工位看猫咪搭班 ›',x,b,()=>this.back());
  }
}
module.exports=CrewPage;
