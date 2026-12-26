const Storage = require('./storage');
const { HOME_FURNITURE } = require('../data/home-layout');

const STYLES = ['wood', 'night', 'plant'];
const SLOTS = ['wall', 'floor', 'desk', 'chair', 'bed'];
const THEMES = [
  { id: 'wood', name: '原木工位', price: 0, tint: '' },
  { id: 'night', name: '加班夜色', price: 280, tint: 'rgba(48, 62, 96, 0.22)' },
  { id: 'plant', name: '绿植角落', price: 480, tint: 'rgba(72, 128, 78, 0.18)' },
];

function defaultSlots(style = 'wood') {
  const slots = {};
  SLOTS.forEach((slot) => {
    slots[slot] = style;
  });
  return slots;
}

function readDecor() {
  const raw = Storage.get('decor', null) || {};
  const owned = Array.isArray(raw.owned) && raw.owned.length ? raw.owned.slice() : ['wood'];
  if (owned.indexOf('wood') < 0) owned.unshift('wood');
  const current = owned.indexOf(raw.current) >= 0 ? raw.current : 'wood';
  const slots = defaultSlots(current);
  if (raw.slots && typeof raw.slots === 'object') {
    SLOTS.forEach((slot) => {
      const style = raw.slots[slot];
      if (STYLES.indexOf(style) >= 0 && owned.indexOf(style) >= 0) slots[slot] = style;
    });
  }
  return { owned, current, slots };
}

function saveDecor(data) {
  Storage.set('decor', data);
  return data;
}

function currentTheme() {
  const data = readDecor();
  return THEMES.find((item) => item.id === data.current) || THEMES[0];
}

function unlockTheme(id) {
  const data = readDecor();
  if (data.owned.indexOf(id) < 0) data.owned.push(id);
  data.current = id;
  data.slots = defaultSlots(id);
  return saveDecor(data);
}

function useTheme(id) {
  const data = readDecor();
  if (data.owned.indexOf(id) < 0) return data;
  data.current = id;
  data.slots = defaultSlots(id);
  return saveDecor(data);
}

function setSlot(slot, style) {
  const data = readDecor();
  if (SLOTS.indexOf(slot) < 0 || data.owned.indexOf(style) < 0) return data;
  data.slots[slot] = style;
  return saveDecor(data);
}

function cycleSlot(slot) {
  const data = readDecor();
  const current = data.slots[slot] || 'wood';
  const owned = STYLES.filter((style) => data.owned.indexOf(style) >= 0);
  if (!owned.length) return data;
  const next = owned[(owned.indexOf(current) + 1) % owned.length];
  data.slots[slot] = next;
  return saveDecor(data);
}

function furnitureDrawRect(images, slot, style, originX, originY, scale) {
  const item = HOME_FURNITURE.find((entry) => entry.slot === slot);
  const image = images && images[`${slot}_${style || 'wood'}`];
  if (!item || !image) return null;
  const boxW = item.w * scale;
  const boxH = item.h * scale;
  const fit = Math.min(boxW / image.width, boxH / image.height);
  return {
    x: originX + item.x * scale,
    y: originY + item.y * scale,
    w: image.width * fit,
    h: image.height * fit,
  };
}

function drawFurnitureSlot(ctx, images, slot, style, originX, originY, scale) {
  const image = images[`${slot}_${style || 'wood'}`];
  const rect = furnitureDrawRect(images, slot, style, originX, originY, scale);
  if (!image || !rect) return;
  ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
}

function drawFurniture(ctx, images, slots, originX, originY, scale, skipSlot) {
  HOME_FURNITURE.forEach((item) => {
    if (skipSlot && item.slot === skipSlot) return;
    const style = (slots && slots[item.slot]) || 'wood';
    drawFurnitureSlot(ctx, images, item.slot, style, originX, originY, scale);
  });
}

module.exports = {
  THEMES,
  STYLES,
  SLOTS,
  readDecor,
  currentTheme,
  unlockTheme,
  useTheme,
  setSlot,
  cycleSlot,
  drawFurniture,
  drawFurnitureSlot,
  furnitureDrawRect,
};
