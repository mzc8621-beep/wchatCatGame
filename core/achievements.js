const Storage = require('./storage');
const ACHIEVEMENTS = require('../data/achievements');
const { readCodex } = require('./progress');
const { addCoins } = require('./wallet');

const BADGE_COINS = 30;

function readUnlocked() {
  return Storage.get('achievements', {}) || {};
}

function saveUnlocked(map) {
  Storage.set('achievements', map);
}

function isUnlocked(id) {
  return !!readUnlocked()[id];
}

function unlock(id) {
  const map = readUnlocked();
  if (map[id]) return null;
  const item = ACHIEVEMENTS.find((entry) => entry.id === id);
  if (!item) return null;
  map[id] = Date.now();
  if (!Storage.set('achievements',map)) return null;
  addCoins(BADGE_COINS);
  return item;
}

function readStats() {
  return Storage.get('playStats', {
    winStreak: 0,
    loseStreak: 0,
    wins: 0,
    losses: 0,
    mercyBox: 0,
    bestWinStreak: 0,
  }) || { winStreak: 0, loseStreak: 0, wins: 0, losses: 0, mercyBox: 0, bestWinStreak: 0 };
}

function saveStats(stats) {
  Storage.set('playStats', stats);
}

function evaluateResult(payload = {}) {
  const unlocked = [];
  const stats = readStats();
  const hour = new Date().getHours();
  if (payload.mode === 'challenge' || payload.mode === 'trial') {
    return { unlocked, stats };
  }

  if (payload.status === 'won') {
    stats.wins += 1;
    stats.winStreak += 1;
    stats.loseStreak = 0;
    stats.mercyBox = 0;
    stats.bestWinStreak = Math.max(stats.bestWinStreak || 0, stats.winStreak);
    const first = unlock('first_win');
    if (first) unlocked.push(first);
    if (stats.winStreak >= 10) {
      const item = unlock('streak_10');
      if (item) unlocked.push(item);
    }
    if ((payload.elapsedMs || 99999) <= 10000) {
      const item = unlock('speed_10');
      if (item) unlocked.push(item);
    }
    if (hour >= 0 && hour < 5) {
      const item = unlock('night_shift');
      if (item) unlocked.push(item);
    }
    if (payload.mode === 'campaign' && (payload.levelId || 0) >= 10 && !(payload.itemsUsed > 0)) {
      const item = unlock('no_item');
      if (item) unlocked.push(item);
    }
    if (payload.mode === 'daily') {
      const item = unlock('daily_clear');
      if (item) unlocked.push(item);
    }
    if ((payload.stars || 0) >= 3) {
      const item = unlock('triple_star');
      if (item) unlocked.push(item);
    }
    if (payload.boss) {
      const item = unlock('boss_clear');
      if (item) unlocked.push(item);
    }
    const codex = readCodex();
    const total=require('../data/staff').filter(p=>codex[p.id]).length;
    for(const [threshold,id] of [[10,'ten_staff'],[15,'full_staff']]) {
      const item=total>=threshold && unlock(id);
      if(item) unlocked.push(item);
    }
    if (['orange', 'black', 'milk', 'snow', 'tiger'].every((type) => codex[type])) {
      const item = unlock('codex_all');
      if (item) unlocked.push(item);
    }
  } else {
    stats.losses += 1;
    stats.loseStreak += 1;
    stats.winStreak = 0;
    if (stats.loseStreak >= 3) stats.mercyBox = 1;
    if (payload.escaped > 0 && payload.escaped === payload.catCount && (payload.catCount || 0) >= 2) {
      const item = unlock('all_escaped');
      if (item) unlocked.push(item);
    }
  }

  saveStats(stats);
  return { unlocked, stats };
}

function listAchievements() {
  const map = readUnlocked();
  return ACHIEVEMENTS.map((item) => ({
    ...item,
    unlocked: !!map[item.id],
    unlockedAt: map[item.id] || 0,
  }));
}

module.exports = {
  BADGE_COINS,
  readUnlocked,
  isUnlocked,
  unlock,
  readStats,
  saveStats,
  evaluateResult,
  listAchievements,
};
