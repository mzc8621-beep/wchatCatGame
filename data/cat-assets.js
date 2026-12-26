const CAT_KEYS = ['orange', 'flash', 'milk', 'rice', 'tiger'];
const WALK_FRAMES = 8;
const BREATH_FRAMES = 6;
const WALK_CELL_MS = 360;
const BREATH_FRAME_MS = 370;
const FOOT_ANCHOR = { x: 0.5, y: 0.02 };

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function catMotionPaths() {
  const paths = {};
  CAT_KEYS.forEach((key) => {
    paths[`${key}_idle`] = `assets/cats/act/${key}_idle.png`;
    paths[`${key}_blink`] = `assets/cats/act/${key}_blink.png`;
    paths[`${key}_ready`] = `assets/cats/act/${key}_ready.png`;
    paths[`${key}_jump`] = `assets/cats/act/${key}_jump.png`;
    for (let i = 1; i <= WALK_FRAMES; i += 1) {
      paths[`${key}_walk_${i}`] = `assets/anim/${key}_walk_${pad2(i)}.png`;
    }
    for (let i = 1; i <= BREATH_FRAMES; i += 1) {
      paths[`${key}_breath_${i}`] = `assets/anim/${key}_breath_${pad2(i)}.png`;
    }
  });
  paths.tiger_blocked = 'assets/kit/tiger_blocked.png';
  ['orange', 'milk', 'rice', 'tiger', 'flash'].forEach((key) => {
    for (let i = 1; i <= 4; i += 1) {
      paths[`${key}_skill_${i}`] = `assets/cats/skill/${key}_${i}.png`;
    }
  });
  ['fish', 'sleep', 'heart', 'box', 'dent', 'debris', 'bolt', 'dust', 'paws'].forEach((name) => {
    paths[`fx_${name}`] = `assets/cats/fx/${name}.png`;
  });
  ['orange', 'milk', 'rice', 'flash', 'tiger'].forEach((key) => {
    ['near', 'trapped', 'sleepy', 'look', 'wave', 'monday'].forEach((mood) => {
      paths[`${key}_${mood}`] = `assets/cats/emotion/${key}_${mood}.png`;
    });
  });
  paths.orange_belly_1 = 'assets/cats/emotion/orange_belly_1.png';
  paths.orange_belly_2 = 'assets/cats/emotion/orange_belly_2.png';
  return paths;
}

function actingHomePaths() {
  return {
    orange_monday: 'assets/cats/emotion/orange_monday.png',
    milk_monday: 'assets/cats/emotion/milk_monday.png',
    rice_monday: 'assets/cats/emotion/rice_monday.png',
    orange_belly_1: 'assets/cats/emotion/orange_belly_1.png',
    orange_belly_2: 'assets/cats/emotion/orange_belly_2.png',
  };
}

function homeMotionPaths() {
  const paths = {};
  ['orange', 'milk', 'rice'].forEach((key) => {
    for (let i = 1; i <= 4; i += 1) {
      paths[`${key}_${i}`] = `assets/cats/home/${key}_${i}.png`;
    }
  });
  return paths;
}

const MATCH_MOTION_PATHS = catMotionPaths();
const HOME_MOTION_PATHS = { ...homeMotionPaths(), ...actingHomePaths() };

module.exports = {
  CAT_KEYS,
  WALK_FRAMES,
  BREATH_FRAMES,
  WALK_CELL_MS,
  BREATH_FRAME_MS,
  FOOT_ANCHOR,
  MATCH_MOTION_PATHS,
  HOME_MOTION_PATHS,
};
