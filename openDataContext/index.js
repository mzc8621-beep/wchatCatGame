// Friend identities stay inside the WeChat open data context.
const canvas = wx.getSharedCanvas();
const ctx = canvas.getContext('2d');
let rowHeight = 56;
let rows = [];
let scroll = 0;
let request = 0;
let message = '';

function value(item, name) {
  const pair = (item.KVDataList || []).find(entry => entry.key === name);
  return pair && pair.value;
}

function label(str, x, y, size, color, align = 'center', bold = true, width = 0) {
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
  if (width && ctx.measureText(str).width > width) {
    const chars = Array.from(str);
    while (chars.length && ctx.measureText(chars.join('') + '…').width > width) chars.pop();
    str = chars.join('') + '…';
  }
  ctx.fillText(str, x, y);
}

function circle(x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawRow(row, y) {
  const colors = ['#FFCD56', '#CFDDF7', '#FFB58E'];
  const badge = colors[row.rank - 1];
  if (badge) {
    ctx.fillStyle = '#7360CA';
    ctx.beginPath();
    ctx.moveTo(11, y + 6);
    ctx.lineTo(11, y + 16);
    ctx.lineTo(18, y + 12);
    ctx.lineTo(25, y + 16);
    ctx.lineTo(25, y + 6);
    ctx.fill();
    circle(18, y - 2, 12, badge);
    circle(18, y - 2, 10, '#FFFFFF88');
    circle(18, y - 2, 9, badge);
  }
  label(String(row.rank), 18, y - (badge ? 2 : 0), 14, badge ? '#422F42' : '#625E80');
  const fill = ['#E1DDFD', '#CAEFEA', '#FFDDE5', '#DCEBFF'][row.index % 4];
  circle(60, y, 18, fill);
  if (row.image) {
    ctx.save();
    ctx.clip();
    ctx.drawImage(row.image, 42, y - 18, 36, 36);
    ctx.restore();
  } else {
    label(Array.from(row.name)[0], 60, y, 16, '#484067');
  }
  label(row.name, 88, y, 14, '#27254C', 'left', true, canvas.width - 164);
  label(row.moves + ' 步', canvas.width - 8, y, 16, '#5335B0', 'right');
  ctx.fillStyle = '#EFEDF9';
  ctx.fillRect(88, y + rowHeight / 2 - 1, canvas.width - 96, 1);
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!rows.length) {
    if (message.endsWith('…')) {
      label(message, w / 2, h / 2, 15, '#403772');
      return;
    }
    label(message, w / 2, h / 2 - 12, 16, '#403772');
    label(message === '今天还没有好友上榜' ? '完成每日挑战，抢先留下成绩' : '点击右上方的刷新可重新加载',
      w / 2, h / 2 + 17, 13, '#615E80', 'center', false);
    return;
  }
  rowHeight = h / Math.max(1, Math.round(h / 56));
  const max = Math.max(0, rows.length * rowHeight - h);
  scroll = Math.max(0, Math.min(max, scroll));
  for (let i = Math.floor(scroll / rowHeight); i < rows.length && i * rowHeight < scroll + h; i++) {
    const row = rows[i];
    if (row.url && !row.requested && wx.createImage) {
      row.requested = true;
      const id = request;
      const image = wx.createImage();
      image.onload = () => {
        if (id !== request) return;
        row.image = image;
        draw();
      };
      image.onerror = () => {};
      image.src = row.url;
    }
    drawRow(row, (i + .5) * rowHeight - scroll);
  }
  if (max) {
    const size = Math.max(18, h * h / (max + h));
    ctx.fillStyle = '#C3BBED';
    ctx.fillRect(w - 3, scroll / max * (h - size), 3, size);
  }
}

function fetchFriends(day) {
  const id = ++request;
  rows = [];
  scroll = 0;
  message = '正在读取今日成绩…';
  draw();
  const fail = () => {
    if (id !== request) return;
    message = '好友榜暂时无法加载';
    draw();
  };
  try {
    wx.getFriendCloudStorage({
      keyList: ['dailyScore', 'dailyKey'],
      success(res) {
        if (id !== request) return;
        rows = (res.data || []).filter(item => value(item, 'dailyKey') === day).map(item => ({
          name: String(item.nickname || item.nickName || '微信好友').trim() || '微信好友',
          url: item.avatarUrl,
          moves: 1000 - Number(value(item, 'dailyScore')),
        })).filter(item => Number.isInteger(item.moves) && item.moves > 0 && item.moves < 1000)
          .sort((a, b) => a.moves - b.moves);
        rows.forEach((row, i) => {
          row.index = i;
          row.rank = i && row.moves === rows[i - 1].moves ? rows[i - 1].rank : i + 1;
        });
        message = '今天还没有好友上榜';
        draw();
      },
      fail,
    });
  } catch (_) { fail(); }
}

wx.onMessage(data => {
  if (!data) return;
  if (data.command === 'hide') {
    request++;
    rows = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  } else if (data.command === 'loading') {
    request++;
    rows = [];
    message = '正在同步今日成绩…';
    draw();
  } else if (data.command === 'scroll' && rows.length) {
    scroll += data.delta || 0;
    draw();
  } else if (data.command === 'showRank') {
    fetchFriends(data.today);
  }
});
