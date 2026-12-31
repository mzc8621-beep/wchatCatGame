const Storage=require('./storage');
const {readProgress,clearedCount}=require('./progress');
const {readCafe,collectionSize}=require('./cafe');
const {readDecor}=require('./decor');
const {readCodex}=require('./progress');
const rooms=['小工位','第二工位','茶水间扩建','休息室','创意部门','星光天台'];
const levels=[1,5,10,15,20,30];
const sizes={desk:[7,3],chair:[3,3],bed:[3,3],toy:[2,2],toy2:[2,2],toy3:[2,2]};
const names={desk:'书桌',chair:'转椅',bed:'猫窝'};
function defaults(){
  return {desk:[1,0,0],chair:[3,3,0],bed:[7,5,0],night:false};
}
function growth(){
  const decor=readDecor();
  const clears=clearedCount(readProgress()),cards=collectionSize(readCafe());
  const sets=decor.owned.length-1;
  const pieces=sets*5+decor.pieces.length;
  const pairs=Object.keys(require('./crew').history()).length;
  const xp=pairs+require("./street").state().built.filter(Boolean).length*5+clears*3+cards*2+pieces*2+sets*5;
  const level=Math.min(30,1+Math.floor(xp/10));
  return {level,xp,pairs,clears,cards,pieces,sets,count:levels.filter(n=>n<=level).length};
}
function valid(layout){
  if(!layout||typeof layout!=='object')return false;
  const seen=new Set();
  for(const slot of toySlots){
    const id=layout[kindKey(slot)];
    if(layout[slot]===undefined&&id===undefined)continue;
    if(!layout[slot]||!require('./playground').toyFor(id)||seen.has(id)||toySlots[seen.size]!==slot)return false;
    seen.add(id);
  }
  const occupied=new Set(['8,1','9,1']);
  for(const name of Object.keys(sizes)){
    const pos=layout[name];
    if(name.startsWith('toy')&&pos===undefined)continue;
    if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isInteger))return false;
    const [x,z,a]=pos;
    const [w,d]=a%2?sizes[name].slice().reverse():sizes[name];
    if(x<0||z<0||a<0||a>3||x+w>10||z+d>8)return false;
    for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++){
      const key=i+','+j;
      if(occupied.has(key))return false;
      occupied.add(key);
    }
  }
  return true;
}
// The first slot is the selected toy and retains the original save format.
const toySlots=['toy','toy2','toy3'];
function kindKey(slot){return slot.replace('toy','play');}
function arranged(room,entries){
  const next={...room};
  toySlots.forEach((slot,i)=>{
    delete next[slot];
    delete next[kindKey(slot)];
    if(entries[i])[next[kindKey(slot)],next[slot]]=entries[i];
  });
  return next;
}
function accessible(room){
  if(!room.toy)return true;
  const paths=require('./room').paths(room);
  return toySlots.every(k=>!room[k]||require('./playground').approach(paths,room[k]));
}
function withToy(room,id){
  const entries=toySlots.filter(k=>room[k]).map(k=>[room[kindKey(k)],room[k]]);
  if(!id)return arranged(room,entries.slice(1));
  const index=entries.findIndex(e=>e[0]===id);
  if(index>=0)return arranged(room,[...entries.splice(index,1),...entries]);
  if(entries.length>=toySlots.length)return null;
  for(const z of [4,3,6,5,2,1,0]){
    for(const x of [1,6,3,4,2,5,7,0,8]){
      const next=arranged(room,[[id,[x,z,0]],...entries]);
      if(valid(next)&&accessible(next))return next;
    }
  }
  return null;
}
function load(index){
  const saved=Storage.get('companyRoom'+index);
  return saved&&valid(saved)?saved:defaults();
}
function save(index,layout){
  return Number.isInteger(index)&&index>=0&&index<growth().count&&valid(layout)
    &&Storage.set('companyRoom'+index,layout);
}
function guests(slots){
  const codex=readCodex();
  return {sleep:!!codex.orange&&slots.bed==='night',run:!!codex.black&&slots.floor==='night'};
}
module.exports={accessible,toySlots,kindKey,withToy,growth,rooms,levels,defaults,sizes,names,valid,load,save,guests};
