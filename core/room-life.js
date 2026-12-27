const Storage = require('./storage');
const {readCodex} = require('./progress');
const {MATCH_MOTION_PATHS} = require('../data/cat-assets');
const {ensurePacks} = require('./packs');
const {loadImages} = require('./assets');
const {PEOPLE} = require('../data/cafe');

const sprites = {orange:'orange', black:'flash', milk:'milk', snow:'rice', tiger:'tiger'};

function residents() {
  const codex=readCodex();
  return Object.keys(sprites).filter(id=>id==='orange'||codex[id]).map(id=>sprites[id]);
}

async function loadResidents(list) {
  const files={};
  for (const [key,path] of Object.entries(MATCH_MOTION_PATHS)){
    if(list.includes(key.split('_')[0]) && /_(walk_|breath_|sleepy$|wave$|look$)/.test(key)) files[key]=path;
  }
  await ensurePacks(['anim','cats']);
  return loadImages(files);
}

function populate(cam, images, list, index, cat, clock, reaction) {
  cam.clock=clock;
  const walking=cat.route.length>0;
  const pose=walking?'walk':'breath';
  const frame=1+Math.floor(clock/(walking?85:370))%(walking?8:6);
  const key=i=>list[(index+i)%list.length];
  cam.sprite=images[key(0)+'_'+(reaction==='cat'?'wave':pose+'_'+frame)];
  if(cam.sprite)cam.cat=cat;
  if(list.length>1)cam.napper=images[key(1)+(reaction==='napper'?'_wave':'_sleepy')];
  if(list.length>2)cam.helper=images[key(2)+(reaction==='helper'?'_wave':'_look')];
}

function darkRoom(slots,room){
  return ['night','space','arcade'].includes(slots.wall)!==!!room.night;
}

function greet(key){
  const id=Object.keys(sprites).find(k=>sprites[k]===key);
  const reward=require('./cafe').visit(id);
  const name=PEOPLE.find(p=>p.id===id).name;
  require('./audio').playCatSfx(key);
  if(reward&&reward.points)return reward.cards?'收到来信！金币 +15':name+' 亲密度 +1';
  return name+' · '+({orange:'再睡五分钟嘛',flash:'来追我呀！',milk:'键盘归我啦',rice:'这里好暖和',tiger:'今天不加班'})[key];
}

function pinned(count){
  const index=Storage.get('roomOnHome',-1);
  return Number.isInteger(index)&&index>=0&&index<count?index:-1;
}

module.exports={residents,loadResidents,populate,darkRoom,greet,pinned};
