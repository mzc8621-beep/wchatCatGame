const assert=require('assert');
const store={cat_game_coins:100,cat_game_inventory:{coffee:2,fish:1}};
let fail='',unreadable='';
global.wx={
  getStorageSync(k){if(k===unreadable)throw Error('read');return structuredClone(store[k]);},
  setStorageSync(k,v){if(k===fail)throw Error('write');store[k]=structuredClone(v);},
  removeStorageSync(k){delete store[k];}
};
const bag=require('../core/inventory');
const {readCoins,winReward}=require('../core/wallet');
const progress=require('../core/progress');
const tasks=require('../core/tasks');
const badges=require('../core/achievements');
const chests=require('../core/chests');
const saves=require('../core/match-save');
const goals=require('../core/goals');
const profile=require('../core/owner').profile;
const levels=require('../data/levels');
const wallet='cat_game_wallet';
const legacy={id:'campaign:1',snapshot:new (require('../core/game-engine').GameEngine)(levels[0],{simulate:true}).capture()};
store.cat_game_matchSave=legacy;
fail='cat_game_matchSave:campaign';
assert(!saves.read('campaign'));
assert.deepStrictEqual(store.cat_game_matchSave,legacy);
fail='';
assert.deepStrictEqual(saves.read('campaign'),legacy);
assert(!store.cat_game_matchSave);
unreadable='cat_game_inventory';
assert(!bag.purchase('coffee',1,25));
unreadable='';
fail=wallet;
assert(!bag.purchase('coffee',1,25));
assert.equal(readCoins(),100);
assert.equal(bag.readInventory().coffee,2);
fail='';
assert(bag.purchase('coffee',2,25));
assert.equal(readCoins(),50);
assert.equal(bag.readInventory().coffee,4);
assert.equal(bag.readInventory().fish,1);
fail=wallet;
assert(!bag.consumeItem('coffee'));
assert.equal(bag.readInventory().coffee,4);
assert(!progress.recordWin(1,3,4,()=>50));
assert(!progress.readProgress().cleared[1]);
fail='';
function clear(id,stars){
  assert(progress.recordWin(id,stars,8,p=>winReward({stars,firstClear:!p.cleared[id],prevStars:p.stars[id]})));
}
for(const l of levels)clear(l.id,1);
assert.equal(goals(profile())[0][3],1);
for(const l of levels){clear(l.id,3);clear(l.id,3);}
assert.equal(readCoins(),50+levels.length*50);
function once(fn,amount){
  const start=readCoins();
  fail=wallet;
  assert(!fn());
  assert.equal(readCoins(),start);
  fail='';
  assert(fn());
  assert(!fn());
  assert.equal(readCoins(),start+amount);
}
tasks.noteCampaignWin(3);
tasks.noteDailyWin();
assert.equal(goals(profile())[0][2],'daily');
once(()=>tasks.claimReward().ok,tasks.REWARD);
assert(!tasks.canClaim());
once(()=>chests.claimChest(1).ok,chests.CHESTS[1].reward);
once(()=>badges.unlock(badges.listAchievements()[0].id),badges.BADGE_COINS);
const daily=()=>progress.recordDaily('20261226',6,3,8000,first=>first?45:0);
const start=readCoins();
fail=wallet;
assert(!daily());
fail='';
assert(daily()&&daily());
assert.equal(readCoins(),start+45);
assert.equal(bag.readInventory().coffee,4);
assert.equal(progress.bestStarSum(progress.readProgress()),270);
console.log('Passed legacy migration, write failures, retry, duplicate payouts, goals and campaign economy');

// A failed primary result save must not count the win or trigger side rewards.
for(const k of Object.keys(store))delete store[k];
wx.createImage=()=>({});
const Game=require('../pages/game');
const app={systemInfo:{windowWidth:390,windowHeight:844,safeArea:{top:47,bottom:810}},render(){}};
const game=new Game(app,{mode:'campaign',levelId:1});
game.onLoad();
for(const [tool,row,col] of require('./campaign_paths.json')[1]){
  game.selectedTool=tool;
  assert(game.applyTool(game.engine,row,col).ok);
}
fail=wallet;
game.persistResult();
assert(!game.persisted);
assert.equal(profile().wins,0);
assert.equal(readCoins(),0);
fail='';
game.persistResult();
assert(game.persisted);
assert.equal(profile().wins,1);
const balance=readCoins();
assert(balance>=50);
game.persistResult();
assert.equal(readCoins(),balance);
assert.equal(profile().wins,1);
console.log('Settlement recovered without double payout');
