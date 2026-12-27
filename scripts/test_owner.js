const assert=require('assert');
const owner=require('../core/owner');
const street=require('../core/street');
const {claimToday,readCheckin}=require('../core/checkin');
const {GameEngine}=require('../core/game-engine');
const {solveLevel}=require('../core/level-solve');
const level=require('../data/levels')[0];
const Game=require('../pages/game');
let data={},fail=false;
global.wx={
  getStorageSync:k=>data[k]&&JSON.parse(JSON.stringify(data[k])),
  setStorageSync(k,v){if(fail)throw Error();data[k]=JSON.parse(JSON.stringify(v));},
  removeStorageSync(k){delete data[k];}
};
assert.equal(owner.profile().xp,0);
assert(!owner.equip('role',1));
assert(!owner.equip('suit',1));
assert(owner.equip('hair',2));
data.cat_game_checkin={lastKey:'20250301',streak:4};
data.cat_game_progress={stars:{1:3}};
data.cat_game_achievements={first_win:123};
data.cat_game_codex={orange:true};
const xp=4*15+12+24+5+40+30;
assert.equal(owner.profile().xp,xp);
assert.equal(owner.profile().xp,xp);
assert(claimToday(new Date(2025,2,4)).ok);
assert.equal(readCheckin().total,5);
assert(!claimToday(new Date(2025,2,4)).ok);
assert.equal(owner.profile().xp,xp+15);
assert.equal(readCheckin().streak,1);
data.cat_game_playStats={wins:9999};
assert.equal(owner.profile().level,60);
for(const k of Object.keys(owner.needs)){
  assert(!owner.equip(k,-1));
  assert(owner.equip(k,owner.needs[k].length-1));
}
fail=true;
assert(!owner.equip('role',1));
assert.equal(owner.profile().role,2);
fail=false;
function play(){
  const game=new Game({render(){}});
  game.level=level;game.mode='campaign';game.engine=new GameEngine(level);
  for(const step of solveLevel(level).path){
    game.selectedTool=step.tool;
    assert(game.applyTool(game.engine,step.row,step.col).ok);
  }
  game.persistResult();game.persistResult();
  assert(game.ownerNote);
  return {coins:game.lastReward.coins,bond:game.friendReward.points};
}
for(const role of [0,1,2]){
  data={cat_game_playStats:{wins:300,winStreak:0,bestWinStreak:0}};
  assert(owner.equip('role',role));
  assert.deepEqual(play(),{coins:[55,50,65][role],bond:role===1?2:1});
  assert.deepEqual(play(),{coins:0,bond:0});
}
data={cat_game_street:{built:['mint']}};
assert.equal(street.state().points[0],0);
const start=owner.profile().xp;
for(let n=0;n<3;n++){
  assert(street.win(3));
  const t=street.state().queue[0];
  assert.deepEqual(street.state().queue[0],t);
  assert(!street.win(2));
  fail=true;
  assert(!street.serve(0,t.answer,n));
  fail=false;
  assert(street.serve(0,t.answer,n));
  assert(!street.serve(0,t.answer,n));
}
assert.equal(street.grade(street.state().points[0]),3);
assert(owner.profile().gifts[0]);
assert.equal(owner.profile().xp,start+30);
console.log('Owner history, cap, roles, replay, check-in and street service passed');

// Company posts have their own assignment slots and never change cat AI.
data={cat_game_codex:{orange:true,black:true}};
assert(!street.assign(1,'black'));
assert(!street.assign(0,'milk'));
assert(street.assign(0,'orange'));
data.cat_game_playStats={wins:200};
assert(!street.assign(1,'orange'));
assert(street.assign(1,'black'));
assert(street.assign(2,'mint'));
assert(street.start(0,'mint'));
assert.equal(street.state().active.n,2);
assert(street.assign(0,null));
assert.equal(street.state().active.n,2);
fail=true;
assert(!street.assign(1,null));
fail=false;
assert.equal(street.state().jobs[1],'black');
data.cat_game_street.built=['mint','orange','black'];
data.cat_game_street.active=null;
assert(street.win(1));
const visitors=street.state().queue;
assert.equal(visitors.filter(Boolean).length,2);
const idx=visitors.findIndex(Boolean);
assert(street.serve(idx,visitors[idx].answer,0));
assert.equal(street.state().points[idx],3);
assert(street.assign(1,null));
assert(street.win(3));
assert.equal(street.state().queue.filter(Boolean).length,2);
console.log('Team gates, unique assignments, failed saves and all three post effects passed');
