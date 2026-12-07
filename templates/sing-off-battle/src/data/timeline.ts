// Editable timeline for the sing-off battle Short (output seconds unless a value goes through o()).
// The 9:16 picture and its focus segments come from cutlist.json via prep/reframe.py (reframe-events.json).
// All on-screen copy is original Indonesian. Never put song lyrics or lyric translations on screen.
import events from './reframe-events.json';

export const FPS = 30;
export const fr = (s: number) => Math.round(s * FPS);
/** Source seconds (4K sing-off video) → output seconds. */
export const o = (src: number) => +(events.mainStartOut + src - events.mainSrc).toFixed(3);

export const VIDEO_S = events.videoFrames / FPS; // picture from clip-main.mp4
export const END_CARD_S = 2.0;
export const DURATION_FRAMES = events.videoFrames + fr(END_CARD_S);

export type Who = 'I' | 'R';
export const SINGER: Record<Who, { name: string; hex: string; rgb: string }> = {
  I: { name: 'INDAHKUS', hex: '#FF4FA3', rgb: '255,79,163' },
  R: { name: 'RZD', hex: '#41D9FF', rgb: '65,217,255' },
};

export type Segment = { from: number; to: number; mode: 'I' | 'R' | 'mid' | 'split'; kind?: string };
export const SEGMENTS = events.segments as Segment[];
export const WHIPS = events.whips.map((w) => w.at);
export const CUTS = events.cuts;
export const SONGS = events.songs;

export const T = {
  teaserEnd: events.mainStartOut, // 1.6: white flash into the VS split
  vsEnd: o(209.95),
  siapa: o(217.83), // "SIAPA?" behind INDAHKUS
  balas: o(222.2),
  dance: o(224.3), // dance-battle split
  danceEnd: o(228.6),
  hujan: o(231.5), // INDAHKUS solo, rain, "HUJAN" behind her
  hujanEnd: o(235.03),
  redEyes: o(237.1), // payoff of the cold open
  fashion: o(238.0),
  fashionBehindEnd: o(239.6),
  cutaway: 35.6, // black cutaway (beat-locked)
  cutaway2: 36.4,
  back: 37.2,
  cta: o(255.7),
  end: VIDEO_S,
};

/** Zoom-slams (camera scale kick) and RGB-split hits. */
export const ZOOM_SLAMS = [0, T.teaserEnd, o(209.95), T.siapa, T.dance, T.hujan, T.redEyes, T.fashion, T.back, T.cta];
export const RGB_HITS = [0, T.teaserEnd, T.redEyes, T.fashion, T.back];
/** Alternating Dutch tilt per bar through the FaSHioN section. */
export const TILT_RANGE: [number, number] = [T.fashion, T.cta];
export const BAR = 1.6;
export const LIGHT_LEAKS = [0.05, T.teaserEnd, ...SONGS.map((s) => s.at), T.dance, T.redEyes, T.back, T.cta];

// Kinetic captions: S() small wide-tracked line, M() big slammed word. Optional singer colour.
export type CapLine = { text: string; role: 'sub' | 'main' };
const S = (text: string): CapLine => ({ text, role: 'sub' });
const M = (text: string): CapLine => ({ text, role: 'main' });
export type CaptionCue = { id: string; from: number; to: number; lines: CapLine[]; who?: Who; preroll?: number };

export const CAPTIONS: CaptionCue[] = [
  { id: 'hook', from: 0, to: T.teaserEnd, lines: [S('SIAPA YANG'), M('MENANG?')], preroll: 7 },
  { id: 'sahut', from: o(211.6), to: o(213.0), lines: [S('SALING'), M('SAHUT')] },
  { id: 'jeda', from: o(214.6), to: o(216.4), lines: [S('NGGAK ADA'), M('JEDA')] },
  { id: 'giliran', from: T.siapa, to: T.siapa + 1.6, lines: [S('GILIRAN'), M('INDAHKUS')], who: 'I' },
  { id: 'balas', from: T.balas, to: T.dance, lines: [S('BALAS,'), M('RZD!')], who: 'R' },
  { id: 'galau', from: T.hujan + 0.4, to: T.hujanEnd - 0.4, lines: [S('TIBA-TIBA'), M('GALAU')] },
  { id: 'serius', from: T.redEyes, to: T.fashion, lines: [S('MODE SERIUS'), M('ON')], who: 'I' },
  { id: 'gaya', from: o(240.1), to: o(241.6), lines: [S('ADU'), M('GAYA')] },
  { id: 'liar', from: o(249.4), to: o(251.0), lines: [S('MAKIN'), M('LIAR')] },
  { id: 'akhir', from: o(252.6), to: o(254.2), lines: [S('SAMPAI'), M('DETIK AKHIR')] },
];

// Giant type composited behind the singer with the roto matte.
export type BehindCue = { text: string; from: number; to: number; y: number; size: number; who: Who; lines?: string[] };
export const BEHIND_TYPE: BehindCue[] = [
  { text: 'SIAPA?', from: T.siapa, to: T.balas, y: 380, size: 228, who: 'I' },
  { text: 'HUJAN', from: T.hujan, to: T.hujanEnd, y: 400, size: 236, who: 'I' },
  { text: 'FASHION', from: T.fashion, to: T.fashionBehindEnd, y: 410, size: 168, who: 'R' },
];
/** The matte clip (public/clip-fg.webm) starts at this output second. */
export const MATTE_START = 10.9;

export const CUTAWAY_WORDS = { first: 'GAK ADA', second: 'YANG NGALAH.' };

export const SPLITS = [
  { from: T.teaserEnd, to: T.vsEnd, sub: 'ROUND TERAKHIR' },
  { from: T.dance, to: T.danceEnd, sub: 'DANCE BATTLE' },
];

export const CTA = { from: T.cta, to: T.end, ask: 'KAMU TIM SIAPA?', reply: 'TULIS DI KOMEN' };
export const END_TITLE = 'SING-OFF';
export const END_CREDIT = 'Sumber: RZD — SING-OFF TIKTOK SONGS 26 vs INDAHKUS';
