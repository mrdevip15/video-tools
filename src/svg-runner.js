const { Resvg } = require('@resvg/resvg-js');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Render animated SVG frames to an MP4 video using Resvg and FFmpeg
 * @param {Object} options
 * @param {number} options.width Target video width
 * @param {number} options.height Target video height
 * @param {number} options.fps Frames per second
 * @param {number} options.duration Total duration in seconds
 * @param {string} options.outputPath Output video path
 * @param {Function} options.renderSvg Callback returning SVG string: `(info) => '<svg ...>...</svg>'`
 */
async function renderSvgToVideo(options) {
  const {
    width = 1280,
    height = 720,
    fps = 30,
    duration = 3,
    outputPath = 'out/svg_animation.mp4',
    renderSvg
  } = options;

  if (typeof renderSvg !== 'function') {
    throw new Error('renderSvg must be a function: (info) => svgString');
  }

  const resolvedOutput = path.resolve(process.cwd(), outputPath);
  const outDir = path.dirname(resolvedOutput);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const totalFrames = Math.round(duration * fps);
  console.log(`[SvgRunner] Rendering ${totalFrames} SVG frames (${width}x${height} @ ${fps}fps) -> ${outputPath}`);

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
        console.log(`[SvgRunner] Successfully created video: ${resolvedOutput}`);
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

          const svgString = await renderSvg({
            frame,
            totalFrames,
            time,
            progress,
            width,
            height
          });

          const resvg = new Resvg(svgString, {
            fitTo: {
              mode: 'width',
              value: width
            }
          });
          const pngData = resvg.render();
          const pngBuffer = pngData.asPng();

          const canContinue = ffmpeg.stdin.write(pngBuffer);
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
  renderSvgToVideo,
  Resvg
};
