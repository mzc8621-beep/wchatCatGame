// Shared vector scene for the project board and the projected office print.
const {shops}=require('./street');
module.exports=function skyline(face,built,focus,style=0){
  const rect=(x,y,w,h,c)=>face([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c);
  const disc=(x,y,r,c)=>face(Array.from({length:16},(_,i)=>[x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8)]),c);
  const sky=[built.every(Boolean)&&built.length?'#394884':'#75C8E7','#72CEC1','#40377C','#629FCA'][style];
  rect(0,0,300,125,sky);
  disc(246,25,17,'#FFE595');
  for(const [x,y] of [[27,20],[165,27],[205,13]]){
    disc(x,y,7,'#FFF5DA');disc(x+10,y-3,10,'#FFF5DA');rect(x-4,y,29,7,'#FFF5DA');
  }
  for(let i=0;i<12;i++)rect(i*25,44+i*13%20,24,57,'#579CBA');
  const roof=['#EB6A42','#279C74','#856BD3','#2877AB'][style];
  const trim=['#FFECB9','#FFEAC8','#C09EFF','#E0F8FF'][style];
  if(style===3)for(const x of [94,147]){
    rect(x,9,12,65,roof);
    for(let r=0;r<6;r++)rect(x+2,12+r*6,8,3,trim);
  }
  rect(105,19,43,54,trim);
  for(const x of [105,137])face([[x,20],[x,10],[x+11,20]],roof);
  rect(102,18,49,4,roof);
  disc(126,17,7,'#FFBB4B');disc(126,17,4,roof);
  for(let j=0;j<6;j++)rect(108+j%3*13,25+Math.floor(j/3)*10,10,7,style===2?'#FFCA71':'#316277');
  if(style===1)for(let j=0;j<6;j++)disc(106+j*8,34,4,'#66BA4C');
  if(style===2)for(let j=0;j<13;j++)disc(j*23,4+j*13%30,1.4,'#FFF19D');
  rect(0,98,300,27,'#F9CE8C');
  rect(0,110,300,15,'#557988');
  for(let i=0;i<10;i++)rect(i*30+7,116,16,2,'#FFE1AF');
  for(const {i,color} of shops){
    const x=9+i*48,y=[58,48,39,54,45,36][i],on=built[i],plan=i===focus&&!on;
    const c=on||plan?color:'#6291A5',paper=on?'#FFF1C3':plan?'#FFDF8B':'#B6DCE3';
    rect(x+4,y,42,105-y,'#366681');
    rect(x,y,40,103-y,paper);
    face([[x-3,y],[x+20,y-17],[x+43,y]],c);
    disc(x+20,y-6,3,'#FFF0B8');
    for(let j=0;j<3;j++)rect(x+5+j*11,y+4,8,10,on?'#FFBD49':'#527790');
    rect(x+5,82,12,21,'#305772');rect(x+21,82,15,14,on?'#FFB845':'#62879B');
    for(let j=0;j<7;j++)rect(x-1+j*6,69,6,10,j%2?paper:c);
    if(on||plan){
      const u=x+20,v=y-6;
      disc(u,v,7,'#FFFADD');
      if(i===0){
        for(let j=-1;j<=1;j++)disc(u+3*j,v+j*j,2.9,'#C8782C');
      }else if(i===1){
        for(let j=0;j<5;j++)disc(u+3*Math.cos(j*1.257),v+3*Math.sin(j*1.257),2.2,'#F8728D');
        disc(u,v,2,'#FFCB37');
      }else if(i===2){
        disc(u,v,5,'#433965');disc(u,v,2,'#EE8BBA');
      }else if(i===3){
        for(let j=0;j<3;j++)rect(u-4+j*3,v-4,2.5,8,['#3185BA','#F18A43','#45AB91'][j]);
      }else if(i===4){
        face([[u-3,v],[u+3,v],[u,v+6]],'#DA8A47');disc(u,v-2,3.5,c);
      }else{
        face(Array.from({length:10},(_,j)=>{
          const angle=j*Math.PI/5,r=j%2?2.8:6;
          return [u+Math.sin(angle)*r,v-Math.cos(angle)*r];
        }),c);
      }
    }
    if(plan){rect(x+19,y-31,2,16,'#6B404F');rect(x+21,y-31,15,9,'#FF5348');}
    if(on){disc(x+36,95,6,'#43A777');rect(x+32,98,8,6,'#C66E45');}
  }
};
