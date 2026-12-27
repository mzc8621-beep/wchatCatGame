const Storage = require('./storage');
const { readCodex } = require('./progress');
const { readDecor } = require('./decor');
const { addCoins } = require('./wallet');
const moments = require('../data/moments');
const { todayKey, dateFromKey } = require('../data/daily');
const { PEOPLE, STEPS, EVENTS, INGREDIENTS } = require('../data/cafe');

function readCafe(day = todayKey()) {
  const raw = Storage.get('cafe', {}) || {};
  return {
    day, memories: { ...raw.memories }, bonds: { ...raw.bonds },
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

function earn(id, source, points, coins, day, memory) {
  const state = readCafe(day);
  const key = source + '/' + id;
  if (!available(id) || state.done[key]) return { points: 0, coins: 0, cards: 0 };
  const before = cardsFor(state, id);
  state.done[key] = true;
  state.bonds[id] = (state.bonds[id] || 0) + points;
  const cards = cardsFor(state, id) - before;
  coins += cards * 15;
  if (memory) state.memories[id]=memory;
  if (!Storage.set('cafe', state)) return {points:0, coins:0, cards:0, failed:true};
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

function matchBond(types, mode, day = todayKey(), affinity=false) {
  const result = { points: 0, cards: 0, coins: 0 };
  if (mode !== 'campaign' && mode !== 'daily') return result;
  new Set(types).forEach(id => {
    const reward = earn(id, 'match', affinity?2:1, 0, day);
    result.points += reward.points;
    result.cards += reward.cards;
    result.coins += reward.coins;
  });
  return result;
}

const thresholds=[0,1,2,4,6,9,12,16,21,27];
function friendship(points){
  const level=thresholds.filter(n=>points>=n).length;
  return {level, next:thresholds[level], title:['初见','点头之交','同事','饭搭子','午休搭子','好朋友','知己','老搭档','家人','最佳拍档'][level-1]};
}

function moment(id,day=todayKey()){
  const i=PEOPLE.findIndex(p=>p.id===id);
  if(i<0||!available(id))return null;
  const state=readCafe(day),last=state.memories[id];
  const date=dateFromKey(day);
  const seed=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  date.setDate(date.getDate()-1);
  const yesterday=todayKey(date);
  const index=(seed*5+i)%moments.length;
  const scene=moments[index];
  const previous=last&&last.day===yesterday&&moments[last.index];
  const done=last&&last.day===day&&last.index===index&&scene[last.choice+2];
  return {id,day,index,scene,reply:done?done[1]:'',
    recall:previous&&previous[last.choice+2]?previous[last.choice+2][2]:''};
}

function answerMoment(event,choice,day=todayKey()){
  if(!event||event.day!==day||![0,1].includes(choice))return null;
  const previous=readCafe(day).memories[event.id];
  if(previous&&previous.day>=day)return null;
  const current=moment(event.id,day);
  if(!current||current.index!==event.index||current.reply)return null;
  return earn(event.id,'moment',1,0,day,{day,index:current.index,choice});
}

module.exports = { moment, answerMoment, friendship, readCafe, available, cardsFor, collectionSize, service, orderFor, serve, visit, matchBond };
