const {CollectionPage,box,gradient}=require('./collection');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const modes=[
  ['sprint','限时抓猫','60 秒追捕黑闪','portrait_flash','#118E86','#135465'],
  ['endless','无尽挑战','闯塔选强化','tower','#44348E','#282054'],
  ['boss','猫王挑战','三场赢金冠','champion','#B94F47','#702347'],
  ['escape','反向逃脱','扮演黑闪','portrait_gold','#1B8290','#144764'],
  ['weekly','本周活动','集印章领挂饰','portrait_sesame','#B27439','#783D35'],
  ['season','办公室搬家','传送带谜题','portrait_tiger','#397BA0','#244268'],
  ['studio','创作工坊','设计你的关卡','portrait_coal','#7751A5','#4B2A6E'],
];
class Arcade extends CollectionPage{
  onLoad(){
    this.high=require('../core/sprint').best();
    this.crowned=require('../core/boss').progress().crowned;
    return this.loadArt('kit',KIT_ASSET_PATHS,modes.map(m=>m[3]));
  }
  render(ctx){
    this.header(ctx,'特色玩法',()=>this.go('home'),'#181939','#312856');
    const {nav,left,width,space,small}=this.layout;
    const gap=small?9:12;
    const big=Math.min(space*.26,212),cw=(width-gap)/2,ch=(space-big)/3-gap;
    modes.forEach(([route,title,subtitle,key,from,to],i)=>{
      const x=left+(i?(i-1)%2*(cw+gap):0);
      const y=i?nav+big+gap+Math.floor((i-1)/2)*(ch+gap):nav;
      const w=i?cw:width,h=(i?ch:big)-4;
      const img=this.images[key];
      box(ctx,x,y+4,w,h,21,'#110D2E');
      box(ctx,x,y,w,h,21,gradient(ctx,y,h,from,to));
      ctx.save();ctx.clip();
      const size=Math.min(h*(i ? .88 : 1),w*(i ? .84 : .48));
      if(img&&key==='tower'){
        const factor=Math.max(w/img.width,h/img.height);
        ctx.drawImage(img,x+w-img.width*factor,y,img.width*factor,img.height*factor);
      }else{
        ctx.fillStyle='rgba(255,255,255,.09)';
        ctx.beginPath();ctx.arc(x+w-size*.42,y+size*.33,size*.52,0,Math.PI*2);ctx.fill();
        if(img)ctx.drawImage(img,x+w-size-4,y+(i?-size*.06:(h-size)/2),size,size);
      }
      if(i){
        const shade=ctx.createLinearGradient(0,y+h*.32,0,y+h);
        shade.addColorStop(0,'rgba(20,15,41,0)');
        shade.addColorStop(1,'rgba(21,11,39,.95)');
        box(ctx,x,y,w,h,0,shade);
        this.text(ctx,title,x+13,y+h-38,small?17:20,'#FFF2CA','left');
        this.text(ctx,route==='boss'&&this.crowned?'已获得金冠':subtitle,x+13,y+h-16,12,'#FFF','left',false);
      }else{
        this.text(ctx,title,x+18,y+h*.24,small?23:27,'#FFEEB5','left');
        this.text(ctx,subtitle,x+18,y+h*.5,15,'white','left');
        box(ctx,x+16,y+h*.65,134,30,15,'#FFDC84');
        this.text(ctx,this.high?'最佳 '+this.high+' 只   ›':'抓 3 只赢猫爬架 ›',x+83,y+h*.65+15,13,'#5F3016');
      }
      ctx.restore();
      this.addTouchable({name:route,x,y,w,h,onTap:()=>this.app.navigateTo(route,{replace:true,query:{from:'arcade'}})});
    });
  }
}
module.exports=Arcade;
