// Physical rules are visible. No projected movement or solver output is drawn.
function drawOfficeTile(ctx, kind, cx, cy, cell) {
  ctx.save();
  ctx.translate(cx,cy);
  ctx.scale(cell / 48,cell / 48);
  function rect(x,y,w,h,r,fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  function label(value,color) {
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value,0,-1);
  }
  if (kind === 'glass') {
    rect(-20,-20,40,40,6,'#3F9CBA');
    rect(-18,-18,36,35,5,'#A8E9EE');
    ctx.rotate(-.68);
    rect(-15,-7,30,4,2,'#ECFFFF');
    rect(-10,1,21,3,1,'#ECFFFF');
    ctx.rotate(.68);
    label('禁','#124966');
  } else if (kind === 'plate') {
    rect(-19,-18,38,38,10,'#76421F');
    rect(-18,-19,36,35,9,'#FFCC65');
    rect(-15,-16,30,29,8,'#C74B12');
    label('压','#FFFFFF');
  } else {
    rect(-20,-19,40,38,5,'#314658');
    rect(-16,-15,32,30,3,kind === 'closed' ? '#395768' : '#FFEBC8');
    if (kind === 'closed') {
      for (let i=0;i<5;i++) rect(-16,-14+i*6,32,4,1,'#93B4C6');
      rect(-10,-11,20,21,5,'#284852');
    }
    for (const side of [-1,1]) {
      for (let i=0;i<3;i++) rect(side*17-2,-11+i*10,4,6,1,'#FFB82A');
    }
    label(kind === 'closed' ? '锁' : '闸',kind === 'closed' ? '#FFF9D1' : '#85400D');
  }
  ctx.restore();
}
module.exports = drawOfficeTile;
