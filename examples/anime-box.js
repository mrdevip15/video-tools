const { renderCanvasToVideo } = require('../src/canvas-runner');
const { createTimeline } = require('../src/anime-runner');

async function run() {
  console.log('[Example: Anime.js Staggered Motion Graphics]');

  const boxes = [
    { x: 300, y: 360, size: 80, color: '#38bdf8' },
    { x: 500, y: 360, size: 80, color: '#818cf8' },
    { x: 700, y: 360, size: 80, color: '#c084fc' },
    { x: 900, y: 360, size: 80, color: '#f472b6' }
  ];

  const timeline = createTimeline();

  boxes.forEach((box, i) => {
    timeline.add({
      target: box,
      props: {
        y: [360, 240],
        size: [80, 120]
      },
      duration: 1.2,
      delay: i * 0.2,
      ease: 'easeOutBack'
    });
  });

  await renderCanvasToVideo({
    width: 1280,
    height: 720,
    fps: 30,
    duration: 3,
    outputPath: 'out/anime_motion.mp4',
    renderFrame: (ctx, { time, width, height }) => {
      // Background
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(0, 0, width, height);

      // Title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px monospace';
      ctx.fillText('anime.js Timeline & Stagger Motion', 80, 100);

      timeline.evaluate(time);

      // Draw animated boxes
      boxes.forEach(box => {
        ctx.fillStyle = box.color;
        ctx.shadowColor = box.color;
        ctx.shadowBlur = 20;
        ctx.fillRect(box.x - box.size / 2, box.y - box.size / 2, box.size, box.size);
      });
      ctx.shadowBlur = 0;
    }
  });
}

if (require.main === module) {
  run().catch(console.error);
}

module.exports = run;
