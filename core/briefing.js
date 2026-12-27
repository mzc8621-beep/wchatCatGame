const Storage = require('./storage');

const ITEMS = [
  {
    key: 'pressure', title: '快递闸门',
    text: '箱压「压」锁全部闸门。闸口有猫不能压。',
    test: level => !!level.plate,
  },
  {
    key: 'glass', title: '玻璃连廊',
    text: '蓝色「禁」格可通行，不能放箱或道具。',
    test: level => !!(level.glass && level.glass.length),
  },
  {
    key: 'deadline', title: '限步围堵',
    text: '放箱或用道具各算一步，限步内围住全部猫。',
    test: level => !!level.limit,
  },
  {
    key: 'boost',
    title: '夜班加速带',
    text: '停在紫色箭头上多走一格，黑闪多走两格。',
    test: level => !!level.boosts,
  },
  {
    key: 'weld',
    title: '自动焊台',
    text: '焊格能把普通箱变成加固箱，虎哥撞不碎。',
    test: level => level.shift && level.shift.kind === 'weld',
  },
  {
    key: 'supply',
    title: '夜班补给',
    text: '每四步有一次事件。补给会送来一个纸箱。',
    test: level => level.chapter === 3 && level.events,
  },
  {
    key: 'coffee',
    title: '咖啡来了',
    text: '点咖啡，再点空格放普通箱。猫咪停一次，咖啡不额外占步。',
    test: (level) => (level.items && level.items.coffee > 0) || (level.id >= 7 && !level.chapter),
  },
  {
    key: 'steel',
    title: '加固纸箱',
    text: '底部多了一个加固箱。放下后虎哥撞不碎，适合封它要拆的路。',
    test: (level) => (level.cats || []).some((cat) => cat.type === 'tiger'),
  },
  {
    key: 'tiger',
    title: '虎哥登场',
    text: '虎哥每局能撞碎一次普通纸箱。加固纸箱撞不碎，看到蓄力后也可以再补箱。',
    test: (level) => (level.cats || []).some((cat) => cat.type === 'tiger'),
  },
  {
    key: 'snow',
    title: '糯米登场',
    text: '糯米会跟着附近的同伴走。拦住前面的猫，它也会慢下来。',
    test: (level) => (level.cats || []).some((cat) => cat.type === 'snow'),
  },
  {
    key: 'milk',
    title: '奶盖登场',
    text: '两条路一样近时，奶盖会先做假动作。看准它真正要走的方向。',
    test: (level) => (level.cats || []).some((cat) => cat.type === 'milk'),
  },
  {
    key: 'elevator',
    title: '电梯会传送',
    text: '踩上电梯会立刻到另一头。先看出口，再决定要不要封电梯。',
    test: (level) => Array.isArray(level.elevators) && level.elevators.length > 0,
  },
  {
    key: 'mover',
    title: '工位会移动',
    text: '有的柜子每回合都会挪一格。它占住的格子不能放纸箱。',
    test: (level) => Array.isArray(level.movers) && level.movers.length > 0,
  },
];

function briefingKey(key) {
  return `briefing_${key}`;
}

function unseenItems(level) {
  return ITEMS.filter((item) => item.test(level) && !Storage.get(briefingKey(item.key), false));
}

function pendingBriefing(level, mode) {
  if (!level || (mode && mode !== 'campaign')) return null;
  if ((level.id || 0) <= 5) return null;
  const pending = unseenItems(level);
  if (!pending.length) return null;
  const bossPack = ['steel', 'tiger', 'snow'];
  if (bossPack.every((key) => pending.some((item) => item.key === key))) {
    return {
      key: 'boss_pack',
      title: '主管这一组来了',
      text: '虎哥能撞碎一次普通纸箱，加固箱撞不碎。糯米会跟着同伴走。先看这三件事，再落第一箱。',
      keys: bossPack,
    };
  }
  return pending[0];
}

function markBriefing(key) {
  if (!key) return;
  if (key === 'boss_pack') {
    ['steel', 'tiger', 'snow'].forEach((item) => Storage.set(briefingKey(item), true));
    return;
  }
  Storage.set(briefingKey(key), true);
}

module.exports = {
  ITEMS,
  pendingBriefing,
  markBriefing,
};
