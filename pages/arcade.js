const {CollectionPage,box,gradient}=require('./collection');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const modes=[
  ['endless','无尽挑战','每五层迎战主管，通关三选一','tower'],
  ['escape','反向逃脱','控制黑闪，躲过主管的巡逻','portrait_flash'],
  ['weekly','本周活动','集印章，寻找办公室的秘密','portrait_sesame'],
  ['studio','创作工坊','自制地图，挑战好友','portrait_coal'],
  ['season','办公室搬家','挑战传送带，收集乔迁合影','portrait_tiger'],
  ['boss','猫王挑战','虎哥守擂，连闯三场赢金冠','champion'],
];
class Arcade extends CollectionPage{
  onLoad(){return this.loadArt('kit',KIT_ASSET_PATHS,modes.map(m=>m[3]));}
  render(ctx){
    this.header(ctx,'特色玩法',()=>this.go('home'),'#17153C','#36306A');
    const {nav,left,width,space,small}=this.layout;
    const step=Math.min(space/modes.length,180);
    modes.forEach(([route,title,subtitle,key],i)=>{
      const y=nav+i*step,h=step-10;
      const img=this.images[key];
      ctx.save();
      box(ctx,left,y,width,h,19,gradient(ctx,y,h,['#1A1647','#125963','#8C422F','#4A3681','#24576B','#8A3847'][i],'#211D46'));
      ctx.clip();
      if(img){
        const size=Math.min(h-4,width*.32);
        if(!i){
          const scale=Math.max(width/img.width,h/img.height);
          ctx.drawImage(img,left+width-img.width*scale,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);
        }
        else ctx.drawImage(img,left+width-size-4,y+(h-size)/2,size,size);
      }
      ctx.restore();
      this.text(ctx,title+' ›',left+14,y+h*.35,small?18:22,'#FFE49D','left');
      this.text(ctx,subtitle,left+14,y+h*.71,small?12:14,'white','left',false);
      this.addTouchable({x:left,y,w:width,h,onTap:()=>this.app.navigateTo(route,{replace:true,query:{from:'arcade'}})});
    });
  }
}
module.exports=Arcade;
