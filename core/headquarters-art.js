// Draw in a 360 x 236 artboard. Use vector layers for the building and the existing staff portraits.
module.exports=function headquarters(ctx,x,y,w,h,style,portraits,time){
  const [sky,haze,wall,roof,shade,glass,trim]=[
    ['#61BAED','#FFEDB8','#FFE5B2','#F06B40','#B74829','#35647A','#FFCA51'],
    ['#63D0C5','#FCF5BC','#FFEFBD','#26977A','#176464','#325766','#D8EA60'],
    ['#172057','#9C7BE2','#8C85CB','#483C98','#252259','#272552','#FFBC68'],
    ['#236395','#FFB995','#E2FCFF','#196EA2','#174679','#285B89','#FFC949']
  ][style];
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,22);ctx.clip();
  ctx.translate(x,y);ctx.scale(w/360,h/236);
  function rect(x,y,w,h,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function shape(c,...points){
    ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  const bg=ctx.createLinearGradient(0,0,0,215);
  bg.addColorStop(0,sky);bg.addColorStop(1,haze);rect(0,0,360,236,0,bg);
  dot(300,41,25,'#FFF0B22E');dot(300,41,19,'#FFF2BB');
  if(style===2){
    dot(307,35,17,'#3B3779');
    for(let i=0;i<47;i++)dot(i*67%360,i*39%128,.96+.56*Math.sin(i+time*2),'#FFF5D6');
  }else for(let i=0;i<4;i++){
    const u=32+93*i+9*Math.sin(i+time*.2),v=32+i%3*18;
    for(let j=0;j<3;j++)dot(u+j*12,v,j===1?15:10,'#FFF7DD');
    rect(u-12,v,48,10,5,'#FFF7DD');
  }
  for(let i=0;i<16;i++){
    const u=i*24-7,v=81+(i*37)%53;
    rect(u,v,23,115,3,'#355E833D');
    for(let j=0;j<3;j++)rect(u+5,v+7+12*j,12,5,1,'#FFFFFF54');
  }
  rect(0,186,360,50,0,style===2?'#514977':'#EAB384');
  for(let i=0;i<11;i++)rect(i*37-9,215,28,3,1,'#FFF7C480');
  rect(43,193,284,17,9,'#48203C4A');
  const tree=(x,y,r)=>{
    rect(x-3,y-32,6,35,2,'#975131');
    for(const [dx,dy,k] of [[-7,0,'#277658'],[7,0,'#399968'],[0,-11,'#85C854']])dot(x+dx,y-26+dy,r,k);
  };
  tree(29,189,17);tree(328,189,18);
  if(style===3){
    for(const u of [57,247]){
      rect(u,54,52,142,4,shade);rect(u+4,49,44,142,2,wall);
      for(let i=0;i<6;i++)rect(u+8,55+15*i,36,11,1,glass);
      rect(u+24,21,3,28,1,trim);dot(u+25,22,4,trim);
    }
  }
  const top=style===3?32:55;
  shape(shade,[264,top],[291,top+14],[291,190],[264,201]);
  rect(80,top,184,146+55-top,3,wall);
  for(let i=0;i<3;i++){
    const v=76+i*40;
    shape(roof,[270,v],[285,v+9],[285,v+30],[270,v+23]);
  }
  for(const u of [87,231]){
    shape(shade,[u,top],[u+2,top-29],[u+42,top]);
    shape(trim,[u+7,top],[u+8,top-18],[u+30,top]);
  }
  rect(72,top,200,13,5,shade);rect(72,top-5,200,12,5,roof);
  if(style===3)for(let j=0;j<20;j++)rect(90+j*8.3,46,5,12,1,glass);
  if(style===2){
    rect(76,top+1,192,3,1,'#FF9CF6');
    for(let i=0;i<7;i++)dot(100+i*24,top+9,2+i%2,trim);
  }
  for(let i=0;i<6;i++){
    const u=93+i%3*55,v=74+Math.floor(i/3)*41;
    rect(u-3,v-3,51,39,9,shade);rect(u,v,45,33,6,glass);
    rect(u+2,v+2,41,28,5,style===2?'#FCB67B':'#A6E5EA');
    if(portraits[i]){
      const bounce=Math.max(0,Math.sin(time*2+i)-.55)*6;
      ctx.save();ctx.beginPath();ctx.rect(u,v-7,45,37);ctx.clip();
      ctx.drawImage(portraits[i],u+1,v-5-bounce,43,43);ctx.restore();
    }else{
      rect(u+21,v,3,31,0,glass);rect(u,v+12,45,3,0,glass);
      shape('#FFFFFF60',[u+3,v+3],[u+20,v+3],[u+3,v+20]);
    }
    rect(u-4,v+30,53,6,2,roof);
    if(style===1){
      for(let j=0;j<7;j++)dot(u+j*7,v+33,5-j%2,'#428749');
      for(let j=0;j<3;j++)dot(u+j*16+5,v+32,3,'#FFB9AE');
    }
  }
  rect(146,158,52,43,5,shade);
  for(const u of [150,174]){rect(u,160,20,41,1,glass);rect(u+3,164,14,25,1,'#82D9EB');}
  for(const u of [90,204]){
    rect(u,160,49,34,4,glass);
    for(let j=0;j<4;j++)rect(u+4+j*11,164,8,26,1,trim);
  }
  rect(70,153,204,10,3,shade);
  for(let i=0;i<17;i++)rect(70+12*i,150,12,11,4,i%2?'#FFF3CF':roof);
  rect(132,200,80,5,2,'#FCEAD4');rect(125,205,94,6,3,'#BE7960');
  dot(172,top-3,25,shade);dot(172,top-5,23,trim);dot(172,top-5,19,roof);
  dot(172,top,8,'#FFF3CE');
  for(const i of [-1,0,1])dot(172+i*10,top-13+Math.abs(i)*4,4,'#FFF3CE');
  for(const u of [55,294]){
    rect(u-16,186,32,17,5,shade);
    for(let j=0;j<3;j++)dot(u-9+9*j,184-j%2*7,9,j%2?'#97CE65':'#4A9865');
  }
  if(style===1)for(let i=0;i<12;i++)dot(12+i*31,10+(i*37+time*15)%198,2.4,'#FFE5ED');
  ctx.restore();
};
