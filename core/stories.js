const staff = require('../data/staff');
const Storage = require('./storage');
const {unlockCats} = require('./progress');
const {unlock} = require('./achievements');
const {readMemory,saveMemory}=require('./memory');

function level(p,branch) {
  const flip=branch===1;
  const at=(r,c)=>[r,flip?4-c:c];
  const walls=[[0,1],[0,2],[0,3],[1,1],[1,3],[3,1],[4,3]];
  const cats=[{type:p.id,pos:at(4,2)}];
  if(p.id==='snow') cats.push({type:'orange',pos:at(3,2)});
  const spec={id:101+p.index,name:p.title,rows:5,cols:5,obstacles:5,
    walls:walls.map(v=>at(...v)),exits:[at(0,0),at(0,4)],cats,
    items:{fish:0,steel:0,coffee:0}};
  if(p.index%3===1 || branch) Object.assign(spec,{plate:at(4,0),gates:[at(1,4)]});
  if(p.index%3===2) spec.elevators=[[at(3,3),at(2,0)]];
  if(p.index>=2 || branch) spec.exits.push(at(4,0));
  if(spec.plate) spec.plate=at(3,4);
  if(p.id==='pudding') spec.narrow=[at(1,3)];
  return spec;
}

function photos(){return Storage.get('storyPhotos',{});}
function finish(engine,p,branch) {
  if(engine.status!=='won' || engine.level.id!==101+p.index) return false;
  const album=photos();
  const codex=unlockCats(engine.cats.map(cat=>cat.type));
  const count=staff.filter(s=>codex[s.id]).length;
  if(staff.slice(0,5).every(s=>codex[s.id])) unlock('codex_all');
  if(count>=10) unlock('ten_staff');
  if(count===15) unlock('full_staff');
  const key=p.id+'/'+branch;
  if(!album[key] || album[key]>engine.turn) {
    if(!Storage.set('storyPhotos',{...album,[key]:engine.turn})) return false;
  }
  const memory=readMemory();
  memory.catchCount[p.id]=(memory.catchCount[p.id]||0)+1;
  saveMemory(memory);
  Storage.set('deskPhoto',p.id);
  return true;
}
module.exports={level,photos,finish};
