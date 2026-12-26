const assert = require('assert');
const tower = require('../core/endless');
const { GameEngine } = require('../core/game-engine');
const { solveLevel } = require('../core/level-solve');
const { applyTool } = require('../core/turn-review');
const data = { cat_game_coins: 50, cat_game_match: 'campaign' };
global.wx = {
  getStorageSync: key => data[key] && JSON.parse(JSON.stringify(data[key])),
  setStorageSync: (key,value) => { data[key]=JSON.parse(JSON.stringify(value)); },
};
const paths = new Map();
const seeds = Number(process.argv[2] || 1);
for (let seed=0;seed<seeds;seed++) {
  let run = tower.start(seed).active;
  const seen = new Set();
  for (let floor=1;floor<=(seeds===1?5:30);floor++) {
    assert.strictEqual(run.floor,floor);
    assert.strictEqual(run.map.id,tower.template(seed,floor).id);
    assert.strictEqual(!!run.map.boss,floor%5===0);
    assert(!seen.has(run.map.id));
    seen.add(run.map.id);
    if (!paths.has(run.map.id)) {
      const base=tower.levelFor({...run,buffs:{},carry:0,once:''});
      const solution=solveLevel(base);
      assert.equal(solution.status,'won',run.map.id);
      paths.set(run.map.id,solution.path);
    }
    const engine=new GameEngine(tower.levelFor(run),{simulate:true});
    for (const {tool,row,col} of paths.get(run.map.id)) {
      assert(applyTool(engine,tool,row,col).ok);
      if (engine.status==='playing') {
        tower.commit(run,engine,100);
        assert.deepStrictEqual(tower.read().active.match.snapshot,JSON.parse(JSON.stringify(engine.exportState())));
      }
    }
    assert.equal(engine.status,'won');
    const pick=tower.commit(run,engine,200).active;
    assert.equal(tower.commit(run,engine,200),null);
    assert.equal(tower.start(seed),null);
    assert.deepEqual(pick.options,tower.read().active.options);
    assert.equal(new Set(pick.options).size,3);
    assert(pick.carry<=2);
    assert(!tower.choose(pick,'invalid'));
    run=tower.choose(pick,pick.options[0]).active;
    assert(!tower.choose(pick,pick.options[0]));
    for(const [id,n] of Object.entries(run.buffs)) assert(n<=tower.perks[id][2]);
  }
  assert(tower.abandon(run,0));
  assert(!tower.abandon(run,0));
}
assert.equal(tower.read().records.length,Math.min(5,seeds));
assert.equal(data.cat_game_coins,50);
assert.equal(data.cat_game_match,'campaign');
const fresh=tower.start(3).active;
const engine=new GameEngine(tower.levelFor({...fresh,buffs:{undo:2,supply:1}}),{simulate:true});
assert.equal(engine.undoLimit,3);
const boxes=engine.obstaclesLeft;
for(let i=0;i<engine.level.rows && !engine.turn;i++)
  for(let j=0;j<engine.level.cols && !engine.turn;j++) engine.placeObstacle(i,j);
assert(engine.spentTiles.has('supply'));
assert(engine.obstaclesLeft>=boxes);
engine.status='lost';
assert.equal(tower.commit(fresh,engine,500).active.phase,'over');
wx.setStorageSync=()=>{throw Error('full');};
assert.equal(tower.start(),null);
console.log('Endless passed',seeds,'seeds',paths.size,'templates');
