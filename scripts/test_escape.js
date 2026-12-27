const assert=require('assert');
const game=require('../core/escape');
const data={};
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=v;}};
function solve(l){
  const queue=[[game.initial(l),[]]],seen=new Set();
  for(let i=0;i<queue.length;i++){
    const [s,path]=queue[i];
    if(s.status==='won')return path;
    if(s.status!=='playing')continue;
    const key=JSON.stringify(s);
    if(seen.has(key))continue;
    seen.add(key);
    for(const d of [0,...game.directions,...game.directions.map(x=>2*x)]){
      const next=game.turn(l,s,d);
      if(next)queue.push([next,path.concat(d)]);
    }
  }
}
for(const l of game.levels){
  const path=solve(l);
  console.log(l.name,path);
  assert(path&&path.length<=l.limit);
  assert(game.record(l.id,path));
  assert(!game.record(l.id,path));
  assert.deepEqual(game.best(l.id),path);
  assert.equal(game.replay(l,path).at(-1).status,'won');
}
const l=game.levels[0],s=game.initial(l);
assert(!game.turn(l,s,-1));
assert.equal(game.turn(l,s,-10).status,'撞上主管');
assert.equal(game.turn(l,{...s,cat:3,time:l.limit-1},1).status,'won');
assert.equal(game.turn(l,{...s,boxes:[15,21]},0).status,'无路可走');
assert(!game.turn(l,{...s,used:true},2));
assert.equal(game.turn(l,{...s,cat:11},0).status,'巡逻被抓');
assert.equal(game.turn(l,{...s,time:l.limit-1},0).status,'下班超时');
const gates=game.levels[5];
assert(!game.turn(gates,{...game.initial(gates),cat:12},-5));
assert(game.turn(gates,{...game.initial(gates),cat:12,time:1},-5));
assert(!game.turn(gates,{...game.initial(gates),cat:12},-10));
