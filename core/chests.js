const Storage = require('./storage');
const { isCleared, readProgress } = require('./progress');

const CHESTS = {
  1: { last: 50, reward: 120, name: '办公室章节宝箱' },
  2: { last: 70, reward: 180, name: '大厂章节宝箱' },
};

function readChests() {
  return Storage.get('chests', { 1: false, 2: false }) || { 1: false, 2: false };
}

function chapterCleared(chapter, progress = readProgress()) {
  const info = CHESTS[chapter];
  if (!info) return false;
  return isCleared(progress, info.last);
}

function chestState(chapter, progress = readProgress()) {
  const info = CHESTS[chapter];
  const data = readChests();
  return {
    chapter,
    name: info.name,
    reward: info.reward,
    ready: chapterCleared(chapter, progress),
    claimed: !!data[chapter],
  };
}

function claimChest(chapter) {
  const state = chestState(chapter);
  if (!state.ready || state.claimed) return { ok: false, reward: 0, ...state };
  const data = readChests();
  data[chapter] = true;
  Storage.set('chests', data);
  return { ok: true, reward: state.reward, ...chestState(chapter) };
}

module.exports = {
  CHESTS,
  readChests,
  chestState,
  claimChest,
  chapterCleared,
};
