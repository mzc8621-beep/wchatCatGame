// Local coordinates: 120-wide portrait, 180-high standing character.
module.exports=function drawOwner(c,p,x,y,h,pose='idle',time=0){
  const {hair,suit,extra,prop}=p.look;
  const bust=pose==='portrait',sad=pose==='lost',seated=pose==='work'||pose==='wave';
  const ink='#432637',skin='#FFD4AE',gold='#FFBD43';
  const [dark,light]=[['#48283A','#985132'],['#79332D','#E98141'],['#171931','#45415D']][hair];
  const [jacket,shine]=[['#116365','#49CDB4'],['#B03940','#FF8368'],['#1B274E','#49649D'],['#534199','#A696EF'],['#392239','#83546A']][suit];
  c.save();c.translate(x,y);c.scale(h/(bust?108:180),h/(bust?108:180));
  function grad(t,b,a,z){const g=c.createLinearGradient(0,t,0,b);g.addColorStop(0,a);g.addColorStop(1,z);return g;}
  function oval(x,y,w,h,col,r=0){
    c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(w,h);
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fillStyle=col;c.fill();c.restore();
  }
  function ball(x,y,w,h,a,b,r=0){oval(x,y,w,h,grad(-1,1,a,b),r);}
  function line(pts,col,width){
    c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.lineCap='round';c.lineJoin='round';
    if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke();}else{c.closePath();c.fillStyle=col;c.fill();}
  }
  if(!bust){
    if(!seated)oval(0,172,44,7,'rgba(74,34,51,.19)');
    for(const d of [-1,1]){
      const foot=seated?151:167;
      line([[d*13,132],[d*(seated?22:14),foot]],ink,19);
      ball(d*(seated?24:17),foot,14,9,'#885750',ink);
      line([[d*10,foot+5],[d*(seated?35:28),foot+5]],'#FFE8CA',4);
    }
    ball(0,117,32,32,shine,jacket);
    line([[-19,99],[0,124],[19,99]],'#FFF9DC');
    line([[0,109],[-6,119],[0,139],[6,119]],suit===4?gold:'#FF7357');
    if(suit===4||p.level>=30)line([[-26,132],[0,143],[26,132]],gold,3);
    for(const d of [-1,1]){
      const wave=d===1&&(pose==='won'||pose==='wave'||pose==='hello');
      const ay=wave?81+Math.sin(time*6)*6:seated?120:134;
      const ax=wave?51:37;
      line([[d*23,110],[d*35,117],[d*ax,ay]],jacket,16);
      ball(d*ax,ay,9,10,'#FFE3BF','#E78B67');
    }
    if(p.pin){
      const metal=['','#FFAF78','#D6ECFF','#FFDB54'][p.pin];
      line([[10,118],[10,134],[16,130],[22,134],[22,118]],'#9D3641');
      ball(16,118,10,10,'#FFFBE6',metal);
      oval(16,120,4.6,3.5,ink);
      for(const dx of [-4,0,4])oval(16+dx,114+Math.abs(dx)*.35,1.6,2,ink);
    }
    if(prop===1){oval(-44,131,9,9,'#FFF2C7');line([[-37,128],[-37,141]],'#FAFFEF',19);oval(-37,127,10,4,'#865039');}
    if(prop===2){line([[-49,119],[-24,125],[-28,150],[-53,144]],gold);line([[-43,126],[-32,129]],'white',3);}
    if(prop===3){line([[-46,134],[-56,125],[-56,143]],gold);oval(-36,134,13,7,gold);oval(-29,133,2,2,ink);}
  }
  if(!bust)c.translate(0,2*Math.sin(time*2));
  if(hair===1)for(const d of [-1,1])ball(d*42,26,17,20,light,dark);
  ball(0,53,52,49,light,dark);
  for(const d of [-1,1])ball(d*45,69,9,11,skin,'#ED9272');
  ball(0,64,45,41,'#FFF0D7','#F8AE85');
  for(const d of [-1,1]){
    ball(d*39,46,8,17,light,dark,-d*.25);
    oval(d*29,81,9,5,'#F9927B');
    const ex=d*19;
    line([[ex-5,54+d*(sad?3:0)],[ex+5,54-d*(sad?3:0)]],dark,3);
    if(pose==='won'||(time>0&&time%4>.05&&time%4<.19))line([[ex-6,70],[ex,65],[ex+6,70]],ink,4);
    else{oval(ex,69,6,9,ink);oval(ex+1,66,2.4,3,'white');}
    if(extra===1){c.beginPath();c.arc(ex,69,15,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=3;c.stroke();}
  }
  if(extra===1)line([[-4,68],[4,68]],ink,3);
  line([[-6,87],[0,sad?83:90],[6,87]],'#943C39',3);
  if(hair===2)for(let j=-2;j<=2;j++)ball(j*17,32,15,16,light,dark);
  else{
    ball(-16,29,33,14,light,dark,-.47);
    ball(22,29,26,13,light,dark,.59);
    oval(-19,21,11,3,'#FFFFFF40',-.42);
  }
  if(extra===2){
    for(const d of [-1,1])line([[d*46,28],[d*43,0],[d*16,21]],jacket);
    ball(0,23,49,19,shine,jacket);oval(0,24,7,7,gold);
  }
  if(extra===3)line([[-23,23],[-26,1],[-11,12],[0,-2],[11,12],[26,1],[23,23]],grad(0,23,'#FFEE82','#F48B11'));
  c.restore();
};
