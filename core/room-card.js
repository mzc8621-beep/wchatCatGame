const {SLOTS,STYLES}=require('./decor');
const {valid}=require('./company');
const {toys}=require('./playground');
const cats=['orange','flash','milk','rice','tiger'];
const furniture=['desk','chair','bed'];

// R1 is a read-only view. Do not include account identifiers, wallet or save data.
function pack({room,slots,residents,crowned}){
  const positions=furniture.map(k=>room[k].join('')).join('');
  const styles=SLOTS.map(s=>STYLES.indexOf(slots[s])).join('');
  const toy=room.toy?(toys.findIndex(t=>t.id===room.play)+1)+room.toy.slice(0,2).join(''):'000';
  return 'R1'+positions+styles+toy+Number(!!room.night)+Number(!!crowned)+residents.slice(0,3).map(k=>cats.indexOf(k)).join('');
}
function parse(code){
  if(typeof code!=='string'||!/^R1[0-9]{9}[0-7]{5}[0-3][0-9]{2}[01]{2}[0-4]{1,3}$/.test(code))return null;
  const n=code.slice(2).split('').map(Number);
  const room={night:!!n[17]},slots={};
  furniture.forEach((k,i)=>room[k]=n.slice(i*3,i*3+3));
  SLOTS.forEach((slot,i)=>slots[slot]=STYLES[n[9+i]]);
  if(n[14]){
    room.play=toys[n[14]-1].id;
    room.toy=[n[15],n[16],0];
  }else if(n[15]||n[16])return null;
  const residents=n.slice(19).map(i=>cats[i]);
  if(!valid(room)||new Set(residents).size!==residents.length)return null;
  return {room,slots,residents,crowned:!!n[18]};
}
function payload(card){
  return {title:'来我的猫咪办公室坐坐吧！',query:'room='+pack(card)};
}
module.exports={pack,parse,payload};
