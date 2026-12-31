const {rewardRecord,saveReward}=require('./wallet');
const { isCleared, readProgress } = require('./progress');

const { chapters } = require('../data/chapters');
const CHESTS = {};
chapters.forEach(chapter => {
  CHESTS[chapter.id] = { ...chapter, name: chapter.name + '章节宝箱' };
});

function readChests() {
  return rewardRecord('chests',{})?.data||{};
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
  if (!state.ready || state.claimed) return { ...state, ok: false, reward: 0 };
  const record=rewardRecord('chests',{});
  if(!record||record.data[chapter]||!saveReward(record,'chests',{...record.data,[chapter]:true},state.reward)){
    return {...state,ok:false,reward:0};
  }
  return {...state,ok:true,claimed:true};
}

module.exports = {
  CHESTS,
  readChests,
  chestState,
  claimChest,
  chapterCleared,
};
