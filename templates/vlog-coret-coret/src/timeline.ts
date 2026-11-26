import edit from '../edit.json';

export const fps = 30;
export const frames = (seconds: number) => Math.round(seconds * fps);
type Options = { freeze?: number; gain?: number; zoom?: number };
export type Shot = {
  id: string;
  sourceIn: number;
  from: number;
  duration: number;
  mood: string;
};
export type Graphic = [id: string, offset: number, seconds: number, style: string, text?: string];
export type Effect = [id: string, offset: number, file: string, volume: number];
type CaptionRow = [id: string, start: number, end: number, text: string];

let cursor = 0;
export const shots = (edit.shots as [string, number, number, string, Options?][]).map(
  ([id, start, end, mood, options]) => {
    const duration = frames(end) - frames(start) + frames(options?.freeze ?? 0);
    const shot = { id, sourceIn: frames(start), from: cursor, duration, mood };
    cursor += duration;
    return shot;
  },
);

export const durationInFrames = cursor;
export const graphics = edit.graphics as Graphic[];
export const effects = edit.effects as Effect[];
export const captions = edit.captions as CaptionRow[];
export const byId = Object.fromEntries(shots.map((shot) => [shot.id, shot]));
