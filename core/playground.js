const toys=[
  {id:'crate',name:'躲猫箱',score:0,height:.29},
  {id:'tree',name:'猫爬架',score:3,height:2.35},
  {id:'bounce',name:'蹦床',score:6,height:.7},
];
function toyFor(id){return toys.find(item=>item.id===id);}

// Keep the take-off cell reserved. A tap during a jump queues a walk after landing.
function approach(paths,[x,z]){
  return paths.find(route=>{
    const cell=route[route.length-1],a=cell%10,b=Math.floor(cell/10);
    const dx=Math.max(x-a,0,a-x-1),dz=Math.max(z-b,0,b-z-1);
    return dx+dz===1;
  });
}
function animate(cat,dt){
  const [x,z]=cat.room[cat.target],kind=cat.kind;
  const t=cat.playTime+=dt;
  const originX=cat.cell%10+.5,originZ=Math.floor(cat.cell/10)+.5;
  const p=Math.min(1,t/530,Math.max(0,(3500-t)/530));
  const h=toyFor(kind).height;
  cat.x=originX+(x+1-originX)*p;
  cat.z=originZ+(z+1-originZ)*p;
  cat.left=(originX>x+1)!==(t>=2970);
  cat.lift=h*p+(kind==='crate'?4.7:3.6)*p*(1-p);
  cat.jumping=p<1;
  if(p===1&&kind==='bounce'){
    const f=((t-530)/610)%1;
    cat.lift+=5.9*f*(1-f);
    cat.jumping=f>.08&&f<.92;
  }
  if(t>=3500){
    cat.playTime=null;
    cat.jumping=false;
    cat.lift=0;
    cat.pause=cat.route.length?0:850;
    cat.playIn=10500;
  }
}

// All coordinates relative to the center of a 2×2 footprint.
function drawToy(kind,style,draw){
  const {oval,block,ball,face}=draw;
  const cream='#fff6d9';
  oval(0,0,.06,1.2,.92,'rgba(64,30,35,.2)');
  if(kind==='tree'){
    block(-.94,-.84,.06,1.88,1.68,.24,style.timber);
    for(let i=0;i<14;i++){
      oval(0,0,.35+i*.131,.36,.35,i%2?cream:style.light);
    }
    for(let i=0;i<5;i++)ball(-.69,.2,2.08-i*.145,.049,style.ink);
    ball(-.69,.2,1.28,.23,style.fabric);
    oval(0,0,2.12,1.1,1.01,style.timber);
    oval(0,0,2.22,1.1,1.01,style.fabric);
    oval(0,0,2.27,.94,.86,cream);
    oval(0,0,2.29,.71,.64,style.rug);
  }else if(kind==='crate'){
    block(-.95,-.83,.08,1.9,1.66,.12,style.timber);
    block(-.95,-.83,.17,1.9,.09,1.18,style.top);
    for(const x of [-.95,.86])block(x,-.8,.18,.09,1.55,1.14,style.top);
    oval(0,0,.21,.83,.73,style.rug);
    face([[-.95,-.8,1.34],[.95,-.8,1.34],[.95,-1.28,1.6],[-.95,-1.28,1.6]],style.light);
  }else{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      block(.85*Math.cos(a)-.09,.81*Math.sin(a)-.09,.07,.18,.18,.45,style.ink);
    }
    for(let i=0;i<4;i++)oval(0,0,.42+.069*i,1.11,1.05,i===3?style.fabric:style.timber);
    oval(0,0,.65,.91,.86,cream);
    oval(0,0,.66,.85,.79,style.ink);
    for(let i=0;i<16;i++)oval(Math.cos(i*.393),.95*Math.sin(i*.393),.67,.06,.06,style.light);
  }
}
module.exports={toys,toyFor,approach,animate,drawToy};
