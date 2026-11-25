// Editable cut list for the "To. X" teaser: Memoris promo-reel style + kinetic-lyric-mv layers.
// All times are output seconds. Source time = output + SOURCE_OFFSET (85.0 s, i.e. 1:25.0 in To. X.mp4).
// Every cut lands on a beat from analysis/beats-master.json (97.51 BPM, bar = 2.461 s).
// All on-screen copy is original Indonesian; no song lyrics are displayed.

export const FPS = 30;
export const DURATION_S = 38.5;
export const DURATION_FRAMES = Math.round(DURATION_S * FPS); // 1155
export const fr = (s: number) => Math.round(s * FPS);

export const T = {
  hook1: 0,
  hook2: 1.74,
  hook3: 3.6,
  reveal: 5.51, // chorus hit: invert flash, zoom-slam, RGB split, "TO. X" behind sua
  phoneIn: 7.94, // floating glass phone appears
  chat: 10.41, // first floating bubble
  typing: 17.83, // floating message bar
  send: 20.92,
  burst: 21.54, // bubbles burst into bokeh
  cutaway: 22.78, // hard cut to black: UDAH,
  enoughSlam: 23.4, // CUKUP.
  back: 24.01, // back to footage, "CUKUP" behind sua
  collage: 25.25,
  collageCaption: 27.73,
  collageBump: 30.21,
  cta: 32.67,
  end: 35.15,
  audioFadeStart: 37.0,
};

export const WHIP_CUTS = [T.collage, T.cta];
export const ZOOM_SLAMS = [0, T.hook2, T.reveal, T.back];
export const RGB_HITS = [T.reveal, T.back];
export const LIGHT_LEAKS = [0.05, 5.51, 7.94, 10.41, 12.87, 15.36, 17.83, 20.3, 24.01, 27.73, 30.21, 32.67];

// Kinetic-MV captions: 'sub' = small wide-tracked line, 'main' = big glowing slammed word.
export type CapLine = { text: string; role: 'sub' | 'main' };
const S = (text: string): CapLine => ({ text, role: 'sub' });
const M = (text: string): CapLine => ({ text, role: 'main' });

export type CaptionCue = {
  id: string;
  from: number;
  to: number;
  top?: CapLine[];
  bottom?: CapLine[];
  center?: CapLine[];
  preroll?: number; // frames of animation already elapsed at cue start
  trailingIcon?: 'headphones';
};

export const CAPTIONS: CaptionCue[] = [
  { id: 'hook1', from: T.hook1, to: T.hook2, top: [S('MASIH'), M('KEPIKIRAN')], bottom: [M('DIA?')], preroll: 8 },
  { id: 'hook2', from: T.hook2, to: T.hook3, top: [S('CAPEK')], bottom: [M('NGALAH'), S('TERUS?')] },
  { id: 'hook3', from: T.hook3, to: T.reveal, top: [S('UDAH WAKTUNYA')], bottom: [M('MOVE ON?')] },
  { id: 'pamit', from: T.send, to: T.cutaway, top: [S('SAATNYA'), M('PAMIT')] },
  { id: 'wajib', from: T.collageCaption, to: T.cta, center: [S('LAGU WAJIB BUAT'), M('MOVE ON')] },
  { id: 'cta', from: T.cta, to: T.end, top: [S('DENGERIN FULL')], bottom: [M('COVER-NYA')], trailingIcon: 'headphones' },
];

// Giant glowing type composited behind sua with the roto matte (kinetic-lyric-mv).
export const BEHIND_TYPE = [
  { text: 'TO. X', from: T.reveal, to: T.chat, y: 345, size: 300 },
  { text: 'CUKUP', from: T.back, to: T.collage, y: 345, size: 245 },
];

// Cutaway slams on black.
export const CUTAWAY_WORDS = { first: 'UDAH,', second: 'CUKUP.' };

// Floating phone the chats come out of (centre, in 1080x1920 frame space).
export const PHONE = { x: 862, y: 760, w: 300, h: 610 };
export const PHONE_TYPING: [number, number] = [16.6, 17.83];
export const PHONE_STATUS = { online: 'online', after: 'terakhir dilihat baru saja' };

// Floating chats around her head. z < 0 floats behind her (matte occludes it, blurred), z > 0 in front.
export type FloatMsg = { at: number; from: 'x' | 'me'; text: string; time: string; x: number; y: number; z: number; dx: number; dy: number };
export const FLOAT_CHAT: FloatMsg[] = [
  { at: 10.41, from: 'x', text: 'udah makan belum?', time: '21.02', x: 350, y: 440, z: -0.6, dx: -15, dy: -8 },
  { at: 11.64, from: 'x', text: 'besok aja ya?', time: '22.15', x: 720, y: 405, z: -0.35, dx: 12, dy: -8 },
  { at: 12.87, from: 'x', text: 'maaf, aku sibuk lagi', time: '23.41', x: 265, y: 730, z: 0.5, dx: -2, dy: -6 },
  { at: 14.11, from: 'me', text: 'gapapa, aku ngerti kok', time: '23.41', x: 800, y: 1185, z: 0.8, dx: 3, dy: -5 },
  { at: 15.36, from: 'me', text: 'aku yang nyesuaiin aja', time: '23.42', x: 290, y: 1300, z: 1, dx: -2, dy: -4 },
];

// Giant outline "X" turning slowly behind her through the chat section.
export const GIANT_X = { from: 9.9, to: 21.54, y: 640, size: 1250 };

export const TYPED_MESSAGE = 'To. X, makasih ya. aku pamit.';
export const INPUT_BAR = { x: 540, y: 1460 };
export const GLOW_CREDIT = { text: 'cover by sua', from: 6.1, to: 9.9, y: 1500 };
export const END_CREDIT = 'cover by sua · lagu asli TAEYEON';
