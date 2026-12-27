const assert = require('assert');
const levels = require('../data/levels');
const puzzles = require('../data/office-puzzles');
const { GameEngine } = require('../core/game-engine');
const { catDistances, solveLevel } = require('../core/level-solve');
const { applyTool, tryTurn, reviewTurns } = require('../core/turn-review');
const { calcStars } = require('../core/stars');
const saves = require('../core/match-save');
const duel = require('../core/duel');
const data = { cat_game_duelBest: { 6: 1 } };
global.wx = {
  getStorageSync: key => data[key],
  setStorageSync: (key,v) => { data[key] = JSON.parse(JSON.stringify(v)); },
};
assert.strictEqual(puzzles.length,16);
assert.strictEqual(levels.length,90);
let timed = 0, pressure = 0, glass = 0;
for (const level of puzzles) {
  assert.strictEqual(levels[level.id - 1],level);
  assert(level.id > 5 && level.id <= 50 && level.id % 10);
  assert(catDistances(level).every(c => Number.isFinite(c.dist) && c.dist > 1));
  assert.strictEqual(!!level.plate, !!level.gates.length);
  if (level.limit) timed++;
  if (level.plate) pressure++;
  if (level.glass.length) glass++;
  const solution = solveLevel(level);
  assert.strictEqual(solution.status, 'won');
  const game = new GameEngine(level);
  for (const [r,c] of [...level.glass, ...level.gates]) {
    for (const tool of ['box','fish','coffee','steel']) assert(!applyTool(game,tool,r,c).ok);
  }
  assert.strictEqual(game.turn,0);
  for (const step of solution.path) {
    const {tool,row,col} = step;
    assert(applyTool(game,tool,row,col).ok);
    if (game.status === 'playing') {
      const copy = new GameEngine(level, {simulate:true});
      assert(copy.importState(JSON.parse(JSON.stringify(game.exportState()))));
      assert.deepStrictEqual([...copy.spentTiles],[...game.spentTiles]);
      assert.deepStrictEqual([...copy.steelBlocks],[...game.steelBlocks]);
    }
  }
  assert.strictEqual(game.status,'won','level '+level.id);
  assert.strictEqual(calcStars(game,level),3);
  if (level.plate) assert(level.gates.every(p=>game.isSteelBox(...p)));
}

const level = levels[5];
const g = new GameEngine(level);
g.steelCount = 1;
const before = g.capture();
assert(g.placeSteel(...level.plate).ok);
assert(g.isSteelBox(...level.gates[0]));
assert(g.undo());
assert(!g.isSteelBox(...level.gates[0]) && !g.spentTiles.size);
assert.strictEqual(g.steelCount,before.steelCount);
[g.cats[0].row,g.cats[0].col] = level.gates[0];
assert(!g.placeObstacle(...level.plate).ok);
assert(!g.placeSteel(...level.plate).ok);
assert.strictEqual(g.turn,0);
assert.strictEqual(g.obstaclesLeft,level.obstacles);

const deadline = {id:13,rows:3,cols:3,cats:[{type:'orange',pos:[1,0]}],
  exits:[[1,2]],walls:[[0,1],[2,1]],obstacles:4,limit:1};
const last = new GameEngine(deadline);
last.placeObstacle(1,1);
assert.strictEqual(last.status,'won');
const timeout = new GameEngine(deadline);
timeout.placeCoffee(0,0);
assert.strictEqual(timeout.message,'围堵超时');
assert(tryTurn(reviewTurns(timeout)[0]).message.includes('步数耗尽'));
const escape = new GameEngine({...deadline,cats:[{type:'orange',pos:[1,1]}]});
escape.placeObstacle(0,0);
assert.strictEqual(escape.status,'lost');
assert(escape.cats[0].escaped && escape.message !== '围堵超时');

const legacy = {id:'campaign:6',snapshot:before};
const oldLevel = levels.forSave(level,legacy);
assert(!oldLevel.revision && saves.matches(legacy,'campaign',oldLevel));
assert(!saves.matches(legacy,'campaign',level));
assert.strictEqual(duel.best({levelId:6}),0);
assert(!duel.invite({levelId:6,target:1}).target);
duel.record(6,5);
assert.strictEqual(duel.best({levelId:6}),5);
const query = Object.fromEntries(new URLSearchParams(duel.share({levelId:6},5).query));
assert.strictEqual(duel.invite(duel.invite(query)).target,5);
console.log('Replayed 16 three-star office maps. Timed',timed,'pressure',pressure,'glass',glass);

// Replaying a pre-1.6 coffee must not introduce a box or spend a new inventory item.
{
const legacy=new GameEngine({...deadline,limit:3});
const before=legacy.capture();
assert(legacy.replayLegacyCoffee(1,1).ok);
assert.equal(legacy.playerBlocks.size,0);
const restoredCoffee=new GameEngine(legacy.level);
restoredCoffee.importState(legacy.exportState());
assert(saves.restoreTurns(restoredCoffee,[{tool:'coffee',place:[1,1],before}]));
assert.equal(restoredCoffee.history[0].tool,'legacyCoffee');
assert.equal(tryTurn({...restoredCoffee.history[0],level:legacy.level,before}).status,'playing');
assert.equal(tryTurn({tool:'coffeeBox',place:[1,1],level:legacy.level,before}).status,'won');
}
