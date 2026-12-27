const playground=require('./playground');
const {sizes,toySlots,kindKey}=require('./company');

// Orthographic room camera. The floor extends past the viewport on every side.
function camera(w,h,angle,base,fit=false){
  const c=Math.cos(angle),s=Math.sin(angle);
  const scale=w/(fit?10*c+8*s+.65:9.75*Math.max(c,s)+3*Math.min(c,s));
  const rise=(base-h*.39)/(scale*(10*s+8*c));
  const up=(h*.39+(base-h*.39)*.13)/(scale*7);
  const ox=w/2-(5*c-4*s)*scale;
  const oy=h*.39;
  return {scale,rise,up,ox,oy,
    floor(x,y){
      const a=(x-ox)/scale,b=(y-oy)/(scale*rise);
      return [a*c+b*s,b*c-a*s];
    },
  };
}

function blocked(room){
  const cells=new Set([18,19]);
  for(const [id,size] of Object.entries(sizes)){
    if(id.startsWith('toy')&&!room[id])continue;
    const [x,z,r]=room[id];
    const [w,d]=r%2?[size[1],size[0]]:size;
    for(let a=x;a<x+w;a++)for(let b=z;b<z+d;b++)cells.add(b*10+a);
  }
  return cells;
}

// Start in the largest connected area, even after the desk divides a room.
function paths(room,start){
  const used=blocked(room);
  const groups=[];
  for(let i=0;i<80;i++){
    const cell=start==null?i:start;
    if(used.has(cell))continue;
    const group=[[cell]];
    used.add(cell);
    for(let j=0;j<group.length;j++){
      const path=group[j],a=path[path.length-1];
      for(const b of [a-1,a+1,a-10,a+10]){
        if(b<0||b>=80||used.has(b)||Math.abs(a%10-b%10)>1)continue;
        used.add(b);
        group.push(path.concat(b));
      }
    }
    if(start!=null)return group;
    groups.push(group);
  }
  return groups.sort((a,b)=>b.length-a.length)[0]||[];
}

class Visitor {
  constructor(room){
    this.room=room;
    const area=paths(room);
    const cells=area.map(p=>p[p.length-1]);
    this.cell=cells.includes(62)?62:cells[cells.length-1];
    this.route=[];
    this.clock=0;
    this.pause=1100;
    this.socialIn=3600;
    this.socialTime=0;
    this.playTime=null;
    this.playIn=1800;
    this.lift=0;
    this.x=this.cell%10+.5;
    this.z=Math.floor(this.cell/10)+.5;
  }
  call(cell){
    const route=paths(this.room,this.cell).find(p=>p[p.length-1]===cell);
    if(!route)return false;
    this.cancelVisit();
    this.headingToToy=false;
    this.playIn=10000;
    // Finish the current step before following a new tap.
    const first=this.route[0];
    if(first!==undefined&&this.clock>0){
      const next=paths(this.room,first).find(p=>p[p.length-1]===cell);
      if(!next)return false;
      this.route=next;
      return true;
    }
    this.route=route.slice(1);
    this.pause=0;
    this.clock=0;
    return true;
  }
  play(slot='toy'){
    if(!this.room[slot]||this.playTime!==null)return false;
    const moving=this.route.length&&this.clock>0;
    const route=playground.approach(paths(this.room,moving?this.route[0]:this.cell),this.room[slot]);
    if(!route)return false;
    this.route=moving?route:route.slice(1);
    this.cancelVisit();
    this.target=slot;
    this.kind=this.room[kindKey(slot)];
    this.headingToToy=true;
    this.pause=0;
    return true;
  }
  cancelVisit(){
    this.meeting=null;
    this.socialTime=0;
    this.socialIn=5200;
  }
  meet(){
    const options=this.population>2 ? (this.previous==='napper'?['helper','napper']:['napper','helper']) : ['napper'];
    const routes=paths(this.room,this.cell);
    for(const target of options){
      const slot=target==='napper'?'bed':'desk';
      const [x,z,r]=this.room[slot];
      const [w,h]=r%2?sizes[slot].slice().reverse():sizes[slot];
      const center=x+w/2;
      const route=routes.find(path=>{
        const cell=path[path.length-1],a=cell%10,b=Math.floor(cell/10);
        const dx=Math.max(0,x-a,a-x-w+1),dz=Math.max(0,z-b,b-z-h+1);
        return dx+dz===1;
      });
      if(!route)continue;
      this.route=route.slice(1);
      this.meeting={target,center};
      return true;
    }
    return false;
  }
  tick(dt){
    if(this.playTime!==null){playground.animate(this,dt);return;}
    if(this.meeting&&!this.route.length){
      this.pause=0;
      this.left=this.meeting.center<this.x;
      this.socialTime+=dt;
      if(this.socialTime>=2550){
        this.previous=this.meeting.target;
        this.cancelVisit();
        this.socialIn=10200;
      }
      return;
    }
    if(this.population>1&&!this.headingToToy&&!this.meeting){
      this.socialIn-=dt;
      if(!this.route.length&&this.socialIn<=0){
        this.socialIn=10200;
        if(this.meet())return;
      }
    }
    if(this.room.toy&&!this.meeting){
      this.playIn-=dt;
      if(!this.headingToToy&&this.playIn<=0){
        this.playIn=10000;
        const start=toySlots.indexOf(this.target);
        for(let i=1;i<=toySlots.length;i++){
          if(this.play(toySlots[(start+i)%toySlots.length]))break;
        }
      }
      if(this.headingToToy&&!this.route.length){
        this.headingToToy=false;
        this.playTime=0;
        return;
      }
    }
    if(this.pause>0){this.pause-=dt;return;}
    if(!this.route.length){
      const routes=paths(this.room,this.cell);
      const options=routes.filter(p=>p.length>=4&&p.length<=10&&p[p.length-1]>=40);
      const pool=options.length?options:routes;
      if(!pool.length)return;
      this.route=pool[Math.floor(Math.random()*pool.length)].slice(1);
      if(!this.route.length){this.pause=900;return;}
    }
    this.clock+=dt;
    const next=this.route[0],t=Math.min(1,this.clock/460);
    const dx=next%10-this.cell%10,dz=Math.floor(next/10)-Math.floor(this.cell/10);
    this.x=this.cell%10+.5+dx*t;
    this.z=Math.floor(this.cell/10)+.5+dz*t;
    this.left=dx<0||dz>0;
    if(t>=1){
      this.cell=this.route.shift();
      this.clock=0;
      if(!this.route.length)this.pause=1500;
    }
  }
}
module.exports={camera,blocked,paths,Visitor};
