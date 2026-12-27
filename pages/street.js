const {CollectionPage,box}=require('./collection');
const street=require('../core/street');
const skyline=require('../core/street-art');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {PEOPLE}=require('../data/cafe');
const styles={wood:'原木',night:'夜色',plant:'绿植'};
const slots={bed:'猫窝',desk:'桌子',floor:'地毯',chair:'椅子'};

class Street extends CollectionPage{
  onLoad(){
    this.team=street.team();
    this.who=0;
    this.refresh();
    if(Number.isInteger(this.query.shop)&&street.shops[this.query.shop])this.i=this.query.shop;
    return this.loadArt('kit',KIT_ASSET_PATHS,PEOPLE.map(p=>p.image));
  }
  refresh(){
    this.s=street.state();
    this.i=this.s.active?this.s.active.i:Math.max(0,this.s.built.findIndex(v=>!v));
    if(!this.s.active&&this.s.queue?.some(Boolean))this.i=this.s.queue.findIndex(Boolean);
    this.notice=this.s.error?'读取失败，请返回重试':'';
  }
  save(ok,i){
    this.refresh();
    this.i=i;
    if(!ok)this.notice='未保存，请重试';
  }
  render(ctx){
    const {w,left,width,space,nav,small}=this.layout;
    const mid=w/2,room=this.query.room||0;
    const go=(route,query={})=>this.app.navigateTo(route,{replace:true,query});
    this.header(ctx,'猫街共建',()=>go('company',{directory:true,room}),'#172F52','#236E77');
    const {active:a,built,show}=this.s;
    const n=built.filter(Boolean).length,i=this.i,shop=street.shops[i];
    const open=built[i],busy=a&&a.i===i,done=busy&&a.n===shop.cost;
    const choice=this.s.pending?.[i],story=choice==null?null:street.stories[i][2+choice];
    const engineer=this.s.jobs?.[0]?1:0;
    const rating=this.s.jobs?.[2]?3:2;
    const guest=this.s.queue?.[i],points=this.s.points?.[i]||0;
    const p=PEOPLE.find(t=>t.id===(guest?.cat||open||(busy&&a.cat)))||this.team[this.who];
    const button=(name,label,x,y,b,h,fill,ink,tap)=>{
      box(ctx,x,y+3,b,h-3,13,'#123750');
      box(ctx,x,y,b,h-4,13,fill);
      this.text(ctx,label,x+b/2,y+h/2-2,small?14:16,ink);
      this.addTouchable({name,x,y,w:b,h,onTap:tap});
    };
    this.text(ctx,'开业 '+n+' / 6',left+2,nav+15,16,'#FFDB89','left');
    box(ctx,left+width-164,nav,164,31,15,'#D7F6FF');
    this.text(ctx,'总部 · 店长来信 '+street.finished(this.s)+' / 6 ›',left+width-82,nav+15,13,'#174363');
    this.addTouchable({name:'hq',x:left+width-164,y:nav,w:164,h:44,onTap:()=>go('headquarters',{room,shop:i,fromStreet:true})});
    const h=Math.min(width*125/300,space*.235),top=nav+34;
    skyline((points,color)=>{
      ctx.beginPath();
      points.forEach(([u,v],j)=>ctx[j?'lineTo':'moveTo'](left+width*u/300,top+h*v/125));
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    },built,i,this.s.style);
    const y=top+h+10,step=Math.min(78,space*.119),bw=(width-12)/3;
    for(const t of street.shops){
      const x=left+t.i%3*(bw+6),z=y+Math.floor(t.i/3)*step,sel=t.i===i;
      const underway=a&&a.i===t.i;
      box(ctx,x,z,bw,step-6,13,sel?'#FFDD8A':built[t.i]?'#A7E5CF':'#315478');
      this.text(ctx,t.name,x+bw/2,z+(step-6)*.32,small?14:16,sel||built[t.i]?'#493523':'white');
      const line=built[t.i]?(this.s.queue[t.i]?(this.s.pending[t.i]!=null?'赴约中':'有客人'):this.s.pending[t.i]!=null?'已邀请':'店铺 Lv.'+street.grade(this.s.points[t.i])):underway?(a.n===t.cost?'待开业':a.n+' / '+t.cost):'需 '+t.cost+' 点';
      this.text(ctx,line,x+bw/2,z+(step-6)*.72,13,sel?'#814016':built[t.i]?'#116552':'#C4E9FA');
      this.addTouchable({name:'shop'+t.i,x,y:z,w:bw,h:step-6,onTap:()=>{this.i=t.i;this.notice='';}});
    }
    const body=y+step*2+3,action=nav+space-49,ch=action-body-9;
    box(ctx,left,body,width,ch,20,'#FFF4DA');
    const pick=!a&&!open;
    const size=Math.min(ch*.57,width*.29,126);
    const cx=left+width*.63;
    if(this.images[p.image])ctx.drawImage(this.images[p.image],left+10,body+ch*.34-size/2,size,size);
    this.text(ctx,(guest?'顾客 ':pick?'派遣 ':'店长 ')+p.name,cx,body+ch*.2,small?17:20,'#5D3728');
    if(pick&&this.team.length>1){
      for(const d of [-1,1]){
        const x=d===1?left+width-44:left+width*.29;
        this.text(ctx,d===1?'›':'‹',x+22,body+ch*.2,25,'#216A6F');
        this.addTouchable({name:d===1?'next':'prev',x,y:body+ch*.2-22,w:44,h:44,onTap:()=>{
          this.who=(this.who+d+this.team.length)%this.team.length;this.notice='';
        }});
      }
    }
    if(busy){
      const x=left+width*.36,b=width*.54;
      box(ctx,x,body+ch*.55,b,7,4,'#E4CDA4');
      if(a.n)box(ctx,x,body+ch*.55,b*a.n/shop.cost,7,4,'#24AC90');
    }
    const info=guest?(story?story[2]:street.menus[i][2+guest.answer]):open?'店铺 Lv.'+street.grade(points)+' · 口碑 '+points:busy?'建设进度 '+a.n+' / '+shop.cost:a?'请先完成'+street.shops[a.i].name:'开工奖励 +'+(p.bonus+engineer)+' 点';
    this.text(ctx,info,cx,body+ch*.45,small?14:16,'#156864');
    const detail=guest?'接待 +10 老板经验 · 合心意口碑 +'+rating:open?(story?'再赢一局主线，等客人赴约':points>=6?'已解锁专属店铺摆件':shop.line):pick?'亲密度 ≥ 6 '+(p.bond?'✓':'')+'   '+styles[p.style]+slots[p.slot]+' '+(p.match?'✓':'')+'  各 +1':
      done?'准备就绪，等你来剪彩！':'主线每得一星 +1 点，重玩也算';
    this.text(ctx,detail,mid,body+ch*.72,small?13:15,'#704731');
    this.text(ctx,this.notice||(guest?(story?'店长来信 · 选对商品解锁结局':'选一种商品招待顾客'):open?'主线获胜迎客 · 口碑 2 / 6 升级':pick?(engineer?'含工程师 +1 · 主线每星 +1':'主线每得一星 +1 点，重玩也算'):busy?'开工后由店长全程负责':'一次可建设一家店'),mid,body+ch*.9,small?12:14,this.notice?'#A43523':'#735845');
    const main=(label,tap)=>button('main',label,left,action,width,48,'#FFCB6A','#5A321B',tap);
    if(guest){
      street.menus[i].slice(0,2).forEach((name,j)=>{
        button('serve'+j,name,left+j*width*.51,action,width*.49,48,'#FFCB6A','#5A321B',()=>{
          const ok=street.serve(i,j,this.s.sales[i]);
          this.save(ok,i);
          if(ok&&story&&j===guest.answer)return go('headquarters',{room,shop:i,fromStreet:true,ending:j});
          if(ok&&story){this.notice='未合心意，再赢主线可重试';return;}
          if(ok)this.notice=(j===guest.answer?'很合心意！口碑 +'+rating:'谢谢款待！口碑 +1')+' · 经验 +10';
        });
      });
    }else if(open&&story)main('去主线赴约 ›',()=>go('levels'));
    else if(open){
      button('toggle',show?'收起街景画':'展示街景画',left,action,width*.49,48,'#BDEADB','#164D48',()=>this.save(street.toggle(),i));
      button('visit','去工位看看',left+width*.51,action,width*.49,48,'#FFCB6A','#5A321B',()=>go('decor',{room}));
    }else if(done)main('为'+shop.name+'剪彩',()=>this.save(street.open(i),i));
    else if(busy)main('去主线闯关  ›',()=>go('levels'));
    else if(a)main('查看'+street.shops[a.i].name,()=>{this.i=a.i;});
    else main('派'+p.name+'建设'+shop.name,()=>this.save(street.start(i,p.id),i));
  }
}
module.exports=Street;
