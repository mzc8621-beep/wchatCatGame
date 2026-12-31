const {SLOTS,STYLES}=require('./decor');
const {valid,toySlots,kindKey}=require('./company');
const {toys}=require('./playground');
const cats=['orange','flash','milk','rice','tiger'];
const roster=require('./crew').keys;
const furniture=['desk','chair','bed'];

// R1 is a read-only view. Do not include account identifiers, wallet or save data.
function pack({room,slots,residents,crowned}){
  const team=residents.slice(0,3);
  if(team.some(k=>!cats.includes(k))){
    const layout=pack({room,slots,residents:['orange'],crowned});
    return 'R3'+layout.slice(1)+'.'+team.map(k=>roster.indexOf(k).toString(16)).join('');
  }
  const positions=furniture.map(k=>room[k].join('')).join('');
  const styles=SLOTS.map(s=>STYLES.indexOf(slots[s])).join('');
  const toy=room.toy?(toys.findIndex(t=>t.id===room.play)+1)+room.toy.slice(0,2).join(''):'000';
  const base='R1'+positions+styles+toy+Number(!!room.night)+Number(!!crowned)+residents.slice(0,3).map(k=>cats.indexOf(k)).join('');
  if(!room.toy2&&!room.autoLight)return base;
  const extra=toySlots.slice(1).filter(k=>room[k]).map(k=>
    (toys.findIndex(t=>t.id===room[kindKey(k)])+1)+room[k].slice(0,2).join('')).join('');
  return 'R2'+base.slice(2)+'-'+Number(!!room.autoLight)+extra;
}
function parse(code){
  if(typeof code==='string'&&code.startsWith('R3')){
    const m=/^R3([12][0-9-]{20,31})[.]([0-9a-e]{1,3})$/.exec(code);
    if(!m)return null;
    const scene=parse('R'+m[1]);
    if(!scene||scene.residents.join()!=='orange')return null;
    scene.residents=m[2].split('').map(s=>roster[parseInt(s,16)]);
    return new Set(scene.residents).size===scene.residents.length?scene:null;
  }
  if(typeof code==='string'&&code.startsWith('R2')){
    const m=/^R2([0-9]{20,22})-([01])((?:[1-3][0-9]{2}){0,2})$/.exec(code);
    if(!m)return null;
    const scene=parse('R1'+m[1]);
    if(!scene)return null;
    if(m[2]==='1')scene.room.autoLight=true;
    for(let i=0;i<m[3].length;i+=3){
      const slot=toySlots[1+i/3];
      scene.room[slot]=[Number(m[3][i+1]),Number(m[3][i+2]),0];
      scene.room[kindKey(slot)]=toys[Number(m[3][i])-1].id;
    }
    return valid(scene.room)?scene:null;
  }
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
