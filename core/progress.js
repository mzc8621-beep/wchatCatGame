const Storage = require('./storage');
const LEVELS = require('../data/levels');

const {rewardRecord,saveReward}=require('./wallet');
const MAX_STARS = 3;

function defaultProgress() {
  return {
    unlocked: 1,
    medals: {},
    stars: {},
    cleared: {},
    bestMoves: {},
    lastLevel: 1,
  };
}

function readProgress(record=rewardRecord('progress',defaultProgress())) {
  const raw = record?.data || defaultProgress();
  const progress = {
    unlocked: raw.unlocked || 1,
    ...(raw.wishes ? {wishes:raw.wishes} : {}),
    medals: {...raw.medals},
    stars: {...raw.stars},
    cleared: {...raw.cleared},
    bestMoves: {...raw.bestMoves},
    lastLevel: raw.lastLevel || 1,
  };

  LEVELS.forEach((level) => {
    if ((progress.stars[level.id] || 0) > 0 && !progress.cleared[level.id]) {
      progress.cleared[level.id] = true;
    }
  });
  // A previous release capped the unlock cursor at its final level.
  while (progress.unlocked < LEVELS.length && progress.cleared[progress.unlocked]) {
    progress.unlocked += 1;
  }
  return progress;
}

function saveProgress(progress) {
  return saveReward(rewardRecord('progress',{}),'progress',progress);
}

function isCleared(progress, levelId) {
  return !!(progress.cleared && progress.cleared[levelId]);
}

function starCount(progress, levelId) {
  return Math.max(0, Math.min(MAX_STARS, progress.stars[levelId] || 0));
}

function bestMovesOf(progress, levelId) {
  const value = progress && progress.bestMoves ? progress.bestMoves[levelId] : 0;
  return Math.max(0, parseInt(value, 10) || 0);
}

function firstIncompleteStarLevel(progress) {
  const unlocked = (progress && progress.unlocked) || 1;
  const found = LEVELS.find((level) => (
    level.id <= unlocked
    && isCleared(progress, level.id)
    && starCount(progress, level.id) < MAX_STARS
  ));
  return found ? found.id : 0;
}

function clearedCount(progress) {
  return LEVELS.filter((level) => isCleared(progress, level.id)).length;
}

function bestStarSum(progress) {
  return LEVELS.reduce((sum, level) => sum + starCount(progress, level.id), 0);
}

function firstContinueLevel(progress) {
  const unlocked = progress.unlocked || 1;
  const found = LEVELS.find((level) => level.id <= unlocked && !isCleared(progress, level.id));
  return found ? found.id : Math.min(LEVELS.length, unlocked);
}

function currentLevelId(progress) {
  const last = progress.lastLevel || 1;
  const unlocked = progress.unlocked || 1;
  if (last >= 1 && last <= unlocked && last <= LEVELS.length && !isCleared(progress, last)) {
    return last;
  }
  return firstContinueLevel(progress);
}

function markSelected(levelId) {
  const record=rewardRecord('progress',{});
  const progress=readProgress(record);
  progress.lastLevel=levelId;
  saveReward(record,'progress',progress);
  return progress;
}

function recordWin(levelId, stars = 1, moves = 0, reward=()=>0) {
  const record=rewardRecord('progress',{});
  if(!record)return null;
  const progress = readProgress(record);
  const previous=readProgress(record);
  progress.cleared[levelId] = true;
  progress.stars[levelId] = Math.max(starCount(progress, levelId), Math.max(0, stars));
  const used = Math.max(0, parseInt(moves, 10) || 0);
  const level = LEVELS[levelId - 1];
  if (level && level.medalMoves && used > 0 && used <= level.medalMoves && stars === MAX_STARS) {
    progress.medals[levelId] = true;
  }
  if (used > 0) {
    const prev = bestMovesOf(progress, levelId);
    progress.bestMoves[levelId] = prev ? Math.min(prev, used) : used;
  }
  progress.unlocked = Math.max(progress.unlocked || 1, Math.min(LEVELS.length, levelId + 1));
  progress.lastLevel = levelId;
  return saveReward(record,'progress',progress,reward(previous,progress))?progress:null;
}

function readDaily() {
  return rewardRecord('daily',null)?.data || {
    key: '', bestMoves: 0, stars: 0, cleared: false, bestMs: 0,
  };
}

function recordDaily(key, moves, stars = 1, elapsedMs = 0,reward=()=>0) {
  const record=rewardRecord('daily',{});
  if(!record)return null;
  const prev=record.data;
  const sameDay = prev.key === key && prev.cleared;
  const used = Math.max(0, parseInt(moves, 10) || 0);
  const spent = Math.max(0, parseInt(elapsedMs, 10) || 0);
  let bestMoves = used;
  let bestMs = spent;
  if (sameDay && prev.bestMoves) {
    const fewer = used > 0 && used < prev.bestMoves;
    const sameButFaster = used === prev.bestMoves && spent > 0 && (!prev.bestMs || spent < prev.bestMs);
    if (!fewer && !sameButFaster) {
      bestMoves = prev.bestMoves;
      bestMs = prev.bestMs || 0;
    }
  }
  const next = {
    key,
    cleared: true,
    stars: sameDay ? Math.max(prev.stars || 0, stars) : stars,
    bestMoves,
    bestMs,
  };
  return saveReward(record,'daily',next,reward(!sameDay))?next:null;
}

function readCodex() {
  return Storage.get('codex', {}) || {};
}

function unlockCats(types) {
  const codex = readCodex();
  (types || []).forEach((type) => {
    if (type) codex[type] = true;
  });
  Storage.set('codex', codex);
  return codex;
}

module.exports = {
  MAX_STARS,
  readProgress,
  saveProgress,
  isCleared,
  starCount,
  bestMovesOf,
  firstIncompleteStarLevel,
  clearedCount,
  bestStarSum,
  firstContinueLevel,
  currentLevelId,
  markSelected,
  recordWin,
  readDaily,
  recordDaily,
  readCodex,
  unlockCats,
};
