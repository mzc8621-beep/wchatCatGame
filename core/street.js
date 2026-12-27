const Storage=require('./storage');
const {PEOPLE}=require('../data/cafe');
const {available,readCafe}=require('./cafe');
const {readDecor}=require('./decor');

const shops=[
  ['面包坊',4,'#EA7750','第一炉猫爪面包出炉啦！'],
  ['花房',6,'#37A88A','窗台的猫薄荷冒出了新芽。'],
  ['唱片店',8,'#9871CB','第一张唱片录满了呼噜声。'],
  ['书屋',10,'#4D95CE','小读者把尾巴当成了书签。'],
  ['冰室',12,'#DE6795','今日限定，金枪鱼冰沙！'],
  ['星灯馆',15,'#ED9A31','整条街的灯都为你亮了起来。'],
].map(([name,cost,color,line],i)=>({name,cost,color,line,i}));
function read(){
  const raw=Storage.read('street',{})||{};
  const built=shops.map(({i})=>PEOPLE.some(p=>p.id===raw.built?.[i])?raw.built[i]:null);
  const a=raw.active;
  const active=a&&Number.isInteger(a.i)&&shops[a.i]&&!built[a.i]&&PEOPLE.some(p=>p.id===a.cat)
    &&Number.isInteger(a.n)&&a.n>=0&&a.n<=shops[a.i].cost?{i:a.i,cat:a.cat,n:a.n}:null;
  return {built,active,show:raw.show!==false};
}
function state(){
  try{return read();}catch(_){return {built:[],show:false,error:true};}
}
function team(){
  const {bonds}=readCafe(),{slots}=readDecor();
  return PEOPLE.filter(p=>available(p.id)).map(p=>{
    const bond=(bonds[p.id]||0)>=6?1:0,match=slots[p.slot]===p.style?1:0;
    return {...p,bond,match,bonus:bond+match};
  });
}
function change(fn){
  const s=state();
  if(s.error||!fn(s))return false;
  return Storage.set('street',s);
}
function start(i,cat){
  const p=team().find(t=>t.id===cat);
  return change(s=>{
    if(s.active||!Number.isInteger(i)||!shops[i]||s.built[i]||!p)return false;
    s.active={i,cat,n:p.bonus};
    return true;
  });
}
function win(stars){
  if(!Number.isInteger(stars)||stars<1||stars>3)return;
  let message;
  const saved=change(s=>{
    const a=s.active;
    if(!a)return false;
    const shop=shops[a.i];
    if(a.n===shop.cost)return false;
    a.n=Math.min(shop.cost,a.n+stars);
    message=shop.name+(a.n===shop.cost?'已完工，去开业':'建设 '+a.n+'/'+shop.cost);
    return true;
  });
  return saved?message:message?'猫街进度保存失败':undefined;
}
function open(i){
  return change(s=>{
    if(!s.active||s.active.i!==i||s.active.n!==shops[i].cost)return false;
    s.built[i]=s.active.cat;
    s.active=null;
    return true;
  });
}
function toggle(){return change(s=>{s.show=!s.show;return true;});}
function display(){
  const s=state();
  return s.show&&s.built.some(Boolean)?s.built:null;
}
module.exports={shops,state,team,start,win,open,toggle,display};
