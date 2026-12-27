const {CollectionPage,box}=require('./collection');
const {PEOPLE}=require('../data/cafe');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const street=require('../core/street');
const draw=require('../core/headquarters-art');
const gold='#FFD27D',cream='#FFF3D9',ink='#583323',green='#15645C';
class Headquarters extends CollectionPage{
  onLoad(){
    this.s=street.state();
    this.stats=require('../core/company').growth();
    this.preview=this.s.style||0;
    this.shop=street.shops[this.query.shop]?.i??0;
    this.letters=!!this.query.fromStreet;
    this.ending=this.query.ending;
    this.notice='';
    this.motion=!require('../core/settings').readSettings().reducedMotion;
    if(this.motion)this.timer=setInterval(()=>{
      if(!this.down&&!this.letters&&this.alive&&this.app.currentPage===this&&!this.app.hidden)this.app.render();
    },100);
    return this.loadArt('kit',KIT_ASSET_PATHS,PEOPLE.map(p=>p.image));
  }
  onUnload(){clearInterval(this.timer);super.onUnload();}
  render(ctx){
    const {left,width,w,nav,space,small}=this.layout;
    const mid=w/2,end=nav+space,room=this.query.room||0;
    const go=(name,query)=>this.app.navigateTo(name,{replace:true,query});
    const toShop=()=>go('street',{shop:this.shop,room});
    this.header(ctx,'公司总部',this.query.fromStreet?toShop:()=>go('company',{directory:true,room}),'#203153','#22696C');
    const s=this.s;
    if(s.error){this.text(ctx,'读取失败，请返回重试',mid,nav+30,16,cream);return;}
    const count=street.finished(s);
    const button=(name,label,x,y,b,h,active,fn)=>{
      box(ctx,x,y+3,b,h-3,14,'#183447');
      box(ctx,x,y,b,h-4,14,active?gold:cream);
      this.text(ctx,label,x+b/2,y+h/2-2,small?14:16,active?ink:green);
      if(fn)this.addTouchable({name,x,y,w:b,h,onTap:()=>{this.notice='';fn();}});
    };
    const half=(width-8)/2;
    button('building','总部外观',left,nav,half,44,!this.letters,()=>{this.letters=false;});
    button('letters','店长来信 '+count+'/6',left+half+8,nav,half,44,this.letters,()=>{this.letters=true;});
    const portrait=id=>this.images[PEOPLE.find(p=>p.id===id)?.image];
    const y=nav+55;
    if(!this.letters){
      const h=Math.min(width*.76,space*.43);
      draw(ctx,left,y,width,h,this.preview,s.built.map(portrait),this.motion?Date.now()/1000:0);
      const v=y+h+9,d=(width+4)/4;
      street.styles.forEach((name,i)=>{
        const x=left+d*i,on=this.preview===i,available=street.unlocked(s,i);
        box(ctx,x,v,d-4,55,13,on?gold:'#335576');
        this.text(ctx,name,x+(d-4)/2,v+17,small?13:15,on?ink:cream);
        this.text(ctx,s.style===i?'使用中':available?'可用':street.requirements[i]+' 店回信',x+(d-4)/2,v+38,12,on?ink:'#C6E8F3');
        this.addTouchable({name:'style'+i,x,y:v,w:d-4,h:55,onTap:()=>{this.preview=i;this.notice='';}});
      });
      const z=v+63,body=end-z-58;
      box(ctx,left,z,width,body,17,cream);
      this.text(ctx,'公司 Lv.'+this.stats.level+'   ·   '+s.built.filter(Boolean).length+' 位店长入驻',mid,z+body*.22,small?15:18,ink);
      this.text(ctx,'通关 +3   明信片 +2   家具 +2   套装 / 开店 +5',mid,z+body*.51,small?11:14,green);
      this.text(ctx,this.notice||'每家店完成一条分支即可点亮一封回信',mid,z+body*.8,small?13:15,ink);
      const n=this.preview,can=street.unlocked(s,n);
      button('apply',!can?'还差 '+(street.requirements[n]-count)+' 家 · 去读信 ›':s.style===n?'查看店长来信 ›':'使用'+street.styles[n],left,end-48,width,48,true,()=>{
        if(!can||s.style===n){this.letters=true;return;}
        if(street.applyStyle(n)){this.s=street.state();this.notice='已换上'+street.styles[n];}
        else this.notice='保存失败，请重试';
      });
      return;
    }
    const i=this.shop,story=street.stories[i],shop=street.shops[i];
    const step=(width+6)/3,rh=Math.min(78,space*.13);
    for(const t of street.shops){
      const j=t.i,x=left+j%3*step,z=y+Math.floor(j/3)*rh;
      const label=!s.built[j]?'未开业':s.queue[j]?'待接待':s.pending[j]!=null?'已邀请':s.endings[j]===3?'结局 2/2':s.endings[j]?'结局 1/2':s.sales[j]?'可回信':'待接待';
      box(ctx,x,z,step-6,rh-6,14,i===j?gold:'#335576');
      this.text(ctx,t.name,x+(step-6)/2,z+rh*.29,small?14:16,i===j?ink:cream);
      this.text(ctx,label,x+(step-6)/2,z+rh*.65,13,i===j?ink:'#C6E8F3');
      this.addTouchable({name:'shop'+j,x,y:z,w:step-6,h:rh-6,onTap:()=>{this.shop=j;this.archive=false;this.ending=null;this.notice='';}});
    }
    const z=y+rh*2+4,body=end-z-59,manager=PEOPLE.find(p=>p.id===s.built[i]);
    const ending=[0,1].includes(this.ending)&&(s.endings[i]&(1<<this.ending))?story[2+this.ending]:null;
    box(ctx,left,z,width,body,22,cream);
    const img=portrait(ending?ending[1]:manager?.id),sz=Math.min(width*.32,body*.46);
    if(img)ctx.drawImage(img,left+10,z+body*.26-sz/2,sz,sz);
    const cx=img?left+width*.65:mid;
    this.text(ctx,story[0],cx,z+body*.18,small?18:22,ink);
    const guest=ending&&PEOPLE.find(p=>p.id===ending[1]);
    this.text(ctx,guest?guest.name+' 的回信':manager?'店长 · '+manager.name:shop.name+'尚未开业',cx,z+body*.36,15,green);
    const msg=ending?ending[3]:manager?story[1]:'开业并接待一位顾客后，店长就会写信。';
    const lines=msg.length>18?[msg.slice(0,13),msg.slice(13)]:[msg];
    lines.forEach((line,j)=>this.text(ctx,line,mid,z+body*(.62+(j-(lines.length-1)/2)*.13),small?14:16,ink));
    const pending=s.pending[i]!=null;
    const hint=this.archive?'选择已收集的结局回看':s.queue[i]?'先去接待店内的顾客':pending?'已选「'+story[2+s.pending[i]][0]+'」，主线获胜后赴约':!s.sales[i]?'先去猫街接待一位顾客':'选择回信方向 · 已完成的结局可回看';
    this.text(ctx,this.notice||(ending?'已收录 · 全街 '+count+' / 6 家回信':hint),mid,z+body*.87,small?12:14,green);
    const main=(label,fn)=>button('main',label,left,end-48,width,48,true,fn);
    if(this.archive){
      for(let j=0;j<2;j++){
        const seen=s.endings[i]&(1<<j);
        button('archive'+j,seen?story[2+j][0]:'返回来信',left+j*(half+8),end-48,half,48,!!seen,()=>{
          this.archive=false;
          if(seen)this.ending=j;
        });
      }
    }
    else if(ending)main('返回来信',()=>{this.ending=null;});
    else if((s.queue[i]||pending)&&s.endings[i]){
      button('archive','回看结局',left,end-48,half,48,false,()=>{this.archive=true;});
      button('main',s.queue[i]?'去接待 ›':'去闯关 ›',left+half+8,end-48,half,48,true,s.queue[i]?toShop:()=>go('levels',{}));
    }
    else if(!s.sales[i]||s.queue[i])main('前往'+shop.name+' ›',toShop);
    else if(pending)main('去主线闯关 ›',()=>go('levels',{}));
    else for(let j=0;j<2;j++){
      const seen=s.endings[i]&(1<<j);
      button('branch'+j,(seen?'回看 · ':'')+story[2+j][0],left+j*(half+8),end-48,half,48,!seen,()=>{
        if(seen)this.ending=j;
        else if(street.invite(i,j))this.s=street.state();
        else this.notice='未保存，请返回重试';
      });
    }
  }
}
module.exports=Headquarters;
