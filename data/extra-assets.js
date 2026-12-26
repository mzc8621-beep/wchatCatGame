const EXTRA_ASSET_PATHS = {
  loading: 'assets/home/loading.jpg',
  poster: 'assets/home/poster.jpg',
  rank_panel: 'assets/extra/ui/rank.png',
  signin_panel: 'assets/extra/ui/signin.png',
  daily_panel: 'assets/extra/ui/daily.png',
  detail: 'assets/extra/ui/detail.png',
  gold: 'assets/extra/ui/gold.png',
  silver: 'assets/extra/ui/silver.png',
  bronze: 'assets/extra/ui/bronze.png',
  badge_paw: 'assets/extra/badges/paw.png',
  badge_box: 'assets/extra/badges/box.png',
  badge_speed: 'assets/extra/badges/speed.png',
  badge_fish: 'assets/extra/badges/fish.png',
  badge_streak: 'assets/extra/badges/streak.png',
  badge_smash: 'assets/extra/badges/smash.png',
  badge_heart: 'assets/extra/badges/heart.png',
  badge_night: 'assets/extra/badges/night.png',
  badge_calendar: 'assets/extra/badges/calendar.png',
  badge_crown: 'assets/extra/badges/crown.png',
  event_boss: 'assets/extra/events/boss.png',
  event_delivery: 'assets/extra/events/delivery.png',
  event_printer: 'assets/extra/events/printer.png',
  ch2_select: 'assets/extra/chapter2/select.jpg',
  ch2_game: 'assets/extra/chapter2/game.jpg',
  ch2_atrium: 'assets/extra/chapter2/atrium.jpg',
  ch2_board7: 'assets/extra/chapter2/board7.png',
  ch2_tile: 'assets/extra/chapter2/tile.png',
  elevator_closed: 'assets/extra/chapter2/closed.png',
  elevator_open: 'assets/extra/chapter2/open.png',
  mover_desk: 'assets/extra/chapter2/desk.png',
  escape: 'assets/extra/scenes/escape.jpg',
  pretend: 'assets/extra/scenes/pretend.jpg',
  escape_card: 'assets/extra/scenes/escape_card.jpg',
  pretend_card: 'assets/extra/scenes/pretend_card.jpg',
  chest_closed: 'assets/extra/play/chest_closed.png',
  chest_open: 'assets/extra/play/chest_open.png',
  chest_reward: 'assets/extra/play/chest_reward.png',
  task_icon_clear: 'assets/extra/play/task_icon_clear.png',
  task_icon_star: 'assets/extra/play/task_icon_star.png',
  task_icon_daily: 'assets/extra/play/task_icon_daily.png',
  task_chest: 'assets/extra/play/task_chest.png',
  daily_detail: 'assets/extra/play/daily_panel.png',
};

const ACHIEVEMENT_BADGE = {
  first_win: 'badge_paw',
  streak_10: 'badge_streak',
  all_escaped: 'badge_heart',
  speed_10: 'badge_speed',
  night_shift: 'badge_night',
  no_item: 'badge_box',
  daily_clear: 'badge_calendar',
  codex_all: 'badge_fish',
  triple_star: 'badge_crown',
  boss_clear: 'badge_smash',
};

const EVENT_COPY = {
  boss: { telegraph: '下一回合：老板巡查', bubble: '老板来了！', resolve: '老板来了，猫咪先装忙一回合', sfx: 'boss' },
  delivery: { telegraph: '下一回合：外卖到了', bubble: '谁点的小鱼干？', resolve: '外卖到了，贪吃猫会先闻过去', sfx: 'delivery' },
  printer: { telegraph: '下一回合：打印机故障', bubble: '又卡纸了！', resolve: '打印机卡住，这格暂时不能走', sfx: 'printer' },
};

function drawTallCover(ctx, image, w, h, fill = '#FFF6E8') {
  if (!image) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const fitW = w / image.width;
  const drawH = image.height * fitW;
  if (drawH <= h + 0.5) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(image, 0, (h - drawH) / 2, w, drawH);
    return;
  }
  const fitH = h / image.height;
  const drawW = image.width * fitH;
  ctx.drawImage(image, (w - drawW) / 2, 0, drawW, h);
}

function formatClock(ms) {
  const sec = Math.max(0, Math.round((ms || 0) / 1000));
  return `${sec} 秒`;
}

module.exports = {
  EXTRA_ASSET_PATHS,
  ACHIEVEMENT_BADGE,
  EVENT_COPY,
  drawTallCover,
  formatClock,
};
