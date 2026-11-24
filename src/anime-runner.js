const { renderCanvasToVideo } = require('./canvas-runner');

/**
 * Helper to interpolate values using easing curves
 * Works in Node.js backend environment for timeline control
 */
function createTimeline(options = {}) {
  const tracks = [];

  return {
    add({ target, props, duration = 1, ease = 'easeInOutQuad', delay = 0 }) {
      tracks.push({ target, props, duration, ease, delay });
      return this;
    },
    evaluate(time) {
      // Basic evaluator for animated properties
      for (const track of tracks) {
        if (time < track.delay) continue;
        const localT = Math.min(1, Math.max(0, (time - track.delay) / track.duration));
        let factor = localT;
        if (track.ease === 'easeInOutQuad') {
          factor = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2;
        } else if (track.ease === 'easeOutBack') {
          const c1 = 1.70158;
          const c3 = c1 + 1;
          factor = 1 + c3 * Math.pow(localT - 1, 3) + c1 * Math.pow(localT - 1, 2);
        }
        for (const [key, [from, to]] of Object.entries(track.props)) {
          track.target[key] = from + (to - from) * factor;
        }
      }
    }
  };
}

module.exports = {
  createTimeline,
  renderCanvasToVideo
};
