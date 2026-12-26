const Storage = require('./storage');
const { todayKey } = require('../data/daily');
const { addCoins } = require('./wallet');

const REWARDS = [
  { day: 1, coins: 15, fish: 0, coffee: 0, label: '15 金币' },
  { day: 2, coins: 20, fish: 0, coffee: 0, label: '20 金币' },
  { day: 3, coins: 0, fish: 1, coffee: 0, label: '下局多一条小鱼干' },
  { day: 4, coins: 25, fish: 0, coffee: 0, label: '25 金币' },
  { day: 5, coins: 0, fish: 0, coffee: 1, label: '下局多一杯咖啡' },
  { day: 6, coins: 30, fish: 0, coffee: 0, label: '30 金币' },
  { day: 7, coins: 40, fish: 1, coffee: 1, label: '40 金币和道具' },
];

function yesterdayKey(date = new Date()) {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return todayKey(prev);
}

function readCheckin() {
  return Storage.get('checkin', {
    lastKey: '',
    streak: 0,
    bonusFish: 0,
    bonusCoffee: 0,
  }) || { lastKey: '', streak: 0, bonusFish: 0, bonusCoffee: 0 };
}

function saveCheckin(data) {
  Storage.set('checkin', data);
  return data;
}

function canCheckinToday() {
  return readCheckin().lastKey !== todayKey();
}

function previewToday() {
  const data = readCheckin();
  const today = todayKey();
  if (data.lastKey === today) {
    const day = ((Math.max(1, data.streak) - 1) % 7) + 1;
    return { ...data, claimed: true, reward: REWARDS[day - 1], day };
  }
  const nextStreak = data.lastKey === yesterdayKey() ? data.streak + 1 : 1;
  const day = ((nextStreak - 1) % 7) + 1;
  return { ...data, claimed: false, reward: REWARDS[day - 1], day, nextStreak };
}

function claimToday() {
  const today = todayKey();
  const data = readCheckin();
  if (data.lastKey === today) {
    return { ok: false, reason: '今天已经签过到了', data: previewToday() };
  }
  const nextStreak = data.lastKey === yesterdayKey() ? data.streak + 1 : 1;
  const day = ((nextStreak - 1) % 7) + 1;
  const reward = REWARDS[day - 1];
  if (reward.coins) addCoins(reward.coins);
  const next = saveCheckin({
    lastKey: today,
    streak: nextStreak,
    bonusFish: (data.bonusFish || 0) + reward.fish,
    bonusCoffee: (data.bonusCoffee || 0) + reward.coffee,
  });
  return { ok: true, reward, data: { ...next, claimed: true, day } };
}

function peekBonuses() {
  const data = readCheckin();
  return {
    fish: data.bonusFish || 0,
    coffee: data.bonusCoffee || 0,
  };
}

function consumeBonus(kind, amount = 1) {
  const data = readCheckin();
  const field = kind === 'coffee' ? 'bonusCoffee' : 'bonusFish';
  const have = data[field] || 0;
  const take = Math.min(have, Math.max(0, amount));
  if (take > 0) saveCheckin({ ...data, [field]: have - take });
  return take;
}

function consumeBonuses() {
  const bonus = peekBonuses();
  if (bonus.fish || bonus.coffee) {
    saveCheckin({ ...readCheckin(), bonusFish: 0, bonusCoffee: 0 });
  }
  return bonus;
}

module.exports = {
  REWARDS,
  readCheckin,
  canCheckinToday,
  previewToday,
  claimToday,
  peekBonuses,
  consumeBonus,
  consumeBonuses,
  saveCheckin,
};
