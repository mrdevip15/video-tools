const { renderSvgToVideo } = require('../src/svg-runner');

async function run() {
  console.log('[Example: SVG Animated Bezier Curve]');
  await renderSvgToVideo({
    width: 1280,
    height: 720,
    fps: 30,
    duration: 3,
    outputPath: 'out/svg_bezier.mp4',
    renderSvg: ({ progress, width, height }) => {
      // Animate control points
      const t = progress * Math.PI * 2;
      const startX = 200;
      const startY = 480;

      const cp1X = 350 + Math.sin(t) * 80;
      const cp1Y = 160 + Math.cos(t) * 50;

      const cp2X = 850 + Math.cos(t) * 70;
      const cp2Y = 620 + Math.sin(t) * 60;

      const endX = 1080;
      const endY = 280;

      return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#0b0c10" />

        <!-- Grid -->
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1c202a" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />

        <!-- Control lines -->
        <line x1="${startX}" y1="${startY}" x2="${cp1X}" y2="${cp1Y}" stroke="#e06c53" stroke-width="2" stroke-dasharray="6,6" />
        <line x1="${endX}" y1="${endY}" x2="${cp2X}" y2="${cp2Y}" stroke="#e06c53" stroke-width="2" stroke-dasharray="6,6" />

        <!-- Bezier Curve -->
        <path d="M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" />

        <!-- Control points -->
        <circle cx="${startX}" cy="${startY}" r="10" fill="#ffffff" />
        <circle cx="${endX}" cy="${endY}" r="10" fill="#ffffff" />
        <rect x="${cp1X - 7}" y="${cp1Y - 7}" width="14" height="14" fill="#df6e57" rx="2" />
        <rect x="${cp2X - 7}" y="${cp2Y - 7}" width="14" height="14" fill="#df6e57" rx="2" />

        <text x="50" y="80" font-family="monospace" font-size="28" fill="#df6e57">SVG Bezier Motion</text>
      </svg>
      `;
    }
  });
}

if (require.main === module) {
  run().catch(console.error);
}

module.exports = run;
