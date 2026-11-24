const { renderCanvasToVideo } = require('../src/canvas-runner');

function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
}

async function run() {
  console.log('[Example: Canvas 2D Animated Star]');
  await renderCanvasToVideo({
    width: 1280,
    height: 720,
    fps: 30,
    duration: 3,
    outputPath: 'out/canvas_star.mp4',
    renderFrame: (ctx, { progress, width, height }) => {
      // Background with subtle grid
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 0, width, height);

      // Grid
      ctx.strokeStyle = '#1f242d';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Star rotation and pulsing
      const angle = progress * Math.PI * 2;
      const pulse = 1 + 0.15 * Math.sin(progress * Math.PI * 4);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(angle);
      ctx.scale(pulse, pulse);

      drawStar(ctx, 0, 0, 5, 140, 60);

      // Fill star with coral color matching image
      ctx.fillStyle = '#df6e57';
      ctx.fill();

      // Border
      ctx.strokeStyle = '#f5b5a7';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.restore();
    }
  });
}

if (require.main === module) {
  run().catch(console.error);
}

module.exports = run;
