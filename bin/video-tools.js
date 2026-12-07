#!/usr/bin/env node

const path = require('path');
const fs = require('fs');
const { spawnSync } = require('node:child_process');

function printFormats() {
  console.log(`What we can make with Video Tools

  Talking-head Short       Hooks, word captions, punch-ins and layered graphics
  Comment-reply Short      Comment card, facial reactions and supporting cutaways
  Comedy Short             Setup, pause, payoff, reaction clips and timed SFX
  vlog-coret-coret         Travel vlog with handwritten doodles, live dialogue and timed comedy sounds
  anime-vfx-vlog           Travel vlog cut like an anime episode: power-ups, barriers, manga panels, original score
  Before/after edit        Side-by-side comparison, reveals and screen inserts
  Science Short            Presenter, illustrative B-roll and key-word captions
  2d-motion-doodle         Photo collage, ink characters, animated annotations and synced sound
  Animated documentary     Voice-over, original 2D scenes, timelines and diagrams
  Music video              Beat-synced montage, motion and visual accents
  kinetic-lyric-mv         Roto-depth behind-subject type, beat camera rig, deep glow and hard cutaways
  floating-chat-mv         Cover teaser: relatable hook, floating phone chat around the singer, glow type
  cut-the-signal           Percussive match cuts, diagonal split frames and color accents
  unsent-letter            Paper collage, handwritten title and an animated envelope
  Tutorial or explainer    Screen recordings, labels, diagrams and voice-over
  bang-motion              Browser motion graphics: openers, promos, bumpers, kinetic type & 6 explainer styles (index.html / MP4)

Start in chat with your topic, footage or links, and preferred platform.
We'll agree on the brief, storyboard and dialogue before editing.`);
}

function printHelp() {
  console.log(`
Video Tools CLI
===============
Programmatic video rendering pipeline (Three.js, Canvas 2D, SVG, Anime.js, Blender).

Usage:
  video-tools <command> [options]

Commands:
  formats                Show video styles and how to start a brief
  run-example <name>     Run one of the built-in examples (cube, star, bezier, anime)
  blender <subcommand>   Blender runner utility (check, run, render)
  audio <file>           Analyze beats and onsets for video cuts (audio --help)
  grade <file>           Color-grade SDR video locally (grade --help)
  info                   Display installed versions and system status
  help                   Show this help message

Examples:
  video-tools run-example cube     Render Three.js 3D wireframe cube video
  video-tools run-example star     Render Canvas 2D star animation video
  video-tools run-example bezier   Render SVG bezier curve animation video
  video-tools run-example anime    Render Anime.js motion animation video
  video-tools blender check        Check Blender installation
`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === 'formats') {
    printFormats();
    if (args.length === 0) printHelp();
    return;
  }

  if (args[0] === 'grade') {
    try {
      require('../src/video-grade')(args.slice(1));
    } catch (error) {
      console.error(`Color grading failed: ${error.message}`);
      process.exitCode = 1;
    }
    return;
  }

  if (args[0] === 'audio') {
    const python = process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python';
    const interpreter = path.join(__dirname, '..', '.venv-audio', python);
    if (!fs.existsSync(interpreter)) {
      console.error('Audio analysis needs .venv-audio. See the Video Tools README for setup.');
      process.exitCode = 1;
      return;
    }
    const result = spawnSync(interpreter, ['-X', 'utf8', path.join(__dirname, '../src/audio-analysis.py'), ...args.slice(1)], {
      stdio: 'inherit',
    });
    if (result.error) console.error(result.error.message);
    process.exitCode = result.status ?? 1;
    return;
  }

  if (args.includes('--help') || args.includes('-h') || args[0] === 'help') {
    printHelp();
    return;
  }

  const cmd = args[0];

  if (cmd === 'info') {
    console.log('Video Tools Environment:');
    console.log('------------------------');
    try {
      const three = require('three');
      console.log(`- Three.js:     v0.${three.REVISION}.0`);
    } catch {
      console.log('- Three.js:     Not available');
    }
    try {
      const canvas = require('@napi-rs/canvas');
      console.log(`- Canvas 2D:    @napi-rs/canvas (Ready)`);
    } catch {
      console.log('- Canvas 2D:    Not available');
    }
    try {
      const { Resvg } = require('@resvg/resvg-js');
      console.log(`- SVG (Resvg):  @resvg/resvg-js (Ready)`);
    } catch {
      console.log('- SVG (Resvg):  Not available');
    }
    try {
      const anime = require('animejs');
      console.log(`- Anime.js:     Loaded (Ready)`);
    } catch {
      console.log('- Anime.js:     Not available');
    }
    try {
      const { findBlender } = require('../src/blender-runner');
      const b = findBlender();
      console.log(`- Blender:      ${b ? b : 'Not detected on PATH/default locations'}`);
    } catch {
      console.log('- Blender:      Check error');
    }
    return;
  }

  if (cmd === 'blender') {
    // Forward to blender runner
    process.argv = [process.argv[0], path.join(__dirname, 'blender-runner.js'), ...args.slice(1)];
    require('./blender-runner');
    return;
  }

  if (cmd === 'run-example') {
    const example = args[1];
    if (!example) {
      console.error('Please specify example name: cube, star, bezier, anime');
      process.exit(1);
    }

    const map = {
      cube: '../examples/three-cube.js',
      star: '../examples/canvas-star.js',
      bezier: '../examples/svg-bezier.js',
      anime: '../examples/anime-box.js'
    };

    const target = map[example.toLowerCase()];
    if (!target) {
      console.error(`Unknown example: ${example}. Available: cube, star, bezier, anime`);
      process.exit(1);
    }

    console.log(`Running example: ${example}...`);
    const fn = require(target);
    if (typeof fn === 'function') {
      await fn();
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
