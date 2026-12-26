const Storage = require('./storage');

const STEPS = {
  1: [
    { title: '先堵住它', text: '点手指指向的空格，放下纸箱', require: 'place', hint: 'ahead' },
    { title: '猫咪会往出口走', text: '每放一次纸箱，猫咪都会朝出口走一步', require: 'place' },
    { title: '封住去路', text: '继续堵路，直到猫咪走不到出口', require: 'win' },
  ],
  2: [
    { title: '两个出口', text: '这一关有两个出口，先看猫咪会走哪边', require: 'place', hint: 'ahead' },
    { title: '提前预判', text: '堵住它下一步要走的格子', require: 'win' },
  ],
  3: [
    { title: '两只猫咪', text: '两只猫会分头逃跑，先堵住更靠近出口的那只', require: 'place', hint: 'ahead' },
    { title: '两边都要看', text: '一只被堵住后，再去拦另一只', require: 'win' },
  ],
  4: [
    { title: '小鱼干', text: '先点底部的小鱼干', require: 'selectFish' },
    { title: '放下小鱼干', text: '再点空格，附近的橘猫会改道去吃', require: 'placeFish', hint: 'fish' },
    { title: '黑闪也来了', text: '看到闪电后，黑闪下一回合会连走两格', require: 'win' },
  ],
  5: [
    { title: '黑闪冲刺', text: '看到闪电后，黑闪下回合会连走两格', require: 'waitBolt' },
    { title: '提前堵两格', text: '把纸箱放在它冲刺路线上', require: 'place', hint: 'ahead' },
    { title: '绕后包抄', text: '继续拦截，直到两只猫都走不到出口', require: 'win' },
  ],
};

function tutorialKey(levelId) {
  return `tutorial_${levelId}`;
}

function shouldShow(levelId, mode) {
  if (mode && mode !== 'campaign') return false;
  if (!levelId || levelId < 1 || levelId > 5) return false;
  if (!STEPS[levelId]) return false;
  return !Storage.get(tutorialKey(levelId), false);
}

function markDone(levelId) {
  Storage.set(tutorialKey(levelId), true);
}

function stepsOf(levelId) {
  return STEPS[levelId] || [];
}

function currentStep(tutorial) {
  if (!tutorial || !tutorial.steps) return null;
  return tutorial.steps[tutorial.index] || null;
}

module.exports = {
  STEPS,
  shouldShow,
  markDone,
  stepsOf,
  currentStep,
};
