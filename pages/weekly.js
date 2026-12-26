const {CollectionPage,box}=require('./collection');
const weekly=require('../core/weekly');
const {cases}=require('../data/events');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
class Weekly extends CollectionPage{
  onLoad(){
    this.state=weekly.read();
    return this.loadArt('kit',KIT_ASSET_PATHS,cases.map(p=>p.image));
  }
  open(id){
    this.story=cases[id];
    this.seen=0;
    this.end=null;
  }
  render(ctx){
    const {nav,left,width,w,space,small}=this.layout;
    const mid=w/2,y=nav+space-48;
    const story=this.story,s=this.state;
    const button=(x,top,bw,label,fn,bright=false)=>{
      box(ctx,x,top+1,bw,43,15,bright?'#FFD477':'#315E65');
      this.text(ctx,label,x+bw/2,top+22,small?13:15,bright?'#603611':'white');
      this.addTouchable({x,y:top,w:bw,h:45,onTap:fn});
    };
    this.header(ctx,story?'办公室故事':'本周活动',()=>story?this.open(-1):this.go(this.query.from==='arcade'?'arcade':'daily'),'#123851','#267369');
    const bw=(width-8)/2;
    if(!story){
      const h=space*.253;
      box(ctx,left,nav,width,h,18,'#FFF4D8');
      this.text(ctx,s.title+'  ·  '+(s.wins[s.day]||0)+'/2 枚',mid,nav+h*.2,18,'#75401E');
      this.text(ctx,'通关 +1   '+s.target+' +1',mid,nav+h*.49,14,'#335354');
      this.text(ctx,'本周 '+s.score+'/3 枚   ·   '+s.medal+'挂饰'+(s.claimed?'已领取':''),mid,nav+h*.78,15,'#8F4817');
      const step=(y-nav-h-43)/5;
      this.text(ctx,'故事册   ·   每篇有两个结局',mid,nav+h+20,14,'#FFDF8E');
      cases.forEach((p,i)=>{
        const flags=s.album[i]||0;
        const count=(flags&1)+(flags>>1);
        button(left,nav+h+40+i*step,width,(i===s.id?'本周  ':'')+p.title+'   '+count+'/2',()=>this.open(i),i===s.id);
      });
      button(left,y,bw,'去挑战',()=>this.go('daily'));
      button(left+bw+8,y,bw,this.message||(s.claimed?'去看挂饰':'领取挂饰'),()=>{
        if(s.claimed)return this.go('company');
        if(weekly.read().week!==s.week){this.state=weekly.read();this.message='已换周';return;}
        this.message=weekly.claim()?'':s.score<3?'还差 '+(3-s.score)+' 枚':'保存失败';
        this.state=weekly.read();
      },true);
      return;
    }
    this.text(ctx,story.title,mid,nav+22,21,'#FFE0A0');
    const img=this.images[story.image],size=Math.min(width*.61,space*.34);
    if(img)ctx.drawImage(img,mid-size/2,nav+46,size,size);
    const top=nav+size+60;
    const step=(y-top-10)/3;
    story.clues.forEach((line,i)=>{
      const cy=top+i*step;
      const seen=this.seen&(1<<i);
      box(ctx,left,cy,width,step-6,14,seen?'#FFF6DF':'#214359');
      this.text(ctx,seen?line:'查看线索 '+(i+1)+'  ›',mid,cy+step/2-3,small?13:16,seen?'#633B21':'#FFDC85');
      this.addTouchable({x:left,y:cy,w:width,h:step-5,onTap:()=>{this.seen|=1<<i;}});
    });
    if(this.end!==null){
      button(left,y,width,this.end+'  ›',()=>this.open(-1),true);
    }else if(this.seen===7){
      story.choices.forEach((label,i)=>button(left+i*(bw+8),y,bw,label,()=>{
        this.end=weekly.collect(story.id,i)?story.ends[i]:'存档失败，请重试';
        this.state=weekly.read();
      },true));
    }else button(left,y,width,'跳过调查，直接选择',()=>{this.seen=7;});
  }
}
module.exports=Weekly;
