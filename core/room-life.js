const Storage = require('./storage');
const {MATCH_MOTION_PATHS} = require('../data/cat-assets');
const {ensurePacks} = require('./packs');
const {loadImages} = require('./assets');
const {PEOPLE} = require('../data/cafe');

const crew=require('./crew');
const residents=crew.roster;

async function loadResidents(list) {
  const files={heart:MATCH_MOTION_PATHS.fx_heart};
  for (const [key,path] of Object.entries(MATCH_MOTION_PATHS)){
    if(list.includes(key.split('_')[0]) && /_(walk_|breath_|sleepy$|wave$|look$|jump$|near$|skill_)/.test(key)) files[key]=path;
  }
  await ensurePacks(['anim','cats']);
  const base=await loadImages(files);
  const guests=list.filter(k=>crew.keys.indexOf(k)>=5);
  if(guests.length){
    const paths=require('../data/kit-assets').KIT_ASSET_PATHS;
    try{
      await ensurePacks(['kit']);
      await Promise.all(guests.map(async k=>{
        const img=crew.person(k).image;
        try{base[k]=await require('./assets').loadImage(paths[img]);}catch(_){}
      }));
    }catch(_){}
  }
  return base;
}

function bond(key){
  const id=crew.person(key)?.id;
  return require('./cafe').readCafe().bonds[id]||0;
}

function populate(cam, images, list, index, cat, clock, reaction, points=0) {
  cam.clock=clock;
  cam.greeting=!!reaction;
  cat.population=list.length;
  const walking=cat.route.length>0;
  const pose=walking?'walk':'breath';
  const frame=1+Math.floor(clock/(walking?85:370))%(walking?8:6);
  const key=i=>list[(index+i)%list.length];
  const greeting=points>=12?'skill_'+(1+Math.floor(clock/230)%4):points>=6?'near':'wave';
  if(reaction&&points>=2){
    cam.heart=images.heart;
    cam.target=reaction;
  }
  cam.sprite=images[key(0)+'_'+(reaction==='cat'?greeting:pose+'_'+frame)];
  if(!cam.sprite&&images[key(0)]){
    cam.sprite=images[key(0)];
    cam.bob=walking?Math.abs(Math.sin(clock/91))*.10:reaction==='cat' ? .09 : .015*Math.sin(clock/390);
  }
  if(cat.playTime!=null){
    const action=cat.jumping?'jump':cat.kind==='crate'?'look':'wave';
    cam.sprite=images[key(0)+'_'+action]||cam.sprite;
  }
  if(cam.sprite)cam.cat=cat;
  if(list.length>1)cam.napper=images[key(1)+(reaction==='napper'?'_'+greeting:'_sleepy')]||images[key(1)];
  if(list.length>2)cam.helper=images[key(2)+(reaction==='helper'?'_'+greeting:'_look')]||images[key(2)];
  if(clock>0&&cat.socialTime&&!reaction){
    const target=cat.meeting.target;
    const partner=target==='helper'?2:1;
    if(partner>=list.length)return;
    const t=cat.socialTime/2550;
    cam.sprite=images[key(0)+(t<.48?'_wave':'_look')]||cam.sprite;
    cam[target]=images[key(partner)+(t<.48?'_look':'_wave')]||cam[target];
    cam.exchange={target,t,image:images.heart,job:crew.pair(key(0),key(partner))?.job};
  }
}

function daylight(hour=new Date().getHours()){
  if(hour<6||hour>=19)return {sky:'#20275F',tint:'rgba(33,26,88,.24)',dark:true};
  if(hour<10)return {sky:'#A6E8FA',tint:'rgba(255,231,149,.11)'};
  if(hour<16)return {sky:'#66C9ED'};
  return {sky:'#FFA482',tint:'rgba(249,102,51,.17)'};
}
function light(ctx,w,h,cam){
  const tint=cam.daylight?cam.daylight.tint:cam.dark?'rgba(33,26,88,.24)':null;
  if(tint){ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);}
}
function darkRoom(slots,room){
  if(room.autoLight)return !!daylight().dark;
  return ['night','space','arcade'].includes(slots.wall)!==!!room.night;
}

function greet(key){
  const id=crew.person(key)?.id;
  const reward=require('./cafe').visit(id);
  const name=PEOPLE.find(p=>p.id===id).name;
  require('./audio').playCatSfx(crew.person(key).voice);
  if(reward&&reward.points)return reward.cards?'收到来信！金币 +15':name+' 亲密度 +1';
  return name+' · '+(({orange:'再睡五分钟嘛',flash:'来追我呀！',milk:'键盘归我啦',rice:'这里好暖和',tiger:'今天不加班'})[key]||crew.person(key).answers[0]+'！');
}

function pinned(count){
  const index=Storage.get('roomOnHome',-1);
  return Number.isInteger(index)&&index>=0&&index<count?index:-1;
}

module.exports={daylight,light,bond,residents,loadResidents,populate,darkRoom,greet,pinned};
