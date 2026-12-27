const assert=require('assert');
const company=require('../core/company');
const {Visitor,blocked}=require('../core/room');
const {toys}=require('../core/playground');
const life=require('../core/room-life');
const card=require('../core/room-card');
const App=require('../core/app');
const decor=require('../core/decor');
const Decor=require('../pages/decor');
const data={};
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=JSON.parse(JSON.stringify(v));}};
const base=company.defaults();
const slots=decor.readDecor().slots;
const residents=['tiger','rice','orange'];
for(const toy of toys){
  const room=company.withToy(base,toy.id);
  assert(company.valid(room));
  assert(!company.valid({...room,toy:room.chair}));
  assert(!company.valid({...room,toy:[9,0,0]}));
  assert.deepStrictEqual(company.withToy(room,null),base);
  const cat=new Visitor(room);
  let jumping=false,arrived=false,landed=false;
  for(let j=0;j<110;j++){
    cat.tick(85);
    if(cat.playTime===null){
      if(arrived)landed=true;
      assert(!blocked(room).has(Math.floor(cat.x)+Math.floor(cat.z)*10));
    }else{
      if(cat.jumping)jumping=true;
      if(cat.playTime>1250&&!arrived){
        assert.equal(cat.x,room.toy[0]+1);
        assert.equal(cat.z,room.toy[1]+1);
        assert(cat.lift>=toy.height);
        assert(cat.call(66));
        arrived=true;
      }
    }
  }
  assert(jumping&&arrived&&landed);
  for(const theme of decor.THEMES){
    const scene={room,slots:{...slots,chair:theme.id},residents,crowned:true};
    const code=card.pack(scene);
    assert.deepStrictEqual(card.parse(code),scene);
    assert(!card.parse('R1'+'990'+code.slice(5)));
    assert(!card.parse(code+'5'));
    assert(!card.parse(code.slice(0,-1)+'3'));
  }
}
assert(!card.parse(''));
assert(!card.parse({}));
const query={room:card.pack({room:base,slots,residents})};
const app={readLaunchQuery:()=>query,navigateTo:(name,opts)=>{assert.equal(name,'visit');assert.deepEqual(opts.query,query);}};
App.prototype.openLaunchOrHome.call(app);
let persisted=false;
app.pageStack=[];
app.currentPage={persistMatch(){persisted=true;}};
App.prototype.handleShowQuery.call(app,query);
assert(persisted);
assert.deepEqual(data,{});
const d=new Decor({});
d.refresh();d.openToys();d.setToy(toys[1]);
assert.deepEqual(d.room,base);
d.setToy(toys[0]);
assert.equal(company.load(0).play,'crate');
d.setToy(null);
assert.deepEqual(company.load(0),base);
data.cat_game_codex={black:true};
data.cat_game_companion0='flash';
assert.equal(life.residents(0)[0],'flash');
assert.equal(life.residents(1)[0],'orange');
console.log('Interactive toys, visitors, collision, gating, companions and room card round-trips passed');

const suite=['crate','tree','bounce'].reduce(company.withToy,base);
assert(company.accessible(suite));
assert(!company.accessible({...suite,toy:[1,6,0]}));
assert(!company.valid({...suite,play3:'tree'}));
assert(!company.valid({...suite,toy3:suite.toy}));
const visitor=new Visitor(suite);
const played=new Set();
for(let i=0;i<800;i++){
  visitor.tick(85);
  if(visitor.playTime!==null)played.add(visitor.kind);
}
assert.deepEqual([...played],['bounce','tree','crate']);
const treeFirst=company.withToy(suite,'tree');
assert.deepEqual(treeFirst.toy,suite.toy2);
const removed=company.withToy(treeFirst,null);
assert.equal(removed.play,'bounce');
assert.equal(removed.play2,'crate');
assert(!removed.toy3);
for(const layout of [suite,removed,{...base,autoLight:true},{...suite,autoLight:true}]){
  const scene={room:layout,slots,residents,crowned:false};
  const code=card.pack(scene);
  assert(code.startsWith('R2'));
  assert.deepStrictEqual(card.parse(code),scene);
  assert(!card.parse(code+'399'));
}
assert.equal(life.daylight(5).dark,true);
assert.equal(life.daylight(19).dark,true);
assert.equal(new Set([7,12,17,22].map(h=>life.daylight(h).sky)).size,4);
console.log('Multiple toys, access paths, automatic play, light and R2 room cards passed');

const duo = new Visitor(base);
duo.population = 3;
duo.socialIn = 0;
duo.tick(85);
assert.equal(duo.meeting.target,'napper');
for(let i=0;i<100&&!duo.socialTime;i++)duo.tick(85);
assert(duo.socialTime);
const greeting={};
life.populate(greeting,{orange_wave:1,flash_look:2,heart:3},['orange','flash','milk'],0,duo,1000);
assert.equal(greeting.sprite,1);
assert.equal(greeting.napper,2);
assert.equal(greeting.exchange.image,3);
while(duo.meeting)duo.tick(85);
duo.socialIn=0;
duo.tick(85);
assert.equal(duo.meeting.target,'helper');
assert(duo.call(66));
assert(!duo.meeting);
console.log('Resident greetings, replies and tap interruption passed');
