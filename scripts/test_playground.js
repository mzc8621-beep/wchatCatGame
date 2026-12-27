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
