export const fps = 30;
export const width = 1080;
export const height = 1920;

// Positions are frames in the original To. X performance, at 30 fps.
export const edits = {
  LastLight: {
    name: 'last-light',
    start: 3605,
    end: 4254,
    cuts: [3605, 3679, 3716, 3827, 3901, 4013, 4087, 4161, 4198],
  },
  CutTheSignal: {
    name: 'cut-the-signal',
    start: 3066,
    end: 3679,
    cuts: [3066, 3141, 3215, 3289, 3307, 3326, 3345, 3363, 3382, 3400,
      3419, 3437, 3456, 3475, 3493, 3512, 3530, 3549, 3567, 3586, 3605],
  },
  UnsentLetter: {
    name: 'unsent-letter',
    start: 1823,
    end: 2528,
    cuts: [1823, 1896, 1971, 2046, 2120, 2194, 2268, 2343, 2417, 2491],
  },
};
