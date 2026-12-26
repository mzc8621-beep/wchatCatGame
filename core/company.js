const Storage=require('./storage');
const {readProgress,clearedCount}=require('./progress');
const {readCafe,collectionSize}=require('./cafe');
const {readDecor}=require('./decor');
const {readCodex}=require('./progress');
const rooms=['小工位','第二工位','茶水间扩建','休息室','创意部门','星光天台'];
const levels=[1,5,10,15,20,30];
const sizes={desk:[7,3],chair:[3,3],bed:[3,3]};
const names={desk:'书桌',chair:'转椅',bed:'猫窝'};
function defaults(){
  return {desk:[1,0,0],chair:[3,3,0],bed:[7,5,0],night:false};
}
function growth(){
  const decor=readDecor();
  const clears=clearedCount(readProgress()),cards=collectionSize(readCafe());
  const sets=decor.owned.length-1;
  const pieces=sets*5+decor.pieces.length;
  const xp=clears*3+cards*2+pieces*2+sets*5;
  const level=Math.min(30,1+Math.floor(xp/10));
  return {level,xp,clears,cards,pieces,sets,count:levels.filter(n=>n<=level).length};
}
function valid(layout){
  const occupied=new Set(['8,1','9,1']);
  for(const name of Object.keys(sizes)){
    const pos=layout[name];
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
module.exports={growth,rooms,levels,defaults,sizes,names,valid,load,save,guests};
