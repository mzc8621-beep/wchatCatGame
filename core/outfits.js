const Storage = require('./storage');
const { readChests } = require('./chests');

const ACC = {
  orange: { glasses: [315, 204, 185, -12], chest: [338, 304, 75] },
  milk: { glasses: [292, 210, 195, -10], chest: [298, 306, 84] },
  snow: { glasses: [300, 165, 188, -17], chest: [275, 297, 72] },
  black: { glasses: [317, 253, 181, -7], chest: [304, 307, 76] },
  tiger: { glasses: [314, 159, 178, -6], chest: [331, 259, 82] },
};
for (const p of require('../data/staff').slice(5)) {
  ACC[p.id]={glasses:[264,221,344,0],chest:[265,368,90]};
}
const SOURCE = 528;

function readOutfits() {
  return Storage.get('outfits', {}) || {};
}

function saveOutfits(data) {
  return Storage.set('outfits', data) ? data : null;
}

function outfitOf(type) {
  const all = readOutfits();
  return all[type] || { glasses: false, chest: '' };
}

function unlockedAccessories(type, catchCount) {
  const chests = readChests();
  return {
    glasses: true,
    badge: (catchCount || 0) >= 3,
    tie: !!chests[1],
  };
}

function toggleGlasses(type) {
  const all = readOutfits();
  const current = outfitOf(type);
  all[type] = { ...current, glasses: !current.glasses };
  return saveOutfits(all);
}

function setChest(type, kind) {
  const all = readOutfits();
  const current = outfitOf(type);
  all[type] = { ...current, chest: current.chest === kind ? '' : kind };
  return saveOutfits(all);
}

function portraitScale(drawW) {
  return drawW / SOURCE;
}

module.exports = {
  ACC,
  SOURCE,
  readOutfits,
  outfitOf,
  unlockedAccessories,
  toggleGlasses,
  setChest,
  portraitScale,
};
