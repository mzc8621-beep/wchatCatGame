const Storage=require('./storage');
// Flat cell numbers run left to right, starting at the top-left.
const levels=[
  ['初次溜号',20,4,[6,8,16,18],[10,11,12,13,14,13,12,11],10],
  ['门前巡逻',24,0,[3,9,12,17,23],[10,11,6,5],10],
  ['护送文件',22,2,[6,8,11,13,18],[15,16,17,12,17,16],13,14],
  ['值班到点',20,4,[3,7,11,15,23],[5,6,1,2,1,6],13,null,9],
  ['最后的电梯',24,0,[6,8,16,18,21,9],[15,10,11,10,5,10],16,14,11],
  ['交替闸机',22,2,[6,8,16,18,10,14],[0,1,2,3,4,3,2,1],10,null,0,[7,17]],
  ['错峰通勤',20,4,[1,6,12,16,23],[8,7,2,3],12,14,0,[15,9]],
  ['归档行动',2,22,[6,8,11,13,16,18],[10,5,0,1,0,5],14,24,0,[7,14,17]],
  ['延迟打卡',24,0,[3,6,8,16,18],[10,11,12,7,12,11],14,null,11,[1,5,13,17]],
  ['双闸脱身',20,4,[6,8,11,13,18],[10,15,16,17,12,17,16,15],16,0,12,[5,7,9,19]],
].map(([name,start,exit,walls,route,limit,file,hold=0,gates=[]],id)=>({id,name,start,exit,walls,route,limit,file,hold,gates}));
function closed(l,cell,turn){
  const i=(l.gates||[]).indexOf(cell);
  return i!==-1 && turn%2!==i%2;
}
const directions=[-5,5,-1,1];
function initial(l){
  return {cat:l.start,boss:l.route[0],time:0,used:false,file:l.file==null,boxes:[],status:'playing'};
}
function adjacent(a,b){
  return b>=0&&b<25&&Math.abs(Math.floor(a/5)-Math.floor(b/5))+Math.abs(a%5-b%5)===1;
}
function allowed(l,s,a,b){
  return adjacent(a,b)&&!l.walls.includes(b)&&!s.boxes.includes(b);
}
function turn(l,s,move){
  if(s.status!=='playing'||!Number.isInteger(move))return null;
  const dash=Math.abs(move)===10||Math.abs(move)===2;
  if((dash&&s.used)||(!dash&&move!==0&&!directions.includes(move)))return null;
  const n={...s,time:s.time+1,used:s.used||dash,boxes:s.boxes.slice()};
  const step=dash?move/2:move;
  for(let i=0;i<(dash?2:1);i++){
    const cell=n.cat+step;
    if(step&&(!allowed(l,n,n.cat,cell)||closed(l,cell,n.time)))return null;
    n.cat=cell;
    if(cell===n.boss)return {...n,status:'撞上主管'};
    if(cell===l.file)n.file=true;
    if(cell===l.exit&&n.file&&n.time>=l.hold)return {...n,status:'won'};
  }
  n.boss=l.route[n.time%l.route.length];
  if(n.boss===n.cat)return {...n,status:'巡逻被抓'};
  if(n.time%2===0&&s.boss!==l.file&&s.boss!==l.exit&&!n.boxes.includes(s.boss))n.boxes.push(s.boss);
  if(n.time>=l.limit)n.status='下班超时';
  else if(!directions.some(d=>allowed(l,n,n.cat,n.cat+d)))n.status='无路可走';
  return n;
}
function replay(l,path){
  let s=initial(l);
  const frames=[s];
  for(const move of path){
    s=turn(l,s,move);
    if(!s)return null;
    frames.push(s);
  }
  return frames;
}
function best(id){
  const path=Storage.get('escape'+id);
  if(!Array.isArray(path)||path.length>levels[id].limit)return null;
  const frames=replay(levels[id],path);
  return frames&&frames[frames.length-1].status==='won'?path:null;
}
function record(id,path){
  const old=best(id);
  if(!Array.isArray(path)||path.length>levels[id].limit||old&&old.length<=path.length)return false;
  const frames=replay(levels[id],path);
  return !!frames&&frames[frames.length-1].status==='won'&&Storage.set('escape'+id,path);
}
module.exports={closed,levels,directions,initial,turn,replay,best,record};
