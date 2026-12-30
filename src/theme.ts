export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;
export const FPS = 30;
export const DURATION_IN_FRAMES = 900;

export const COLORS = {
  paper: '#f1eee6',
  cream: '#fefdf7',
  panel: '#fdfaf5',
  panelAlt: '#faf6ee',
  titleBar: '#fffaf3',
  trackBg: '#f6f2e8',
  ink: '#2b211c',
  inkSoft: '#594b42',
  inkMuted: '#8d8075',
  inkLight: '#bbb0a4',
  mascot: '#d06952',
  mascotHi: '#e18269',
  mascotDark: '#b24f3a',
  gold: '#f4c84c',
  goldDeep: '#dfa930',
  goldSoft: '#fef2c4',
  teal: '#4db89f',
  tealDark: '#369982',
  tealMint: '#c8ecdc',
  lavender: '#d7cff0',
  lavenderWave: '#9d95cc',
  pink: '#f8dde6',
  pinkHot: '#f06292',
  sky: '#d9edf8',
  red: '#e2493b',
  redPlayhead: '#e35547',
  greenDone: '#79c993',
  stampGreen: '#5ca97b',
  tapeYellow: '#edcb63',
  phoneBlack: '#1d1917',
  trafficRed: '#eb7d6d',
  trafficYellow: '#f2ca52',
  trafficGreen: '#7ec495',
} as const;

export const FONTS = {
  ui: '"ZCOOL KuaiLe", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif',
  sans: '"Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif',
  comic: '"ZCOOL KuaiLe", "Noto Sans SC", "Microsoft YaHei", "SimHei", sans-serif',
  mono: '"JetBrains Mono", "Consolas", "Courier New", monospace',
  hand: '"Patrick Hand", "Comic Sans MS", "Segoe Print", "Noto Sans SC", cursive',
} as const;

// Measured layout geometry (1920 x 1080 editor space)
export const LAYOUT = {
  outer: { x: 18, y: 12, w: 1884, h: 1056, r: 22 },
  topBar: { x: 18, y: 12, w: 1884, h: 72 },
  leftPanel: { x: 38, y: 102, w: 380, h: 468, r: 18 },
  phone: { x: 813, y: 98, w: 294, h: 446, r: 44, bezel: 11 },
  rightPanel: { x: 1500, y: 102, w: 380, h: 468, r: 18 },
  timeline: { x: 38, y: 590, w: 1842, h: 462, r: 18 },
  // Timeline internal coordinates (relative to full canvas)
  rulerY: 660,
  rulerStartX: 152,
  pxPerSec: 106, // 0:00 at 152, 0:16 at 152 + 16*106 = 1848!
  trackHeadersX: 52,
  trackHeaderW: 66,
  textTrackY: 678,
  textTrackH: 48,
  videoTrackY: 738,
  videoTrackH: 108,
  audioTrackY: 862,
  audioTrackH: 66,
  beatY: 942,
} as const;

export const secToX = (sec: number): number => LAYOUT.rulerStartX + sec * LAYOUT.pxPerSec;

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const invLerp = (a: number, b: number, v: number): number =>
  a === b ? 0 : clamp((v - a) / (b - a), 0, 1);

export const smoothRange = (frame: number, start: number, end: number): number => {
  const t = invLerp(start, end, frame);
  return t * t * (3 - 2 * t);
};

export const easeOutCubic = (t: number): number => {
  const u = clamp(t);
  return 1 - (1 - u) ** 3;
};

export const easeInOutCubic = (t: number): number => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
};

export const easeOutBack = (t: number, overshoot = 1.70158): number => {
  const u = clamp(t);
  const c3 = overshoot + 1;
  return 1 + c3 * (u - 1) ** 3 + overshoot * (u - 1) ** 2;
};

export const easeInCubic = (t: number): number => {
  const u = clamp(t);
  return u * u * u;
};

export const popScale = (frame: number, start: number, duration = 12, overshoot = 2.0): number => {
  if (frame < start) return 0;
  return easeOutBack(invLerp(start, start + duration, frame), overshoot);
};

export const seededRand = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

export const formatTimecode = (frame: number): string => {
  const f = Math.max(0, Math.floor(frame));
  const ff = f % FPS;
  const totalSec = Math.floor(f / FPS);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(hh)}:${p(mm)}:${p(ss)}:${p(ff)}`;
};
