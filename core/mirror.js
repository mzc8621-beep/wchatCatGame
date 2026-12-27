const Storage=require('./storage');
const stages=[
  ['对称前台',[22],[0,4],[1,3,6,8,11,13,17],2],
  ["两侧走廊",[12],[0,4,20,24],[15,2,1,8,19],2],
  ["并肩出发",[11,13],[0,4,20,24],[9,5,19,16,17],3],
  ["楼上楼下",[12],[0,4,20,24],[6,21,17,7],2],
  ["回形通道",[7],[0,4,20,24],[5,15,23,10,17,12],3],
  ["两班交接",[7,17],[0,4,20,24],[12,9,18,10,2,23],3],
  ["旋转门厅",[12],[0,4,20,24],[6,17,2,9,22],2],
  ["错位货架",[11,13],[0,4,20,24],[15,1,7,19,22,9],3],
  ["双猫夜巡",[7,17],[0,4,20,24,10],[1,18,11,14,16,15],3],
].map(([name,starts,exits,walls,obstacles],i)=>{
  const pos=n=>[Math.floor(n/5),n%5];
  return {id:501+i,name,rows:5,cols:5,mirror:['vertical','horizontal','center'][Math.floor(i/3)],
    obstacles,walls:walls.map(pos),exits:exits.map(pos),items:{coffee:0,fish:0,steel:0},
    cats:starts.map((n,j)=>({type:j?'tiger':'black',pos:pos(n)})),abilities:{tigerSmash:false,flashSprint:true}};
});
function scores(){
  const raw=Storage.get('mirrorBest',{})||{};
  return stages.map((s,i)=>Number.isInteger(raw[i])&&raw[i]>0&&raw[i]<=s.obstacles?raw[i]:0);
}
function record(e){
  const i=stages.indexOf(e.level);
  if(i<0||e.status!=='won'||e.turn<1)return false;
  const best=scores();
  if(i&&!best[i-1])return false;
  best[i]=Math.min(best[i]||Infinity,e.turn);
  return Storage.set('mirrorBest',best);
}
module.exports={stages,scores,record};
