const { REWARDS } = require('../core/checkin');
const { box, gradient } = require('./collection');

function layout(page) {
  const { w, h } = page.layout;
  const safe = page.getSafeArea(page.app.systemInfo);
  const top = Math.max(safe.top, page.getMenuButton(w).bottom || 0) + 6;
  const available = h - safe.bottomPad - top - 8;
  const width = Math.min(390, w - 26);
  const height = Math.min(available, width * 1.63);
  const x = (w - width) / 2;
  const y = top + (available - height) / 2;
  return {
    x, y, w: width, h: height,
    close: { x: x + width - 46, y, w: 46, h: 46 },
    action: { x: x + 18, y: y + height - 68, w: width - 36, h: 50 },
  };
}

function hit(page, touch) {
  const panel = page.checkinPanel;
  if (!panel || !touch) return '';
  const inside = rect => page.inRect(touch.clientX, touch.clientY, rect);
  if (inside(panel.action)) return 'action';
  if (inside(panel.close)) return 'close';
  return inside(panel) ? '' : 'outside';
}

function icon(ctx, sheet, kind, x, y, size) {
  if (kind !== 'coins') {
    if (!sheet) return;
    const sw = sheet.width / 2;
    ctx.drawImage(sheet, kind === 'fish' ? 0 : sw, 0, sw, sheet.height / 2,
      x - size / 2, y - size / 2, size, size);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 40, size / 40);
  function dot(cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  dot(0, 1, 18, '#C55D0D');
  dot(0, -1, 18, gradient(ctx, -20, 36, '#FFED80', '#F79409'));
  dot(0, -1, 14, '#E98A0B');
  dot(0, 0, 13, gradient(ctx, -14, 29, '#FFA60C', '#FFE657'));
  dot(0, 4, 5.8, '#CC6810');
  for (let i = -1; i <= 1; i++) dot(i * 7, Math.abs(i) * 3 - 8, 2.8, '#CC6810');
  ctx.restore();
}

function draw(page, ctx, info) {
  const panel = page.checkinPanel;
  const { x, y, w, h, action } = panel;
  const mid = x + w / 2;
  const small = h < 520;
  const text = (str, cx, cy, size, color, bold = true) =>
    page.drawText(ctx, str, cx, cy, { size, color, bold });
  ctx.save();
  ctx.fillStyle = 'rgba(32,13,27,.71)';
  ctx.fillRect(0, 0, page.layout.w, page.layout.h);
  box(ctx, x - 3, y - 3, w + 6, h + 7, 27, '#FFB458');
  box(ctx, x, y, w, h, 24, '#FFF6EA');
  ctx.save();
  ctx.clip();
  const banner = w / 3;
  box(ctx, x, y, w, banner, 0, '#A91425');
  if (page.images.checkin) ctx.drawImage(page.images.checkin, x, y, w, banner);
  ctx.restore();
  text('每日签到', x + w * .24, y + banner * .39, w * .083, '#FFEDAB');
  text('已连签 ' + info.streak + ' 天', x + w * .24, y + banner * .72, small ? 14 : 16, '#FFFFFF');
  box(ctx, x + w - 39, y + 7, 32, 32, 16, 'rgba(80,10,20,.77)');
  text('×', x + w - 23, y + 22, 24, '#FFFFFF');
  const gap = small ? 6 : 9;
  const pad = small ? 10 : 14;
  const cw = (w - 2 * pad - 2 * gap) / 3;
  const start = y + banner + pad;
  const ch = (action.y - start - (small ? 35 : 46) - gap * 2) / 2.72;
  const sheet = page.images.goods;
  REWARDS.forEach((reward, i) => {
    const last = i === 6;
    const done = reward.day < info.day || (reward.day === info.day && info.claimed);
    const current = !info.error && !done && reward.day === info.day;
    const left = x + pad + i % 3 * (cw + gap);
    const top = start + Math.floor(i / 3) * (ch + gap);
    const width = last ? w - pad * 2 : cw;
    const height = last ? ch * .72 : ch;
    const center = left + width / 2;
    const tint = done ? '#DDF4E7' : current ? '#FFE48F' : last ? '#FFDDCA' : '#FFFFFF';
    box(ctx, left, top, width, height, 15, current ? '#F35824' : done ? '#A7DBBD' : '#F1D5BE');
    const inset = current ? 3 : 1.4;
    box(ctx, left + inset, top + inset, width - inset * 2, height - inset * 2, 14, tint);
    const label = (done ? '✓ ' : '') + '第' + reward.day + '天' + (current ? ' · 今天' : '');
    const ink = done ? '#14634D' : current ? '#A12C0E' : '#784536';
    if (last) {
      const side = Math.min(height * .62, width * .135);
      ['coins','fish','coffee'].forEach((kind, j) =>
        icon(ctx, sheet, kind, left + width * (.095 + .112 * j), top + height / 2, side));
      text(label + ' 大礼包', left + width * .688, top + height * .33, small ? 13 : 15, ink);
      text(reward.coins + ' 金币、小鱼干、咖啡', left + width * .688, top + height * .69, small ? 12 : 14, '#643329');
    } else {
      text(label, center, top + height * .18, small ? 12 : 14, ink);
      icon(ctx, sheet, reward.coins ? 'coins' : reward.fish ? 'fish' : 'coffee', center, top + height * .5, height * .43);
      text(reward.label, center, top + height * .82, small ? 13 : 15, ink);
    }
  });
  const next = REWARDS[info.day % REWARDS.length];
  const notice = page.checkinError || info.error || (info.claimed
    ? '明天可领  ' + next.label : '每天零点刷新，断签后从第 1 天开始');
  const hasItem = !info.error && !page.checkinError && (info.reward.fish || info.reward.coffee);
  text(notice, mid, action.y - (small ? 18 : 23) - (hasItem ? 7 : 0), small ? 12 : 13, '#854531', false);
  if (hasItem) text('道具随新主线对局带入，用掉才扣', mid, action.y - (small ? 10 : 12), small ? 11 : 12, '#765141', false);
  const by = action.y + (page.checkinDown === 'action' ? 2 : 0);
  box(ctx, action.x, by + 4, action.w, 46, 23, info.claimed ? '#146052' : '#B22D14');
  box(ctx, action.x, by, action.w, 46, 23, gradient(ctx, by, 46,
    info.claimed ? '#239F7C' : '#FF733A', info.claimed ? '#087562' : '#E6391B'));
  const label = info.error ? '重新检查' : info.claimed ? '✓ 今日已领' : '签到领取';
  text(label + (info.error ? '' : '  ' + info.reward.label), mid, by + 22,
    info.day === 7 ? (small ? 12 : 15) : 17, '#FFFFFF');
  ctx.restore();
}

module.exports = { layout, hit, draw };
