const Storage = require('./storage');
const LEVELS = require('../data/levels');
const { saveTurns } = require('./match-save');

const VERSION = 1;
const KEY = 'endless';
const zones = [
  { name: '办公室', pools: [[6,9,13,16],[19,22,25,28],[31,34,37,39],[42,44,47,49]], bosses: [20,30,40,50] },
  { name: '大厂中庭', pools: [[51,52,53],[54,55,56],[57,58,61,62],[65,67,68,69]], bosses: [60,70] },
  { name: '霓虹夜班', pools: [[71,72,73,74],[75,76,77,78],[79,81,82,83],[84,85,86,87,88,89]], bosses: [80,90] },
];
const perks = {
  box:   ['纸箱批发', '每层多 1 个纸箱', 3, 'box'],
  steel: ['钢铁防线', '每层多 1 个加固箱', 2, 'steel'],
  fish:  ['鱼干仓库', '每层多 1 条小鱼干', 2, 'fish'],
  coffee:['续杯服务', '每层多 1 杯咖啡', 1, 'coffee'],
  undo:  ['时光回溯', '每层多 1 次撤回', 2, 'undo'],
  supply:['机关补给', '每层首次放普通箱返还 1 箱', 1, 'box'],
  parcel:['加急包裹', '下一层多 2 个加固箱', 0, 'steel'],
  brew:  ['浓缩双份', '下一层多 2 杯咖啡', 0, 'coffee'],
  rescue:['紧急预案', '下一层多 2 次撤回', 0, 'undo'],
  stock: ['搬家大箱', '下一层多 4 个纸箱', 0, 'box'],
};
const titles = [[5,'夜班领班'],[10,'金牌主管'],[20,'封楼专家'],[30,'通宵传说']];
function title(best) {
  return titles.reduce((label,[n,name]) => best >= n ? name : label,'见习主管');
}

function random(seed, floor, stream) {
  let x = (seed ^ Math.imul(floor, 0x9e3779b1) ^ Math.imul(stream, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function template(seed, floor) {
  const block = Math.floor((floor-1)/10);
  const zone = zones[block % zones.length];
  const boss = floor % 5 === 0;
  const pool = boss ? zone.bosses : zone.pools[(floor-1)%5];
  // Adjacent five-floor groups use different entries in each pool.
  const offset = Math.floor(random(seed,block+1,floor%5) * pool.length);
  const id = pool[(offset + Math.floor((floor-1)%10 / 5)) % pool.length];
  return { zone: zone.name, id, boss };
}

function levelFor(run) {
  const level = run.map;
  const buffs = run.buffs;
  const items = level.items || {};
  const amount = (name, fallback) => items[name] == null ? fallback : items[name];
  const tiger = level.cats.some(cat => cat.type === 'tiger');
  return { ...level, endless: true,
    obstacles: level.obstacles + run.carry + (buffs.box || 0) + (run.once === 'stock' ? 4 : 0),
    items: {
      fish: amount('fish',level.id >= 4 ? 1 : 0) + (buffs.fish || 0),
      coffee: amount('coffee',level.id >= 7 ? 1 : 0) + (buffs.coffee || 0) + (run.once === 'brew' ? 2 : 0),
      steel: amount('steel',tiger ? 1 : 0) + (buffs.steel || 0) + (run.once === 'parcel' ? 2 : 0),
    },
    undoLimit: 1 + (buffs.undo || 0) + (run.once === 'rescue' ? 2 : 0),
    supply: !!buffs.supply,
  };
}

function choices(run) {
  const pool = Object.keys(perks).filter(id => !perks[id][2] || (run.buffs[id] || 0) < perks[id][2]);
  const options = [];
  for (let i=0;i<3;i++) {
    const permanent = pool.filter(id => perks[id][2]);
    const source = i===0 && permanent.length ? permanent : pool;
    const id = source[Math.floor(random(run.seed,run.floor,10+i)*source.length)];
    options.push(id);
    pool.splice(pool.indexOf(id),1);
  }
  return options;
}

function read() {
  const empty = { version: VERSION, best: 0, runs: 0, records: [], active: null };
  const state = Storage.get(KEY,null);
  if (!state) {
    try { return Storage.read(KEY,empty); } catch (error) { return { ...empty, failed:true }; }
  }
  return state.version===VERSION && Array.isArray(state.records) ? state : { ...empty, failed:true };
}

function write(state) {
  return Storage.set(KEY,state) ? state : null;
}

function next(run) {
  const floor = run.floor + 1;
  const { zone, id } = template(run.seed,floor);
  return { ...run, floor, zone, map: LEVELS[id-1], phase: 'playing', match: null, options: [] };
}

function start(seed = Math.floor(Math.random()*4294967296)) {
  const state = read();
  if (state.failed || (state.active && state.active.phase !== 'over')) return null;
  const runs = state.runs + 1;
  const active = next({ seed: seed >>> 0, id: runs, floor: 0, buffs: {}, carry: 0, moves: 0, once: '' });
  return write({ ...state, runs, active });
}

// Every transition checks the run and floor. A stale callback must never
// overwrite a newer run, reroll a reward or credit the same floor twice.
function current(state,run,phase) {
  const a = state.active;
  return !!a && a.id === run.id && a.floor === run.floor && a.phase === phase;
}

function end(state,run,reason) {
  const record = { cleared: run.floor-1, moves: run.moves, id: run.id };
  const records = [...state.records,record].sort((a,b) => b.cleared-a.cleared || a.moves-b.moves).slice(0,5);
  return write({ ...state, records, active: { ...run, phase:'over', reason, match:null } });
}

function commit(run,engine,playMs) {
  const state = read();
  if (!current(state,run,'playing')) return null;
  if (engine.status === 'playing') {
    const match = { snapshot:engine.exportState(), turns:saveTurns(engine), playMs };
    return write({ ...state, active:{ ...state.active,match } });
  }
  const done = { ...state.active, moves:run.moves + engine.turn, match:null };
  if (engine.status !== 'won') return end(state,done,engine.message || '猫咪溜走啦');
  const active = { ...done, phase:'pick', options:choices(run), carry:Math.min(2,engine.obstaclesLeft),
    newTitle:title(state.best) !== title(run.floor) && run.floor > state.best };
  return write({ ...state, active, best:Math.max(state.best,run.floor) });
}

function choose(run,id) {
  const state = read();
  if (!current(state,run,'pick') || !state.active.options.includes(id)) return null;
  const buffs = { ...state.active.buffs };
  const cap = perks[id][2];
  if (cap) buffs[id] = Math.min(cap,(buffs[id] || 0)+1);
  return write({ ...state, active:next({ ...state.active, buffs, once:cap?'':id, newTitle:false }) });
}

function abandon(run,turn) {
  const state = read();
  if (!current(state,run,'playing')) return null;
  return end(state,{ ...state.active, moves:run.moves + turn },'已结束本轮挑战');
}

module.exports = { zones, perks, titles, title, read, start, template, levelFor, choices, choose, commit, abandon };
