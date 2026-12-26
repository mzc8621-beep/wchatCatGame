const Storage = require('./storage');
const LEVELS = require('../data/levels');
const { todayKey } = require('../data/daily');
const { readDaily } = require('./progress');

function revision(id) {
  const level = LEVELS[id - 1];
  return level && level.revision;
}

function scoreKey(id) {
  return revision(id) ? id + ':' + revision(id) : id;
}

// Shared scores are friendly targets, never a source of rewards or local records.
function invite(query) {
  if (!query || (query.seed && query.levelId)) return null;
  const route = {};
  if (query.seed) {
    if (String(query.seed) !== todayKey()) return null;
    route.mode = 'daily';
    route.seed = todayKey();
  } else {
    if (!/^[1-9]\d?$/.test(String(query.levelId))) return null;
    const levelId = Number(query.levelId);
    if (!LEVELS.some(level => level.id === levelId)) return null;
    route.mode = 'challenge';
    route.levelId = levelId;
    if (revision(levelId)) route.rev = revision(levelId);
  }
  if ((!revision(route.levelId) || query.rev === revision(route.levelId)) && /^[1-9]\d{0,2}$/.test(String(query.target))) route.target = Number(query.target);
  return route;
}

function best(route) {
  if (route.mode === 'daily') {
    const daily = readDaily();
    return daily.key === route.seed && daily.cleared ? daily.bestMoves : 0;
  }
  return Storage.get('duelBest', {})[scoreKey(route.levelId)] || 0;
}

function record(levelId, moves) {
  const map = Storage.get('duelBest', {});
  const key = scoreKey(levelId);
  if (!map[key] || moves < map[key]) {
    map[key] = moves;
    Storage.set('duelBest', map);
  }
}

function share(route, moves) {
  const daily = route.mode === 'daily';
  const label = daily ? '今日挑战' : '第' + route.levelId + '关';
  const key = daily ? 'seed=' + route.seed : 'levelId=' + route.levelId;
  return {
    title: moves ? `${label}我用 ${moves} 步拦住了猫，你能更快吗？` : `${label}，用同样的纸箱和道具，谁能拦住猫咪下班？`,
    query: key + (!daily && revision(route.levelId) ? '&rev=' + revision(route.levelId) : '') + (moves ? '&target=' + moves : ''),
  };
}

function compare(moves, target) {
  if (!target) return '本局 ' + moves + ' 步';
  const delta = moves - target;
  return `我 ${moves} 步 · 好友 ${target} 步 · ` + (!delta ? '平局' :
    delta < 0 ? '领先 ' + (-delta) + ' 步' : '落后 ' + delta + ' 步');
}

module.exports = { invite, best, record, share, compare };
