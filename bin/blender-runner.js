#!/usr/bin/env node

const { findBlender, runBlenderScript, renderBlenderAnimation } = require('../src/blender-runner');
const path = require('path');

function printHelp() {
  console.log(`
Blender Runner CLI
==================
Run Blender headless scripts and renders from command line or npm scripts.

Usage:
  blender-runner check
      Check if Blender is found and display its location.

  blender-runner run <script.py> [--blend <file.blend>] [-- <script-args...>]
      Run a python script headlessly in Blender.

  blender-runner render <file.blend> [--start <num>] [--end <num>] [--out <pattern>]
      Render an animation frame sequence or video headlessly.

Options:
  --blender <path>     Explicit path to blender.exe (overrides autodetect)
  --help               Show this help message
`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const cmd = args[0];

  if (cmd === 'check') {
    const blender = findBlender();
    if (blender) {
      console.log(`[OK] Blender found at: ${blender}`);
    } else {
      console.error(`[FAIL] Blender not found in common locations or PATH.`);
      console.error(`Please install Blender or set BLENDER_PATH environment variable.`);
      process.exitCode = 1;
    }
    return;
  }

  if (cmd === 'run') {
    const script = args[1];
    if (!script) {
      console.error('Error: Please specify a python script to run.');
      process.exit(1);
    }

    let blendFile = null;
    const dashDashIndex = args.indexOf('--');
    const extraArgs = dashDashIndex !== -1 ? args.slice(dashDashIndex + 1) : [];

    for (let i = 2; i < (dashDashIndex !== -1 ? dashDashIndex : args.length); i++) {
      if (args[i] === '--blend' && args[i + 1]) {
        blendFile = args[i + 1];
        i++;
      }
    }

    try {
      await runBlenderScript({
        scriptPath: script,
        blendFile,
        args: extraArgs
      });
      console.log('[BlenderRunner] Script completed successfully.');
    } catch (err) {
      console.error(`[BlenderRunner Error] ${err.message}`);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'render') {
    const blendFile = args[1];
    if (!blendFile) {
      console.error('Error: Please specify a .blend file to render.');
      process.exit(1);
    }

    let startFrame = 1;
    let endFrame = 60;
    let outputPattern = '//out/frame_####';

    for (let i = 2; i < args.length; i++) {
      if (args[i] === '--start' && args[i + 1]) {
        startFrame = parseInt(args[i + 1], 10);
        i++;
      } else if (args[i] === '--end' && args[i + 1]) {
        endFrame = parseInt(args[i + 1], 10);
        i++;
      } else if (args[i] === '--out' && args[i + 1]) {
        outputPattern = args[i + 1];
        i++;
      }
    }

    try {
      await renderBlenderAnimation({
        blendFile,
        startFrame,
        endFrame,
        outputPattern
      });
      console.log('[BlenderRunner] Render completed successfully.');
    } catch (err) {
      console.error(`[BlenderRunner Error] ${err.message}`);
      process.exit(1);
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
