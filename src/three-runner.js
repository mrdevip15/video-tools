const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Render a Three.js scene to an MP4 video using headless Chromium and FFmpeg
 * @param {Object} options
 * @param {number} options.width Viewport width
 * @param {number} options.height Viewport height
 * @param {number} options.fps Frames per second
 * @param {number} options.duration Total duration in seconds
 * @param {string} options.outputPath Output video path
 * @param {string} options.htmlContent Complete HTML document or scene script that sets up Three.js and exposes `window.renderFrame(progress)`
 */
async function renderThreeToVideo(options) {
  const {
    width = 1280,
    height = 720,
    fps = 30,
    duration = 3,
    outputPath = 'out/three_animation.mp4',
    htmlContent
  } = options;

  if (!htmlContent) {
    throw new Error('htmlContent must be provided with Three.js scene code.');
  }

  const resolvedOutput = path.resolve(process.cwd(), outputPath);
  const outDir = path.dirname(resolvedOutput);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const totalFrames = Math.round(duration * fps);
  console.log(`[ThreeRunner] Launching browser to render ${totalFrames} frames (${width}x${height} @ ${fps}fps)...`);

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=default',
      '--enable-unsafe-webgpu'
    ]
  });

  const page = await browser.newPage({
    viewport: { width, height }
  });

  await page.setContent(htmlContent);

  // Wait for scene initialization
  await page.waitForFunction(() => typeof window.renderFrame === 'function', null, { timeout: 15000 });

  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-r', String(fps),
    '-i', '-',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    resolvedOutput
  ];

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', ffmpegArgs, {
      stdio: ['pipe', 'inherit', 'inherit']
    });

    ffmpeg.on('error', err => {
      reject(new Error(`Failed to spawn ffmpeg: ${err.message}`));
    });

    ffmpeg.on('close', async code => {
      await browser.close();
      if (code === 0) {
        console.log(`[ThreeRunner] Successfully created 3D video: ${resolvedOutput}`);
        resolve({ outputPath: resolvedOutput, frames: totalFrames });
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    (async () => {
      try {
        for (let frame = 0; frame < totalFrames; frame++) {
          const progress = frame / (totalFrames - 1 || 1);
          await page.evaluate(p => window.renderFrame(p), progress);
          const screenshot = await page.screenshot({ type: 'png' });

          const canContinue = ffmpeg.stdin.write(screenshot);
          if (!canContinue) {
            await new Promise(r => ffmpeg.stdin.once('drain', r));
          }
        }
        ffmpeg.stdin.end();
      } catch (err) {
        await browser.close();
        ffmpeg.stdin.destroy();
        reject(err);
      }
    })();
  });
}

module.exports = {
  renderThreeToVideo
};
