const Storage = require('./storage');

const START_COINS = 0;

// Keep the claim date, items and balance in one synchronous storage write.
// Older saves are read until the first successful update. Never migrate a failed read.
function readWallet() {
  try {
    const wallet = Storage.read('wallet');
    if (wallet) return wallet;
    let coins = Math.max(0, parseInt(Storage.read('coins', START_COINS), 10) || 0);
    if (coins === 1280 && !Storage.read('coinsReady')) {
      const progress = Storage.read('progress');
      if (!progress || !Object.keys(progress.cleared || {}).length) coins = START_COINS;
    }
    return { coins, checkin: Storage.read('checkin', {}) };
  } catch (_) {
    return null;
  }
}

// Coin-bearing records and their payments must become visible in the same write.
// Read the legacy key until the first successful update, never on a failed wallet read.
function rewardRecord(key, fallback) {
  const wallet=readWallet();
  if(!wallet)return null;
  try{
    const data=wallet[key] ?? Storage.read(key,fallback);
    return {wallet,data};
  }catch(_){return null;}
}
function saveReward(record,key,data,amount=0){
  if(!record||!Number.isSafeInteger(amount)||amount<0)return false;
  const coins=record.wallet.coins+amount;
  return Number.isSafeInteger(coins)&&Storage.set('wallet',{...record.wallet,[key]:data,coins});
}

function readCoins() {
  const wallet = readWallet();
  return wallet ? wallet.coins : 0;
}

function saveCheckinReward(checkin, coins = 0) {
  const wallet = readWallet();
  return !!wallet && Storage.set('wallet', { ...wallet, coins: wallet.coins + coins, checkin });
}

function addCoins(amount) {
  const wallet = readWallet();
  if (!wallet) return 0;
  const coins = wallet.coins + Math.max(0, parseInt(amount, 10) || 0);
  return Storage.set('wallet', { ...wallet, coins }) ? coins : wallet.coins;
}

function spendCoins(amount) {
  const wallet = readWallet();
  const cost = Math.max(0, parseInt(amount, 10) || 0);
  if (!wallet || wallet.coins < cost) return false;
  return Storage.set('wallet', { ...wallet, coins: wallet.coins - cost });
}

function writeCoins(value) {
  const wallet = readWallet();
  if (!wallet) return 0;
  const coins = Math.max(0, parseInt(value, 10) || 0);
  return Storage.set('wallet', { ...wallet, coins }) ? coins : wallet.coins;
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
  rewardRecord, saveReward,
  START_COINS,
  readWallet,
  saveCheckinReward,
  readCoins,
  writeCoins,
  addCoins,
  spendCoins,
  winReward,
};
