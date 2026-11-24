const { createCanvas } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Render a canvas animation to an MP4 video using FFmpeg
 * @param {Object} options
 * @param {number} options.width Canvas width
 * @param {number} options.height Canvas height
 * @param {number} options.fps Frames per second
 * @param {number} options.duration Total duration in seconds
 * @param {string} options.outputPath Output video path (e.g. out/canvas.mp4)
 * @param {Function} options.renderFrame Callback `renderFrame(ctx, { frame, totalFrames, time, progress, width, height })`
 */
async function renderCanvasToVideo(options) {
  const {
    width = 1280,
    height = 720,
    fps = 30,
    duration = 3,
    outputPath = 'out/canvas_animation.mp4',
    renderFrame
  } = options;

  if (typeof renderFrame !== 'function') {
    throw new Error('renderFrame must be a function: (ctx, info) => void');
  }

  const resolvedOutput = path.resolve(process.cwd(), outputPath);
  const outDir = path.dirname(resolvedOutput);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const totalFrames = Math.round(duration * fps);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  console.log(`[CanvasRunner] Rendering ${totalFrames} frames (${width}x${height} @ ${fps}fps) -> ${outputPath}`);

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

    ffmpeg.on('close', code => {
      if (code === 0) {
        console.log(`[CanvasRunner] Successfully created video: ${resolvedOutput}`);
        resolve({ outputPath: resolvedOutput, frames: totalFrames });
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    (async () => {
      try {
        for (let frame = 0; frame < totalFrames; frame++) {
          const time = frame / fps;
          const progress = frame / (totalFrames - 1 || 1);

          // Clear
          ctx.clearRect(0, 0, width, height);

          // Draw user content
          await renderFrame(ctx, {
            frame,
            totalFrames,
            time,
            progress,
            width,
            height
          });

          const buffer = canvas.toBuffer('image/png');
          const canContinue = ffmpeg.stdin.write(buffer);
          if (!canContinue) {
            await new Promise(r => ffmpeg.stdin.once('drain', r));
          }
        }
        ffmpeg.stdin.end();
      } catch (err) {
        ffmpeg.stdin.destroy();
        reject(err);
      }
    })();
  });
}

module.exports = {
  renderCanvasToVideo,
  createCanvas
};
