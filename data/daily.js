const { GameEngine } = require('../core/game-engine');
const { solveLevel } = require('../core/level-solve');

const CAT_POOL = ['orange', 'black', 'milk', 'snow', 'tiger'];

function hashDate(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rand() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function weekdayName(key) {
  const names = ['周日拒绝加班', '周一不想上班', '工位大逃亡', '摸鱼大会', '主管查岗', '全员准时下班', '周末拒绝加班'];
  return names[dateFromKey(key).getDay()] || '今日挑战';
}

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function pickEmpty(rand, occupied, rows, cols, edgeOnly) {
  for (let i = 0; i < 80; i += 1) {
    const row = Math.floor(rand() * rows);
    const col = Math.floor(rand() * cols);
    const edge = row === 0 || col === 0 || row === rows - 1 || col === cols - 1;
    if (edgeOnly && !edge) continue;
    if (!edgeOnly && edge) continue;
    const id = `${row},${col}`;
    if (occupied.has(id)) continue;
    occupied.add(id);
    return [row, col];
  }
  return null;
}

function dateFromKey(key) {
  const text = String(key || '');
  if (!/^\d{8}$/.test(text)) return new Date();
  return new Date(
    parseInt(text.slice(0, 4), 10),
    parseInt(text.slice(4, 6), 10) - 1,
    parseInt(text.slice(6, 8), 10)
  );
}

function buildEventPlan(key) {
  const rand = mulberry32(hashDate(`cat-daily-events-${key}`));
  const kinds = ['boss', 'delivery', 'printer'];
  const plan = [];
  for (let i = 0; i < 8; i += 1) {
    plan.push({
      turn: (i + 1) * 4,
      kind: kinds[Math.floor(rand() * kinds.length)],
    });
  }
  return plan;
}

function catsFarEnough(level) {
  const engine = new GameEngine({ ...level, events: false }, { simulate: true });
  return engine.cats.every((cat) => {
    const path = engine.findExitPath(cat);
    return path && path.length - 1 >= 3;
  });
}

function dailyItems(cats) {
  const hasTiger = (cats || []).some((cat) => cat.type === 'tiger');
  return { fish: 1, coffee: 1, steel: hasTiger ? 1 : 0 };
}

function fallbackDaily(key, weekName) {
  const cats = [{ type: 'orange', pos: [2, 1] }, { type: 'black', pos: [3, 4] }];
  return {
    id: 0,
    name: `今日挑战 · ${weekName}`,
    rows: 6,
    cols: 6,
    walls: [[2, 2], [3, 3]],
    exits: [[0, 5], [5, 0]],
    cats,
    obstacles: 10,
    items: dailyItems(cats),
    dailyKey: key,
    star3: 2,
    star2: 1,
    events: true,
    eventPlan: buildEventPlan(key),
  };
}

function generateDailyCandidate(key, date, attempt) {
  const rand = mulberry32(hashDate(`cat-daily-${key}-${attempt}`));
  const weekNames = ['周日拒绝加班', '周一不想上班', '工位大逃亡', '摸鱼大会', '主管查岗', '全员准时下班', '周末拒绝加班'];
  const weekName = weekNames[date.getDay()] || '今日挑战';
  const rows = 6;
  const cols = 6;
  const occupied = new Set();
  const exits = [];
  const walls = [];
  const cats = [];
  const exitCount = 2;
  const wallCount = 4 + Math.floor(rand() * 3);
  const catCount = 2 + Math.floor(rand() * 2);

  for (let i = 0; i < exitCount; i += 1) {
    const cell = pickEmpty(rand, occupied, rows, cols, true);
    if (cell) exits.push(cell);
  }
  for (let i = 0; i < wallCount; i += 1) {
    const cell = pickEmpty(rand, occupied, rows, cols, false);
    if (cell) walls.push(cell);
  }
  for (let i = 0; i < catCount; i += 1) {
    const cell = pickEmpty(rand, occupied, rows, cols, false);
    if (!cell) continue;
    cats.push({
      type: CAT_POOL[Math.floor(rand() * CAT_POOL.length)],
      pos: cell,
    });
  }
  if (!cats.length) cats.push({ type: 'orange', pos: [2, 2] });
  if (!exits.length) exits.push([0, 5]);

  return {
    id: 0,
    name: `今日挑战 · ${weekName}`,
    rows,
    cols,
    walls,
    exits,
    cats,
    obstacles: 9 + catCount,
    items: dailyItems(cats),
    dailyKey: key,
    star3: 2,
    star2: 1,
    events: true,
    eventPlan: buildEventPlan(key),
  };
}

const SHIFTS = [
  { kind: 'pause', mark: '停', name: '午休铃', tip: '停格放普通箱，所有猫暂停一步' },
  { kind: 'free', mark: '赠', name: '快递日', tip: '赠格放普通箱，不消耗纸箱' },
  { kind: 'pair', mark: '双', name: '双人组', tip: '双格放普通箱，另一格空着就送一箱' },
];

function shiftFor(key) {
  const date = dateFromKey(key);
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return SHIFTS[day % SHIFTS.length];
}

// Prefer a crossing on each cat's route, then fill from the remaining legal squares.
function addShift(level) {
  const engine = new GameEngine(level, { simulate: true });
  const cells = [];
  function offer(row, col) {
    if (cells.length >= 2 || !engine.canPlaceOn(row, col).ok) return;
    if (!cells.some(cell => cell.row === row && cell.col === col)) cells.push({ row, col });
  }
  engine.cats.forEach(cat => {
    const path = engine.findExitPath(cat);
    if (path && path.length > 2) offer(...path[Math.floor(path.length / 2)]);
  });
  for (let r = 0; r < level.rows && cells.length < 2; r += 1) {
    for (let c = 0; c < level.cols && cells.length < 2; c += 1) offer(r, c);
  }
  level.shift = { ...shiftFor(level.dailyKey), cells };
  return level;
}

function buildDailyLevel(date = new Date()) {
  const key = typeof date === 'string' ? date : todayKey(date);
  if (typeof date === 'string') date = dateFromKey(date);
  const weekNames = ['周日拒绝加班', '周一不想上班', '工位大逃亡', '摸鱼大会', '主管查岗', '全员准时下班', '周末拒绝加班'];
  const weekName = weekNames[date.getDay()] || '今日挑战';
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const level = generateDailyCandidate(key, date, attempt);
    if (!catsFarEnough(level)) continue;
    addShift(level);
    const solved = solveLevel(level, { cap: 12, rankedCap: 16 });
    if (solved.status === 'won' && solved.leftover >= 2) {
      level.star3 = solved.leftover;
      level.star2 = Math.max(1, level.star3 - 1);
      return level;
    }
  }
  const fallback = addShift(fallbackDaily(key, weekName));
  const checked = solveLevel(fallback, { cap: 8000, rankedCap: 2500 });
  if (checked.status === 'won') {
    fallback.star3 = checked.leftover;
    fallback.star2 = Math.max(1, fallback.star3 - 1);
  }
  return fallback;
}

module.exports = {
  shiftFor,
  todayKey,
  dateFromKey,
  weekdayName,
  buildDailyLevel,
  buildEventPlan,
  dailyItems,
};
