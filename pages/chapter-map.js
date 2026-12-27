const {box,gradient}=require('./collection');
const {drawSkyline}=require('../core/night');
const palettes=[
  ['#67BDE3','#FFEAAD','#B2D4BA','#478B7A','#BC7151','#F7BE71','#FFF1B7'],
  ['#497ABF','#BCECF4','#82B7CE','#336DA2','#395DA0','#63BAD5','#CCF7F6'],
  ['#272559','#B47399','#7760A5','#493881','#513379','#A482DD','#E6DAFF'],
];

function drawMap(ctx,page){
  const {w,h}=page.layout;
  const [sky,light,city,shade,edge,rim,surface]=palettes[page.chapter-1];
  const night=page.chapter===3;
  if(night)drawSkyline(ctx,w,h);
  else{
    ctx.fillStyle=gradient(ctx,0,h,sky,light);
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<10;i++){
      const x=(i*149+17)%w,y=h*(.09+(i*23%80)/100);
      box(ctx,x-48,y,96,16,8,'#FFFFFF82');
      box(ctx,x-22,y-13,49,28,14,'#FFFFFF5A');
    }
    for(let i=0;i<13;i++){
      const x=i*w/12,y=h*(.61+(i*17%31)/100);
      box(ctx,x,y,w/12+2,h-y,4,city);
      for(let j=0;j<6;j++)box(ctx,x+5,y+10+j*15,w/12-10,7,2,'#FFFFFF55');
    }
  }
  const panel=(x,y,bw,bh)=>box(ctx,x,y,bw,bh,bh/2,'#FFF6DA');
  panel(12,page.statsY-18,w-24,36);
  panel(12,page.footerY,w-24,44);
  const nodes=page.nodes;
  const center=n=>[n.x+n.w/2,n.y+n.h/2];
  const deck=(row,dy,color)=>{
    const [x,y]=center(row[0]);
    const size=row[0].w,half=size*.54;
    const x0=Math.min(...row.map(n=>n.x))-size*.12;
    const x1=Math.max(...row.map(n=>n.x+n.w))+size*.12;
    ctx.beginPath();
    ctx.moveTo(x0+half*.45,y-half*.63+dy);
    ctx.lineTo(x1-half*.45,y-half*.63+dy);
    ctx.lineTo(x1+half*.1,y+half*.76+dy);
    ctx.quadraticCurveTo(x1+half*.13,y+half*1.08+dy,x1-half*.21,y+half*1.08+dy);
    ctx.lineTo(x0+half*.21,y+half*1.08+dy);
    ctx.quadraticCurveTo(x0-half*.13,y+half*1.08+dy,x0-half*.1,y+half*.76+dy);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  };
  const rows=[nodes.slice(0,3),nodes.slice(3,6),nodes.slice(6,9),[page.sideSlots[0],nodes[9],page.sideSlots[1]]];
  const depth=nodes[0].w*.14;
  for(const row of rows){
    deck(row,depth+4,'rgba(40,38,79,.18)');
    deck(row,depth,edge);
    deck(row,depth*.65,rim);
    deck(row,0,surface);
  }
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=1;i<nodes.length;i++){
    const [x,y]=center(nodes[i-1]),[a,b]=center(nodes[i]);
    const done=page.nodeState(nodes[i-1].level)==='cleared';
    ctx.beginPath();ctx.moveTo(x,y);
    if(y===b)ctx.lineTo(a,b);
    else ctx.bezierCurveTo(x,y+(b-y)*.65,a,b-(b-y)*.65,a,b);
    for(const [lineWidth,color] of [[17,edge],[13,done?shade:rim],[3,'#FFFBE4']]){
      if(ctx.setLineDash)ctx.setLineDash(lineWidth===3?[3,7]:[]);
      ctx.lineWidth=lineWidth;ctx.strokeStyle=color;ctx.stroke();
    }
  }
  ctx.restore();
  const btn=page.mirrorBtn;
  box(ctx,btn.x,btn.y+6,btn.w,37,19,'#332C66');
  box(ctx,btn.x,btn.y+2,btn.w,37,19,gradient(ctx,btn.y,40,'#9766E2','#5A3BA8'));
  page.drawText(ctx,'镜像仓库  ›',btn.x+btn.w/2,btn.y+20,{size:15,bold:true,color:'#FFFFFF'});
}
module.exports=drawMap;
