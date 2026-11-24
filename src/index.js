const threeRunner = require('./three-runner');
const canvasRunner = require('./canvas-runner');
const svgRunner = require('./svg-runner');
const animeRunner = require('./anime-runner');
const blenderRunner = require('./blender-runner');

module.exports = {
  ...threeRunner,
  ...canvasRunner,
  ...svgRunner,
  ...animeRunner,
  ...blenderRunner
};
