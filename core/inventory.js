const Storage = require('./storage');

function defaultInventory() {
  return { fish: 0, coffee: 0, steel: 0, hint: 1 };
}

function readInventory() {
  const raw = Storage.get('inventory', defaultInventory()) || defaultInventory();
  return {
    fish: Math.max(0, parseInt(raw.fish, 10) || 0),
    coffee: Math.max(0, parseInt(raw.coffee, 10) || 0),
    steel: Math.max(0, parseInt(raw.steel, 10) || 0),
    hint: Math.max(0, parseInt(raw.hint, 10) || 0),
  };
}

function saveInventory(data) {
  Storage.set('inventory', data);
  return data;
}

function addItem(kind, amount = 1) {
  const bag = readInventory();
  if (bag[kind] == null) return bag;
  bag[kind] += Math.max(0, parseInt(amount, 10) || 0);
  return saveInventory(bag);
}

function consumeItem(kind, amount = 1) {
  const bag = readInventory();
  const need = Math.max(0, parseInt(amount, 10) || 0);
  if ((bag[kind] || 0) < need) return false;
  bag[kind] -= need;
  saveInventory(bag);
  return true;
}

function peekMatchBonus() {
  const bag = readInventory();
  return {
    fish: bag.fish,
    coffee: bag.coffee,
    steel: bag.steel,
  };
}

function takeMatchBonus() {
  const bonus = peekMatchBonus();
  const bag = readInventory();
  bag.fish -= bonus.fish;
  bag.coffee -= bonus.coffee;
  bag.steel -= bonus.steel;
  saveInventory(bag);
  return bonus;
}

module.exports = {
  readInventory,
  addItem,
  consumeItem,
  peekMatchBonus,
  takeMatchBonus,
};
