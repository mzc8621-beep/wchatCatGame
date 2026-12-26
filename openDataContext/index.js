const sharedCanvas = wx.getSharedCanvas();
const ctx = sharedCanvas.getContext('2d');

const medals = {};
let friends = [];
let hint = '正在读取好友榜...';
let scroll = 0;
let loading = false;

function loadMedal(name, src) {
  if (typeof wx.createImage !== 'function') return;
  const image = wx.createImage();
  image.onload = () => {
    medals[name] = image;
    draw();
  };
  image.onerror = () => {};
  image.src = src;
}

loadMedal('gold', 'assets/extra/ui/gold.png');
loadMedal('silver', 'assets/extra/ui/silver.png');
loadMedal('bronze', 'assets/extra/ui/bronze.png');

let rankDay = '';

function kvOf(item, name) {
  const list = (item && item.KVDataList) || [];
  const kv = list.find((entry) => entry.key === name);
  return (kv && kv.value) || '';
}

function scoreOf(item) {
  return parseInt(kvOf(item, 'dailyScore') || '0', 10) || 0;
}

function isTodayScore(item) {
  if (!rankDay) return false;
  if (kvOf(item, 'dailyKey') !== rankDay) return false;
  return scoreOf(item) > 0;
}

function nameOf(item) {
  return (item && (item.nickname || item.nickName)) || '微信好友';
}

function maxScroll() {
  return Math.max(0, friends.length * 46 - sharedCanvas.height);
}

function drawMedal(rank, x, y, size) {
  const key = rank === 1 ? 'gold' : (rank === 2 ? 'silver' : (rank === 3 ? 'bronze' : ''));
  const image = key ? medals[key] : null;
  if (image) {
    ctx.drawImage(image, x, y, size, size);
    return;
  }
  ctx.fillStyle = '#603D32';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(rank), x + size / 2, y + size / 2);
}

function draw() {
  const w = sharedCanvas.width || 1;
  const h = sharedCanvas.height || 1;
  ctx.clearRect(0, 0, w, h);
  scroll = Math.max(0, Math.min(maxScroll(), scroll));

  if (!friends.length) {
    ctx.fillStyle = '#8B6A5E';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hint || '还没有好友成绩', w / 2, Math.min(28, h / 2));
    return;
  }

  friends.forEach((item, index) => {
    const y = 8 + index * 46 - scroll;
    if (y > h || y + 42 < 0) return;
    drawMedal(index + 1, 0, y, 32);
    ctx.fillStyle = '#603D32';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameOf(item), 40, y + 16);
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(item.score), w, y + 16);
  });
}

function fetchFriends() {
  if (loading) return;
  loading = true;
  hint = '正在读取好友榜...';
  friends = [];
  draw();
  if (typeof wx.getFriendCloudStorage !== 'function') {
    loading = false;
    hint = '当前环境读不到好友榜';
    draw();
    return;
  }
  wx.getFriendCloudStorage({
    keyList: ['dailyScore', 'dailyKey'],
    success(res) {
      loading = false;
      const list = (res && res.data) || [];
      friends = list.filter(isTodayScore).map((item) => ({
        nickname: nameOf(item),
        score: scoreOf(item),
      })).sort((a, b) => b.score - a.score);
      hint = friends.length ? '' : '还没有好友成绩';
      draw();
    },
    fail() {
      loading = false;
      friends = [];
      hint = '好友榜暂不可用，先看自己的成绩';
      draw();
    },
  });
}

wx.onMessage((data) => {
  if (!data || !data.command) return;
  if (data.command === 'hide') {
    friends = [];
    hint = '';
    scroll = 0;
    ctx.clearRect(0, 0, sharedCanvas.width || 1, sharedCanvas.height || 1);
    return;
  }
  if (data.command === 'scroll') {
    scroll = data.scroll || 0;
    draw();
    return;
  }
  if (data.command === 'showRank') {
    scroll = data.scroll || 0;
    if (data.today) rankDay = String(data.today);
    fetchFriends();
  }
});
