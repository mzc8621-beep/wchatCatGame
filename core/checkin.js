const { todayKey } = require('../data/daily');
const { readWallet, saveCheckinReward } = require('./wallet');

const REWARDS = [
  { day: 1, coins: 15, fish: 0, coffee: 0, label: '15 金币' },
  { day: 2, coins: 20, fish: 0, coffee: 0, label: '20 金币' },
  { day: 3, coins: 0, fish: 1, coffee: 0, label: '小鱼干 ×1' },
  { day: 4, coins: 25, fish: 0, coffee: 0, label: '25 金币' },
  { day: 5, coins: 0, fish: 0, coffee: 1, label: '咖啡 ×1' },
  { day: 6, coins: 30, fish: 0, coffee: 0, label: '30 金币' },
  { day: 7, coins: 40, fish: 1, coffee: 1, label: '40 金币 + 小鱼干 ×1 + 咖啡 ×1' },
];

function yesterdayKey(date = new Date()) {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return todayKey(prev);
}

function normalize(raw) {
  const count = n => Number.isSafeInteger(Number(n)) && Number(n) > 0 ? Number(n) : 0;
  const lastKey = String(raw.lastKey || '');
  const date = new Date(+lastKey.slice(0, 4), +lastKey.slice(4, 6) - 1, +lastKey.slice(6));
  const valid = /^\d{8}$/.test(lastKey) && todayKey(date) === lastKey;
  return {
    lastKey: valid ? lastKey : '',
    streak: valid ? Math.max(1, count(raw.streak)) : 0,
    total: Math.max(count(raw.total), valid ? Math.max(1,count(raw.streak)) : 0),
    bonusFish: count(raw.bonusFish),
    bonusCoffee: count(raw.bonusCoffee),
  };
}

function readCheckin(strict=false) {
  const wallet = readWallet();
  if(strict&&!wallet)return null;
  return normalize(wallet && wallet.checkin || {});
}

function saveCheckin(data) {
  return saveCheckinReward(normalize(data)) ? data : null;
}

function previewToday(date = new Date()) {
  const wallet = readWallet();
  const data = normalize(wallet && wallet.checkin || {});
  const key = todayKey(date);
  const claimed = data.lastKey === key;
  const error = !wallet ? '存档读取失败，请重试' : data.lastKey > key ? '请检查设备日期' : '';
  const continuous = data.lastKey === yesterdayKey(date);
  const streak = claimed || continuous || error ? data.streak : 0;
  const nextStreak = claimed ? streak : streak + 1;
  const day = (nextStreak - 1) % REWARDS.length + 1;
  return { ...data, key, claimed, error, streak, nextStreak, day, reward: REWARDS[day - 1] };
}

function canCheckinToday(date) {
  const info = previewToday(date);
  return !info.claimed && !info.error;
}

function claimToday(date = new Date()) {
  const info = previewToday(date);
  if (info.error || info.claimed) {
    return { ok: false, reason: info.error || '今天已签到', data: info };
  }
  const { reward } = info;
  const next = {
    lastKey: info.key,
    streak: info.nextStreak,
    total: info.total + 1,
    bonusFish: info.bonusFish + reward.fish,
    bonusCoffee: info.bonusCoffee + reward.coffee,
  };
  if (!saveCheckinReward(next, reward.coins)) {
    return { ok: false, reason: '保存失败，请重试', data: info };
  }
  return { ok: true, reward, data: { ...info, ...next, claimed: true } };
}

function peekBonuses() {
  const data = readCheckin();
  return {
    fish: data.bonusFish || 0,
    coffee: data.bonusCoffee || 0,
  };
}

function consumeBonus(kind, amount = 1) {
  if (!['fish', 'coffee'].includes(kind)) return 0;
  const data = readCheckin();
  const field = kind === 'coffee' ? 'bonusCoffee' : 'bonusFish';
  const have = data[field] || 0;
  const take = Math.min(have, Math.max(0, Math.floor(amount) || 0));
  if (take > 0 && !saveCheckin({ ...data, [field]: have - take })) return 0;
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
