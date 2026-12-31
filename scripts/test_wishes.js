const assert=require('assert');
const wishes=require('../core/wishes');
const {profile}=require('../core/owner');
const staff=require('../data/staff');
const progress=require('../core/progress');
const goals=require('../core/goals');
const data={cat_game_progress:{stars:{1:3},bestMoves:{1:3}},cat_game_coins:270};
let readFail=false,writeFail=false;
global.wx={
  getStorageSync(k){if(readFail)throw Error();return structuredClone(data[k]);},
  setStorageSync(k,v){if(writeFail)throw Error();data[k]=structuredClone(v);},
  removeStorageSync(k){delete data[k];},
  createImage:()=>({})
};
assert.equal(wishes.view().people.length,0);
assert(!wishes.change('orange',0));
data.cat_game_codex=Object.fromEntries(staff.map(p=>[p.id,true]));
data.cat_game_cafe={bonds:{orange:1}};
assert(!wishes.change('unknown',0));
assert(!wishes.change('orange',2));
readFail=true;
assert(!wishes.change('orange',0));
readFail=false;
assert(wishes.change('orange',0));
assert.equal(goals(profile())[1][2],'wishes');
const game=new (require('../pages/game'))({
  systemInfo:{windowWidth:390,windowHeight:844},render(){}
},{mode:'campaign',levelId:1});
game.onLoad();
for(const [tool,row,col] of require('./campaign_paths.json')[1]){
  game.selectedTool=tool;
  assert(game.applyTool(game.engine,row,col).ok);
}
writeFail=true;
game.persistResult();
assert(!game.persisted);
assert(!wishes.view().people[0].routes[0].wins);
writeFail=false;
game.persistResult();
assert(game.wishNote&&wishes.view().people[0].routes[0].ready);
assert.equal(progress.readProgress().bestMoves[1],Math.min(game.engine.turn,3));
const win=(id,stars=3,used=0)=>progress.recordWin(id,stars,6,(_,p)=>{
  wishes.advance(p,id,stars,used);
  return 0;
});
assert(wishes.change('black',1));
win(1,3,1);
assert.equal(wishes.view().people[1].routes[1].wins,0);
win(1,1);
assert(!wishes.change('black',1,true));
assert(!wishes.change('orange',0,true));
assert(wishes.change('orange',0));
assert(wishes.view().people[0].routes[0].ready);
writeFail=true;
assert(!wishes.change('orange',0,true));
writeFail=false;
assert.equal(wishes.view().total,0);
data.cat_game_cafe.bonds=Object.fromEntries(staff.map(p=>[p.id,6]));
const letters=new Set();
for(const [i,cat] of staff.entries()){
  if(i===staff.length-1)data.cat_game_playStats={wins:9999};
  for(const path of [i%2,1-i%2]){
    assert(wishes.change(cat.id,path));
    win(1);win(1);
    const get=()=>wishes.view().people[i].routes[path];
    assert.equal(get().wins,1);
    if(get().need===2){
      assert(!wishes.change(cat.id,path,true));
      win(2);
    }
    const xp=profile().xp;
    assert(wishes.change(cat.id,path,true));
    assert.equal(profile().xp,xp+20);
    assert(!wishes.change(cat.id,path,true));
    assert(!wishes.change(cat.id,path));
    assert(get().letter);
    letters.add(get().letter);
    assert.equal(profile().pin,letters.size>=30?3:letters.size>=15?2:letters.size>=5?1:0);
  }
}
assert.equal(letters.size,30);
assert.equal(profile().letters,30);
assert.equal(profile().level,60);
console.log('All 30 wish letters, switching, settlement retry, legacy save, XP and pins passed');

const Wishes=require('../pages/wishes');
const Cafe=require('../pages/cafe');
const Levels=require('../pages/level-select');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(obj,key)=>obj[key]||(()=>{})});
for(const [width,height] of [[320,568],[375,667],[390,844],[430,932]]){
  const app={
    systemInfo:{windowWidth:width,windowHeight:height,safeArea:{top:height>700?47:20,bottom:height>700?height-34:height}},
    render(){page.render(ctx);},
    navigateTo(route,{query}){this.route=route;this.query=query;}
  };
  const page=new Wishes(app,{cat:'black',fromBook:true,album:{filter:1}});
  page.onResize();
  page.refresh();
  app.render();
  function touch(name,cancel=false){
    const target=page.touchables.find(t=>t.name===name);
    assert(target,name);
    const {x,y,w,h}=target;
    assert(x>=0&&x+w<=width&&y>=app.systemInfo.safeArea.top&&y+h<=app.systemInfo.safeArea.bottom);
    const event={changedTouches:[{clientX:x+w/2,clientY:y+h/2}]};
    page.onTouchStart(event);
    if(cancel)page.onTouchMove({changedTouches:[{clientX:0,clientY:0}]});
    page.onTouchEnd(event);
  }
  touch('next',true);
  assert.equal(page.cat,'black');
  touch('next');
  assert.equal(page.cat,'milk');
  touch('prev');
  touch('path0');
  touch('more');
  assert.equal(page.path,1);
  page.visit('cafe');
  const cafe=new Cafe(app,app.query);
  assert.equal(cafe.person.id,'black');
  cafe.back();
  assert.equal(app.route,'wishes');
  assert.equal(app.query.path,1);
  page.visit('levels');
  new Levels(app,app.query).goBack();
  assert.equal(app.route,'wishes');
  page.back();
  assert.equal(app.route,'book');
  assert.equal(app.query.album.filter,1);
}
console.log('Wish navigation, cancellation and letter review passed at four sizes');
