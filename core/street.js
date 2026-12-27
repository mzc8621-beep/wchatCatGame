const Storage=require('./storage');
const {PEOPLE}=require('../data/cafe');
const {available,readCafe}=require('./cafe');
const {readDecor}=require('./decor');

const stories=require('../data/street-stories');
const styles=['橘光小楼','森系庭院','星河剧场','云端总部'];
const requirements=[0,1,3,6];
function finished(s){return (s.endings||[]).filter(Boolean).length;}
function unlocked(s,id){
  return Number.isInteger(id)&&finished(s)>=requirements[id];
}
const jobs=[
  {name:'工程师',level:1,desc:'新店开工进度 +1'},
  {name:'招客员',level:5,desc:'主线获胜多邀一位顾客'},
  {name:'品控员',level:10,desc:'选对商品再加 1 口碑'},
];
const shops=[
  ['面包坊',4,'#EA7750','第一炉猫爪面包出炉啦！'],
  ['花房',6,'#37A88A','窗台的猫薄荷冒出了新芽。'],
  ['唱片店',8,'#9871CB','第一张唱片录满了呼噜声。'],
  ['书屋',10,'#4D95CE','小读者把尾巴当成了书签。'],
  ['冰室',12,'#DE6795','今日限定，金枪鱼冰沙！'],
  ['星灯馆',15,'#ED9A31','整条街的灯都为你亮了起来。'],
].map(([name,cost,color,line],i)=>({name,cost,color,line,i}));
// A saved ticket keeps the visitor and their request stable across reloads.
const menus=[
  ['全麦吐司','蜂蜜蛋糕','想吃不甜的早餐','想给同事过生日'],
  ['猫薄荷','向日葵','我家猫最爱闻香味','想送一束金色的花'],
  ['雨声白噪音','摇滚现场','想安静地睡个好觉','想跟着鼓点跳起来'],
  ['侦探小说','旅行图册','我喜欢猜凶手','想看看远方的风景'],
  ['柠檬冰茶','红豆刨冰','想喝酸酸的饮料','想用勺子吃甜品'],
  ['床头灯','星空投影','想在床头读书','想把银河搬回家']
];
function ticket(){
  const cat=PEOPLE[Math.floor(Math.random()*PEOPLE.length)];
  return {cat:cat.id,answer:Math.floor(Math.random()*2)};
}
function grade(n){return n>=6?3:n>=2?2:1;}
function read(){
  const raw=Storage.read('street',{})||{};
  const built=shops.map(({i})=>PEOPLE.some(p=>p.id===raw.built?.[i])?raw.built[i]:null);
  const a=raw.active;
  const active=a&&Number.isInteger(a.i)&&shops[a.i]&&!built[a.i]&&PEOPLE.some(p=>p.id===a.cat)
    &&Number.isInteger(a.n)&&a.n>=0&&a.n<=shops[a.i].cost?{i:a.i,cat:a.cat,n:a.n}:null;
  const values=k=>built.map((id,i)=>id&&Number.isSafeInteger(raw[k]?.[i])&&raw[k][i]>0?raw[k][i]:0);
  const queue=built.map((id,i)=>{
    const t=raw.queue?.[i];
    return id&&t&&[0,1].includes(t.answer)&&PEOPLE.some(p=>p.id===t.cat)?t:null;
  });
  const assigned=jobs.map((_,i)=>{
    const id=raw.jobs?.[i];
    return Array.isArray(raw.jobs)&&raw.jobs.indexOf(id)===i&&PEOPLE.some(p=>p.id===id)?id:null;
  });
  const sales=values('sales');
  const endings=sales.map((n,i)=>n&&[1,2,3].includes(raw.endings?.[i])?raw.endings[i]:0);
  const pending=sales.map((n,i)=>{
    const choice=raw.pending?.[i];
    if(n&&[0,1].includes(choice)&&!(endings[i]&(1<<choice)))return choice;
    return null;
  });
  const style=unlocked({endings},raw.style)?raw.style:0;
  return {style,endings,pending,jobs:assigned,built,active,show:raw.show!==false,sales,points:values('points'),queue};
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
function applyStyle(id){
  return change(s=>{
    if(!unlocked(s,id))return false;
    s.style=id;
    return true;
  });
}
function invite(i,choice){
  return change(s=>{
    if(!Number.isInteger(i)||!s.sales[i]||s.queue[i]||s.pending[i]!=null||
      ![0,1].includes(choice)||(s.endings[i]&(1<<choice)))return false;
    s.pending[i]=choice;
    return true;
  });
}
function assign(i,id){
  if(!Number.isInteger(i)||!jobs[i]||require('./owner').profile().level<jobs[i].level)return false;
  if(id!==null&&!available(id))return false;
  return change(s=>{
    if(id!==null&&s.jobs.includes(id))return false;
    s.jobs[i]=id;
    return true;
  });
}
function start(i,cat){
  const p=team().find(t=>t.id===cat);
  return change(s=>{
    if(s.active||!Number.isInteger(i)||!shops[i]||s.built[i]||!p)return false;
    s.active={i,cat,n:p.bonus+(s.jobs[0]?1:0)};
    return true;
  });
}
function win(stars){
  if(!Number.isInteger(stars)||stars<1||stars>3)return;
  let message;
  const saved=change(s=>{
    const a=s.active;
    const empty=shops.filter(t=>s.built[t.i]&&!s.queue[t.i]);
    const count=Math.min(empty.length,s.jobs[1]?2:1);
    for(let k=0;k<count;k++){
      const priority=empty.findIndex(t=>s.pending[t.i]!=null);
      const j=empty.splice(priority<0?Math.floor(Math.random()*empty.length):priority,1)[0].i;
      const choice=s.pending[j];
      s.queue[j]=choice==null?ticket():{cat:stories[j][2+choice][1],answer:choice};
      message=count===2?'两家店有顾客到访':shops[j].name+'有顾客到店';
    }
    if(!a)return !!message;
    const shop=shops[a.i];
    if(a.n===shop.cost)return !!message;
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
    s.queue[i]=ticket();
    s.active=null;
    return true;
  });
}
function toggle(){return change(s=>{s.show=!s.show;return true;});}
function display(){
  const s=state();
  return s.show&&s.built.some(Boolean)?s.built:null;
}
function serve(i,choice,expectedSales){
  return change(s=>{
    const t=s.queue[i];
    if(!Number.isInteger(i)||!t||![0,1].includes(choice)||expectedSales!==s.sales[i])return false;
    const choiceId=s.pending[i];
    if(choiceId!=null&&choiceId===choice&&t.answer===choice){
      s.endings[i]|=1<<choice;
      s.pending[i]=null;
    }
    s.sales[i]++;
    s.points[i]+=t.answer===choice?(s.jobs[2]?3:2):1;
    s.queue[i]=null;
    return true;
  });
}
module.exports={stories,styles,requirements,finished,unlocked,invite,applyStyle,jobs,assign,grade,menus,serve,shops,state,team,start,win,open,toggle,display};
