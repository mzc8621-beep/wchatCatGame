const {GameEngine}=require('./game-engine');
const Storage=require('./storage');
const alphabet='abcdefghijklmnopqrstuvwxy';
const tiles=['空','墙','门','猫','闸','开关','玻璃','电梯'];
function sample(){
  return {board:'2111201010000000101000300',budget:5};
}
function point(i){return [Math.floor(i/5),i%5];}
function parse(draft){
  if(!draft||typeof draft.board!=='string'||!/^[0-7]{25}$/.test(draft.board)
    ||!Number.isInteger(draft.budget)||draft.budget<1||draft.budget>9)return '需要 5×5 地图和 1～9 箱';
  const cells=tiles.map(()=>[]);
  draft.board.split('').forEach((n,i)=>cells[n].push(point(i)));
  const [,walls,exits,cats,gates,plates,glass,lifts]=cells;
  if(!cats.length||cats.length>3)return '放置 1～3 只猫';
  if(!exits.length||exits.length>4||exits.some(([r,c])=>r!==0&&r!==4&&c!==0&&c!==4))return '边缘放 1～4 个出口';
  if(plates.length!==(gates.length?1:0))return '闸门要配一个开关';
  if(lifts.length&&lifts.length!==2)return '电梯要成对放置';
  const level={id:1000,rows:5,cols:5,walls,exits,cats:cats.map(pos=>({type:'orange',pos})),
    gates,plate:plates[0],glass,elevators:lifts.length?[lifts]:[],obstacles:draft.budget,
    items:{coffee:0,fish:0,steel:0}};
  const engine=new GameEngine(level,{simulate:true});
  if(engine.cats.some(cat=>(engine.findExitPath(cat,true)||[]).length<3))return '每只猫要有至少两步的出路';
  return level;
}
function verify(code){
  if(typeof code!=='string'||code.length>42||!/^WC1[1-9][0-7]{25}:[a-y]{1,9}$/.test(code))return null;
  const draft={board:code.slice(4,29),budget:Number(code[3])};
  const level=parse(draft);
  if(typeof level==='string')return null;
  const engine=new GameEngine(level,{simulate:true});
  for(const c of code.slice(30)){
    if(!engine.placeObstacle(...point(alphabet.indexOf(c))).ok)return null;
  }
  return engine.status==='won'?draft:null;
}
function certify(draft,path){
  const code='WC1'+draft.budget+draft.board+':'+path.map(i=>alphabet[i]).join('');
  return verify(code)?code:null;
}
function save(draft,code){
  const checked=code&&verify(code);
  if(typeof parse(draft)==='string'||(code&&(!checked||checked.board!==draft.board||checked.budget!==draft.budget)))return false;
  return Storage.set('studio',{draft,code:code||null});
}
function load(){
  const value=Storage.get('studio');
  if(!value||typeof parse(value.draft)==='string')return {draft:sample()};
  const checked=verify(value.code);
  if(!checked||checked.board!==value.draft.board||checked.budget!==value.draft.budget)value.code=null;
  return value;
}
module.exports={parse,sample,verify,certify,save,load,tiles};
