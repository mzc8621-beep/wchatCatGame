const {CollectionPage,box,gradient}=require('./collection');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const street=require('../core/street');

class Team extends CollectionPage{
  onLoad(){
    this.level=require('../core/owner').profile().level;
    this.people=street.team();
    this.job=0;this.offset=0;this.notice='';
    this.s=street.state();
    return this.loadArt('kit',KIT_ASSET_PATHS,this.people.map(p=>p.image));
  }
  assign(id){
    const ok=street.assign(this.job,id);
    this.s=street.state();
    this.notice=ok?(id?'任命成功，岗位已生效':'已卸任，可重新指派'):'未保存，请重试';
  }
  render(ctx){
    const {nav,left,width,space,w,small}=this.layout;
    const mid=w/2,back=()=>this.app.navigateTo(this.query.owner?'owner':'company',{replace:true,query:{room:this.query.room||0,directory:true}});
    this.header(ctx,'员工分工',back,'#203959','#116D69');
    if(this.s.error){this.text(ctx,'读取失败，请返回重试',mid,nav+60,16,'white');return;}
    const jobs=this.s.jobs,j=this.job,job=street.jobs[j],locked=this.level<job.level;
    const selected=this.people.find(p=>p.id===jobs[j]);
    const ink='#573523',green='#115F5B';
    const btn=(name,x,y,b,h,fn)=>this.addTouchable({name,x,y,w:b,h,onTap:fn});
    const gap=(width+6)/3;
    street.jobs.forEach((t,i)=>{
      const x=left+i*gap;
      box(ctx,x,nav,gap-6,56,15,i===j?'#FFD282':'#36587A');
      this.text(ctx,t.name,x+(gap-6)/2,nav+18,small?15:17,i===j?ink:'white');
      this.text(ctx,this.level<t.level?t.level+' 级开放':jobs[i]?'已到岗':'空缺',x+(gap-6)/2,nav+39,12,i===j?'#833F16':'#C9E0FB');
      btn('job'+i,x,nav,gap-6,56,()=>{this.job=i;this.notice='';});
    });
    const y=nav+66,h=Math.min(205,space*.285),sz=Math.min(width*.34,h*.78);
    box(ctx,left,y,width,h,21,gradient(ctx,y,h,'#FFF5D9','#FFD595'));
    const cx=left+width*.65;
    const person=selected||this.people[0];
    if(this.images[person.image]){
      ctx.save();if(!selected)ctx.globalAlpha=.48;
      ctx.drawImage(this.images[person.image],left+9,y+h*.39-sz/2,sz,sz);ctx.restore();
    }
    this.text(ctx,locked?'老板 Lv.'+job.level+' 开放':selected?selected.name:'等待任命',cx,y+h*.26,small?18:22,ink);
    this.text(ctx,job.desc,cx,y+h*.55,small?13:15,green);
    this.text(ctx,this.notice||(selected?'点已到岗员工可卸任':'选择下方员工上岗'),mid,y+h*.85,small?13:14,'#874025');
    const bottom=nav+space-46,top=y+h+13,bh=(bottom-top-5)/2;
    this.people.slice(this.offset,this.offset+6).forEach((p,i)=>{
      const x=left+i%3*gap,z=top+Math.floor(i/3)*bh,b=gap-6;
      const other=jobs.indexOf(p.id),on=other===j;
      box(ctx,x,z,b,bh-7,16,on?'#FFD57E':other>=0?'#B9DCE0':'#FFFAE8');
      const size=Math.min(b-6,bh-47);
      if(this.images[p.image])ctx.drawImage(this.images[p.image],x+(b-size)/2,z+1,size,size);
      this.text(ctx,p.name,x+b/2,z+bh-37,small?13:15,ink);
      this.text(ctx,on?'卸任':other>=0?street.jobs[other].name:locked?'未开放':'任命 ›',x+b/2,z+bh-19,12,green);
      btn('cat'+p.id,x,z,b,bh-7,()=>{
        if(locked)this.notice='老板达到 '+job.level+' 级后开放';
        else if(other>=0&&!on)this.notice='请先在'+street.jobs[other].name+'岗位卸任';
        else this.assign(on?null:p.id);
      });
    });
    const last=Math.floor((this.people.length-1)/6)*6;
    this.text(ctx,(this.offset/6+1)+' / '+(last/6+1),mid,bottom+22,15,'#FFF0C4');
    for(const d of [-1,1]){
      const x=d<0?left:left+width-90,off=this.offset+d*6;
      this.text(ctx,d<0?'‹ 上一页':'下一页 ›',x+45,bottom+22,15,off>=0&&off<=last?'white':'#A7CBC8');
      if(off>=0&&off<=last)btn('page'+d,x,bottom,90,44,()=>{this.offset=off;this.notice='';});
    }
  }
}
module.exports=Team;
