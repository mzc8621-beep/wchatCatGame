const assert=require('assert');
const crew=require('../core/crew');
const life=require('../core/room-life');
const company=require('../core/company');
const card=require('../core/room-card');
const {Visitor}=require('../core/room');
const staff=require('../data/staff');
const data={cat_game_codex:{black:true},cat_game_companion0:'flash'};
let fail=false;
global.wx={
  getStorageSync:k=>structuredClone(data[k]),
  setStorageSync(k,v){if(fail)throw Error();data[k]=structuredClone(v);}
};
assert.deepStrictEqual(life.residents(0),['flash','orange']);
assert(!crew.assign(0,1,'sage'));
assert(!crew.collaborate(0,'flash','sage'));
assert(!crew.collaborate(0,'flash','flash'));
data.cat_game_codex=Object.fromEntries(staff.map(p=>[p.id,true]));
assert.equal(crew.keys.length,15);
assert.equal(new Set(crew.keys).size,15);
const room=company.defaults();
const slots=require('../core/decor').readDecor().slots;
const jobs=new Set();
for(const [i,k] of crew.keys.entries()){
  assert(crew.assign(0,0,k));
  const list=crew.roster(0);
  assert.equal(list[0],k);
  assert.equal(list.length,15);
  assert.equal(crew.roster(1)[0],'orange');
  const cam={};
  const images=Object.fromEntries(crew.keys.map(v=>[v,v]));
  life.populate(cam,images,list,0,new Visitor(room),50);
  assert.equal(cam.sprite,k);
  assert.equal(cam.napper,list[1]);
  assert.equal(cam.helper,list[2]);
  const scene={room:{...room,autoLight:true},slots,residents:list.slice(0,3),crowned:true};
  const code=card.pack(scene);
  assert.deepStrictEqual(card.parse(code),scene);
  if(i>=5){
    assert(code.startsWith('R3'));
    assert(!card.parse(code.split('.')[0]+'.aa'));
    assert(!card.parse(code+'f'));
  }
}
assert(crew.assign(0,0,'pudding'));
assert(crew.assign(0,1,'orange'));
const before=crew.roster(0);
fail=true;
assert(!crew.assign(0,0,'gold'));
assert.deepStrictEqual(crew.roster(0),before);
assert(!crew.collaborate(0,'pudding','orange'));
assert.equal(company.growth().pairs,0);
fail=false;
const cat=new Visitor(room);
cat.population=3;
assert(cat.meet());
while(!cat.socialTime)cat.tick(85);
assert(!crew.meeting(0,before,0,cat));
while(cat.socialTime<2100)cat.tick(85);
assert(crew.meeting(0,before,0,cat));
assert(!crew.meeting(0,before,0,cat));
assert.equal(company.growth().pairs,1);
const start=company.growth().xp;
for(const [i,a] of crew.keys.entries()){
  for(const b of crew.keys.slice(i+1)){
    assert(crew.assign(0,0,a));
    assert(crew.assign(0,2,b));
    const first=crew.collaborate(0,a,b);
    assert.equal(first.fresh,!(a==='orange'&&b==='pudding'));
    jobs.add(first.job);
    assert(crew.assign(0,0,b));
    assert(!crew.collaborate(0,b,a).fresh);
  }
}
assert.equal(jobs.size,6);
assert.equal(company.growth().xp,start+104);
assert.equal(company.growth().pairs,105);
assert(crew.assign(0,0,'milk',true));
assert.equal(life.residents(0)[0],'milk');
console.log('15 residents, 105 unique pairs, 6 projects, migration, automatic handoff, save retry and R3 cards passed');

const CrewPage=require('../pages/crew');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
for(const [w,h] of [[320,568],[375,667],[390,844],[430,932]]){
  const safeArea={top:h>700?47:20,bottom:h>700?h-34:h};
  const app={systemInfo:{windowWidth:w,windowHeight:h,safeArea},
    render(){page.render(ctx);},
    navigateTo(name,options){this.dest={name,...options};}};
  const page=new CrewPage(app,{room:0,play:true});
  page.loadArt=()=>page.onResize();
  page.onLoad();
  app.render();
  function tap(name,cancel=false){
    const {x,y,w:width,h:height}=page.touchables.find(t=>t.name===name);
    const event={changedTouches:[{clientX:x+width/2,clientY:y+height/2}]};
    page.onTouchStart(event);
    if(cancel)page.onTouchCancel();
    page.onTouchEnd(event);
  }
  for(let i=0;i<3;i++){
    for(const t of page.touchables){
      assert(t.x>=0&&t.x+t.w<=w&&t.y>=safeArea.top&&t.y+t.h<=safeArea.bottom);
      assert(t.w>=44&&t.h>=44);
    }
    tap('next');
  }
  assert.equal(page.page,0);
  tap('prev',true);
  assert.equal(page.page,0);
  tap('prev');
  tap('role2');
  tap('picksage');
  assert.equal(crew.roster(0)[2],'sage');
  tap('work1');
  assert.equal(company.growth().pairs,105);
  tap('return');
  assert.equal(app.dest.name,'decor');
  assert(app.dest.query.play);
}
console.log('Roster paging, cancellation, role selection, return path and touch bounds passed on four sizes');
