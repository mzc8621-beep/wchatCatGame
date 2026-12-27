const {box,gradient}=require('./collection');
const partners=require('../core/partners');
const {readOutfits,setChest}=require('../core/outfits');
const {playSfx}=require('../core/audio');

function bow(ctx,x,y,size){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  for(const sign of [-1,1]){
    ctx.save();
    ctx.scale(sign,1);
    ctx.fillStyle='#992946';
    ctx.beginPath();
    ctx.moveTo(0,0);ctx.lineTo(.39,-.27);ctx.quadraticCurveTo(.63,.02,.4,.31);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#FF647B';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.39,-.23);ctx.lineTo(.43,.11);ctx.fill();
    ctx.restore();
  }
  box(ctx,-.12,-.12,.24,.26,.09,'#FFD468');
  ctx.restore();
}

function open(page){
  page.pairs=partners.forCat(page.selected);
  page.pairIndex=0;
  page.ending=null;
  page.pairNotice='';
  page.memories=partners.album();
}
function render(page,ctx){
  const {w,left,width,nav,space,small}=page.layout;
  const mid=w/2, bottom=nav+space;
  const scene=page.pairs[page.pairIndex];
  const other=scene.pair.find(p=>p.id!==page.selected);
  const known=page.codex[other.id];
  const close=scene.pair.every(p=>page.bonds[p.id]>=6);
  const collected=page.memories[scene.key]||0;
  const total=partners.count(page.selected,page.memories);
  const text=(value,x,y,size,color='#503221')=>page.text(ctx,value,x,y,size,color);
  page.header(ctx,'搭档回忆',()=>{page.pairs=null;},'#143952','#156E66');
  function button(name,x,y,bw,label,action,fill='#FFCD70',color='#603319'){
    box(ctx,x,y+3,bw,40,17,fill);
    text(label,x+bw/2,y+23,small?14:15,color);
    page.addTouchable({name,x,y,w:bw,h:46,onTap:action});
  }
  const top=nav+49, photo=Math.min(space*.44,width*.92);
  text(scene.title,mid,nav+21,small?21:25,'#FFE29B');
  for(const dir of [-1,1]){
    button(dir<0?'previousPair':'nextPair',dir<0?left:left+width-48,nav,48,dir<0?'‹':'›',()=>{
      page.pairIndex=(page.pairIndex+dir+page.pairs.length)%page.pairs.length;
      page.ending=null;page.pairNotice='';
    },'#37616F','#FFFFFF');
  }
  box(ctx,left,top,width,photo+9,22,'#FFEDC4');
  ctx.save();
  box(ctx,left+5,top+5,width-10,photo-1,18,'#FFDA95');
  ctx.clip();
  const bg=page.images.studio;
  if(bg){
    const scale=Math.max(width/bg.width,photo/bg.height);
    ctx.drawImage(bg,mid-bg.width*scale/2,top+photo-bg.height*scale,bg.width*scale,bg.height*scale);
  }
  const size=Math.min(width*.56,photo-47);
  scene.pair.forEach((p,i)=>{
    const x=mid+(i?1:-1)*width*.204,y=top+photo-39-size;
    const image=page.images[p.image];
    if(image){
      ctx.save();
      ctx.translate(x,y);
      if(i)ctx.scale(-1,1);
      ctx.drawImage(image,-size/2,0,size,size);
      page.drawOutfit(ctx,-size/2,0,size,p.id);
      ctx.restore();
    }
    box(ctx,x-53,top+photo-37,106,27,13,'#FFF9E8');
    text(p.name+(page.codex[p.id]?' · '+(page.bonds[p.id]||0):' · 未收集'),x,top+photo-24,12);
  });
  ctx.restore();
  box(ctx,mid-56,top+12,112,26,13,'#174957');
  text('搭档 '+(page.pairIndex+1)+' / '+page.pairs.length+'  ·  '+((collected&1)+(collected>>1))+' 张',mid,top+25,12,'#FFFBE6');

  const by=bottom-106, start=top+photo+15, row=(by-start)/4;
  box(ctx,left,start,width,by-start-4,18,'#FFFBEE');
  const result=scene.ends[page.ending];
  text(result?'已收藏 · '+scene.choices[page.ending]:'故事开场',mid,start+row*.65,14,'#18715A');
  const line=result||scene.line;
  const split=line.search(/[，。！]/);
  const cut=split>=6&&split<17?split+1:Math.ceil(line.length/2);
  const lines=line.length>17?[line.slice(0,cut),line.slice(cut)]:[line];
  lines.forEach((line,i)=>text(line,mid,start+row*1.93+(i-(lines.length-1)/2)*19,small?14:16));
  const hint=!known?'先收集'+other.name+'，再一起写回忆':close?'两条分支都可以体验':'双方亲密度达 6 点开放第二个选择';
  text(page.pairNotice||hint,mid,start+row*3.27,13,'#715636');
  const half=(width-10)/2;
  if(!known){
    button('meet',left,by,width,'查看'+other.name+'的档案 ›',()=>{page.pairs=null;page.openDetail(other.id,true);});
  }else scene.choices.forEach((label,i)=>{
    const locked=i===1&&!close;
    button('branch'+i,left+i*(half+10),by,half,(collected&(1<<i)?'✓ ':'')+label,()=>{
      if(locked){page.pairNotice='双方亲密度达 6 点后再来吧';return;}
      if(!partners.record(scene,i)){page.pairNotice='保存失败，请重试';return;}
      page.memories=partners.album();
      page.ending=i;page.pairNotice='';
      playSfx('task_reward');
    },locked?'#DFE0DC':i?'#FFCE6D':'#C0F2DF',locked?'#575659':'#49311F');
  });
  const wearing=page.outfits[page.selected]?.chest==='bow';
  const name=scene.pair.find(p=>p.id===page.selected).name;
  button('bow',left,bottom-51,width,'回忆 '+total+'/'+page.pairs.length*2+'  ·  '+(total<2?'集 2 张解锁蝴蝶结':(wearing?'摘下':'给'+name+'戴上')+'蝴蝶结'),()=>{
    if(total<2){page.pairNotice='每个不同结局计一张回忆';return;}
    if(!setChest(page.selected,'bow')){page.pairNotice='保存失败，请重试';return;}
    page.outfits=readOutfits();
    playSfx('dress_up');
  },'#15504E','#FFF1B9');
}
module.exports={open,render,bow};
