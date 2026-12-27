const Storage=require('./storage');
const {GameEngine}=require('./game-engine');

// Distinct office layouts, each with four possible orientations.
const designs=[
  ['窗边工位',22,[0,4],[1,3,6,8,11,13,17]],
  ['转角茶柜',12,[0,24],[1,6,8,16,18,23]],
  ['双门前台',17,[0,4],[3,5,7,15,18,21]],
  ['靠窗一排',19,[0,20],[6,8,11,16,18,22]],
  ['午休走廊',7,[20,24],[5,8,11,13,18,22]],
  ['打印角',14,[0,20],[2,6,8,16,17,22]],
  ['快递站',16,[0,4,24],[1,3,6,8,13,18,21]],
  ['资料室',12,[0,4,20],[1,3,7,16,18,21]],
  ['旋转门',2,[20,24,14],[6,8,12,15,18,23]],
  ['会客厅',12,[0,4,20,24],[1,3,6,13,16,18,23]],
  ['展厅',22,[0,4,10],[1,3,6,8,13,16,18]],
  ['下班高峰',14,[0,4,20],[6,8,11,16,18,22]],
];
function map(index,rotation=0){
  const [name,start,exits,walls]=designs[index];
  function pos(n){
    let r=Math.floor(n/5),c=n%5;
    for(let i=0;i<rotation;i++)[r,c]=[c,4-r];
    return [r,c];
  }
  return {name,preferSpace:true,id:401+index,rows:5,cols:5,obstacles:5,cats:[{type:'black',pos:pos(start)}],
    exits:exits.map(pos),walls:walls.map(pos),items:{fish:0,coffee:0,steel:0}};
}

function best(){
  const n=Storage.get('sprintBest',0);
  return Number.isSafeInteger(n)&&n>0?n:0;
}
function record(n){
  if(!Number.isSafeInteger(n)||n<0)return false;
  try{
    const old=Storage.read('sprintBest',0);
    return (Number.isSafeInteger(old)&&n<=old)||Storage.set('sprintBest',n);
  }catch(_){return false;}
}

module.exports={count:designs.length,map,best,record};

class Run {
  constructor(now,random=Math.random){
    this.random=random;
    this.remaining=60000;
    this.last=now;
    this.deck=[];
    this.caught=this.misses=this.streak=this.longest=0;
    this.recorded=true;
    this.next();
  }
  next(){
    if(!this.deck.length){
      const list=designs.map((_,i)=>i);
      while(list.length)this.deck.push(list.splice(Math.floor(this.random()*list.length),1)[0]);
      if(this.deck[0]===this.index)[this.deck[0],this.deck[1]]=[this.deck[1],this.deck[0]];
    }
    this.index=this.deck.shift();
    this.engine=new GameEngine(map(this.index,Math.floor(this.random()*4)),{simulate:true});
    this.notice='';
  }
  tick(now){
    const elapsed=Math.max(0,now-this.last);
    this.last=Math.max(this.last,now);
    if(this.paused||!this.remaining)return;
    this.remaining=Math.max(0,this.remaining-elapsed);
    if(!this.remaining){
      if(!this.recorded)this.recorded=record(this.caught);
    }else if(this.engine.status!=='playing'&&now>=this.changeAt)this.next();
  }
  pause(now){
    this.tick(now);
    if(this.remaining&&!this.paused){this.pausedAt=now;this.paused=true;}
  }
  resume(now){
    if(this.paused){
      if(this.changeAt)this.changeAt+=Math.max(0,now-this.pausedAt);
      this.last=now;
      this.paused=false;
    }
  }
  place(r,c,now){
    const engine=this.engine;
    this.tick(now);
    if(!this.remaining||this.paused||this.engine!==engine||engine.status!=='playing')return false;
    const res=engine.placeObstacle(r,c);
    this.notice=res.ok?'':res.reason;
    if(engine.status!=='playing'){
      this.changeAt=now+600;
      if(engine.status==='won'){
        this.caught++;
        this.longest=Math.max(this.longest,++this.streak);
        this.recorded=record(this.caught);
      }else{
        this.misses++;
        this.streak=0;
      }
    }
    return res.ok;
  }
}
module.exports.Run=Run;
