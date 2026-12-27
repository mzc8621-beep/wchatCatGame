const Storage=require('./storage');

// Three independent, replayable stages. Only the last stage calls for backup.
const stages=[
  ['初次交锋','本场虎哥不会撞箱，留意两个出口', [22],[0,4],[1,3,7,11,13,16,18], 4],
  ['破箱突围','虎哥被围会蓄力，能撞碎一个箱子', [17],[0,4,20],[1,3,7,11,13,16,18], 5],
  ['增援警报','第 2 步后黑闪从紫格增援，可提前挡住', [32],[0,6,42,48],[1,5,16,18,22,26,30,37,39], 7],
].map(([name,tip,starts,exits,walls,obstacles],i)=>{
  const size=i===2?7:5;
  const pos=n=>[Math.floor(n/size),n%size];
  return {id:301+i,rows:size,cols:size,name,tip,obstacles,
    cats:starts.map(n=>({type:'tiger',pos:pos(n)})),
    walls:walls.map(pos),exits:exits.map(pos),
    items:{coffee:0,fish:0,steel:0},
    abilities:{tigerSmash:i>0},
    reinforcement:i===2?{turn:2,type:'black',pos:[2,3]}:null};
});

function progress(){
  const saved=Storage.get('kingScores',[])||[];
  const scores=stages.map((s,i)=>Number.isInteger(saved[i])&&saved[i]>0&&saved[i]<=s.obstacles?saved[i]:0);
  return {scores,crowned:scores.every(Boolean)};
}

function record(engine){
  const i=stages.indexOf(engine.level);
  if(i<0||engine.status!=='won'||engine.turn<1)return false;
  const {scores}=progress();
  if(i&&!scores[i-1])return false;
  scores[i]=Math.min(scores[i]||Infinity,engine.turn);
  return Storage.set('kingScores',scores);
}
module.exports={stages,progress,record};
