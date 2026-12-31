// The outward pass carries the team's project, the return pass carries a heart.
module.exports=function drawProject(ctx,job,x,y,size,t){
  if(size<1)return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/40,size/40);
  ctx.rotate(.23*Math.sin(t*4*Math.PI));
  const rect=(x,y,w,h,r,c)=>{
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();
  };
  const dot=(x,y,r,c)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  };
  const ink='#543243',cream='#FFF4CD',red='#E85346',green='#168675',gold='#FFB43C';
  dot(0,1,21,'#60312B66');
  dot(0,-1,20,'#FFFFEE');
  switch(job){
    case '泡下午茶':
      dot(9,1,7,red);dot(9,1,4,cream);
      rect(-13,-7,22,18,7,red);rect(-11,-7,18,5,2,ink);
      rect(-6,-14,3,5,1,gold);rect(0,-15,3,6,1,gold);
      break;
    case '整理快递':
      rect(-13,-12,26,23,3,'#AE5A24');rect(-13,-12,26,8,2,gold);
      rect(-3,-12,6,13,1,cream);rect(-10,2,8,5,1,'white');
      break;
    case '布置花角':
      rect(-2,-6,4,18,2,green);dot(-7,6,5,green);dot(7,5,5,green);
      for(let i=0;i<5;i++)dot(6*Math.cos(i*1.257),-6+6*Math.sin(i*1.257),5,red);
      dot(0,-6,4,gold);
      break;
    case '试做甜点':
      rect(-12,-4,24,15,4,'#A8552D');rect(-12,2,24,4,1,gold);
      rect(-13,-6,26,7,3,'#FF94AC');dot(0,-10,5,red);
      break;
    case '修理玩具':
      dot(-7,-7,6,ink);dot(7,-7,6,ink);dot(0,0,13,gold);
      dot(-5,-2,2,ink);dot(5,-2,2,ink);dot(0,5,5,cream);dot(0,3,2,ink);
      break;
    case '拍纪念照':
      rect(-7,-13,14,8,2,ink);rect(-15,-9,30,20,4,ink);
      dot(0,1,8,cream);dot(0,1,6,green);dot(-2,-1,2,'white');dot(10,-5,2,gold);
      break;
  }
  ctx.restore();
};
