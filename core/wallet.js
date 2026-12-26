const Storage = require('./storage');

const START_COINS = 0;

function migratePlaceholder() {
  if (Storage.get('coinsReady', false)) return;
  const raw = Storage.get('coins', null);
  const progress = Storage.get('progress', null);
  const played = !!(progress && progress.cleared && Object.keys(progress.cleared).length);
  if (raw == null || (raw === 1280 && !played)) {
    Storage.set('coins', START_COINS);
  }
  Storage.set('coinsReady', true);
}

function readCoins() {
  migratePlaceholder();
  return Math.max(0, parseInt(Storage.get('coins', START_COINS), 10) || 0);
}

function writeCoins(value) {
  migratePlaceholder();
  const next = Math.max(0, parseInt(value, 10) || 0);
  Storage.set('coins', next);
  Storage.set('coinsReady', true);
  return next;
}

function addCoins(amount) {
  const gain = Math.max(0, parseInt(amount, 10) || 0);
  return writeCoins(readCoins() + gain);
}

function spendCoins(amount) {
  const cost = Math.max(0, parseInt(amount, 10) || 0);
  const coins = readCoins();
  if (coins < cost) return false;
  writeCoins(coins - cost);
  return true;
}

function starCoins(stars) {
  return Math.max(1, Math.min(3, parseInt(stars, 10) || 1)) * 10;
}

function winReward({ stars = 1, firstClear = false, daily = false, dailyFirst = false, prevStars = 0 } = {}) {
  if (daily) return dailyFirst ? 30 + Math.max(1, Math.min(3, parseInt(stars, 10) || 1)) * 5 : 0;
  if (firstClear) return 20 + starCoins(stars);
  const paid = Math.max(0, parseInt(prevStars, 10) || 0);
  return Math.max(0, starCoins(stars) - (paid ? starCoins(paid) : 0));
}

module.exports = {
  START_COINS,
  readCoins,
  writeCoins,
  addCoins,
  spendCoins,
  winReward,
};
