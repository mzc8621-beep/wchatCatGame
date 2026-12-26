const Storage=require('./storage');
const {todayKey}=require('../data/daily');
// The bundled edition is always available in the archive.
const config={version:1,id:'move',title:'办公室搬家',start:'20260101',end:'20261231'};
const maps=[
  ['纸箱报到','orange','橘大福把自己打包了。',[22],[0,4],[1,3,6,8,16,18],[[17,-1,0]]],
  ['逆流而上','black','黑闪把传送带当成了跑步机。',[20],[0,4,24],[1,6,8,13,17],[[15,0,1],[11,-1,0]]],
  ['空箱疑云','milk','奶盖留了两份一模一样的快递。',[12],[0,4,20],[1,3,8,16,18,21],[[11,-1,0],[7,0,1]]],
  ['超重警告','tiger','虎哥说箱子有自己的想法。',[22],[0,4],[1,2,3,6,8,16,18],[[17,-1,0],[21,-1,0]]],
  ['乔迁合影','orange','全员到齐，新办公室开张了！',[20,18],[0,4,22],[1,3,6,8,12,21,23],[[11,0,-1],[13,0,1]]],
].map(([name,type,line,starts,exits,walls,belts],index)=>{
  const pos=n=>[Math.floor(n/5),n%5];
  return {id:201+index,rows:5,cols:5,name,line,obstacles:6,
    cats:starts.map((n,i)=>({type:i?'black':type,pos:pos(n)})),
    exits:exits.map(pos),walls:walls.map(pos),
    belts:belts.map(([n,r,c])=>[...pos(n),r,c]),items:{fish:0,coffee:0,steel:0}};
});
function edition(day=todayKey(),data=config){
  const active=!!data&&data.version===config.version&&data.id===config.id&&day>=data.start&&day<=data.end;
  return {...config,active};
}
function progress(){
  const raw=Storage.get('seasons',{})||{};
  const scores=raw.move||{};
  const count=maps.filter(l=>Number.isInteger(scores[l.id])&&scores[l.id]>0).length;
  return {count,scores};
}
function finish(e){
  if(e.status!=='won'||!maps.includes(e.level))return false;
  try{
    const raw=Storage.read('seasons',{});
    const move={...raw.move};
    const id=e.level.id;
    move[id]=Math.min(move[id]||Infinity,e.turn);
    return Storage.set('seasons',{...raw,move});
  }catch(_){return false;}
}
module.exports={edition,maps,progress,finish};
