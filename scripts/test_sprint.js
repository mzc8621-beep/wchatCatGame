const assert=require('assert');
const {map,count,Run,best,record}=require('../core/sprint');
const {solveLevel}=require('../core/level-solve');
const {GameEngine}=require('../core/game-engine');
const storage={};
let fail=false;
global.wx={getStorageSync:k=>storage[k],setStorageSync:(k,v)=>{if(fail)throw Error();storage[k]=v;}};
for(let i=0;i<count;i++)for(let r=0;r<4;r++){
  const level=map(i,r);
  const game=new GameEngine(level,{simulate:true});
  const res=solveLevel(level);
  assert.equal(res.status,'won');
  for(const exit of level.exits){
    const single=new GameEngine({...level,exits:[exit]},{simulate:true});
    const path=single.findExitPath(single.cats[0]);
    assert(path&&path.length>2,level.name+' exit '+exit);
  }
  for(const a of res.path)assert(game.placeObstacle(a.row,a.col).ok);
  assert.equal(game.status,'won');
}
const run=new Run(0,()=>.23);
const deck=new Set();
for(let i=0;i<count;i++){
  deck.add(run.index);
  const path=solveLevel(run.engine.level).path;
  for(const a of path)assert(run.place(a.row,a.col,run.last+100));
  assert.equal(run.caught,i+1);
  const old=run.index;
  assert(!run.place(2,2,run.last+1));
  run.pause(run.last+200);
  const left=run.remaining;
  assert(!run.place(2,2,run.last+5000));
  run.resume(run.last+5000);
  run.tick(run.last+100);
  assert.equal(run.remaining,left-100);
  assert.equal(run.index,old);
  run.tick(run.last+500);
  assert.notEqual(run.index,old);
}
assert.equal(deck.size,count);
assert.equal(run.longest,count);
assert.equal(best(),count);
assert(record(1));
assert.equal(best(),count);
assert.deepEqual(Object.keys(storage),['cat_game_sprintBest']);
fail=true;
assert(!record(50));
const expired=new Run(1000);
assert(!expired.place(1,2,61000));
assert.equal(expired.remaining,0);
assert.equal(expired.engine.turn,0);
console.log('Sprint: 48 variants, deck, timer, transitions, pauses and standalone scores passed');

const cross=map(2,1);
const open=new GameEngine(cross,{simulate:true});
const usual=new GameEngine({...cross,preferSpace:false},{simulate:true});
const fast=open.findExitPath(open.cats[0]),normal=usual.findExitPath(usual.cats[0]);
assert.equal(fast.length,normal.length);
assert.deepEqual(fast[1],[2,2]);
assert.deepEqual(normal[1],[1,1]);
