const Storage = require('./storage');
const { todayKey } = require('../data/daily');
const {readWallet,saveReward}=require('./wallet');

const TASKS = [
  { id: 'clear', name: '完成 1 关主线', icon: 'task_icon_clear', need: 1 },
  { id: 'star', name: '拿到 1 次三星', icon: 'task_icon_star', need: 1 },
  { id: 'daily', name: '完成今日挑战', icon: 'task_icon_daily', need: 1 },
];
const REWARD = 30;

function emptyState(key = todayKey()) {
  return { key, clear: 0, star: 0, daily: 0, claimed: false };
}

function readTasks() {
  const raw = Storage.get('tasks', emptyState()) || emptyState();
  const key = todayKey();
  if (raw.key !== key) return emptyState(key);
  return {
    key,
    clear: raw.clear || 0,
    star: raw.star || 0,
    daily: raw.daily || 0,
    claimed: !!raw.claimed || readWallet()?.taskClaim===key,
  };
}

function saveTasks(data) {
  Storage.set('tasks', data);
  return data;
}

function noteCampaignWin(stars) {
  const data = readTasks();
  data.clear = Math.min(1, (data.clear || 0) + 1);
  if (stars >= 3) data.star = 1;
  return saveTasks(data);
}

function noteDailyWin() {
  const data = readTasks();
  data.daily = 1;
  return saveTasks(data);
}

function taskList() {
  const data = readTasks();
  return TASKS.map((task) => ({
    ...task,
    done: (data[task.id] || 0) >= task.need,
    progress: Math.min(task.need, data[task.id] || 0),
  }));
}

function allDone() {
  return taskList().every((task) => task.done);
}

function canClaim() {
  const data = readTasks();
  return TASKS.every(t=>data[t.id]>=t.need) && !data.claimed;
}

function claimReward() {
  if (!canClaim()) return { ok: false, coins: 0 };
  const wallet=readWallet(),key=todayKey();
  if(!wallet||wallet.taskClaim===key||!saveReward({wallet},'taskClaim',key,REWARD))return {ok:false,coins:0};
  return { ok: true, coins: REWARD };
}

module.exports = {
  TASKS,
  REWARD,
  readTasks,
  taskList,
  noteCampaignWin,
  noteDailyWin,
  allDone,
  canClaim,
  claimReward,
};
