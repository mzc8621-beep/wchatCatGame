const assert=require('assert');
const staff=require('../data/staff');
const Story=require('../pages/story');
const {solveLevel}=require('../core/level-solve');
const {photos}=require('../core/stories');
const {readCoins}=require('../core/wallet');
const {readCodex}=require('../core/progress');
const {readUnlocked}=require('../core/achievements');
const {readCafe}=require('../core/cafe');
const {toggleGlasses,outfitOf}=require('../core/outfits');
const data={cat_game_cafe:{bonds:{mint:12}}};
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=JSON.parse(JSON.stringify(v));}};
const page=new Story({});
for(const p of staff){
  page.person=p;
  for(const b of [0,1]){
    page.start(b);
    const s=solveLevel(page.engine.level);
    assert.equal(s.status,'won',p.id);
    for(const a of s.path)page.place(a.row,a.col);
    assert.equal(page.engine.status,'won');
    assert(photos()[p.id+'/'+b]);
    assert(readCodex()[p.id]);
    const balance=readCoins();
    page.start(b);
    for(const a of s.path)page.place(a.row,a.col);
    assert.equal(readCoins(),balance);
  }
  toggleGlasses(p.id);
  assert(outfitOf(p.id).glasses);
}
assert.equal(Object.keys(photos()).length,30);
assert.equal(readCafe().bonds.mint,12);
assert(readUnlocked().full_staff && readUnlocked().ten_staff && readUnlocked().codex_all);
page.person=staff[6];
page.start(0);
page.place(3,2);
assert(page.engine.playerBlocks.has('2,2'));
assert(page.engine.undo());
assert(!page.engine.cats[0].smashUsed);
page.person=staff[5];
page.start(1);
assert(!page.engine.canPlaceOn(1,1).ok);
assert(!page.engine.walkBlocked(page.engine.cats[0])(1,1));
console.log('30 story endings, 15 employees, repeat awards, gaps and pushes passed');
