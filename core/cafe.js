const Storage = require('./storage');
const { readCodex } = require('./progress');
const { readDecor } = require('./decor');
const { addCoins } = require('./wallet');
const { todayKey } = require('../data/daily');
const { PEOPLE, STEPS, EVENTS, INGREDIENTS } = require('../data/cafe');

function readCafe(day = todayKey()) {
  const raw = Storage.get('cafe', {}) || {};
  return {
    day, bonds: { ...raw.bonds },
    done: raw.day === day ? { ...raw.done } : {},
  };
}

function available(id) {
  return id === 'mint' || (PEOPLE.some(p => p.id === id) && !!readCodex()[id]);
}

function cardsFor(state, id) {
  return STEPS.filter(n => (state.bonds[id] || 0) >= n).length;
}

function collectionSize(state) {
  return PEOPLE.reduce((total, p) => total + cardsFor(state, p.id), 0);
}

function service(day) {
  const seed = Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)) / 86400000;
  return EVENTS[seed % EVENTS.length];
}

function earn(id, source, points, coins, day) {
  const state = readCafe(day);
  const key = source + '/' + id;
  if (!available(id) || state.done[key]) return { points: 0, coins: 0, cards: 0 };
  const before = cardsFor(state, id);
  state.done[key] = true;
  state.bonds[id] = (state.bonds[id] || 0) + points;
  const cards = cardsFor(state, id) - before;
  coins += cards * 15;
  Storage.set('cafe', state);
  if (coins) addCoins(coins);
  return { points, coins, cards };
}

function orderFor(id, random = Math.random, day = todayKey()) {
  if (!available(id)) return null;
  const state = readCafe(day);
  const event = service(day);
  const length = 3 + Math.min(2, cardsFor(state, id)) + (event.extra || 0);
  const recipe = [];
  for (let i = 0; i < length; i += 1) {
    let pick = Math.floor(random() * INGREDIENTS.length);
    if (pick === recipe[i - 1]) pick = (pick + 1) % INGREDIENTS.length;
    recipe.push(pick);
  }
  return { id, day, recipe, event, answer: event.reverse ? recipe.slice().reverse() : recipe.slice() };
}

function serve(order, input, day = todayKey()) {
  if (!order || order.day !== day) return { expired: true };
  if (order.answer.length !== input.length || order.answer.some((v, i) => input[i] !== v)) {
    return { correct: false };
  }
  const event = service(day);
  return { correct: true, ...earn(order.id, 'tea', 2 + (event.bonus || 0), 5 + (event.coins || 0), day) };
}

function visit(id, day = todayKey()) {
  const person = PEOPLE.find(p => p.id === id);
  if (!person || !available(id) || readDecor().slots[person.slot] !== person.style) return null;
  return earn(id, 'visit', 1, 0, day);
}

function matchBond(types, mode, day = todayKey()) {
  const result = { points: 0, cards: 0, coins: 0 };
  if (mode !== 'campaign' && mode !== 'daily') return result;
  new Set(types).forEach(id => {
    const reward = earn(id, 'match', 1, 0, day);
    result.points += reward.points;
    result.cards += reward.cards;
    result.coins += reward.coins;
  });
  return result;
}

module.exports = { readCafe, available, cardsFor, collectionSize, service, orderFor, serve, visit, matchBond };
