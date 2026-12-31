const {CollectionPage,box,gradient}=require('./collection');
const wishes=require('../core/wishes');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {playSfx}=require('../core/audio');
const ink='#4C2D26',teal='#115853',cream='#FFF6DE',gold='#FFD16E';
class WishesPage extends CollectionPage{
  onLoad(){
    this.refresh();
    return this.loadArt('kit',KIT_ASSET_PATHS,this.data.people.map(p=>p.image));
  }
  refresh(){
    this.data=wishes.view();
    const {people,active}=this.data;
    const selected=this.cat||this.query.cat||active?.split('/')[0];
    this.select(Math.max(0,people.findIndex(p=>p.id===selected)),this.path??this.query.path);
  }
  select(index,path){
    const list=this.data.people;
    if(!list.length)return;
    this.index=(index+list.length)%list.length;
    const p=list[this.index];
    this.cat=p.id;
    this.path=[0,1].includes(path)?path:p.routes[1].active||p.routes[0].done?1:0;
    this.notice='';
  }
  back(){
    if(this.query.fromBook)return this.app.navigateTo('book',{replace:true,query:{cat:this.cat,album:this.query.album}});
    this.go('owner');
  }
  visit(route){
    this.app.navigateTo(route,{replace:true,query:{cat:this.cat,fromWish:{...this.query,cat:this.cat,path:this.path}}});
  }
  commit(route){
    const ok=wishes.change(this.cat,this.path,route.ready);
    if(!ok){this.notice='保存失败，请重试';return;}
    this.refresh();
    playSfx(route.ready?'task_reward':'click');
    this.notice=route.ready?'收到回信 · 老板经验 +'+wishes.XP:'已约好 · 切换心愿保留进度';
  }
  render(ctx){
    const {left:x,width:w,nav:y,space:h,small}=this.layout,m=x+w/2;
    this.header(ctx,'猫咪心愿簿',()=>this.back(),'#243456','#126962');
    const label=(v,cx,cy,size,color=ink)=>this.text(ctx,v,cx,cy,size,color);
    const button=(name,text,a,b,width,height,fill,fn,size=15)=>{
      box(ctx,a,b+3,width,height-3,16,'#173547');
      box(ctx,a,b,width,height-4,16,fill);
      label(text,a+width/2,b+height/2-2,size,fill===gold?ink:teal);
      this.addTouchable({name,x:a,y:b,w:width,h:height,onTap:fn});
    };
    const {people,total}=this.data;
    if(!people.length){
      box(ctx,x,y,w,h,24,cream);
      label('第一封心愿还在路上',m,y+h*.36,22);
      label('通关主线或故事关，认识第一位员工',m,y+h*.48,14,teal);
      button('start','去主线选关',x+24,y+h*.62,w-48,52,gold,()=>this.visit('levels'));
      return;
    }
    const person=people[this.index],r=person.routes[this.path];
    const hero=Math.min(330,h*.425),tab=y+hero+9;
    box(ctx,x,y,w,hero,24,gradient(ctx,y,hero,'#FFF6DC','#FFC387'));
    label(person.name+'  ·  '+(this.index+1)+'/'+people.length,m,y+23,17);
    const size=Math.min(hero-76,w*.59),cy=y+hero*.49;
    const image=this.images[person.image];
    if(image)ctx.drawImage(image,m-size/2,cy-size/2,size,size);
    else label(person.name,m,cy,24);
    if(people.length>1){
      for(const d of [-1,1])button(d<0?'prev':'next',d<0?'‹':'›',m+d*(w/2-35)-23,cy-24,46,48,cream,()=>this.select(this.index+d),25);
    }
    box(ctx,x+8,y+hero-45,w-16,37,17,'#FFFDF5');
    label(person.line,m,y+hero-26,small?14:16);
    const half=(w-8)/2;
    person.routes.forEach((row,i)=>{
      const mark=row.done?'✓ ':row.active?'● ':'';
      button('path'+i,mark+row.title,x+i*(half+8),tab,half,48,i===this.path?gold:cream,()=>this.select(this.index,i),small?13:15);
    });
    const top=tab+56,bottom=y+h-82,body=bottom-top;
    box(ctx,x,top,w,body,22,cream);
    const line=(txt,q,sz,color)=>label(txt,m,top+body*q,sz,color);
    if(r.done){
      line('来自'+person.name+'的回信',.22,18,teal);
      line(r.letter,.50,small?13:15);
      line('心愿已完成 · 老板经验 +'+wishes.XP,.78,14,teal);
    }else{
      line(r.active?'约定进行中':'完成约定，收取专属回信',.18,small?15:18,teal);
      line('主线'+r.rule+'  '+r.wins+'/'+r.need+' 关（不同关卡）',.43,small?13:15);
      line('亲密度  '+r.points+' / '+r.bond,.68,15);
      const n=(Math.min(1,r.wins/r.need)+Math.min(1,r.points/r.bond))/2;
      box(ctx,x+24,top+body*.83,w-48,8,4,'#EAD8B6');
      if(n)box(ctx,x+24,top+body*.83,(w-48)*n,8,4,'#168978');
    }
    const by=bottom+8;
    if(r.active&&!r.ready){
      button('levels','主线选关',x,by,half,48,r.wins<r.need?gold:cream,()=>this.visit('levels'));
      button('cafe','去茶水间',x+half+8,by,half,48,r.wins>=r.need?gold:cream,()=>this.visit('cafe'));
    }else if(r.done){
      button('more',person.routes[1-this.path].done?'查看另一封回信':'看看另一个心愿',x,by,w,48,gold,()=>this.select(this.index,1-this.path));
    }else{
      button('commit',r.ready?'收下回信  +20 经验':this.data.active?'切换约定 · 原进度保留':'答应这个心愿',x,by,w,48,gold,()=>this.commit(r));
    }
    const next=wishes.pins[wishes.pin(total)];
    const pin=next?next[0]+' 封得'+next[1]+'爪胸针':'金爪胸针已佩戴';
    label(this.notice||('回信 '+total+'/30 · '+pin+' · 每封 +20 经验'),m,y+h-10,small?12:13,'#FFF7D9');
  }
}
module.exports=WishesPage;
