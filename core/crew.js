const Storage=require('./storage');
const staff=require('../data/staff');
const keys=staff.map(p=>p.image.slice('portrait_'.length));
const person=key=>staff[keys.indexOf(key)];
const jobs=['泡下午茶','整理快递','布置花角','试做甜点','修理玩具','拍纪念照'];
function roster(room,strict=false){
  const get=k=>strict?Storage.read(k):Storage.get(k);
  const codex=get('codex')||{};
  const available=keys.filter(k=>k==='orange'||codex[person(k).id]);
  const old=get('companion'+room);
  if(Array.isArray(old))return [...new Set([...old.filter(k=>available.includes(k)),...available])];
  const i=available.indexOf(old);
  return i>0?available.slice(i).concat(available.slice(0,i)):available;
}
function assign(room,slot,key,rotate=false){
  try{
    const list=roster(room,true),i=list.indexOf(key);
    if(i<0||!Number.isInteger(slot)||slot<0||slot>=Math.min(3,list.length))return false;
    if(rotate)list.push(...list.splice(0,i));
    else [list[i],list[slot]]=[list[slot],list[i]];
    return Storage.set('companion'+room,list);
  }catch(_){return false;}
}
function pair(a,b){
  const [x,y]=[keys.indexOf(a),keys.indexOf(b)].sort((i,j)=>i-j);
  return x<0||x===y?null:{id:x+'-'+y,job:jobs[(x*3+y)%jobs.length]};
}
function history(){
  const raw=Storage.get('crewPairs',{})||{};
  const done={};
  keys.forEach((k,i)=>keys.slice(i+1).forEach(l=>{
    const {id}=pair(k,l);
    if(raw[id]===true)done[id]=true;
  }));
  return done;
}
function collaborate(room,a,b){
  const task=pair(a,b);
  if(!task)return null;
  try{
    const list=roster(room,true);
    if(list[0]!==a||!list.slice(1,3).includes(b))return null;
    const old=Storage.read('crewPairs',{})||{};
    if(old[task.id])return {fresh:false,job:task.job};
    if(Storage.set('crewPairs',{...old,[task.id]:true}))return {fresh:true,job:task.job};
  }catch(_){}
  return null;
}
// Only local rooms call this after both cats have responded. Shared visits stay read-only.
function meeting(room,list,index,cat){
  if(!cat.meeting||cat.socialTime<2100||cat.meeting.reported)return;
  cat.meeting.reported=true;
  const b=list[(index+(cat.meeting.target==='helper'?2:1))%list.length];
  const result=collaborate(room,list[index],b);
  if(result?.fresh)return result.job+' · 公司经验 +1';
}
module.exports={keys,person,roster,assign,pair,history,collaborate,meeting};
