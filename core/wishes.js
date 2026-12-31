const staff=require('../data/staff');
const stories=require('../data/wishes');
const levels=require('../data/levels');
const {rewardRecord,saveReward}=require('./wallet');
const {readProgress,readCodex}=require('./progress');
const {readCafe}=require('./cafe');
const XP=20;
const pins=[[5,'铜'],[15,'银'],[30,'金']];
function pin(total){
  return pins.filter(([need])=>total>=need).length;
}
const valid=(id,path)=>staff.some(p=>p.id===id)&&(path===0||path===1);
const key=(id,path)=>id+'/'+path;
function count(state){
  return staff.reduce((n,p)=>n+[0,1].filter(i=>state?.done?.[key(p.id,i)]).length,0);
}
function describe(state,id,path,bonds){
  const k=key(id,path), row=stories[id];
  const second=!!state.done?.[key(id,1-path)];
  const need=second?2:1, bond=second?6:2;
  const points=bonds[id]||0, wins=state.wins?.[k]?.length||0;
  const done=!!state.done?.[k],active=state.active===k;
  return {k,id,path,title:row[1+path*2],letter:done?row[2+path*2]:'',
    need,bond,points,wins,active,done,ready:active&&wins>=need&&points>=bond,
    rule:path?'仅用普通箱通关':'三星通关'};
}
function view(){
  const state=readProgress().wishes||{}, bonds=readCafe().bonds,codex=readCodex();
  const people=staff.filter(p=>codex[p.id]).map(p=>({...p,line:stories[p.id][0],
    routes:[0,1].map(i=>describe(state,p.id,i,bonds))}));
  return {people,total:count(state),active:state.active};
}
function change(id,path,finish=false){
  if(!valid(id,path)||!readCodex()[id])return false;
  const record=rewardRecord('progress',{});
  if(!record)return false;
  const state={...record.data.wishes};
  const route=describe(state,id,path,readCafe().bonds);
  if(route.done||(finish&&!route.ready))return false;
  if(finish)state.done={...state.done,[route.k]:true};
  state.active=finish?'':route.k;
  return saveReward(record,'progress',{...record.data,wishes:state});
}
// Called only within the same transaction as a successful campaign win.
function advance(progress,level,stars,used){
  const state=progress.wishes;
  if(!state?.active||!levels.some(l=>l.id===level))return '';
  const [id,part]=state.active.split('/'), path=Number(part);
  if(!valid(id,path)||state.active!==key(id,path))return '';
  const route=describe(state,id,path,{});
  const wins=state.wins?.[route.k]||[];
  if(route.done||wins.length>=route.need||wins.includes(level)||(path?used!==0:stars!==3))return '';
  progress.wishes={...state,wins:{...state.wins,[route.k]:[...wins,level]}};
  return staff.find(p=>p.id===id).name+'的心愿 · '+(wins.length+1)+'/'+route.need;
}
module.exports={view,change,count,advance,XP,pin,pins};
