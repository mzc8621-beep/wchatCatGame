const { GameEngine } = require('./game-engine');
const roster = require('../data/cats');

function reviewTurns(engine) {
  if (engine.status !== 'lost' || !engine.history.length) return null;
  return engine.history.map((action, index) => ({
    level: engine.level, before: engine.undoStack[index], tool: action.tool, place: action.place,
  }));
}

function applyTool(engine, tool, row, col) {
  if (tool === 'fish') return engine.placeFish(row, col);
  if (tool === 'coffee' || tool === 'coffeeBox') return engine.placeCoffee(row, col);
  if (tool === 'steel') return engine.placeSteel(row, col);
  return engine.placeObstacle(row, col);
}

// Every attempt begins at the same pre-turn snapshot, outside the live game and wallet.
function tryTurn(review, place = review.place) {
  const engine = new GameEngine(review.level, { simulate: true });
  engine.restore(review.before);
  const result = review.tool === 'legacyCoffee' ? engine.replayLegacyCoffee(...place)
    : applyTool(engine, review.tool, place[0], place[1]);
  if (!result.ok) return result;
  const escaped = engine.cats.find(cat => cat.escaped);
  const route = engine.events.filter(event =>
    (event.kind === 'move' || event.kind === 'teleport') && (!escaped || event.id === escaped.id));
  let message = '这一步安全，还要继续围堵';
  if (escaped) {
    message = `${roster[escaped.type].name}从第 ${escaped.row + 1} 行第 ${escaped.col + 1} 列逃走了`;
  } else if (engine.status === 'won') message = '成功！这个落点能围住所有猫';
  else if (engine.message === '围堵超时') message = '步数耗尽，试试更早封路';
  else if (engine.status === 'lost') message = '纸箱耗尽，试试更早封住岔路';
  return { ok: true, place, route, message, status: engine.status };
}

module.exports = { reviewTurns, applyTool, tryTurn };
