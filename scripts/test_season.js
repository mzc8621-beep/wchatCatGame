const assert=require('assert');
const season=require('../core/season');
const {GameEngine}=require('../core/game-engine');
const {solveLevel}=require('../core/level-solve');
const data={cat_game_seasons:{previous:{prize:true}}};
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=v;}};
assert(!season.edition('20270101').active);
assert(!season.edition('20261231',null).active);
assert(!season.edition('20261231',{version:2}).active);
assert(season.edition('20261231').active);
for(const l of season.maps){
  const e=new GameEngine(l,{simulate:true});
  assert(!season.finish(e));
  const path=solveLevel(l).path;
  for(const a of path)assert(e.placeObstacle(a.row,a.col).ok);
  assert.equal(e.status,'won');
  assert(season.finish(e));
  assert(season.finish(e));
}
assert.equal(season.progress().count,5);
assert(data.cat_game_seasons.previous.prize);
const level={...season.maps[0],walls:[],exits:[[0,2]],belts:[[3,2,-1,0],[2,2,-1,0]]};
const e=new GameEngine(level,{simulate:true});
e.placeObstacle(1,1);
assert.equal(e.cats[0].row,2);
assert(e.undo());
e.placeObstacle(2,2);
assert.equal(e.cats[0].row,3);
assert(!data.cat_game_wallet);
console.log('Five moving maps, conveyors, undo, archive and previous prizes passed');
const Season=require('../pages/season');
const page=new Season({systemInfo:{windowWidth:320,windowHeight:568},render(){}});
global.wx.loadSubpackage=({fail})=>fail(new Error('offline'));
page.onLoad().then(()=>{
  assert(page.ready&&!page.images.moving);
  page.start(season.maps[0]);
  assert.equal(page.engine.status,'playing');
}).catch(err=>{console.error(err);process.exitCode=1;});
