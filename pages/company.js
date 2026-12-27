const {CollectionPage,box}=require('./collection');
const company=require('../core/company');
const {readDecor}=require('../core/decor');
const {drawOffice}=require('../core/office');
const {MATCH_ASSET_PATHS}=require('../data/match-assets');
const {readSettings}=require('../core/settings');

class Company extends CollectionPage {
  onLoad(){
    this.moved=require('../core/season').progress().count;
    this.stats=company.growth();
    this.facade=require('../core/street').styles[require('../core/street').state().style||0];
    this.badge=require("../core/weekly").read().wear;
    this.slots=readDecor().slots;
    this.guests=company.guests(this.slots);
    this.selected='chair';
    this.open(this.query.room || 0);
    this.directory=!!this.query.directory;
    if(this.guests.run&&!readSettings().reducedMotion){
      this.timer=setInterval(()=>{
        if(this.alive&&!this.down&&!this.app.hidden&&this.app.currentPage===this)this.app.render();
      },150);
    }
    if(this.moved>=5) this.loadArt('kit',require('../data/kit-assets').KIT_ASSET_PATHS,['moving']);
    return this.loadArt('match',MATCH_ASSET_PATHS,['flash_dash']);
  }
  onUnload(){clearInterval(this.timer);super.onUnload();}
  goRoom(room){this.app.navigateTo("decor",{replace:true,query:{room}});}
  open(i){
    if(i>=this.stats.count){
      this.notice=company.levels[i]+' 级开放'+company.rooms[i];
      return;
    }
    this.index=i;
    this.room=company.load(i);
    this.undo=[];
    this.notice='';
  }
  change(next,undo=false){
    if(!company.valid(next)){
      this.notice='位置被占用或超出房间';
      return;
    }
    if(!company.save(this.index,next)){
      this.notice='未保存，请重试';
      return;
    }
    if(undo)this.undo.pop();
    else this.undo=this.undo.concat(this.room).slice(-30);
    this.room=next;
    this.notice='';
  }
  move(dx,dz,rotation=0){
    const [x,z,r]=this.room[this.selected];
    this.change({...this.room,[this.selected]:[x+dx,z+dz,(r+rotation)%4]});
  }
  render(ctx){
    const {nav,w,width,left,space,small}=this.layout;
    const s=this.stats,mid=w/2,room=this.room;
    const dark=room.night;
    this.header(ctx,'猫咪公司',()=>this.goRoom(this.index),dark?'#1B1B44':'#15455A',dark?'#534477':'#43877C');
    const row=(labels,actions,y,selected=-1)=>{
      const step=(width+5)/labels.length;
      labels.forEach((label,i)=>{
        const x=left+step*i,on=i===selected;
        box(ctx,x,y+3,step-5,39,13,on?'#FEC468':'#16374D');
        this.text(ctx,label,x+(step-5)/2,y+22,small?13:15,on?'#63300C':'#FFF8ED');
        this.addTouchable({x,y,w:step-5,h:45,onTap:actions[i]});
      });
    };
    const y=nav+space-47;
    const info='Lv.'+s.level+'  '+company.rooms[this.index];
    this.text(ctx,info,left+4,nav+15,18,'#FFE19C','left');
    this.text(ctx,s.level===30?'满级':s.xp%10+' / 10 经验',left+width-5,nav+15,14,'white','right');
    box(ctx,left,nav+35,width,7,4,'#0F3044');
    const fill=width*(s.level===30?1:s.xp%10/10);
    if(fill)box(ctx,left,nav+35,fill,7,4,'#FFCB65');
    if(this.directory){
      box(ctx,left,nav+47,width,39,15,'#FFCF72');
      this.text(ctx,'公司总部  ·  '+this.facade+'  ›',mid,nav+67,small?14:16,'#64371B');
      this.addTouchable({name:'hq',x:left,y:nav+45,w:width,h:44,onTap:()=>{
        this.app.navigateTo('headquarters',{replace:true,query:{room:this.index}});
      }});
      const step=(y-nav-100)/6;
      company.rooms.forEach((name,i)=>{
        const top=nav+91+i*step,open=i<s.count;
        box(ctx,left,top,width,step-6,13,open?'#FFEDBE':'#28495A');
        this.text(ctx,name,left+15,top+step/2-3,16,open?'#6F3A16':'#B2D4D4','left');
        this.text(ctx,open?'进入 ›':company.levels[i]+' 级开放',left+width-15,top+step/2-3,14,open?'#954817':'#B2D4D4','right');
        if(open)this.addTouchable({x:left,y:top,w:width,h:step-4,onTap:()=>{this.goRoom(i);}});
      });
      row(['岗位分工','猫街共建 ›','返回布置'],[()=>this.app.navigateTo('team',{replace:true,query:{room:this.index}}),()=>this.app.navigateTo('street',{replace:true,query:{room:this.index}}),()=>this.goRoom(this.index)],y,0);
      return;
    }
    const frame={x:left,y:nav+48,w:width,h:y-224-nav};
    const points=drawOffice(ctx,frame,{...this.slots,wall:dark?'night':this.slots.wall},.59,room,this.guests);
    if(this.images.moving){
      const [dx,dy]=points.desk;
      const size=Math.min(frame.h*.25,70);
      box(ctx,dx-size/2-2,dy-size/2-2,size+4,size/2+4,4,'white');
      ctx.drawImage(this.images.moving,dx-size/2,dy-size/2,size,size/2);
    }
    if(this.moved>=3){
      const [cx,cy]=points.wall;
      for(let i=-3;i<=3;i++){
        const x=cx+i*10,z=cy-24-Math.abs(i)*2;
        ctx.fillStyle=['#FF7868','#FFDA68','#58D1B4'][Math.abs(i)%3];
        ctx.beginPath();ctx.moveTo(x-5,z);ctx.lineTo(x+5,z);ctx.lineTo(x,z+11);ctx.fill();
      }
    }
    if(Number.isInteger(this.badge)){
      const [bx,by]=points.wall;
      box(ctx,bx-19,by-11,38,22,9,"#FFE08B");
      this.text(ctx,require("../core/weekly").medals[this.badge],bx,by,12,"#763F1B");
    }
    if(points.runner&&this.images.flash_dash){
      const [x,z]=points.runner;
      const size=Math.min(frame.h*.21,54);
      ctx.drawImage(this.images.flash_dash,x-size/2,z-size+(this.timer?Math.sin(Date.now()/110)*3:0),size,size);
    }
    const [x,z]=points[this.selected];
    box(ctx,x-5,z-5,10,10,5,'#FFDF57');
    this.text(ctx,this.notice|| (this.guests.run?'黑闪正在跑步':this.guests.sleep?'橘大福在猫窝午睡':'选中家具，用方向键移动一格'),mid,y-160,14,'#FFF3C7');
    const keys=Object.keys(company.names);
    row(Object.values(company.names),keys.map(k=>()=>{this.selected=k;this.notice='';}),y-144,keys.indexOf(this.selected));
    row(['左移','右移','靠墙','向前','旋转'],[()=>this.move(-1,0),()=>this.move(1,0),()=>this.move(0,-1),()=>this.move(0,1),()=>this.move(0,0,1)],y-96);
    row(['撤销','恢复默认',dark?'开灯':'夜景'],[()=>this.undo.length&&this.change(this.undo[this.undo.length-1],true),()=>this.change(company.defaults()),()=>this.change({...room,night:!dark})],y-48);
    row(['房间 '+s.count+'/6','去茶水间'],[()=>{this.directory=true;},()=>this.go('cafe')],y,0);
  }
}
module.exports=Company;
