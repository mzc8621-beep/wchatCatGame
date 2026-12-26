const assert=require('assert');
const Studio=require('../pages/studio');
const studio=require('../core/studio');
const data={};
let copied,modal;
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=v;},
  setClipboardData:({data})=>{copied=data;},showModal:({success})=>{modal=success;}};
const page=new Studio({render(){}});
page.draft=studio.sample();
page.copy();
assert(!copied);
page.start();
page.place(3,2);
page.place(4,0);
page.place(4,3);
assert.equal(page.engine.status,'won');
page.persist();
page.copy();
assert.equal(copied,studio.load().code);
assert.deepEqual(studio.verify(copied),page.draft);
for(const bad of [null,{},'a'.repeat(4096),copied.replace('WC1','WC2'),copied+'a',copied.slice(0,-1),copied.replace('5','1'),copied.replace('2111','2777')]){
  assert(!studio.verify(bad));
}
page.tool=6;
page.edit(5);
assert(!page.code);
page.importMap();
modal({confirm:true,content:copied});
assert.deepEqual(page.draft,studio.sample());
assert(!page.code);
assert(!studio.save({...page.draft,board:'0'.repeat(25)}));
assert.equal(studio.load().code,copied);
assert(!data.cat_game_wallet);
console.log('Studio proof replay, draft, import, tamper and size checks passed');
