const Storage = require('./storage');
const {readWallet}=require('./wallet');

const kinds=['fish','coffee','steel','hint'];
function load(){
  const wallet=readWallet();
  if(!wallet)return null;
  try{
    // Migrate the old bag on the first purchase. Never replace an unreadable bag.
    const raw=wallet.inventory || Storage.read('inventory',{hint:1});
    const bag={};
    for(const key of kinds)bag[key]=Math.max(0,parseInt(raw[key],10)||0);
    return {wallet,bag};
  }catch(_){return null;}
}
function readInventory(){
  return load()?.bag || {fish:0,coffee:0,steel:0,hint:0};
}
function save({wallet,bag}){
  return wallet.inventory?Storage.set('wallet',{...wallet,inventory:bag}):Storage.set('inventory',bag);
}
function purchase(kind,quantity,price){
  if(!kinds.includes(kind)||!Number.isSafeInteger(quantity)||quantity<1||
    !Number.isSafeInteger(price)||price<1||!Number.isSafeInteger(price*quantity))return false;
  const state=load();
  if(!state)return false;
  const {wallet,bag}=state;
  const cost=quantity*price;
  if(!Number.isSafeInteger(wallet.coins)||wallet.coins<cost||!Number.isSafeInteger(bag[kind]+quantity))return false;
  bag[kind]+=quantity;
  return Storage.set('wallet',{...wallet,coins:wallet.coins-cost,inventory:bag});
}
function adjust(kind,delta){
  const state=load();
  if(!state||!kinds.includes(kind)||!Number.isSafeInteger(delta))return null;
  const n=state.bag[kind]+delta;
  if(n<0||!Number.isSafeInteger(n))return null;
  state.bag[kind]=n;
  return save(state)?state.bag:null;
}
function addItem(kind,amount=1){return amount>0?adjust(kind,amount):null;}
function consumeItem(kind,amount=1){return amount>0&&!!adjust(kind,-amount);}
function peekMatchBonus(){
  const {fish,coffee,steel}=readInventory();
  return {fish,coffee,steel};
}
function takeMatchBonus(){
  const state=load();
  if(!state)return null;
  const {fish,coffee,steel}=state.bag;
  state.bag.fish=state.bag.coffee=state.bag.steel=0;
  return save(state)?{fish,coffee,steel}:null;
}
module.exports={purchase,readInventory,addItem,consumeItem,peekMatchBonus,takeMatchBonus};
