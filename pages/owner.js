const {CollectionPage,box,gradient}=require('./collection');
const owner=require('../core/owner');
const draw=require('../core/owner-art');
const categories=['hair','suit','extra','prop'];
const benefits=['主线首通额外获得 5 金币','每日首次围住每只猫时亲密度再 +1','主线首次拿三星时不用道具 +15 金币'];
class OwnerPage extends CollectionPage{
  onLoad(){
    this.onResize();
    this.p=owner.profile();
    this.goals=require('../core/goals')(this.p);
    this.tab=4;this.part=0;this.notice='';this.ready=true;
    this.motion=!require('../core/settings').readSettings().reducedMotion;
    if(this.motion)this.timer=setInterval(()=>{
      if(!this.down&&!this.app.hidden&&this.alive&&this.app.currentPage===this)this.app.render();
    },85);
    this.app.render();
  }
  onUnload(){clearInterval(this.timer);super.onUnload();}
  choose(key,i){
    if(this.p.level<owner.needs[key][i]){
      this.notice='达到 Lv.'+owner.needs[key][i]+' 后开放';return;
    }
    this.notice=owner.equip(key,i)?'已启用 · '+owner.wardrobe[key][i]:'保存失败，请重试';
    this.p=owner.profile();
  }
  render(ctx){
    const {w,left,width,nav,space,small}=this.layout,mid=w/2;
    const p=this.p,t=this.motion?Date.now()/1000:0;
    this.header(ctx,'老板档案',()=>this.go('home'),'#193750','#36736E');
    const h=Math.min(space*.43,325),y=nav+h+10;
    const ink='#58321F',green='#135A55',cream='#FFF4D9';
    const btn=(name,label,x,top,b,bh,on,fn)=>{
      box(ctx,x,top+3,b,bh-3,14,'#15384C');
      box(ctx,x,top,b,bh-4,14,on?'#FFCA63':cream);
      this.text(ctx,label,x+b/2,top+bh/2-2,small?13:15,on?ink:green);
      this.addTouchable({name,x,y:top,w:b,h:bh,onTap:fn});
    };
    box(ctx,left,nav,width,h,24,gradient(ctx,nav,h,'#FFF0C1','#FFBB78'));
    const cx=left+width*.68;
    const scale=Math.min(width*.49,h*.88);
    draw(ctx,p,left+width*.235,nav+(h-scale)/2,scale,this.wave>Date.now()?'hello':'idle',t);
    this.addTouchable({name:'wave',x:left,y:nav,w:width*.4,h,onTap:()=>{this.wave=Date.now()+1200;this.notice='今天也要准时下班！';}});
    box(ctx,cx-47,nav+h*.11,94,31,16,green);
    this.text(ctx,'Lv.'+p.level,cx,nav+h*.11+16,17,'#FFECAD');
    this.text(ctx,p.title,cx,nav+h*.39,small?21:25,ink);
    const bar=width*.49,ratio=p.level===60?1:p.xp%100/100;
    box(ctx,cx-bar/2,nav+h*.52,bar,11,6,'#BD7755');
    if(ratio)box(ctx,cx-bar/2,nav+h*.52,bar*ratio,11,6,'#10867A');
    this.text(ctx,p.level===60?'已满级':p.xp%100+' / 100 经验',cx,nav+h*.67,15,ink);
    this.text(ctx,p.next?'Lv.'+p.next[0]+'  '+p.next[1]:'累计 '+p.xp+' 经验',cx,nav+h*.85,small?13:16,ink);
    const row=(labels,top,key,sel,fn)=>{
      const step=(width+6)/labels.length;
      labels.forEach((label,i)=>btn(key+i,label,left+i*step,top,step-6,44,i===sel,()=>{this.notice='';fn(i);}));
    };
    row(['履历','衣柜','管理','分工','目标','心愿'],y,'tab',this.tab,i=>{
      if(i===3)this.app.navigateTo('team',{replace:true,query:{owner:true}});
      else if(i===5)this.go('wishes');
      else this.tab=i;
    });
    const top=y+53,end=nav+space-34,body=end-top;
    if(this.tab===4){
      const bh=body/3;
      this.goals.forEach(([label,desc,route,focusLevel],i)=>{
        const a=top+bh*i;
        box(ctx,left,a,width,bh-5,14,i?cream:'#FFDC92');
        this.text(ctx,label,left+14,a+bh*.27,small?14:17,ink,'left');
        this.text(ctx,desc,left+14,a+bh*.65,small?12:14,green,'left');
        this.text(ctx,'›',left+width-19,a+bh*.43,23,green);
        this.addTouchable({name:'goal'+i,x:left,y:a,w:width,h:bh-5,onTap:()=>route==='levels'?this.app.navigateTo(route,{replace:true,query:{fromOwner:true,focusLevel}}):this.go(route)});
      });
    }else if(!this.tab){
      box(ctx,left,top,width,body,20,cream);
      const rows=[['主线通关 ×12',p.clears],['累计星星 ×8',p.stars],['胜场 ×5',p.wins],['签到 ×15',p.days],['员工 ×30',p.cats],['成就 ×40',p.badges],['开店 ×60',p.stores],['明信片 ×12',p.cards],['接待 ×10',p.visits]];
      rows.forEach(([label,v],i)=>{
        const x=left+width*(i%3+.5)/3,z=top+body*(Math.floor(i/3)+.5)/3;
        this.text(ctx,v,x,z-body*.055,small?18:23,green);
        this.text(ctx,label,x,z+body*.064,small?11:13,ink);
      });
    }else if(this.tab===1){
      row(['发型','衣服','配饰','手持'],top,'part',this.part,i=>{this.part=i;});
      const k=categories[this.part],bh=Math.min(70,(body-52)/3);
      owner.wardrobe[k].forEach((name,i)=>{
        const locked=p.level<owner.needs[k][i];
        btn('item'+i,name+(locked?' · '+owner.needs[k][i]+'级':''),left+i%2*(width+6)/2,top+52+Math.floor(i/2)*bh,(width-6)/2,bh-3,i===p.look[k],()=>this.choose(k,i));
      });
    }else{
      const bh=body/3;
      benefits.forEach((desc,i)=>{
        const a=top+bh*i,on=i===p.role;
        box(ctx,left,a,width,bh-6,14,on?'#FFCD70':cream);
        this.text(ctx,owner.wardrobe.role[i]+'型老板',left+14,a+bh*.28,16,ink,'left');
        this.text(ctx,desc,left+14,a+bh*.66,small?12:15,green,'left');
        this.text(ctx,p.level<15?'15级开放':on?'使用中':'切换 ›',left+width-14,a+bh*.28,13,green,'right');
        this.addTouchable({name:'role'+i,x:left,y:a,w:width,h:bh-6,onTap:()=>this.choose('role',i)});
      });
    }
    this.text(ctx,this.notice||['心愿回信 ×20 共 '+p.letters+' 封 · 累计 '+p.xp+' 经验','点击换装，自动保存','三选一 · 可随时切换','','点选目标前往 · 履历可查看经验来源'][this.tab],mid,end+19,14,'#FFF3CF');
  }
}
module.exports=OwnerPage;
