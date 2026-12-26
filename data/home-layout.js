const HOME_DESIGN = {
  width: 941,
  height: 1672,
  deskLine: 811,
};

const HOME_SPRITES = [
  { name: 'office', x: 0, y: 0, w: 941, layer: 'scene' },
  { name: 'milk', x: 18, y: 532, w: 265, layer: 'scene', clipDesk: true, clickable: true, action: 'pokeMilk' },
  { name: 'rice', x: 183, y: 594, w: 228, layer: 'scene', clipDesk: true, clickable: true, action: 'pokeRice' },
  { name: 'orange', x: 110, y: 438, w: 776, layer: 'scene', clickable: true, action: 'pokeOrange' },
  { name: 'logo', x: 100, y: 55, w: 720, layer: 'ui' },
  { name: 'coins', x: 15, y: 14, w: 255, layer: 'ui' },
  { name: 'settings', x: 276, y: 12, w: 80, layer: 'ui', clickable: true, action: 'openSettings' },
  { name: 'signin', x: 20, y: 353, w: 155, layer: 'ui', clickable: true, action: 'checkIn' },
  { name: 'rank', x: 773, y: 340, w: 155, layer: 'ui', clickable: true, action: 'leaderboard' },
  { name: 'start', x: 88, y: 1142, w: 765, layer: 'ui', clickable: true, action: 'continueLevel' },
  { name: 'arcade', x: 0, y: 0, w: 128, layer: 'ui', clickable: true, action: 'openArcade' },
  { name: 'daily', x: 396, y: 1188, w: 128, layer: 'ui', clickable: true, action: 'dailyChallenge' },
  { name: 'book', x: 90, y: 1446, w: 200, layer: 'ui', clickable: true, action: 'collection' },
  { name: 'decor', x: 358, y: 1446, w: 225, layer: 'ui', clickable: true, action: 'decorate' },
  { name: 'shop', x: 658, y: 1446, w: 211, layer: 'ui', clickable: true, action: 'shop' },
];

const HOME_FURNITURE = [
  { slot: 'wall', x: 208, y: 455, w: 242, h: 180 },
  { slot: 'floor', x: 279, y: 988, w: 484, h: 180 },
  { slot: 'desk', x: 285, y: 741, w: 285, h: 290 },
  { slot: 'chair', x: 425, y: 848, w: 151, h: 210 },
  { slot: 'bed', x: 65, y: 1080, w: 197, h: 146 },
];

const HOME_ASSET_PATHS = {
  office: 'assets/home/decor/office_empty.png',
  milk: 'assets/home/milk.png',
  rice: 'assets/home/rice.png',
  orange: 'assets/home/orange.png',
  logo: 'assets/home/logo.png',
  coins: 'assets/home/coins.png',
  settings: 'assets/home/settings.png',
  signin: 'assets/home/signin.png',
  rank: 'assets/home/rank.png',
  daily: 'assets/home/clock.png',
  arcade: 'assets/home/gamepad.png',
  book: 'assets/home/book.png',
  decor: 'assets/home/decor.png',
  shop: 'assets/home/shop.png',
};

const HOME_FURNITURE_PATHS = {};
['wall', 'floor', 'desk', 'chair', 'bed'].forEach((slot) => {
  ['wood', 'night', 'plant'].forEach((style) => {
    HOME_FURNITURE_PATHS[`${slot}_${style}`] = `assets/home/decor/${slot}_${style}.png`;
  });
});

const HOME_FURNITURE_ACTIONS = [
  {
    id: 'orange_bed_night',
    slot: 'bed',
    style: 'night',
    cat: 'orange',
    sfx: 'yawn',
    note: '这个窝暖和。',
    reducedFrame: 3,
    steps: [[1, 350], [2, 420], [3, 1600]],
  },
  {
    id: 'rice_bed_plant',
    slot: 'bed',
    style: 'plant',
    cat: 'rice',
    sfx: 'rice',
    note: '踩踩，很软。',
    reducedFrame: 2,
    steps: [[1, 260], [2, 160], [3, 260], [2, 160], [1, 260], [2, 160], [3, 260], [2, 160]],
  },
  {
    id: 'milk_desk_night',
    slot: 'desk',
    style: 'night',
    cat: 'milk',
    sfx: 'milk',
    note: '这盏灯我先看着。',
    reducedFrame: 3,
    steps: [[1, 350], [2, 240], [3, 650]],
  },
  {
    id: 'rice_desk_plant',
    slot: 'desk',
    style: 'plant',
    cat: 'rice',
    sfx: 'rice',
    note: '叶子有点香。',
    reducedFrame: 2,
    steps: [[1, 430], [2, 420], [3, 240], [1, 380]],
  },
];

const HOME_FURNITURE_ACTION_PATHS = {};
HOME_FURNITURE_ACTIONS.forEach((action) => {
  for (let frame = 1; frame <= 3; frame += 1) {
    HOME_FURNITURE_ACTION_PATHS[`${action.id}_${frame}`] = `assets/home/decor/actions/${action.id}_${frame}.png`;
  }
});

function furnitureActionOf(slot, style) {
  return HOME_FURNITURE_ACTIONS.find((item) => item.slot === slot && item.style === style) || null;
}

module.exports = {
  HOME_DESIGN,
  HOME_SPRITES,
  HOME_ASSET_PATHS,
  HOME_FURNITURE,
  HOME_FURNITURE_PATHS,
  HOME_FURNITURE_ACTIONS,
  HOME_FURNITURE_ACTION_PATHS,
  furnitureActionOf,
};
