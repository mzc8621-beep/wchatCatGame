// Orthographic projection. X and Z run along the walls, Y is height.
// Draw opaque surfaces from the back corner towards the viewer.
const palettes = {
  sakura: { wall:'#ffdfdf', side:'#f6b2be', floor:'#efc8a9', edge:'#ba6d83', timber:'#a95c64', top:'#ffb8c6', fabric:'#f0809e', light:'#fff0cd', ink:'#7b3146', sky:'#a6dff2', rug:'#ffdee4' },
  beach: { wall:'#fff0c7', side:'#8de1e2', floor:'#f3ce8f', edge:'#398798', timber:'#267585', top:'#73d6d1', fabric:'#24b9cb', light:'#fff8cf', ink:'#164557', sky:'#75dbfc', rug:'#f8df96' },
  space: { wall:'#43407a', side:'#252453', floor:'#494e81', edge:'#121941', timber:'#313059', top:'#bfcbef', fabric:'#9485ff', light:'#adfbff', ink:'#20254b', sky:'#222258', rug:'#54528c' },
  reef: { wall:'#aae8f3', side:'#54ccdb', floor:'#72b5bc', edge:'#0b688d', timber:'#106689', top:'#52d5dd', fabric:'#159bcd', light:'#ffe9ae', ink:'#0e3954', sky:'#228ac3', rug:'#8befde' },
  arcade: { wall:'#423377', side:'#1c2047', floor:'#373059', edge:'#39145d', timber:'#232049', top:'#736bb1', fabric:'#ea538a', light:'#8aeaff', ink:'#15132a', sky:'#303269', rug:'#45336b' },
  wood: { wall: '#ffebca', side: '#ffd8a7', floor: '#edb578', edge: '#bf7044', timber: '#ba643a', top: '#ffbd6f', fabric: '#ff9451', light: '#ffde97', ink: '#703a2c', sky: '#84dff9', rug: '#ffda86' },
  plant: { wall: '#ddf7cb', side: '#a4ddbe', floor: '#e3c893', edge: '#479580', timber: '#387a65', top: '#95d8ac', fabric: '#4bb997', light: '#d7f57b', ink: '#164b47', sky: '#7ed9e8', rug: '#a8e5aa' },
  night: { wall: '#837fc2', side: '#55598f', floor: '#7476aa', edge: '#3d356b', timber: '#46417e', top: '#a3abff', fabric: '#9570ed', light: '#ffb7dd', ink: '#272450', sky: '#29316c', rug: '#c09bfb' },
};

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgb(' + [16,8,0].map(s => Math.min(255, Math.max(0, ((n >> s) & 255) + amount))).join(',') + ')';
}

function drawOffice(ctx, frame, slots, angle, layout, guests) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const cam=frame.camera;
  const rise=cam?cam.rise:.46, up=cam?cam.up:.89;
  const scale = cam?cam.scale:Math.min(frame.w / (10.6*c + 8.6*s + .5), frame.h / (7.6*up + (10.5*s + 8.5*c)*rise));
  const ox = cam?cam.ox:frame.x + frame.w/2 - (5*c - 4*s)*scale;
  const oy = cam?cam.oy:frame.y + frame.h/2 + (6.2*up - (10*s + 8*c)*rise)*scale/2;
  let transform=null;
  function project(x,z,h) {
    if(transform) {
      const [name,cx,cz]=transform;
      const [px,pz,turns]=layout[name];
      const w=name==='desk'?7:name.startsWith('toy')?2:3;
      const d=name.startsWith('toy')?2:3;
      x-=cx;z-=cz;
      for(let i=0;i<turns;i++) [x,z]=[-z,x];
      x+=px+(turns%2?d:w)/2;
      z+=pz+(turns%2?w:d)/2;
    }
    return [ox + (x*c-z*s)*scale, oy + ((x*s+z*c)*rise-h*up)*scale];
  }
  function polygon(points, fill) {
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function face(points, fill) { polygon(points.map(p => project(...p)), fill); }
  function block(x,z,y,w,d,h,color) {
    const a=x+w, b=z+d, t=y+h;
    const turn=transform?layout[transform[0]][2]:0;
    const front=turn===1||turn===2?z:b;
    const side=turn>=2?x:a;
    face([[x,front,y],[a,front,y],[a,front,t],[x,front,t]],shade(color,-20));
    face([[side,z,y],[side,b,y],[side,b,t],[side,z,t]],shade(color,-43));
    face([[x,z,t],[a,z,t],[a,b,t],[x,b,t]], color);
  }
  function oval(x,z,y,rx,rz,color,plane='floor') {
    const points=[];
    for (let i=0;i<32;i++) {
      const u=rx*Math.cos(i*Math.PI/16), v=rz*Math.sin(i*Math.PI/16);
      points.push(plane==='wall' ? project(x+u,z,y+v) : plane==='side' ? project(x,z+u,y+v) : project(x+u,z+v,y));
    }
    polygon(points,color);
  }
  function ball(x,z,y,r,color,ratio=1) {
    const [a,b]=project(x,z,y);
    const radius=scale*r;
    ctx.save();
    ctx.translate(a,b);
    ctx.scale(1,ratio);
    const g=ctx.createRadialGradient(-radius*.32,-radius*.46,0,0,0,radius);
    g.addColorStop(0,shade(color,38));
    g.addColorStop(.66,color);
    g.addColorStop(1,shade(color,-34));
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }
  function plant(x,z,y,k) {
    oval(x,z,y,.52*k,.48*k,'rgba(63,27,31,.18)');
    if(cam)block(x-.06*k,z-.06*k,y+.52*k,.12*k,.12*k,.64*k,'#488b4d');
    ball(x,z,y+.35*k,.42*k,'#ffba80',cam?1.23:1);
    oval(x,z,y+.61*k,.45*k,.45*k,'#fff1ca');
    oval(x,z,y+.63*k,.34*k,.34*k,'#8a5a39');
    ball(x,z,y+1.22*k,.27*k,'#44825d',2.4);
    ball(x-.28*k,z+.08*k,y+.94*k,.29*k,'#64bc75',1.4);
    ball(x+.28*k,z+.13*k,y+.98*k,.31*k,'#96d24e',1.55);
    ball(x+.06*k,z+.34*k,y+.84*k,.23*k,'#b9df70',1.35);
  }
  const wall=palettes[slots.wall], floor=palettes[slots.floor], desk=palettes[slots.desk];
  const chair=palettes[slots.chair], bed=palettes[slots.bed];
  const night=cam?cam.dark:layout?layout.night:slots.wall==='night';
  const white='#fff3d9';
  const shadow='rgba(53,22,48,.19)';
  if(cam){
    ctx.fillStyle=floor.floor;
    ctx.fillRect(0,0,frame.w,frame.h);
    // Staggered parquet with inset seams, full-height walls and dado rails.
    for(let j=0;j<32;j++){
      for(let i=(j%2?-3:0);i<30;i+=5){
        const x=Math.max(0,i),end=i+5;
        face([[x,j,0],[end,j,0],[end,j+1,0],[x,j+1,0]],shade(floor.floor,((j*3+i+30)%5)*3-6));
        face([[x,j,0],[end,j,0],[end,j+.033,0],[x,j+.033,0]],'rgba(89,46,26,.16)');
        face([[x,j,0],[x+.026,j,0],[x+.026,j+1,0],[x,j+1,0]],'rgba(89,46,26,.15)');
      }
    }
    for(const side of [true,false]){
      const panel=(a,b,y,t,fill)=>{
        const p=(i,h)=>side?[0,i,h]:[i,0,h];
        face([p(a,y),p(b,y),p(b,t),p(a,t)],fill);
      };
      panel(0,40,0,40,side?wall.side:wall.wall);
      for(let i=0;i<22;i++)panel(i,i+.45,0,20,'rgba(255,255,255,.09)');
      panel(0,40,0,1.84,wall.top);
      for(let i=0;i<22;i++)panel(i+.06,i+.94,.12,1.7,side?wall.side:wall.wall);
      panel(0,40,1.84,1.94,white);
      panel(0,40,0,.16,wall.timber);
    }
    const sun=ctx.createRadialGradient(frame.w*.16,frame.h*.34,0,frame.w*.16,frame.h*.34,frame.w);
    sun.addColorStop(0,night?'rgba(152,183,255,.32)':'rgba(255,248,181,.55)');
    sun.addColorStop(1,'rgba(255,240,202,0)');
    ctx.fillStyle=sun;
    ctx.fillRect(0,0,frame.w,frame.h);
  }else{
  // Plinth, individual floorboards and two inset walls.
  block(-.25,-.25,-.48,10.25,8.25,.46,floor.edge);
  for(let j=0;j<10;j++) {
    const split=3+(j*3)%5;
    block(0,j*.8,-.05,split-.025,.78,.05,shadeHex(floor.floor,j%3*4));
    block(split,j*.8,-.05,10-split,.78,.05,shadeHex(floor.floor,(j+1)%3*4));
  }
  block(-.25,-.25,0,10.25,.25,6.75,wall.wall);
  block(-.25,0,0,.25,8,6.75,wall.side);
  block(-.26,-.26,6.75,10.3,.3,.14,wall.top);
  block(-.26,0,6.75,.3,8,.14,wall.top);
  block(0,0,0,10,.13,.32,wall.top);
  block(0,0,0,.13,8,.32,wall.top);
  }
  // Window, sky and sill.
  block(.04,1.35,2.1,.13,5.3,3.95,white);
  block(.17,1.55,2.3,.03,4.9,3.55,cam&&cam.daylight?cam.daylight.sky:night?'#20275F':wall.sky);
  oval(.22,5.1,4.95,.5,.51,'#ffeb98','side');
  if(night) oval(.23,4.9,5.1,.47,.49,'#19215c','side');
  for(let i=0;i<12;i++) {
    const z=1.6+i*.4;
    if(night) {
      block(.22,z,2.31,.02,.39,.32+(i*7%6)*.16,'#43427e');
      oval(.25,z,4+(i*7%9)*.18,.046,.05,white,'side');
    } else oval(.22,z,2.47,.26,.4+(i*7%5)*.13,i%2?'#74bc83':'#b9df86','side');
  }
  if(cam&&cam.owner&&cam.owner.level>=50&&!['reef','beach'].includes(slots.wall)){
    for(let i=0;i<8;i++){
      const z=1.57+i*.6,n=2+(i*7)%4;
      block(.24,z,2.32,.03,.55,n*.34,night?'#303568':'#478CA6');
      for(let j=0;j<n;j++)block(.275,z+.11,2.41+j*.34,.02,.26,.13,night?'#FFDC89':'#BAEFF7');
    }
  }
  const time=cam ? (cam.clock||0)/1000 : 0;
  const flower=(x,z,y,r,plane)=>{
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4, v=Math.sin(a)*r;
      oval(x+Math.cos(a)*r,z+(plane?0:v),y+(plane?v:0),r*.84,r*.84,'#fff3ef',plane);
    }
    oval(x,z,y,r*.62,r*.62,'#ffb650',plane);
  };
  if(slots.wall==='beach'){
    block(.22,1.55,2.31,.01,4.9,1.52,night?'#183477':'#0dbcd2');
    for(let i=0;i<10;i++)oval(.24,1.93+(i*1.73)%4.1,2.52+(i%4)*.32+.05*Math.sin(i+time),.26,.04,white,'side');
  }
  if(slots.wall==='reef'){
    block(.22,1.55,2.31,.01,4.9,3.54,'#1588bb');
    for(let i=0;i<7;i++){
      const z=2+i*.64;
      oval(.24,z,2.57,.18,.42+(i%3)*.21,i%2?'#47dcb0':'#158496','side');
      oval(.24,z,2.7+(time*.47+i*1.34)%3,.065,.065,'#94edff','side');
    }
    for(let i=0;i<3;i++){
      const phase=time*.62+i*2,z=4+Math.sin(phase)*1.64,y=3.24+i*.85;
      const dx=Math.cos(phase)>0?1:-1;
      face([[.25,z-.19*dx,y],[.25,z-.52*dx,y+.2],[.25,z-.52*dx,y-.2]],'#ffb34a');
      oval(.25,z,y,.37,.2,i===1?'#ffe479':'#ff8845','side');
      oval(.26,z,y,.065,.2,white,'side');
      oval(.27,z+.19*dx,y+.03,.04,.05,'#381939','side');
    }
  }
  block(.23,3.9,2.2,.1,.15,3.75,white);
  block(.23,1.48,4.32,.1,5,.14,white);
  block(.04,1.14,2.02,.68,5.72,.21,wall.top);
  plant(.44,6.1,2.24,.63);
  // Framed landscape.
  block(3.25,.04,3.82,3.5,.18,2.39,wall.timber);
  block(3.41,.23,3.98,3.18,.04,2.07,white);
  block(3.56,.28,4.13,2.88,.02,1.77,wall.sky);
  oval(5.56,.31,5.39,.34,.34,'#ffe691','wall');
  face([[3.56,.32,4.13],[4.57,.32,5.25],[5.8,.32,4.13]],wall.fabric);
  face([[4.6,.33,4.13],[5.7,.33,4.98],[6.44,.33,4.13]],wall.timber);
  block(7.45,.05,4.25,2.24,.62,.15,wall.top);
  plant(8.97,.41,4.4,.92);
  for(let i=0;i<3;i++) block(7.6+i*.23,.19,4.4,.2,.38,.58+i*.13,['#fb8267','#8cc1bf','#ffcd69'][i]);
  if(slots.wall==='sakura'){
    for(let i=0;i<25;i++){
      const x=.45+i*.4,y=6.78-.51*Math.sin(i*.35);
      ball(x,.33,y,.39,i%2?'#fb95b2':'#ffb5c7');
      if(i%2)flower(x,.67,y-.16,.14,'wall');
    }
    for(let i=0;i<12;i++){
      const x=1+(i*.83)%8.6+.3*Math.sin(time+i);
      oval(x,.49,6.4-(time*.6+i*1.7)%5.9,.08,.13,'#f784a0','wall');
    }
    flower(4.53,.38,4.86,.37,'wall');
  }
  if(slots.wall==='space'||slots.wall==='arcade'){
    block(3.56,.34,4.13,2.88,.02,1.77,wall.sky);
    if(slots.wall==='space'){
      for(let i=0;i<23;i++)oval(3.67+i*1.29%2.65,.38,4.24+i*.54%1.56,.027,.027,white,'wall');
      ball(5,.41,5,.48,'#ffa570');
      oval(5,.48,5,.89,.062,'#ffe988','wall');
      ball(5.98,.43,5.57,.14,'#86edff');
    }else{
      for(let i=0;i<14;i++)block(3.68+i*.19,.39,4.29,.13,.04,.23+Math.abs(Math.sin(i*.52+time*2)),i%2?'#ff59af':'#6cf6ff');
      block(.2,.18,6.04,9.5,.08,.085,'#ff56c4');
    }
  }
  if(slots.wall==='plant') {
    for(let i=0;i<9;i++) {
      const x = .45+i*.28;
      for(let j=0;j<2+Math.round(1.7+1.6*Math.sin(i*1.8));j++)
        ball(x,.22,6.72-j*.3,.2,(j+i)%2?'#52ae6d':'#86cb69',1.24);
    }
    for(let i=0;i<5;i++) oval(4.22+i*.35,.36,4.86+.38*Math.sin(i*.78),.18,.33,'#408e63','wall');
  }
  if(cam&&cam.street){
    require('./street-art')((vertices,color)=>{
      face(vertices.map(([x,y])=>[3.56+x*2.88/300,.55,5.9-y*1.77/125]),color);
    },cam.street,null,cam.owner?.headquarters);
  }
  if(night) {
    for(let i=0;i<12;i++) {
      const x=.6+i*.79;
      ball(x,.33,6.57-.37*Math.sin(i*.85),.097,'#ffdb80');
    }
  }
  if(cam){
    for(let i=0;i<20;i++){
      const x=i*.62;
      const y=6.97-Math.sin(x*.78)*.28;
      block(x,.09,y,.63,.05,.045,wall.ink);
      ball(x,.2,y-.12,.105,i%3===0?'#ffbb4d':'#fffac9');
    }
  }
  if(cam&&cam.crystals){
    for(let i=0;i<2;i++){
      const z=2.5+i*1.36,y=4.83-i*.65;
      block(.46,z,y+.42,.035,.035,5.98-y-.42,'#9F6133');
      const tip=[.62,z,y+.52],base=[.62,z,y-.53],mid=[.93,z,y+.07];
      const l=[.62,z-.4,y+.07],r=[.62,z+.4,y+.07];
      face([tip,l,mid],i?'#FFCEFC':'#B5FEFF');
      face([tip,mid,r],i?'#FA8AD9':'#46EDF6');
      face([base,l,mid],i?'#9655C6':'#397BCD');
      face([base,mid,r],i?'#DA5FB4':'#28AEC8');
      ball(.62,z,y+.55,.105,'#F8AC45');
      ball(.86,z-.1,y+.19,.072,white);
    }
  }
  if(cam&&cam.owner&&cam.owner.gifts.some(Boolean)){
    block(7.44,.06,2.89,2.46,.55,.13,wall.top);
    cam.owner.gifts.forEach((earned,i)=>{
      if(!earned)return;
      const x=7.67+i*.395;
      const color=require('./street').shops[i].color;
      block(x-.16,.2,3.02,.32,.29,.47,white);
      face([[x-.2,.51,3.49],[x,.51,3.8],[x+.2,.51,3.49]],color);
      block(x-.06,.51,3.02,.12,.04,.26,color);
    });
  }
  // Layered rug and paw print.
  oval(5,4.86,.02,3.25,2.72,shadow);
  oval(5,4.8,.06,3.23,2.7,floor.fabric);
  oval(5,4.8,.07,3.02,2.48,white);
  oval(5,4.8,.08,2.86,2.33,floor.rug);
  oval(5.3,6.31,.09,.62,.45,floor.fabric);
  for(let i=-1;i<=1;i++) oval(5.3+i*.53,5.52+Math.abs(i)*.18,.09,.23,.21,floor.fabric);
  if (!night) {
    for(const z of [1.5,4.1]) face([[.16,z,.1],[.16,z+2.22,.1],[5.6,z+3.61,.1],[5.6,z+1.39,.1]],'rgba(255,255,204,.24)');
  }
  if(cam&&slots.floor==='night'){
    for(let i=0;i<20;i++){
      const t=i*Math.PI/10;
      oval(5+2.7*Math.cos(t),4.8+2.15*Math.sin(t),.11,.075,.065,'#ffffc8');
    }
  }
  if(cam&&slots.floor==='plant'){
    for(let i=0;i<9;i++){
      const t=i*Math.PI/4.5;
      const x=5+2.6*Math.cos(t),z=4.8+2*Math.sin(t);
      for(let j=0;j<5;j++)oval(x+.13*Math.cos(j*1.257),z+.13*Math.sin(j*1.257),.12,.11,.1,white);
      oval(x,z,.13,.09,.09,'#ffaf20');
    }
  }
  if(slots.floor==='sakura')for(let i=0;i<10;i++)flower(5+2.58*Math.cos(i*.628),4.8+2.04*Math.sin(i*.628),.13,.13);
  if(['beach','reef','space','arcade'].includes(slots.floor)){
    for(let i=0;i<32;i++){
      const a=i*.19635;
      oval(5+2.67*Math.cos(a),4.8+2.19*Math.sin(a),.13,.18,.105,i%2?floor.light:floor.fabric);
    }
  }
  plant(9,1.56,0,1.76);
  const points={wall:project(5,.3,5),floor:project(5.3,6.32,.1)};
  if(guests && guests.run){
    block(.2,4,.12,1.75,3,.25,'#394a5f');
    for(let i=0;i<6;i++)block(.32,4.16+i*.45,.37,1.5,.1,.04,'#93eee0');
    points.runner=project(1.1,5.5,.45);
  }
  if(cam&&cam.grid){
    const [x,z,r]=layout[cam.grid];
    const w=cam.grid.startsWith('toy')?2:cam.grid==='desk'&&r%2===0?7:3;
    const d=cam.grid.startsWith('toy')?2:cam.grid==='desk'&&r%2?7:3;
    for(let a=0;a<10;a++)for(let b=0;b<8;b++){
      const on=a>=x&&a<x+w&&b>=z&&b<z+d;
      face([[a,b,.13],[a+.94,b,.13],[a+.94,b+.94,.13],[a,b+.94,.13]],
        on?(cam.invalid?'rgba(255,60,53,.67)':'rgba(44,213,144,.62)'):'rgba(255,255,255,.22)');
    }
  }
  function drawDesk(){
  // Desk, drawers, monitor and stationery.
  oval(5,1.92,.1,3.64,1.57,shadow);
  for(const x of [2.06,7.58]) for(const z of [.62,2.38]) block(x,z,0,.26,.26,2.03,desk.timber);
  block(6.65,.64,.19,1.21,1.99,1.84,desk.timber);
  for(let i=0;i<3;i++){
    block(6.69,2.64,.25+i*.59,1.13,.06,.52,desk.top);
    ball(7.26,2.74,.51+i*.59,.08,white);
  }
  block(1.74,.43,2,6.45,2.53,.25,desk.top);
  plant(2.34,1.19,2.25,.9);
  block(4.3,1.02,2.25,1.15,.65,.08,desk.ink);
  block(4.75,1.24,2.3,.23,.18,.51,desk.ink);
  block(3.48,1.17,2.67,2.78,.18,1.64,desk.ink);
  block(3.61,1.36,2.81,2.52,.025,1.38,desk.sky);
  oval(4.9,1.39,3.42,.35,.26,white,'wall');
  for(let i=-1;i<=1;i++) oval(4.9+i*.28,1.39,3.83-Math.abs(i)*.1,.12,.14,white,'wall');
  block(3.86,2.12,2.25,2.04,.66,.09,white);
  for(let i=0;i<8;i++) for(let j=0;j<3;j++) block(3.96+i*.23,2.2+j*.17,2.34,.18,.12,.02,desk.fabric);
  ball(6.42,2.45,2.37,.24,white,.6);
  oval(7.28,1.14,2.26,.49,.42,desk.ink);
  block(7.21,1.06,2.26,.12,.12,1.37,desk.timber);
  ball(7.27,1.15,3.68,.54,desk.light,.85);
  oval(7.27,1.15,3.47,.49,.48,'#fff5a4');
  if(cam){
    // Ceramic cup and dissipating steam.
    if(!cam.helper){
    oval(3.12,2.26,2.26,.39,.35,white);
    ball(3.38,2.26,2.49,.12,desk.fabric,1.24);
    ball(3.12,2.26,2.52,.26,desk.fabric,1.16);
    oval(3.12,2.26,2.72,.22,.2,white);
    oval(3.12,2.26,2.74,.18,.17,'#8c4a2e');
    for(let i=0;i<7;i++){
      const p=(time*.5+i/7)%1;
      oval(3.12+.075*Math.sin(p*6+time),2.26,2.8+p*.82,.043,.09,'rgba(255,255,255,'+(.66-p*.65)+')','wall');
    }
    }
    if(slots.desk==='sakura')flower(4.93,1.43,3.46,.28,'wall');
    if(slots.desk==='space')ball(6.68,1.62,2.68,.35,'#ffae64');
    if(slots.desk==='arcade'){
      for(const x of [2.97,6.18]){
        block(x,1.12,2.25,.42,.29,1,desk.ink);
        for(const y of [2.52,2.98])ball(x+.21,1.43,y,.15,y>2.7?'#ff55c4':'#7fffff');
      }
    }
  }
  if(cam&&slots.desk==='plant') {
    plant(6.65,.79,2.25,.76);
    plant(2.96,1.78,2.25,.5);
  }
  if(cam&&slots.desk==='night'){
    for(let i=0;i<16;i++)ball(2.15+i*.38,2.99,2.12,.06,i%2?'#7bf4ff':'#ffbdff');
    for(let i=0;i<10;i++)oval(3.75+i*.24,1.41,2.93+.15*(i%3),.05,.06,white,'wall');
  }
  if(cam&&cam.owner&&cam.owner.level>=20){
    block(5.96,2.76,2.26,1.23,.14,.44,'#D88822');
    block(6.01,2.91,2.31,1.13,.02,.34,'#533451');
    for(let i=0;i<3;i++)ball(6.28+i*.27,2.95,2.48,.09,'#FFD383');
  }
  if(cam&&cam.crowned){
    // A trophy clipped to the top edge travels with the desk.
    face([[4.47,1.4,4.24],[4.29,1.4,4.92],[4.68,1.4,4.67],[4.9,1.4,5.09],
      [5.12,1.4,4.67],[5.51,1.4,4.92],[5.33,1.4,4.24]],'#df7721');
    face([[4.49,1.42,4.31],[4.36,1.42,4.86],[4.69,1.42,4.58],[4.9,1.42,5],
      [5.11,1.42,4.58],[5.44,1.42,4.86],[5.31,1.42,4.31]],'#ffc42a');
    for(const x of [4.29,4.9,5.51])ball(x,1.43,x===4.9?5.09:4.92,.095,'#ffda55');
    block(4.43,1.39,4.22,.94,.12,.15,'#ffdc57');
    ball(4.9,1.55,4.55,.11,'#ee3049');
  }
  if (slots.desk==='night'||(cam&&night)) {
    const [lx,ly]=project(7.27,1.15,3.47);
    const light=ctx.createRadialGradient(lx,ly,0,lx,ly,scale*2.2);
    light.addColorStop(0,'rgba(255,220,139,.68)');
    light.addColorStop(1,'rgba(255,208,153,0)');
    ctx.fillStyle=light;
    ctx.fillRect(lx-3*scale,ly-3*scale,6*scale,6*scale);
  }

  }
  function drawChair(){
  // Upholstered swivel chair.
  oval(4.22,4.08,.12,1.27,1.03,shadow);
  block(4.13,4,.19,.26,.26,1.05,chair.ink);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*.4;
    ball(4.25+Math.sin(a)*.84,4.13+Math.cos(a)*.84,.26,.17,chair.ink);
  }
  oval(4.25,4.13,.38,.82,.82,chair.timber);
  if(cam) {
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      face([[4.12,4.13,.32],[4.38,4.13,.32],[4.35+Math.sin(a)*.84,4.13+Math.cos(a)*.84,.26],[4.15+Math.sin(a)*.84,4.13+Math.cos(a)*.84,.26]],chair.ink);
    }
  }
  ball(4.25,4.13,1.22,1.08,chair.fabric,cam ? .76 : .52);
  ball(4.25,4.78,2.12,1.01,chair.fabric,cam?1.24:1.03);
  for(const x of [3.6,4.9]) ball(x,4.79,2.86,.29,chair.fabric,1.25);
  if(cam&&cam.owner){
    const [x,y]=project(4.25,4.13,.42);
    const h=scale*3.44;
    if(cam.owner.level>=10)oval(4.25,5.38,2.56,1.02,1.1,'#FFCA57','wall');
    require('./owner-art')(ctx,cam.owner,x,y-h,h,cam.greeting?'wave':'work',time);
    if(cam.greeting&&cam.owner.level>=40){
      for(let i=0;i<3;i++){
        const a=4.25+(i-1)*.71,b=4.15,d=4.1+.2*Math.sin(time*5+i);
        ball(a,b,d,.12,'#FFD049',2);
        oval(a,b,d,.26,.056,white,'wall');
      }
    }
    return;
  }
  oval(4.25,5.46,2.43,.33,.23,chair.light,'wall');
  for(let i=-1;i<=1;i++) oval(4.25+i*.26,5.43,2.8-Math.abs(i)*.1,.1,.12,chair.light,'wall');
  }
  function drawBed(){
  // Pet bed and sleeping kitten.
  oval(8.3,5.67,.06,1.51,1.28,shadow);
  ball(8.3,5.65,.48,1.39,bed.fabric,cam?.72:.54);
  oval(8.3,5.65,.88,1.27,1.12,bed.light);
  oval(8.3,5.65,.9,1.04,.9,bed.timber);
  if(cam){
    oval(8.3,5.65,.93,.98,.84,bed.rug);
    for(let i=0;i<10;i++){
      const t=i*Math.PI/5;
      oval(8.3+.92*Math.cos(t),5.65+.78*Math.sin(t),.94,.046,.035,bed.light);
    }
    for(const x of [7.64,8.96])ball(x,4.92,.96,.3,bed.fabric,1.4);
  }
  if(cam && cam.napper){
    const [x,y]=project(8.3,5.65,.81);
    const w=scale*2.15;
    ctx.drawImage(cam.napper,x-w/2,y-w*(.93+.014*Math.sin(time*3)),w,w);
    points.napper=[x,y-w*.4];
  }
  if(guests && !guests.sleep)return;
  ball(8.61,5.39,1.06,.69,'#ffad55',.72);
  const [hx,hy]=project(7.95,5.9,1.29);
  for(const sign of [-1,1]) {
    const ear=hx+sign*scale*.33;
    polygon([[ear-sign*.28*scale,hy-.22*scale],[ear+sign*.08*scale,hy-.7*scale],[ear+sign*.2*scale,hy-.1*scale]],'#f38631');
  }
  ball(7.95,5.9,1.29,.56,'#ffb460',.83);
  ctx.save();
  ctx.translate(hx,hy);
  ctx.scale(scale,scale);
  ctx.strokeStyle='#66311b';
  ctx.lineCap='round';
  ctx.lineWidth=.054;
  for(const sign of [-1,1]) {
    ctx.beginPath();
    ctx.arc(.21*sign,-.1,.125,.23*Math.PI,.77*Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle='#fff0ba';
  ctx.beginPath();
  ctx.arc(0,.15,.16,0,2*Math.PI);
  ctx.fill();
  polygon([[-.078,.07],[.078,.07],[0,.15]],'#743325');
  ctx.restore();
  }
  const parts=[['desk',5,1.7,3.4,drawDesk],['chair',4.25,4.5,2,drawChair],['bed',8.3,5.65,1,drawBed]];
  if(layout&&layout.toy){
    const toys=require('./playground');
    const {toySlots,kindKey}=require('./company');
    for(const slot of toySlots){
      if(!layout[slot])continue;
      const kind=layout[kindKey(slot)];
      parts.push([slot,0,0,toys.toyFor(kind).height*.6+.4,()=>{
        toys.drawToy(kind,bed,{face,block,ball,oval});
      }]);
    }
  }
  function depth([name,x,z]){
    if(layout && name!=='visitor') {
      const [a,b,r]=layout[name];
      if(name.startsWith('toy'))return (a+1)*s+(b+1)*c;
      x=a+1.5+(name==='desk'&&r%2===0?2:0);
      z=b+1.5+(name==='desk'&&r%2===1?2:0);
    }
    return x*s+z*c;
  }
  if(cam && cam.helper){
    const [x,z,r]=layout.desk;
    const dx=[1.68, .55, -1.68, -.55][r], dz=[-.55,1.68,.55,-1.68][r];
    const px=x+(r%2?1.5:3.5)-dx,pz=z+(r%2?3.5:1.5)-dz;
    parts.push(['visitor',x+(r%2?1.5:3.5),z+(r%2?3.5:1.5)+.01,2.26,()=>{
      const [a,b]=project(px,pz,2.26);
      const w=scale*1.94;
      oval(px,pz,2.27,.7,.53,shadow);
      ctx.drawImage(cam.helper,a-w/2,b-w*(.91+.02*Math.sin(time*2)),w,w);
      points.helper=[a,b-w*.4];
    }]);
  }
  if(cam&&cam.cat){
    const cat=cam.cat;
    const playing=cat.playTime!=null;
    const toy=layout[cat.target];
    parts.push(['visitor',playing?toy[0]+1:cat.x,playing?toy[1]+1.01:cat.z,0,()=>{
      const [x,y]=project(cat.x,cat.z,.14+(cat.lift||0));
      const size=scale*2.55;
      if(!playing)oval(cat.x,cat.z,.11,.87,.53,shadow);
      else if(!cat.jumping)oval(cat.x,cat.z,cat.lift+.02,.78,.45,shadow);
      ctx.save();
      ctx.translate(x,playing?y+size*.12:y-size*(cam.bob||0));
      if(cat.left)ctx.scale(-1,1);
      ctx.drawImage(cam.sprite,-size/2,-size,size,size);
      ctx.restore();
      points.cat=[x,y-size*.41];
    }]);
  }
  if(layout)parts.sort((a,b)=>depth(a)-depth(b));
  let crateFront;
  for(const part of parts){
    const [name,x,z,h,draw]=part;
    if(layout&&name!=='visitor')transform=part;
    points[name]=project(x,z,h);
    draw();
    transform=null;
    if(name.startsWith('toy')&&layout[require('./company').kindKey(name)]==='crate'){
      const [a,b]=layout[name];
      const front=()=>{
        block(a+.04,b+1.73,.15,1.92,.12,1.06,bed.top);
        block(a+.04,b+1.86,1.11,1.92,.08,.14,bed.light);
        oval(a+1,b+1.88,.53,.22,.17,bed.timber,'wall');
        for(let i=-1;i<=1;i++)oval(a+1+i*.19,b+1.89,.82-.05*Math.abs(i),.075,.09,bed.timber,'wall');
      };
      if(cam&&cam.cat&&cam.cat.target===name&&cam.cat.playTime!=null)crateFront=front;
      else front();
    }else if(name==='visitor'&&crateFront&&h===0){
      crateFront();crateFront=null;
    }
  }
  if(cam&&cam.exchange&&points.cat){
    const {target,t,image,job}=cam.exchange;
    if(image&&points[target]){
      const [a,b]=points.cat,[x,y]=points[target];
      const f=1-Math.abs(2*t-1);
      const d=scale*.81*Math.min(1,t*9,(1-t)*9);
      const lift=scale*(1.03+1.05*4*f*(1-f));
      const px=a+(x-a)*f,py=b+(y-b)*f-lift;
      if(job&&t<.5)require('./crew-art')(ctx,job,px,py,d*1.4,t);
      else ctx.drawImage(image,px-d/2,py-d/2,d,d);
    }
  }
  if(cam&&cam.heart&&points[cam.target]){
    const [x,y]=points[cam.target];
    const d=scale*.65;
    ctx.drawImage(cam.heart,x+d*.35,y-1.84*d+.12*d*Math.sin(time*9),d,d);
  }
  return points;
}

function shadeHex(hex, delta) {
  return '#' + [1,3,5].map(i => Math.min(255,parseInt(hex.slice(i,i+2),16)+delta).toString(16).padStart(2,'0')).join('');
}

module.exports = { drawOffice, palettes };
