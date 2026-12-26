// The skyline is drawn at viewport size to avoid another full-screen texture.
function drawSkyline(ctx, w, h) {
  ctx.save();
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#151D4D');
  sky.addColorStop(0.38, '#614FA1');
  sky.addColorStop(0.72, '#E17D95');
  sky.addColorStop(1, '#282351');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#FFE8B1';
  for (let i = 1; i < 54; i += 1) {
    const x = (i * 157) % w;
    const y = (i * 67) % (h * 0.55);
    const r = i % 6 === 0 ? 2.6 : 1;
    ctx.fillRect(x - r, y, 2 * r, 1.4);
    ctx.fillRect(x, y - r, 1.4, 2 * r);
  }
  const moon = Math.min(26, w * 0.06);
  ctx.beginPath();
  ctx.arc(w * 0.84, h * 0.16, moon, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#F9CA82';
  ctx.beginPath();
  ctx.arc(w * 0.84 - moon * 0.4, h * 0.16 + moon * 0.24, moon * 0.2, 0, 2 * Math.PI);
  ctx.fill();
  for (let layer = 0; layer < 2; layer += 1) {
    const step = w / (layer ? 8 : 11);
    for (let i = 0; i < 12; i += 1) {
      const x = i * step - step * 0.3;
      const y = h * (0.34 + layer * 0.3 + ((i * 7 + layer) % 5) * 0.053);
      ctx.fillStyle = layer ? '#1E204A' : '#3B3674';
      ctx.fillRect(x, y, step - 1, h - y);
      ctx.fillRect(x + step * 0.25, y - 6, step * 0.5, 6);
      for (let j = 0; j < 12; j += 1) {
        ctx.fillStyle = (j + i) % 3 === 0 ? '#FFD393' : '#7770B4';
        ctx.fillRect(x + 5, y + 8 + j * 14, step * 0.23, 5);
        ctx.fillRect(x + step * 0.55, y + 8 + j * 14, step * 0.23, 5);
      }
    }
  }
  ctx.restore();
}

function drawBoost(ctx, x, y, cell) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(cell, cell);
  ctx.fillStyle = '#7141BF';
  ctx.beginPath();
  ctx.roundRect(-0.36, -0.36, 0.72, 0.72, 0.21);
  ctx.fill();
  ctx.lineWidth = 0.068;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#FFF4B2';
  for (const dx of [-0.17, 0.03]) {
    ctx.beginPath();
    ctx.moveTo(dx, -0.16);
    ctx.lineTo(dx + 0.14, 0);
    ctx.lineTo(dx, 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

module.exports = { drawSkyline, drawBoost };
