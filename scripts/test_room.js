const assert=require('assert');
const {Visitor,blocked,paths}=require('../core/room');
const company=require('../core/company');
const Decor=require('../pages/decor');
const data={};
global.wx={getStorageSync:k=>data[k],setStorageSync:(k,v)=>{data[k]=JSON.parse(JSON.stringify(v));}};
const room=company.defaults(),taken=blocked(room);
const cat=new Visitor(room);
assert(!cat.call(34));
assert(cat.call(66));
for(let i=0;i<100;i++){
  cat.tick(80);
  assert(!taken.has(Math.floor(cat.x)+10*Math.floor(cat.z)));
}
for(const route of paths(room,62)){
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    assert.equal(Math.abs(a%10-b%10)+Math.abs(Math.floor(a/10)-Math.floor(b/10)),1);
    assert(!taken.has(b));
  }
}
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]||(()=>{})});
const at=(x,y)=>({changedTouches:[{clientX:x,clientY:y}]});
for(const [width,height,top,bottom] of [[320,568,20,568],[375,667,20,667],[390,844,47,810],[430,932,59,898]]){
  delete data.cat_game_companyRoom0;
  const app={systemInfo:{windowWidth:width,windowHeight:height,safeArea:{top,bottom}},render:()=>p.render(ctx)};
  const p=new Decor(app);
  p.onResize();p.refresh();app.render();
  function tap(name){
    const b=p.touchables.find(t=>t.name===name);assert(b,name);
    const event=at(b.x+b.w/2,b.y+b.h/2);
    p.onTouchStart(event);p.onTouchEnd(event);
  }
  const drag=(dx,dz,cancel=false,slot='chair')=>{
    const t=p.hotspots.find(b=>b.slot===slot);
    const x=t.x+t.w/2,y=t.y+t.h/2;
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    const end=at(x+(dx*c-dz*s)*p.cam.scale,y+(dx*s+dz*c)*p.cam.scale*p.cam.rise);
    p.onTouchStart(at(x,y));p.onTouchMove(end);
    if(cancel)p.onTouchCancel();else p.onTouchEnd(end);
  };
  drag(-1,0,true);
  assert.deepEqual(p.room,room);
  drag(-1,0);
  assert.deepEqual(company.load(0).chair,[2,3,0]);
  drag(0,-1);
  assert.deepEqual(company.load(0).chair,[2,3,0]);
  tap('rotate');
  assert.deepEqual(company.load(0).chair,[2,3,1]);
  tap('undo');tap('undo');
  assert.deepEqual(company.load(0),room);
  tap('slot');tap('pick-5');assert.equal(p.slot,'bed');
  tap('slot');tap('pick-toys');tap('crate');
  assert.deepEqual(company.load(0).toy,[1,4,0]);
  drag(2,0,false,'toy'); // The chair blocks this position.
  assert.deepEqual(company.load(0).toy,[1,4,0]);
  drag(0,1,false,'toy');
  assert.deepEqual(company.load(0).toy,[1,5,0]);
  tap('stow');assert.deepEqual(company.load(0),room);
  tap('undo');assert.deepEqual(company.load(0).toy,[1,5,0]);
  tap('undo');assert.deepEqual(company.load(0).toy,[1,4,0]);
  tap('styles');tap('lighting');assert(company.load(0).night);
  assert.deepEqual(company.load(1),room);
}
console.log('Room paths, drag, cancel, collision, rotation, undo, picker and persistence passed');

const life=require('../core/room-life');
const {THEMES,readDecor,buy,priceFor}=require('../core/decor');
const {readCoins}=require('../core/wallet');
data.cat_game_coins=5000;
data.cat_game_codex={orange:true,black:true,milk:true,tiger:true};
const list=life.residents();
assert.equal(list.length,4);
const cam={};
life.populate(cam,{orange_breath_1:'walk',flash_sleepy:'sleep',milk_look:'work'},list,0,cat,0);
assert.equal(cam.napper,'sleep');
assert.equal(cam.helper,'work');
assert.equal(THEMES.length,8);
for(const t of THEMES.slice(3)){
  const coins=readCoins();
  assert(buy(t.id,'desk'));
  assert.equal(priceFor(readDecor(),t),t.price*.8);
  assert(buy(t.id));
  assert(!buy(t.id));
  assert.equal(readCoins(),coins-t.price);
  assert(Object.values(readDecor().slots).every(style=>style===t.id));
}
assert.equal(life.pinned(1),-1);
data.cat_game_roomOnHome=1;
assert.equal(life.pinned(1),-1);
assert.equal(life.pinned(2),1);
