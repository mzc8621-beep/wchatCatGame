const { readStats, saveStats } = require('./achievements');

function hasMercyBox() {
  return !!readStats().mercyBox;
}

function consumeMercyBox() {
  const stats = readStats();
  if (!stats.mercyBox) return false;
  stats.mercyBox = 0;
  saveStats(stats);
  return true;
}

function startNotice() {
  const hour = new Date().getHours();
  const day = new Date().getDay();
  if (hour < 5) return '这么晚还在抓猫？';
  if (day === 1) return '周一的猫更想下班。';
  return '';
}

module.exports = {
  hasMercyBox,
  consumeMercyBox,
  startNotice,
};
