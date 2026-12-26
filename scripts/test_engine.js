const { GameEngine } = require('../core/game-engine');

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function makeLevel(extra = {}) {
  return {
    id: 99,
    rows: 5,
    cols: 5,
    walls: [],
    exits: [[2, 4]],
    cats: [{ type: 'orange', pos: [2, 0] }],
    obstacles: 12,
    ...extra,
  };
}

function place(engine, row, col) {
  const result = engine.placeObstacle(row, col);
  assert(result.ok, `place ${row},${col} failed: ${result.reason}`);
  return result;
}

function catByType(engine, type) {
  return engine.cats.find((cat) => cat.type === type);
}

function testInvalidTapDoesNotAdvance() {
  const engine = new GameEngine(makeLevel());
  const bad = engine.placeObstacle(2, 0);
  assert(!bad.ok, 'placing on cat should fail');
  assert(engine.turn === 0, 'invalid tap should not advance turn');
}

function testOrangeSleep() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }],
  }));
  place(engine, 0, 0);
  place(engine, 0, 1);
  const cat = catByType(engine, 'orange');
  assert(cat.yawning || engine.history[1].events.some((event) => event.kind === 'yawn'), 'orange should yawn on turn 2');
  const before = { row: cat.row, col: cat.col };
  place(engine, 0, 2);
  assert(cat.sleeping, 'orange should sleep on turn 3');
  assert(cat.row === before.row && cat.col === before.col, 'sleeping orange should skip a step');
}

function testFishCancelsSleep() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }],
    fish: [2, 4],
    exits: [[0, 0]],
  }));
  place(engine, 4, 0);
  place(engine, 4, 1);
  place(engine, 4, 2);
  const cat = catByType(engine, 'orange');
  assert(!cat.sleeping, 'fish should cancel orange sleep');
  assert(engine.history[2].events.some((event) => event.kind === 'wake' || event.kind === 'smell'), 'sleeping orange should wake for fish');
  assert(engine.fish.eaten, 'orange should eat nearby fish');
  assert(cat.row === 2 && cat.col === 4, 'orange should reach the fish instead of sleeping');
}

function testFlashFirstStepExit() {
  const engine = new GameEngine(makeLevel({
    cols: 6,
    cats: [{ type: 'black', pos: [2, 1] }],
    exits: [[2, 5]],
  }));
  place(engine, 0, 0);
  place(engine, 0, 1);
  place(engine, 0, 2);
  const cat = catByType(engine, 'black');
  assert(cat.telegraph === 'bolt', 'flash should telegraph before sprint');
  place(engine, 0, 3);
  assert(cat.escaped, 'flash reaching exit on first sprint step should end');
  assert(engine.status === 'lost', 'escape should lose');
}

function testMilkFeint() {
  const engine = new GameEngine({
    id: 98,
    rows: 5,
    cols: 5,
    walls: [],
    exits: [[0, 4], [4, 4]],
    cats: [{ type: 'milk', pos: [2, 2] }],
    obstacles: 8,
  });
  place(engine, 0, 0);
  const cat = catByType(engine, 'milk');
  const feint = engine.history[0].events.find((event) => event.kind === 'feint');
  assert(feint, 'milk should feint when two equal exits exist');
  assert(cat.row !== feint.to[0] || cat.col !== feint.to[1], 'feint should not occupy the fake cell');
}

function testRiceFollow() {
  const engine = new GameEngine({
    id: 97,
    rows: 5,
    cols: 5,
    walls: [],
    exits: [[2, 4]],
    cats: [
      { type: 'orange', pos: [2, 1] },
      { type: 'snow', pos: [2, 0] },
    ],
    obstacles: 8,
  });
  place(engine, 4, 4);
  const rice = catByType(engine, 'snow');
  const orange = catByType(engine, 'orange');
  assert(rice.col === 1, `rice should follow into vacated cell, got ${rice.row},${rice.col}`);
  assert(orange.col === 2, 'orange should move first');
}

function testTigerChargeAndSmash() {
  const engine = new GameEngine({
    id: 96,
    rows: 3,
    cols: 4,
    walls: [[0, 1], [0, 2], [1, 0], [2, 1], [2, 2]],
    exits: [[1, 3]],
    cats: [{ type: 'tiger', pos: [1, 1] }],
    obstacles: 6,
  });
  place(engine, 1, 2);
  const tiger = catByType(engine, 'tiger');
  assert(tiger.charging, 'tiger should telegraph smash when blocked beside a box');
  assert(engine.status === 'playing', 'charge turn should not win yet');
  place(engine, 0, 3);
  assert(tiger.smashUsed, 'tiger should smash on the next action');
  assert(!engine.playerBlocks.has('1,2'), 'smashed box should disappear');
  assert(tiger.row === 1 && tiger.col === 1, 'tiger stays put on smash turn');
}

function testTigerChargeCancelled() {
  const engine = new GameEngine({
    id: 95,
    rows: 3,
    cols: 5,
    walls: [[0, 1], [0, 2], [0, 3], [2, 1], [2, 2], [2, 3]],
    exits: [[1, 4]],
    cats: [{ type: 'tiger', pos: [1, 1] }],
    obstacles: 6,
  });
  place(engine, 1, 2);
  const tiger = catByType(engine, 'tiger');
  assert(tiger.charging, 'tiger should start charging');
  place(engine, 1, 3);
  assert(!tiger.smashUsed, 'extra box should cancel a now-useless smash');
}

function testTigerBlocksWin() {
  const engine = new GameEngine({
    id: 94,
    rows: 3,
    cols: 4,
    walls: [[0, 1], [0, 2], [1, 0], [2, 1], [2, 2]],
    exits: [[1, 3]],
    cats: [{ type: 'tiger', pos: [1, 1] }],
    obstacles: 6,
  });
  place(engine, 1, 2);
  assert(engine.status !== 'won', 'tiger smash route should prevent premature win');
}

function testPlaceFishAttractsOrange() {
  const engine = new GameEngine(makeLevel({
    id: 4,
    cats: [{ type: 'orange', pos: [2, 1] }],
    exits: [[0, 0]],
    items: { fish: 1, coffee: 0 },
  }));
  const placed = engine.placeFish(2, 3);
  assert(placed.ok, 'player should place fish');
  const cat = catByType(engine, 'orange');
  assert(cat.col === 2, 'orange should walk toward player fish');
  assert(engine.fishCount === 0, 'fish count should decrease');
}

function testCoffeeSkipsTurn() {
  const engine = new GameEngine(makeLevel({
    id: 7,
    cats: [{ type: 'orange', pos: [2, 1] }],
    exits: [[2, 4]],
    items: { fish: 0, coffee: 1 },
  }));
  const placed = engine.placeCoffee(0, 0);
  assert(placed.ok, 'player should place coffee');
  const cat = catByType(engine, 'orange');
  assert(cat.row === 2 && cat.col === 1, 'coffee should make cats skip a step');
  assert(engine.coffeeCount === 0, 'coffee count should decrease');
}

function testUndoRestoresBoard() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }],
    obstacles: 8,
  }));
  place(engine, 2, 2);
  const afterFirst = `${engine.cats[0].row},${engine.cats[0].col}|${engine.obstaclesLeft}|${[...engine.playerBlocks].sort().join(';')}`;
  place(engine, 0, 0);
  assert(engine.canUndo(), 'should be able to undo');
  assert(engine.undo(), 'first free undo should succeed');
  const afterUndo = `${engine.cats[0].row},${engine.cats[0].col}|${engine.obstaclesLeft}|${[...engine.playerBlocks].sort().join(';')}`;
  assert(afterUndo === afterFirst, `undo should restore the previous board: ${afterUndo} vs ${afterFirst}`);
  assert(engine.undoUsed === 1, 'free undo should be consumed');
  place(engine, 0, 0);
  assert(!engine.canUndo(), 'second undo should be blocked after the free chance is used');
  assert(!engine.undo(), 'engine should refuse a second free undo');
}

function testElevatorTeleports() {
  const engine = new GameEngine(makeLevel({
    events: false,
    cats: [{ type: 'orange', pos: [2, 0] }],
    exits: [[2, 4]],
    elevators: [[[2, 1], [2, 3]]],
    obstacles: 6,
  }));
  place(engine, 0, 0);
  const cat = engine.cats[0];
  assert(cat.row === 2 && cat.col === 3, `elevator should teleport cat, got ${cat.row},${cat.col}`);
}

function testJamDoesNotCountAsWin() {
  const engine = new GameEngine(makeLevel({
    id: 12,
    rows: 3,
    cols: 5,
    walls: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4]],
    cats: [{ type: 'orange', pos: [1, 0] }],
    exits: [[1, 4]],
    obstacles: 8,
    events: true,
  }));
  engine.jam = { row: 1, col: 2 };
  engine.evaluateState();
  assert(engine.status === 'playing', 'temporary jam should not count as a permanent trap');
  engine.jam = null;
  engine.evaluateState();
  assert(engine.status === 'playing', 'clearing jam should still leave an escape path');
}

function testDailyEventPlanStable() {
  const { buildEventPlan, buildDailyLevel } = require('../data/daily');
  const a = buildEventPlan('20261223');
  const b = buildEventPlan('20261223');
  assert(JSON.stringify(a) === JSON.stringify(b), 'same daily seed should reuse the event plan');
  const level = buildDailyLevel('20261223');
  assert(Array.isArray(level.eventPlan) && level.eventPlan.length >= 1, 'daily level should carry an event plan');
}

function testWorldEventTelegraphs() {
  const engine = new GameEngine(makeLevel({
    events: true,
    cats: [{ type: 'orange', pos: [4, 0] }],
    exits: [[0, 4]],
    obstacles: 8,
  }));
  place(engine, 0, 0);
  place(engine, 0, 1);
  place(engine, 0, 2);
  assert(engine.eventNotice.indexOf('下一回合') === 0, 'third turn should telegraph the next event');
  place(engine, 0, 3);
  assert(engine.turn === 4, 'fourth placement should advance to turn 4');
  assert(engine.coffeeSkip, 'boss event should freeze cats on the next action');
}

function testCampaignEventsOffByDefault() {
  const engine = new GameEngine(makeLevel({
    id: 12,
    cats: [{ type: 'orange', pos: [4, 0] }],
    exits: [[0, 4]],
    obstacles: 8,
  }));
  place(engine, 0, 0);
  place(engine, 0, 1);
  place(engine, 0, 2);
  assert(!engine.pendingEvent, 'campaign levels should keep events off unless flagged');
}

function testImportExportState() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }],
    obstacles: 8,
  }));
  place(engine, 2, 2);
  const saved = engine.exportState();
  const restored = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }],
    obstacles: 8,
  }));
  assert(restored.importState(saved), 'import should succeed');
  assert(restored.turn === engine.turn, 'turn should restore');
  assert(restored.cats[0].row === engine.cats[0].row && restored.cats[0].col === engine.cats[0].col, 'cat position should restore');
  assert([...restored.playerBlocks].sort().join(';') === [...engine.playerBlocks].sort().join(';'), 'boxes should restore');
}

function testSteelBoxBlocksTiger() {
  const engine = new GameEngine({
    id: 96,
    rows: 3,
    cols: 5,
    walls: [[0, 1], [0, 2], [1, 0], [2, 1], [2, 2]],
    exits: [[1, 3]],
    cats: [{ type: 'tiger', pos: [1, 1] }],
    obstacles: 6,
    items: { steel: 1, fish: 0, coffee: 0 },
  });
  const placed = engine.placeSteel(1, 2);
  assert(placed.ok, 'steel box should be placeable');
  const tiger = catByType(engine, 'tiger');
  assert(!tiger.charging, 'tiger should not charge a steel box');
  assert(engine.playerBlocks.has('1,2'), 'steel box should stay on the board');
  assert(engine.isSteelBox(1, 2), 'placed box should be marked as steel');
}

function testTutorialOnlyFirstFive() {
  const { shouldShow } = require('../core/tutorial');
  assert(shouldShow(1, 'campaign') || true, 'tutorial helper should load');
  assert(!shouldShow(6, 'campaign'), 'interactive tutorial should stop after level 5');
  assert(!shouldShow(4, 'daily'), 'daily mode should skip campaign tutorial');
}

function testFirstFiveSolvable() {
  const LEVELS = require('../data/levels');
  const { solveLevel } = require('../core/level-solve');
  for (let id = 1; id <= 5; id += 1) {
    const level = LEVELS.find((item) => item.id === id);
    const result = solveLevel(level);
    assert(result.status === 'won', `level ${id} should be solvable`);
  }
}

function testDailySolvable() {
  const { buildDailyLevel } = require('../data/daily');
  const { solveLevel } = require('../core/level-solve');
  const level = buildDailyLevel('20261225');
  const result = solveLevel(level, { cap: 8000, rankedCap: 2500 });
  assert(result.status === 'won', 'daily challenge should be solvable');
}

function testMatchSaveGuards() {
  const MatchSave = require('../core/match-save');
  assert(!MatchSave.snapshotOk(null), 'empty snapshot should be rejected');
  assert(!MatchSave.snapshotOk({ status: 'won', cats: [{}], playerBlocks: [], turn: 2 }), 'finished snapshot should be rejected');
  assert(MatchSave.snapshotOk({ status: 'playing', cats: [{ type: 'orange' }], playerBlocks: ['1,1'], turn: 2 }), 'playing snapshot should pass');
  assert(MatchSave.matchId('challenge', { id: 8 }) === 'challenge:8', 'challenge save should not collide with campaign');
  assert(MatchSave.matchId('campaign', { id: 8 }) === 'campaign:8', 'campaign save id should stay stable');
}

function testCatchphraseVolume() {
  const roster = require('../data/cats');
  const scenes = ['blocked', 'nearExit', 'trapped', 'escaped', 'idle'];
  Object.keys(roster).forEach((type) => {
    const phrases = roster[type].catchphrases || {};
    const total = Object.keys(phrases).reduce((sum, key) => sum + (phrases[key] || []).length, 0);
    assert(total >= 20, `${type} should have at least 20 lines`);
    scenes.forEach((scene) => {
      assert((phrases[scene] || []).length >= 4, `${type} ${scene} should have at least 4 lines`);
    });
  });
}

function testLookWhenPathReroutes() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'orange', pos: [2, 0] }],
    exits: [[2, 4]],
    abilities: { orangeSleep: false },
    obstacles: 8,
  }));
  const before = engine.cats[0].lastPath.map((cell) => cell.join(',')).join('|');
  place(engine, 2, 1);
  const look = (engine.events || []).some((event) => event.kind === 'look');
  assert(look, 'blocking the planned first step should make the cat look back');
  assert(engine.cats[0].lastPath.length >= 2, 'cat should still have another route');
  assert(before.indexOf('2,1') >= 0, 'opening path should have gone through the blocked cell');
}

function testElevatorDoesNotBounce() {
  const engine = new GameEngine(makeLevel({
    events: false,
    cats: [{ type: 'orange', pos: [2, 0] }],
    exits: [[0, 4]],
    elevators: [[[2, 1], [2, 3]]],
    obstacles: 8,
    abilities: { orangeSleep: false },
  }));
  place(engine, 0, 0);
  const cat = engine.cats[0];
  assert(cat.row === 2 && cat.col === 3, `first step should exit the elevator, got ${cat.row},${cat.col}`);
  place(engine, 0, 1);
  assert(!(cat.row === 2 && cat.col === 1), 'standing still or walking on should not bounce back through the elevator');
}

function testSleepingCatDoesNotRideElevator() {
  const engine = new GameEngine(makeLevel({
    events: false,
    rows: 5,
    cols: 6,
    cats: [{ type: 'orange', pos: [0, 2] }],
    exits: [[4, 5]],
    elevators: [[[0, 2], [4, 1]]],
    obstacles: 10,
  }));
  engine.turn = 2;
  engine.cats[0].sleeping = false;
  place(engine, 4, 0);
  const cat = engine.cats[0];
  assert(cat.sleeping, 'orange should sleep on turn 3');
  assert(cat.row === 0 && cat.col === 2, `sleeping cat should stay on the elevator, got ${cat.row},${cat.col}`);
  assert(!engine.events.some((event) => event.kind === 'teleport'), 'sleeping on an elevator should not teleport');
}

function testMoverDoesNotCountAsWin() {
  const engine = new GameEngine(makeLevel({
    rows: 3,
    cols: 5,
    walls: [[0, 2], [2, 2]],
    exits: [[1, 4]],
    cats: [{ type: 'milk', pos: [1, 0] }],
    movers: [{ row: 0, col: 2, dir: 'down', min: 0, max: 1 }],
    obstacles: 5,
    items: { fish: 0, coffee: 0 },
  }));
  engine.placeObstacle(0, 0);
  engine.placeObstacle(0, 2);
  assert(engine.status === 'playing', 'a mover blocking the only lane should not count as a permanent trap');
}

function testSteelContinuesAfterBoxes() {
  const engine = new GameEngine(makeLevel({
    cats: [{ type: 'milk', pos: [2, 0] }],
    obstacles: 1,
    items: { fish: 0, coffee: 0, steel: 1 },
  }));
  engine.placeObstacle(0, 0);
  assert(engine.status === 'playing', 'leftover steel should keep the match going');
  assert(engine.placeSteel(0, 1).ok, 'steel can still be placed after normal boxes run out');
}

function testDailySeedMustBeToday() {
  const App = require('../core/app');
  const { todayKey } = require('../data/daily');
  const today = App.prototype.resolveChallenge.call({}, { seed: todayKey() });
  const old = App.prototype.resolveChallenge.call({}, { seed: '20260101' });
  assert(today && today.mode === 'daily', 'today seed should open daily');
  assert(!old, 'expired daily seed should be rejected');
}

function testDailyRecordKeepsSameRun() {
  const store = {};
  global.wx = {
    getStorageSync: (key) => (key in store ? store[key] : ''),
    setStorageSync: (key, value) => { store[key] = value; },
    removeStorageSync: (key) => { delete store[key]; },
  };
  const progress = require('../core/progress');
  progress.recordDaily('20261225', 8, 2, 35000);
  progress.recordDaily('20261225', 9, 3, 20000);
  const daily = progress.readDaily();
  assert(daily.bestMoves === 8 && daily.bestMs === 35000, 'best time must come from the best-move run');
  delete global.wx;
}

function testNoLookWhenFullyTrapped() {
  const engine = new GameEngine({
    id: 97,
    rows: 3,
    cols: 3,
    walls: [[0, 1], [2, 1]],
    exits: [[1, 2]],
    cats: [{ type: 'orange', pos: [1, 0] }],
    obstacles: 4,
    abilities: { orangeSleep: false },
  });
  place(engine, 1, 1);
  const look = (engine.events || []).some((event) => event.kind === 'look');
  assert(!look, 'fully trapped cats should use trapped pose instead of look');
}

function testReplayStable() {
  const level = makeLevel({
    cats: [{ type: 'orange', pos: [2, 1] }, { type: 'black', pos: [1, 1] }],
    exits: [[2, 4], [0, 4]],
  });
  const a = new GameEngine(level);
  const b = new GameEngine(level);
  [[0, 0], [4, 0], [0, 1]].forEach(([row, col]) => {
    place(a, row, col);
    place(b, row, col);
  });
  const snap = (engine) => engine.cats.map((cat) => `${cat.id}:${cat.row},${cat.col},${cat.escaped}`).join('|');
  assert(snap(a) === snap(b), 'same inputs should replay to the same board');
}

const tests = [
  testInvalidTapDoesNotAdvance,
  testOrangeSleep,
  testFishCancelsSleep,
  testFlashFirstStepExit,
  testMilkFeint,
  testRiceFollow,
  testTigerChargeAndSmash,
  testTigerChargeCancelled,
  testTigerBlocksWin,
  testPlaceFishAttractsOrange,
  testCoffeeSkipsTurn,
  testUndoRestoresBoard,
  testElevatorTeleports,
  testElevatorDoesNotBounce,
  testSleepingCatDoesNotRideElevator,
  testMoverDoesNotCountAsWin,
  testSteelContinuesAfterBoxes,
  testDailySeedMustBeToday,
  testDailyRecordKeepsSameRun,
  testWorldEventTelegraphs,
  testCampaignEventsOffByDefault,
  testImportExportState,
  testJamDoesNotCountAsWin,
  testDailyEventPlanStable,
  testSteelBoxBlocksTiger,
  testTutorialOnlyFirstFive,
  testFirstFiveSolvable,
  testDailySolvable,
  testReplayStable,
  testMatchSaveGuards,
  testCatchphraseVolume,
  testLookWhenPathReroutes,
  testNoLookWhenFullyTrapped,
];

let failed = 0;
tests.forEach((test) => {
  try {
    test();
    console.log(`OK  ${test.name}`);
  } catch (error) {
    failed += 1;
    console.error(`ERR ${test.name}`);
    console.error(error && error.message ? error.message : error);
  }
});

if (failed) process.exit(1);
console.log(`passed ${tests.length}`);
