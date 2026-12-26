const LEVEL_DESIGN = {
  width: 941,
  height: 1672,
  sliceTop: 850,
  sliceBottom: 900,
};

const LEVEL_ASSET_PATHS = {
  desk: 'assets/level/desk.jpg',
  back: 'assets/level/back.png',
  title: 'assets/level/title.png',
  available: 'assets/level/available.png',
  current: 'assets/level/current.png',
  cleared: 'assets/level/cleared.png',
  locked: 'assets/level/locked.png',
  lock: 'assets/level/lock.png',
  star: 'assets/kit/star.png',
  empty: 'assets/kit/empty.png',
  orange: 'assets/level/orange_2.png',
  milk: 'assets/level/milk_4.png',
};

const LEVEL_LAYOUT = {
  back: { x: 24, y: 35, w: 114 },
  title: { x: 93, y: 130, w: 755 },
  progressY: 464,
  clearedX: 232,
  starX: 624,
  starW: 64,
  bestX: 735,
  tileW: 208,
  tileH: 208 * 360 / 336,
  cols: [204, 470, 736],
  rowTops: [505, 747, 989],
  lastY: 1231,
  numberOffset: 90,
  statusOffset: 153,
  lockW: 56,
  lockOffset: 152,
  starSize: 56,
  starOffsets: [-54, 1, 56],
  starY: 151,
  orange: { x: 71, y: 1220, w: 258 },
  milk: { x: 631, y: 1215, w: 210 },
  captionY: 1473,
};

module.exports = {
  LEVEL_DESIGN,
  LEVEL_ASSET_PATHS,
  LEVEL_LAYOUT,
};
