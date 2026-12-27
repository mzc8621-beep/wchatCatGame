const Boss=require('./boss');
const {Run,best}=require('../core/sprint');
const {box,gradient}=require('./collection');
const {playSfx}=require('../core/audio');

class Sprint extends Boss {
  onLoad(){
    this.best=best();
    return super.onLoad();
  }
  start(){
    this.run=new Run(Date.now());
    this.loop();
  }
  loop(){
    clearInterval(this.timer);
    this.timer=setInterval(()=>{
      if(!this.alive||this.app.hidden||this.run.paused)return;
      const previous=this.run.engine;
      this.run.tick(Date.now());
      if(this.run.engine!==previous||!this.run.remaining)this.onTouchCancel();
      if(!this.run.remaining)clearInterval(this.timer);
      // Keep the hit object stable through a tap; time still expires while held.
      if(!this.down)this.app.render();
    },80);
  }
  onUnload(){clearInterval(this.timer);super.onUnload();}
  persistMatch(){
    this.onTouchCancel();
    if(this.run)this.run.pause(Date.now());
  }
  place(r,c){
    if(this.run.place(r,c,Date.now())){
      const status=this.run.engine.status;
      playSfx(status==='won'?'task_reward':status==='lost'?'feint':'place');
    }
  }
  back(){
    if(this.run&&this.run.remaining&&!this.run.paused)this.persistMatch();
    else this.go('arcade');
  }
  render(ctx){
    const {w,left,width,nav,space,small}=this.layout;
    const mid=w/2,bottom=nav+space-51,run=this.run;
    this.header(ctx,'限时抓猫',()=>this.back(),'#144855','#10233F');
    if(!this.ready)return;
    if(!run||run.paused||!run.remaining){
      const paused=run&&run.paused,done=run&&!run.remaining;
      const h=(bottom-nav-15)*.62;
      box(ctx,left,nav,width,h,27,gradient(ctx,nav,h,'#21A88B','#136278'));
      const size=Math.min(width*.61,h*.66);
      const hero=this.images.portrait_flash;
      if(hero)ctx.drawImage(hero,mid-size/2,nav+h*.06,size,size);
      this.text(ctx,!run?'60 秒 · 追捕黑闪':paused?'已暂停 · 剩 '+Math.ceil(run.remaining/1000)+' 秒':'抓到 '+run.caught+' 只',mid,nav+h*.78,small?23:28,'#FFEB97');
      this.text(ctx,!run?'本机最佳 '+this.best+' 只':paused?'已抓 '+run.caught+' 只 · 返回将结束本局':
        '最长连抓 '+run.longest+' 只 · 逃走 '+run.misses+' 只',mid,nav+h*.92,14,'#F1FFF7');
      const gap=(bottom-nav-h)/4;
      const top=nav+h;
      const high=best();
      const goal=high<3?'单局抓 3 只解锁猫爬架':high<6?'单局抓 6 只解锁蹦床':'已集齐限时挑战玩具';
      this.text(ctx,done?(run.recorded?'本机最佳 '+high+' 只':'成绩保存失败，请重试'):'点空格放箱，黑闪偏爱宽路',mid,top+gap,17,'white');
      this.text(ctx,done?(run.caught>this.best&&run.recorded?'刷新纪录！':'再来一局，挑战纪录'):'每图 5 箱 · 黑闪第 4 步连走两格',mid,top+gap*2,14,'#BCE0DE');
      this.text(ctx,goal,mid,top+gap*3,15,'#FFE19C');
      if(done){
        const half=(width-8)/2;
        this.button(ctx,left,bottom,half,run.recorded?'去工位':'重试保存',()=>{
          if(run.recorded)this.app.navigateTo('decor',{replace:true,query:{play:true}});
          else run.recorded=require('../core/sprint').record(run.caught);
        });
        this.button(ctx,left+half+8,bottom,half,'再来一局',()=>{this.best=best();this.start();},true);
      }else this.button(ctx,left,bottom,width,paused?'继续抓猫':'开始挑战',()=>{
        if(paused)run.resume(Date.now());
        else this.start();
      },true);
      return;
    }
    this.engine=run.engine;
    const size=Math.min(width-12,space-191);
    const y=nav+77+(space-size-191)*.28;
    const time=Math.ceil(run.remaining/1000),accent=time<=10?'#FF9777':'#FFE291';
    this.text(ctx,time+' 秒',left,nav+22,23,accent,'left');
    this.text(ctx,'连抓 '+run.streak,mid,nav+22,16,'#B4FFE6');
    this.text(ctx,'抓到 '+run.caught+' 只',left+width,nav+22,18,'white','right');
    box(ctx,left,nav+44,width,9,5,'#092839');
    box(ctx,left,nav+44,width*run.remaining/60000,9,5,accent);
    this.board(ctx,y,size);
    const status=this.engine.status;
    const msg=status==='won'?'抓到黑闪！ +1':status==='lost'?'溜走了，下一间！':
      run.notice||this.engine.level.name+'   ·   余 '+this.engine.obstaclesLeft+' 箱'+(this.engine.turn===3?'   ·   即将冲刺':'');
    this.text(ctx,msg,mid,(y+size+bottom)/2,small?15:17,status==='lost'?'#FFAA91':'#FFE5A1');
    this.button(ctx,left,bottom,width,'暂停',()=>this.persistMatch());
  }
}
module.exports=Sprint;
