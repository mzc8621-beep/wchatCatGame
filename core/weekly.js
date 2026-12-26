const Storage=require('./storage');
const {todayKey,dateFromKey}=require('../data/daily');
const {weekdays,targets,cases}=require('../data/events');
const medals=['月桂','星光','樱桃','海盐','蜜糖'];
function calendar(day=todayKey()){
  const date=dateFromKey(day);
  const index=(date.getDay()+6)%7;
  date.setDate(date.getDate()-index);
  const week=todayKey(date);
  const id=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/604800000)%cases.length;
  return {day,index,week,id,title:weekdays[index],target:targets[index],medal:medals[id]};
}
function read(day){
  const cal=calendar(day);
  const raw=Storage.get('weekly',{})||{};
  const wins=raw.week===cal.week?{...raw.wins}:{};
  const score=Object.values(wins).reduce((n,v)=>n+v,0);
  return {...cal,wins,score,claimed:raw.claimed===cal.week,album:{...raw.album},badges:{...raw.badges},wear:raw.wear};
}
function save(state){
  return Storage.set('weekly',{week:state.week,wins:state.wins,claimed:state.claimed?state.week:null,
    album:state.album,badges:state.badges,wear:state.wear});
}
function note(e,stars,day=todayKey()){
  if(e.status!=='won'||day!==e.level.dailyKey)return false;
  const state=read(day);
  const extra=[!e.itemsUsed,!e.history.some(a=>a.tool==='fish'),e.obstaclesLeft>0,!e.undoUsed,
    stars===3,e.spentTiles.size>0,stars>=2][state.index];
  state.wins[day]=Math.max(state.wins[day]||0,extra?2:1);
  return save(state);
}
function claim(day=todayKey()){
  const s=read(day);
  if(s.score<3||s.claimed)return false;
  s.claimed=true;
  s.badges[s.id]=true;
  s.wear=s.id;
  return save(s);
}
function collect(id,choice,day=todayKey()){
  const s=read(day);
  if(!cases[id]||![0,1].includes(choice))return false;
  s.album[id]=(s.album[id]||0)|(1<<choice);
  return save(s);
}
module.exports={calendar,read,note,claim,collect,medals};
