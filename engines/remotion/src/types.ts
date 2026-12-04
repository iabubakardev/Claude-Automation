export type CaptionMode = 'lower' | 'minimal' | 'word-highlight' | 'none';
export type Transition = 'crossfade' | 'cut';
export type Overlay = 'vignette' | 'grain' | 'waveform' | 'none';
export type Grade = 'none' | 'warm' | 'cool' | 'punchy' | 'bw';

export type StyleConfig = {
  captions: CaptionMode;
  transition: Transition;
  kenBurns: boolean;
  overlay: Overlay;
  font: string;
  accent: string;
  letterbox: boolean;
  grade: Grade;
};

export type Word = { text: string; start: number; end: number };

export type Scene = {
  id: number;
  start: number;
  end: number;
  text: string;
  query?: string;
  media?: 'video' | 'image';
  asset?: string; // path relative to the project folder (served as public dir)
  assetDuration?: number; // seconds, for videos
  headline?: string; // optional on-screen text for this scene
};

export type Timeline = {
  name: string;
  style: string;
  fps: number;
  width: number;
  height: number;
  duration: number;
  audio: string;
  title?: string;
  styleConfig: StyleConfig;
  scenes: Scene[];
  words: Word[];
};

export const defaultTimeline: Timeline = {
  name: 'preview',
  style: 'documentary',
  fps: 30,
  width: 1920,
  height: 1080,
  duration: 5,
  audio: '',
  styleConfig: {
    captions: 'lower',
    transition: 'crossfade',
    kenBurns: true,
    overlay: 'vignette',
    font: 'Inter',
    accent: '#FFD166',
    letterbox: false,
    grade: 'none',
  },
  scenes: [],
  words: [],
};
