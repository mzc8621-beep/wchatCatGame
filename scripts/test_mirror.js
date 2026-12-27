const assert=require('assert');
const {GameEngine}=require('../core/game-engine');
const {solveLevel,catDistances}=require('../core/level-solve');
const {stages,scores,record}=require('../core/mirror');
const Mirror=require('../pages/mirror');
const storage={};
let fail=false;
global.wx={getStorageSync:k=>storage[k],setStorageSync:(k,v)=>{if(fail)throw Error();storage[k]=v;}};
for(const [i,s] of stages.entries()){
  assert(catDistances(s).every(c=>Number.isFinite(c.dist)&&c.dist>=3));
  const sol=solveLevel(s);
  assert.equal(sol.status,'won');
  const e=new GameEngine(s,{simulate:true});
  for(const a of sol.path){
    const cell=e.mirrorCell(a.row,a.col),n=e.playerBlocks.size;
    const before=e.obstaclesLeft;
    assert(e.placeObstacle(a.row,a.col).ok);
    assert.equal(e.obstaclesLeft,before-1);
    assert.equal(e.playerBlocks.size,n+(cell?2:1));
    if(cell)assert(e.playerBlocks.has(cell.join(',')));
  }
  assert.equal(e.status,'won');
  fail=true;
  assert(!record(e));
  fail=false;
  assert(record(e));
  assert.equal(scores()[i],sol.path.length);
}
assert.deepEqual(Object.keys(storage),['cat_game_mirrorBest']);
const game=new GameEngine(stages[1],{simulate:true});
assert.deepEqual(game.mirrorCell(2,0),[2,4]);
assert.equal(game.mirrorCell(4,2),null);
assert.equal(game.mirrorCell(0,3),null);
assert(game.placeObstacle(2,0).ok);
assert(game.undo());
assert.equal(game.playerBlocks.size,0);
assert.equal(game.turn,0);
assert.equal(game.obstaclesLeft,2);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const point=b=>({changedTouches:[{clientX:b.x+b.w/2,clientY:b.y+b.h/2}]});
for(const [w,h] of [[320,568],[390,844],[430,932]]){
  const app={systemInfo:{windowWidth:w,windowHeight:h,safeArea:{top:30,bottom:h-20}},render(){p.render(ctx);}};
  const p=new Mirror(app);
  p.ready=true;p.best=scores();p.onResize();app.render();
  for(const b of p.touchables)assert(b.h>=44&&b.y+b.h<=h-20);
  p.start(0);app.render();
  const down=point(p.touchables[22]);
  p.onTouchStart(down);
  assert.equal(p.preview.length,2);
  p.onTouchMove(point(p.touchables[0]));
  p.onTouchEnd(down);
  assert.equal(p.engine.turn,0);
  p.onTouchStart(down);p.onTouchEnd(down);
  assert.equal(p.engine.status,'won');
}
console.log('Mirror puzzles, joint undo, storage isolation, preview and drag cancellation passed');
