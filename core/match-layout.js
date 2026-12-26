function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rectsOverlap(a, b, gap) {
  if (!a || !b) return false;
  const pad = gap || 0;
  return !(
    a.x + a.w + pad <= b.x
    || b.x + b.w + pad <= a.x
    || a.y + a.h + pad <= b.y
    || b.y + b.h + pad <= a.y
  );
}

function computeMatchLayout(options) {
  const info = options.info || {};
  const w = info.windowWidth || 375;
  const h = info.windowHeight || 667;
  const rows = Math.max(1, options.rows || 5);
  const cols = Math.max(1, options.cols || 5);
  const skillVisible = !!options.skillVisible;
  const showSteel = !!options.showSteel;
  const menu = options.menu || null;

  const safeTop = (info.safeArea && info.safeArea.top) || 0;
  const safeBottom = Math.max(0, h - ((info.safeArea && info.safeArea.bottom) || h));
  const compact = h < 700 || w < 360;
  const gap = compact ? 6 : 10;
  const side = compact ? 10 : 14;

  let capsuleLeft = w - 96;
  let capsuleTop = Math.max(8, safeTop + 4);
  let capsuleH = 32;
  if (menu && menu.left) {
    capsuleLeft = menu.left;
    if (menu.top) capsuleTop = menu.top;
    if (menu.height) capsuleH = menu.height;
  }
  const capsule = {
    x: capsuleLeft,
    y: capsuleTop,
    w: Math.max(72, w - capsuleLeft),
    h: capsuleH,
  };

  const btn = compact ? 42 : 48;
  const navY = Math.max(safeTop + 4, capsuleTop + Math.max(0, (capsuleH - btn) / 2));
  const pause = { x: side, y: navY, w: btn, h: btn };
  const restart = { x: pause.x + pause.w + 8, y: navY, w: btn, h: btn };

  const titleRightLimit = capsule.x - 8;
  const titleLeftLimit = restart.x + restart.w + 8;
  const titleMaxW = Math.max(96, titleRightLimit - titleLeftLimit);
  const titleAspect = 240 / 144;
  let titleH = compact ? 50 : 58;
  let titleW = titleH * titleAspect;
  if (titleW > titleMaxW) {
    titleW = titleMaxW;
    titleH = titleW / titleAspect;
  }
  const title = {
    x: clamp((w - titleW) / 2, titleLeftLimit, Math.max(titleLeftLimit, titleRightLimit - titleW)),
    y: navY + (btn - titleH) / 2 - 4,
    w: titleW,
    h: titleH,
  };

  const navBottom = Math.max(pause.y + pause.h, title.y + title.h, capsule.y + capsule.h) + (compact ? 4 : 6);

  const skillH = skillVisible ? (compact ? 74 : 86) : 0;
  const skill = skillVisible
    ? { x: side, y: navBottom, w: w - side * 2, h: skillH }
    : null;
  const skip = skill
    ? { x: skill.x + skill.w - (compact ? 52 : 58), y: skill.y + 8, w: compact ? 44 : 50, h: 24 }
    : null;

  const trayIds = ['undo', 'box', 'fish', 'coffee'];
  if (showSteel) trayIds.push('steel');
  trayIds.push('hint');
  const trayCount = trayIds.length;
  const trayH = compact ? (trayCount > 5 ? 84 : 90) : (trayCount > 5 ? 94 : 102);
  const tray = {
    x: side,
    y: h - safeBottom - trayH - (compact ? 8 : 12),
    w: w - side * 2,
    h: trayH,
  };

  const hintH = compact ? 32 : 38;
  const hintBar = {
    x: side + 4,
    y: tray.y - hintH - gap,
    w: w - (side + 4) * 2,
    h: hintH,
  };

  const boardTop = (skill ? skill.y + skill.h : navBottom) + gap;
  const boardBottom = hintBar.y - gap;
  const framePad = compact ? 8 : 12;
  const maxBoardW = w - side * 2 - framePad * 2;
  const maxBoardH = Math.max(120, boardBottom - boardTop - framePad * 2);
  let cell = Math.floor(Math.min(maxBoardW / cols, maxBoardH / rows));
  cell = Math.max(18, cell);
  const boardW = cell * cols;
  const boardH = cell * rows;
  const boardX = (w - boardW) / 2;
  const boardY = boardTop + framePad + Math.max(0, (maxBoardH - boardH) / 2);
  const boardFrame = {
    x: boardX - framePad,
    y: boardY - framePad,
    w: boardW + framePad * 2,
    h: boardH + framePad * 2,
  };

  const innerPadX = compact ? 8 : 12;
  const nameH = compact ? 16 : 18;
  const iconSize = Math.min(
    compact ? 42 : 50,
    Math.floor((tray.w - innerPadX * 2 - (trayCount - 1) * 6) / trayCount),
    tray.h - nameH - 16
  );
  const iconGap = trayCount > 1
    ? (tray.w - innerPadX * 2 - iconSize * trayCount) / (trayCount - 1)
    : 0;
  const iconY = tray.y + (compact ? 8 : 10);
  const trayItems = trayIds.map((id, index) => {
    const x = tray.x + innerPadX + index * (iconSize + iconGap);
    return {
      id,
      x,
      y: iconY,
      w: iconSize,
      h: iconSize,
      hit: {
        x: x - 4,
        y: tray.y + 4,
        w: iconSize + 8,
        h: tray.h - 8,
      },
      nameY: iconY + iconSize + (compact ? 12 : 14),
    };
  });

  const byId = {};
  trayItems.forEach((item) => {
    byId[item.id] = item;
  });

  return {
    w,
    h,
    compact,
    cell,
    boardX,
    boardY,
    boardW,
    boardH,
    boardFrame,
    pause,
    restart,
    title,
    capsule,
    skill,
    skip,
    hintBar,
    tray,
    trayItems,
    tools: trayItems.filter((item) => item.id === 'box' || item.id === 'fish' || item.id === 'coffee' || item.id === 'steel'),
    undo: byId.undo,
    hint: byId.hint,
    navBottom,
    boardTop,
    boardBottom,
    safeTop,
    safeBottom,
  };
}

function cellFromPoint(layout, x, y, rows, cols) {
  if (!layout || layout.cell <= 0) return null;
  const col = Math.floor((x - layout.boardX) / layout.cell);
  const row = Math.floor((y - layout.boardY) / layout.cell);
  if (row < 0 || row >= rows || col < 0 || col >= cols) return null;
  return { row, col };
}

module.exports = {
  computeMatchLayout,
  cellFromPoint,
  rectsOverlap,
};
