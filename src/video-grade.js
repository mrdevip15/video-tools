const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const controls = {
  exposure: [-3, 3, 0],
  contrast: [0, 3, 1],
  saturation: [0, 3, 1],
  gamma: [0.1, 10, 1],
  warmth: [-1, 1, 0],
  tint: [-1, 1, 0],
};

function buildFilters(values) {
  const grade = {};
  for (const [name, [min, max, fallback]] of Object.entries(controls)) {
    const input = values[name];
    const value = input === undefined ? fallback : Number(input);
    if (input?.trim() === '' || !Number.isFinite(value) || value < min || value > max) {
      throw new Error(`--${name} must be a number from ${min} to ${max}.`);
    }
    grade[name] = value;
  }

  const { exposure, contrast, saturation, gamma, warmth, tint } = grade;
  const filters = [];
  if (exposure !== 0) filters.push(`exposure=exposure=${exposure}`);
  if (warmth !== 0 || tint !== 0) {
    filters.push(`colorbalance=rm=${warmth}:bm=${-warmth}:gm=${-tint}:pl=1`);
  }
  if (contrast !== 1 || saturation !== 1 || gamma !== 1) {
    filters.push(`eq=contrast=${contrast}:saturation=${saturation}:gamma=${gamma}`);
  }
  if (values.lut) filters.push('lut3d=file=grade.cube:interp=tetrahedral');
  if (!filters.length) throw new Error('Supply at least one color adjustment or a 3D LUT.');
  filters.push('pad=ceil(iw/2)*2:ceil(ih/2)*2');
  return filters.join(',');
}

function run(command, args, options) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, ...options });
  if (result.error?.code === 'ENOENT') throw new Error(`${command} is required on PATH.`);
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `${command} failed.`);
  return result.stdout;
}

module.exports = function gradeVideo(args) {
  const controlOptions = Object.fromEntries(Object.keys(controls).map((key) => [key, { type: 'string' }]));
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { ...controlOptions, lut: { type: 'string' }, output: { type: 'string', short: 'o' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help || args.length === 0) {
    console.log(`Usage: video-tools grade <input> -o <output.mp4> [options]

  --exposure <EV>      -3 to 3 (default 0)
  --contrast <factor>   0 to 3 (default 1)
  --saturation <factor> 0 to 3 (default 1)
  --gamma <factor>      0.1 to 10 (default 1)
  --warmth <amount>    -1 to 1, positive warms midtones (default 0)
  --tint <amount>      -1 to 1, positive shifts midtones toward magenta (default 0)
  --lut <file.cube>     Apply a 3D LUT after the adjustments

Use equals for negative values, e.g. --exposure=-0.25.
Exports SDR video as H.264 MP4 with AAC audio.`);
    return;
  }

  if (positionals.length !== 1 || !values.output || path.extname(values.output).toLowerCase() !== '.mp4') {
    throw new Error('Supply one input file and an MP4 output with -o. See video-tools grade --help.');
  }
  if (values.lut !== undefined && path.extname(values.lut).toLowerCase() !== '.cube') {
    throw new Error('--lut expects a 3D .cube file.');
  }
  const input = path.resolve(positionals[0]);
  const output = path.resolve(values.output);
  const lut = values.lut && path.resolve(values.lut);
  const filters = buildFilters(values);
  if (!fs.statSync(input, { throwIfNoEntry: false })?.isFile()) throw new Error(`Input file not found: ${input}`);
  if (fs.existsSync(output)) throw new Error(`Output already exists: ${output}`);

  const { streams } = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'V:0', '-show_streams', '-of', 'json', input]));
  const video = streams[0];
  if (!video) throw new Error('The input has no video stream.');
  if (['smpte2084', 'arib-std-b67'].includes(video.color_transfer) ||
      video.side_data_list?.some(({ side_data_type }) => side_data_type?.includes('DOVI'))) {
    throw new Error('HDR input detected. This command grades SDR footage.');
  }

  fs.mkdirSync(path.dirname(output), { recursive: true });
  const workspace = fs.mkdtempSync(path.join(path.dirname(output), '.grade-'));
  const render = path.join(workspace, 'graded.mp4');
  const localLut = path.join(workspace, 'grade.cube');
  try {
    if (lut) fs.copyFileSync(lut, localLut);
    run('ffmpeg', [
      '-nostdin', '-hide_banner', '-loglevel', 'error', '-i', input,
      '-map', '0:V:0', '-map', '0:a?', '-vf', filters, '-fps_mode', 'passthrough',
      '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
      '-movflags', '+faststart', 'graded.mp4',
    ], { cwd: workspace });
    fs.copyFileSync(render, output, fs.constants.COPYFILE_EXCL);
    console.log(output);
  } finally {
    fs.rmSync(render, { force: true });
    fs.rmSync(localLut, { force: true });
    fs.rmdirSync(workspace);
  }
};
