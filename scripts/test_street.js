const assert=require('assert');
const street=require('../core/street');
const company=require('../core/company');
const storage={};
let fail=false,offline=false;
global.wx={
  getStorageSync(k){if(offline)throw Error();return storage[k];},
  setStorageSync(k,v){if(fail)throw Error();storage[k]=JSON.parse(JSON.stringify(v));}
};
assert.equal(company.growth().xp,0);
assert.equal(street.display(),null);
assert(!street.win(3));
assert(!street.start(-1,'mint'));
assert(!street.start(0,'black'));
assert.equal(street.team()[0].bonus,1);
storage.cat_game_codex={black:true};
storage.cat_game_cafe={bonds:{black:6}};
storage.cat_game_decor={owned:['wood','night'],slots:{floor:'night'}};
assert.equal(street.team().find(t=>t.id==='black').bonus,2);
const before=company.growth().xp;
assert(street.start(0,'black'));
assert(!street.start(1,'mint'));
assert(!street.open(0));
assert(!street.win(0));
assert(!street.win(4));
fail=true;
assert(street.win(3).includes('失败'));
assert.equal(street.state().active.n,2);
fail=false;
assert(street.win(3).includes('完工'));
assert.equal(street.state().active.n,4);
assert(!street.win(1));
assert(!street.open(1));
fail=true;
assert(!street.open(0));
fail=false;
offline=true;
assert(!street.start(1,'mint'));
offline=false;
assert(street.open(0));
assert(!street.open(0));
assert(!street.start(0,'mint'));
assert.equal(street.display()[0],'black');
assert(street.toggle());
assert(!street.display());
assert(street.toggle());
for(let i=1;i<6;i++){
  assert(street.start(i,'mint'));
  for(let j=0;j<5;j++)street.win(3);
  assert(street.open(i));
}
assert.equal(company.growth().xp,before+30);
assert(street.display().every(Boolean));
assert(!storage.cat_game_progress);
assert(!storage.cat_game_wallet);
console.log('Street dispatch, bonus, opening, save failures, display and XP passed');

// Real campaign settlement, including replay and duplicate callbacks.
delete storage.cat_game_street;
wx.removeStorageSync=k=>delete storage[k];
const Game=require('../pages/game');
const {GameEngine}=require('../core/game-engine');
const {solveLevel}=require('../core/level-solve');
const level=require('../data/levels')[0];
assert(street.start(5,'mint'));
let expected=street.state().active.n;
for(const mode of ['trial','challenge','campaign','campaign']){
  const page=new Game({render(){}});
  page.mode=mode;
  page.level=level;
  page.engine=new GameEngine(level);
  for(const step of solveLevel(level).path){
    page.selectedTool=step.tool;
    assert(page.applyTool(page.engine,step.row,step.col).ok);
  }
  assert.equal(page.engine.status,'won');
  page.persistResult();
  page.persistResult();
  if(mode==='campaign')expected+=page.currentStars();
  assert.equal(street.state().active.n,expected);
  assert.equal(!!page.streetNote,mode==='campaign');
}
console.log('Campaign wins advance once, replay counts, trial and duel excluded');

// A v4.3 save with a waiting customer must survive the new invitation flow.
const previous={built:['mint'],jobs:['orange',null,null],sales:[1],points:[2],queue:[{cat:'black',answer:1}],show:false};
storage.cat_game_street=previous;
assert.equal(street.state().style,0);
assert(!street.applyStyle(1));
assert(!street.invite(0,0));
assert.deepEqual(street.state().queue[0],previous.queue[0]);
assert(street.serve(0,1,1));
assert(street.invite(0,0));
assert(!street.invite(0,1));
assert(street.win(3));
assert.equal(street.state().queue[0].cat,'black');
assert(street.serve(0,1,2));
assert.equal(street.state().pending[0],0);
assert.equal(street.finished(street.state()),0);
assert(street.win(1));
fail=true;
assert(!street.serve(0,0,3));
fail=false;
assert(street.serve(0,0,3));
assert(!street.serve(0,0,3));
assert.equal(street.state().show,false);
assert.equal(street.state().jobs[0],'orange');
assert(street.applyStyle(1));
assert(!street.invite(0,0));
assert(!street.applyStyle(2));
for(const shop of street.shops){
  const i=shop.i;
  if(i){
    assert(street.start(i,'mint'));
    while(street.state().active.n<shop.cost)assert(street.win(3));
    assert(street.open(i));
    assert(street.serve(i,street.state().queue[i].answer,0));
  }
  for(let j=i?0:1;j<2;j++){
    assert(street.invite(i,j));
    assert(street.win(1));
    const s=street.state();
    assert.deepEqual(s.queue[i],{cat:street.stories[i][j+2][1],answer:j});
    assert(street.serve(i,j,s.sales[i]));
    assert.equal(street.finished(street.state()),i+1);
    assert.equal(street.applyStyle(2),i>=2);
    assert.equal(street.applyStyle(3),i===5);
  }
}
assert.deepEqual(street.state().endings,[3,3,3,3,3,3]);
assert.equal(require('../core/owner').profile().headquarters,3);
console.log('Headquarters: legacy queue, retries, all 12 endings and four facades passed');
