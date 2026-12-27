const Storage = require('./storage');
const { readWallet } = require('./wallet');
const { HOME_FURNITURE } = require('../data/home-layout');

const SLOTS = ['wall', 'floor', 'desk', 'chair', 'bed'];
const THEMES = [
  { id: 'wood', name: '原木工位', price: 0, tint: '' },
  { id: 'night', name: '加班夜色', price: 280, tint: 'rgba(48, 62, 96, 0.22)' },
  { id: 'plant', name: '绿植角落', price: 480, tint: 'rgba(72, 128, 78, 0.18)' },
  { id:'sakura', name:'樱花小屋', price:350 },
  { id:'beach', name:'海边度假', price:400 },
  { id:'space', name:'星际工位', price:600 },
  { id:'reef', name:'猫咪鱼馆', price:550 },
  { id:'arcade', name:'电竞小屋', price:500 },
];
const STYLES = THEMES.map(t=>t.id);

function defaultSlots(style = 'wood') {
  const slots = {};
  SLOTS.forEach((slot) => {
    slots[slot] = style;
  });
  return slots;
}

function readDecor() {
  return fromWallet(readWallet()) || normalize({});
}

function fromWallet(wallet) {
  if (!wallet) return null;
  try {
    return normalize(wallet.decor || Storage.read('decor', {}));
  } catch (_) {
    return null;
  }
}

function normalize(raw) {
  const owned = Array.isArray(raw.owned) && raw.owned.length ? raw.owned.slice() : ['wood'];
  if (owned.indexOf('wood') < 0) owned.unshift('wood');
  const current = owned.indexOf(raw.current) >= 0 ? raw.current : 'wood';
  const pieces=Array.isArray(raw.pieces)?[...new Set(raw.pieces)].filter(k=>{
    const [id,slot]=String(k).split('/');
    return STYLES.includes(id)&&SLOTS.includes(slot)&&!owned.includes(id)&&k===id+'/'+slot;
  }):[];
  const slots = defaultSlots(current);
  if (raw.slots && typeof raw.slots === 'object') {
    SLOTS.forEach((slot) => {
      const style = raw.slots[slot];
      if (STYLES.indexOf(style) >= 0 && (owned.includes(style)||pieces.includes(style+'/'+slot))) slots[slot] = style;
    });
  }
  return { owned, current, slots, pieces };
}

function saveDecor(data) {
  const wallet = readWallet();
  return wallet && Storage.set('wallet', { ...wallet, decor: data }) ? data : null;
}

function priceFor(decor,theme,slot) {
  if(decor.owned.includes(theme.id)) return 0;
  const each=theme.price/SLOTS.length;
  if(slot) return decor.pieces.includes(theme.id+'/'+slot)?0:each;
  return theme.price-each*decor.pieces.filter(k=>k.startsWith(theme.id+'/')).length;
}

function buy(id,slot) {
  const theme=THEMES.find(t=>t.id===id);
  const wallet=readWallet(), decor=fromWallet(wallet);
  if(!theme||!decor||(slot&&!SLOTS.includes(slot)))return false;
  const price=priceFor(decor,theme,slot);
  if(!price||wallet.coins<price)return false;
  if(slot){
    decor.pieces.push(id+'/'+slot);
    decor.slots[slot]=id;
  } else {
    decor.current=id;
    decor.slots=defaultSlots(id);
  }
  if(!slot||!priceFor(decor,theme)){
    decor.owned.push(id);
    decor.pieces=decor.pieces.filter(k=>!k.startsWith(id+'/'));
  }
  return Storage.set('wallet',{...wallet,coins:wallet.coins-price,decor});
}

// Older callers buy a complete set and can choose a single equipped slot.
function purchaseTheme(id,slot) {
  if(!slot)return buy(id);
  const wallet=readWallet(),decor=fromWallet(wallet);
  const theme=THEMES.find(t=>t.id===id);
  if(!theme||!decor||!SLOTS.includes(slot))return false;
  const cost=priceFor(decor,theme);
  if(!cost||wallet.coins<cost)return false;
  decor.owned.push(id);
  decor.pieces=decor.pieces.filter(k=>!k.startsWith(id+'/'));
  decor.slots[slot]=id;
  return Storage.set('wallet',{...wallet,coins:wallet.coins-cost,decor});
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
  const data = fromWallet(readWallet());
  if (!data || !data.owned.includes(id)) return null;
  data.current = id;
  data.slots = defaultSlots(id);
  return saveDecor(data);
}

function setSlot(slot, style) {
  const data = fromWallet(readWallet());
  if (!data || !SLOTS.includes(slot) || !(data.owned.includes(style)||data.pieces.includes(style+'/'+slot))) return null;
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
  const image = images && (images[`${slot}_${style || 'wood'}`] || images[slot+'_wood']);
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
  const image = (images[`${slot}_${style || 'wood'}`] || images[slot+'_wood']);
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
  buy,priceFor,
  THEMES,
  STYLES,
  SLOTS,
  readDecor,
  currentTheme,
  purchaseTheme,
  unlockTheme,
  useTheme,
  setSlot,
  cycleSlot,
  drawFurniture,
  drawFurnitureSlot,
  furnitureDrawRect,
};
