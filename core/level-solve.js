const { GameEngine } = require('./game-engine');

function keyOf(engine) {
  const cats = engine.cats.map((cat) => [
    cat.id,
    cat.row,
    cat.col,
    cat.escaped ? 1 : 0,
    cat.sleeping ? 1 : 0,
    cat.yawning ? 1 : 0,
    cat.charging ? 1 : 0,
    cat.smashUsed ? 1 : 0,
    cat.telegraph || '',
    cat.followDisabled || 0,
    cat.feintCooldown || 0,
  ].join(',')).join('|');
  const fish = engine.fish && !engine.fish.eaten
    ? `${engine.fish.row},${engine.fish.col}`
    : 'x';
  const movers = (engine.movers || []).map((item) => `${item.row},${item.col},${item.dir}`).join(';');
  return [
    [...engine.spentTiles].sort().join(';'),
    engine.turn,
    engine.coffeeSkip,
    engine.jam ? `${engine.jam.row},${engine.jam.col}` : '-',
    engine.obstaclesLeft,
    engine.fishCount,
    engine.coffeeCount,
    engine.steelCount,
    [...engine.playerBlocks].sort().join(';'),
    [...(engine.steelBlocks || [])].sort().join(';'),
    cats,
    fish,
    movers,
  ].join('#');
}

function legalCells(engine) {
  const cells = [];
  for (let row = 0; row < engine.rows; row += 1) {
    for (let col = 0; col < engine.cols; col += 1) {
      if (engine.canPlaceOn(row, col).ok) cells.push([row, col]);
    }
  }
  return cells;
}

function rankedCells(engine) {
  const cells = legalCells(engine);
  const scores = {};
  engine.cats.forEach((cat) => {
    if (cat.escaped) return;
    const path = engine.findExitPath(cat);
    if (!path) return;
    path.forEach(([row, col], index) => {
      const id = `${row},${col}`;
      scores[id] = (scores[id] || 0) + Math.max(1, 10 - index);
    });
  });
  if (engine.plate) scores[engine.plate] = 10000;
  cells.sort((a, b) => (scores[`${b[0]},${b[1]}`] || 0) - (scores[`${a[0]},${a[1]}`] || 0));
  return cells;
}

function fishCells(engine, full) {
  if (engine.fishCount <= 0) return [];
  if (engine.fish && !engine.fish.eaten) return [];
  const oranges = engine.cats.filter((cat) => cat.type === 'orange' && !cat.escaped);
  if (!oranges.length) return [];
  const cells = rankedCells(engine);
  if (full && engine.rows * engine.cols <= 36) return cells;
  return cells.filter(([row, col]) => oranges.some((cat) => (
    Math.abs(cat.row - row) + Math.abs(cat.col - col) <= 3
  ))).slice(0, full ? 16 : 8);
}

function coffeeCell(engine) {
  if (engine.coffeeCount <= 0) return null;
  return rankedCells(engine)[0] || legalCells(engine)[0] || null;
}

function applyAction(engine, action) {
  if (action.tool === 'fish') return engine.placeFish(action.row, action.col);
  if (action.tool === 'coffee') return engine.placeCoffee(action.row, action.col);
  if (action.tool === 'steel') return engine.placeSteel ? engine.placeSteel(action.row, action.col) : { ok: false };
  return engine.placeObstacle(action.row, action.col);
}

function actionsOf(engine, options = {}) {
  const list = [];
  const ranked = rankedCells(engine);
  const boxes = options.fullCells ? legalCells(engine) : ranked.slice(0, options.boxLimit || 10);
  if (engine.obstaclesLeft > 0) {
    boxes.forEach(([row, col]) => list.push({ tool: 'box', row, col }));
  }
  fishCells(engine, !!options.fullCells).forEach(([row, col]) => list.push({ tool: 'fish', row, col }));
  const coffee = coffeeCell(engine);
  if (coffee) list.push({ tool: 'coffee', row: coffee[0], col: coffee[1] });
  if (engine.steelCount > 0) {
    ranked.slice(0, 6).forEach(([row, col]) => list.push({ tool: 'steel', row, col }));
  }
  return list;
}

function search(level, options = {}) {
  const cap = options.cap || 8000;
  const start = new GameEngine(level, { simulate: true });
  if (start.status === 'won') {
    return { status: 'won', nodes: 0, leftover: start.obstaclesLeft, moves: 0, path: [] };
  }
  if (start.status !== 'playing') {
    return { status: start.status, nodes: 0, leftover: start.obstaclesLeft, moves: 0, path: [] };
  }

  const worker = new GameEngine(level, { simulate: true });
  const stack = [{ snap: start.exportState(), path: [] }];
  const seen = new Set();
  let nodes = 0;

  while (stack.length && nodes < cap) {
    const node = stack.pop();
    worker.importState(node.snap);
    if (worker.status === 'won') {
      return {
        status: 'won',
        nodes,
        leftover: worker.obstaclesLeft,
        moves: worker.turn,
        path: node.path,
      };
    }
    if (worker.status !== 'playing') continue;
    const stateKey = keyOf(worker);
    if (seen.has(stateKey)) continue;
    seen.add(stateKey);
    nodes += 1;

    const actions = actionsOf(worker, options);
    for (let i = actions.length - 1; i >= 0; i -= 1) {
      worker.importState(node.snap);
      const placed = applyAction(worker, actions[i]);
      if (!placed.ok) continue;
      stack.push({
        snap: worker.exportState(),
        path: node.path.concat([actions[i]]),
      });
    }
  }

  return {
    status: nodes >= cap || stack.length ? 'unknown' : 'lost',
    nodes,
    leftover: 0,
    moves: 0,
    path: [],
  };
}

function solveLevel(level, options = {}) {
  const ranked = search(level, {
    cap: options.rankedCap || 4000,
    fullCells: false,
    boxLimit: options.boxLimit || 10,
  });
  if (ranked.status === 'won') return ranked;
  const full = search(level, {
    cap: options.cap || (level.rows * level.cols <= 36 ? 24000 : 12000),
    fullCells: true,
  });
  if (full.status === 'won') return full;
  if (ranked.status === 'unknown' || full.status === 'unknown') {
    return { ...full, status: 'unknown' };
  }
  return full;
}

function catDistances(level) {
  const engine = new GameEngine(level, { simulate: true });
  return engine.cats.map((cat) => {
    const path = engine.findExitPath(cat);
    return {
      type: cat.type,
      pos: [cat.row, cat.col],
      dist: path ? path.length - 1 : Infinity,
    };
  });
}

module.exports = {
  solveLevel,
  catDistances,
  rankedCells,
  legalCells,
};
