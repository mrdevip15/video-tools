const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Common search locations for Blender on Windows
 */
const COMMON_BLENDER_PATHS = [
  'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.5\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.0\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 3.6\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender\\blender.exe',
  'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Blender\\blender.exe',
  'D:\\SteamLibrary\\steamapps\\common\\Blender\\blender.exe'
];

function findBlender(customPath) {
  if (customPath && fs.existsSync(customPath)) {
    return customPath;
  }
  if (process.env.BLENDER_PATH && fs.existsSync(process.env.BLENDER_PATH)) {
    return process.env.BLENDER_PATH;
  }
  // Check common paths
  for (const candidate of COMMON_BLENDER_PATHS) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  // Check PATH
  const envPath = process.env.PATH || '';
  const dirs = envPath.split(path.delimiter);
  for (const dir of dirs) {
    const full = path.join(dir, 'blender.exe');
    if (fs.existsSync(full)) {
      return full;
    }
  }
  // Search C:\Program Files\Blender Foundation\ dynamically
  const baseDir = 'C:\\Program Files\\Blender Foundation';
  if (fs.existsSync(baseDir)) {
    const subdirs = fs.readdirSync(baseDir);
    for (const subdir of subdirs) {
      const full = path.join(baseDir, subdir, 'blender.exe');
      if (fs.existsSync(full)) {
        return full;
      }
    }
  }
  return null;
}

/**
 * Execute a python script headlessly in Blender
 */
function runBlenderScript(options = {}) {
  const {
    scriptPath,
    blendFile,
    args = [],
    blenderPath = findBlender(),
    cwd = process.cwd()
  } = options;

  if (!blenderPath) {
    throw new Error('Blender executable not found. Please ensure Blender is installed or set BLENDER_PATH.');
  }

  const cmdArgs = ['--background'];
  if (blendFile) {
    cmdArgs.push(blendFile);
  } else {
    cmdArgs.push('--factory-startup');
  }

  if (scriptPath) {
    cmdArgs.push('--python', path.resolve(cwd, scriptPath));
  }

  if (args.length > 0) {
    cmdArgs.push('--', ...args);
  }

  console.log(`[BlenderRunner] Spawning: "${blenderPath}" ${cmdArgs.join(' ')}`);

  return new Promise((resolve, reject) => {
    const child = spawn(blenderPath, cmdArgs, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    child.stdout.on('data', data => {
      process.stdout.write(`[Blender stdout] ${data}`);
    });

    child.stderr.on('data', data => {
      process.stderr.write(`[Blender stderr] ${data}`);
    });

    child.on('close', code => {
      if (code === 0) {
        resolve({ code });
      } else {
        reject(new Error(`Blender process exited with code ${code}`));
      }
    });

    child.on('error', err => {
      reject(err);
    });
  });
}

/**
 * Render an animation headlessly in Blender
 */
function renderBlenderAnimation(options = {}) {
  const {
    blendFile,
    outputPattern = '//out/frame_####',
    startFrame = 1,
    endFrame = 60,
    blenderPath = findBlender(),
    cwd = process.cwd()
  } = options;

  if (!blenderPath) {
    throw new Error('Blender executable not found. Please ensure Blender is installed or set BLENDER_PATH.');
  }
  if (!blendFile) {
    throw new Error('A .blend file must be specified for rendering.');
  }

  const cmdArgs = [
    '--background',
    path.resolve(cwd, blendFile),
    '-o', outputPattern,
    '-s', String(startFrame),
    '-e', String(endFrame),
    '-a'
  ];

  console.log(`[BlenderRunner] Rendering: "${blenderPath}" ${cmdArgs.join(' ')}`);

  return new Promise((resolve, reject) => {
    const child = spawn(blenderPath, cmdArgs, {
      cwd,
      stdio: 'inherit'
    });

    child.on('close', code => {
      if (code === 0) {
        resolve({ code });
      } else {
        reject(new Error(`Blender render exited with code ${code}`));
      }
    });

    child.on('error', err => {
      reject(err);
    });
  });
}

module.exports = {
  findBlender,
  runBlenderScript,
  renderBlenderAnimation,
  COMMON_BLENDER_PATHS
};
