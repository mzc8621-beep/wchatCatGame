const Story=require('./story');
const {box}=require('./collection');
const studio=require('../core/studio');
const {KIT_ASSET_PATHS}=require('../data/kit-assets');
const {GameEngine}=require('../core/game-engine');
class Studio extends Story {
  onLoad(){
    const saved=studio.load();
    this.draft=saved.draft;
    this.code=saved.code;
    this.tool=1;
    this.path=[];
    return this.loadArt('kit',KIT_ASSET_PATHS,['portrait_orange']);
  }
  edit(i){
    const b=this.draft.board;
    if(Number(b[i])===this.tool)return;
    this.draft={...this.draft,board:b.slice(0,i)+this.tool+b.slice(i+1)};
    this.code=null;
    this.notice='';
  }
  start(){
    const level=studio.parse(this.draft);
    if(typeof level==='string'){this.notice=level;return;}
    this.engine=new GameEngine(level,{simulate:true});
    this.path=[];
    this.notice='';
  }
  place(r,c){
    if(this.engine.status!=='playing')return;
    const result=this.engine.placeObstacle(r,c);
    if(!result.ok){this.notice=result.reason;return;}
    this.path.push(r*5+c);
    this.notice='';
    if(this.engine.status==='won'){
      this.code=studio.certify(this.draft,this.path);
      this.notice=this.code?'验证通过，可导出':'回放校验失败';
    }
  }
  persist(){
    const level=studio.parse(this.draft);
    this.notice=typeof level==='string'?level:studio.save(this.draft,this.code)?'已保存到本机':'保存失败';
  }
  copy(){
    if(!this.code||!studio.verify(this.code)){this.notice='请先亲自试玩通关';return;}
    if(!wx.setClipboardData){this.notice='当前设备不支持复制';return;}
    wx.setClipboardData({data:this.code,fail:()=>{this.notice='复制失败';this.app.render();}});
  }
  importMap(){
    if(!wx.showModal){this.notice='设备不支持输入';return;}
    wx.showModal({title:'导入到编辑区',editable:true,placeholderText:'粘贴 WC1 关卡码，替换当前草稿',
      success:r=>{
        if(!this.alive||!r.confirm)return;
        const draft=studio.verify(String(r.content||'').trim());
        if(draft){
          this.draft=draft;
          this.code=null;
          this.notice='已导入，通关后可再导出';
        }else this.notice='版本不兼容或通关回放无效';
        this.app.render();
      }});
  }
  render(ctx){
    const {nav,space,left,width,w,small}=this.layout;
    const y=nav+space-49,mid=w/2,e=this.engine;
    this.header(ctx,'创作工坊',()=>{if(e){this.engine=null;this.notice='';}else this.go('arcade');},'#302452','#17685E');
    const row=(labels,actions,top,index)=>{
      const step=(width+5)/labels.length;
      labels.forEach((t,i)=>this.button(ctx,left+i*step,top,step-5,t,actions[i],index===i));
    };
    if(e){
      const size=Math.min(width-12,space-168);
      this.text(ctx,'试玩 · 剩余 '+e.obstaclesLeft+' 箱',mid,nav+18,18,'white');
      this.board(ctx,nav+48,size);
      this.text(ctx,this.notice||(e.status==='lost'?'猫咪逃走了':'点空地放纸箱'),mid,y-26,15,'#FFE08B');
      row(['编辑','重试',e.status==='won'?'导出':'撤回'],[()=>{this.engine=null;this.notice='';},()=>this.start(),
        ()=>{if(e.status==='won')this.copy();else if(e.undo()){this.path.pop();this.notice='';}}],y,2);
      return;
    }
    const size=Math.min(width,space-239),step=size/5;
    this.text(ctx,this.notice||'点格子放置 · 左上返回不会自动保存',mid,nav+17,small?13:15,'#FFE8A3');
    const colors=['#FFE6BF','#895E47','#81DFB7','#FFD36B','#FF9F70','#FFDD64','#AEDBE3','#C7B8FF'];
    this.draft.board.split('').forEach((v,i)=>{
      const x=mid-size/2+i%5*step,top=nav+39+Math.floor(i/5)*step;
      box(ctx,x+1,top+1,step-2,step-2,7,colors[v]);
      if(v==='3'&&this.images.portrait_orange)ctx.drawImage(this.images.portrait_orange,x,top,step,step);
      else if(v!=='0'&&v!=='1')this.text(ctx,studio.tiles[v],x+step/2,top+step/2,14,'#523224');
      this.addTouchable({x,y:top,w:step,h:step,onTap:()=>this.edit(i)});
    });
    for(const start of [0,4]){
      const group=studio.tiles.slice(start,start+4);
      row(group,group.map((_,i)=>()=>{this.tool=start+i;this.notice='';}),y-144+start*12,this.tool-start);
    }
    row(['箱数 '+this.draft.budget,'导入','保存','导出'],[()=>{this.draft={...this.draft,budget:this.draft.budget%9+1};this.code=null;this.notice='';},()=>this.importMap(),()=>this.persist(),()=>this.copy()],y-48,0);
    row(['试玩验证'],[()=>this.start()],y,0);
  }
}
module.exports=Studio;
