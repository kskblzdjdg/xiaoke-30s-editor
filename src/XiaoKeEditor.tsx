import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  clamp,
  COLORS,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  FONTS,
  invLerp,
  LAYOUT,
  lerp,
  popScale,
  secToX,
  seededRand,
  smoothRange,
} from './theme';
import {
  ASSET_CARD_CENTERS,
  EditorShell,
  EditorState,
  LeftTab,
  SLIDER_GEOM,
  TEXT_CARD_CENTERS,
  TRANS_CARD_CENTERS,
} from './components/EditorShell';
import { ClipKind, renderClipArt } from './components/ClipsArt';
import { ArmStretch, Mascot, MascotEye, SunglassesMode } from './components/Mascot';
import {
  ComicWord,
  ConfettiLayer,
  CtrlZKeycap,
  GlitchBurstOverlay,
  HandPencil,
  StampBadge,
  TrashCan,
} from './components/ComicFx';
import { TerminalIntro } from './components/TerminalIntro';
import { FinaleNote } from './components/FinaleNote';

// Smooth camera keyframe interpolation
const CAMERA_KEYS: { f: number; zoom: number; cx: number; cy: number }[] = [
  { f: 0, zoom: 1, cx: 960, cy: 540 },
  { f: 56, zoom: 1, cx: 960, cy: 540 },
  { f: 74, zoom: 1.12, cx: 680, cy: 500 },
  { f: 118, zoom: 1.06, cx: 880, cy: 530 },
  { f: 168, zoom: 1.18, cx: 870, cy: 580 },
  { f: 245, zoom: 1.18, cx: 870, cy: 580 },
  { f: 270, zoom: 1.14, cx: 680, cy: 510 },
  { f: 356, zoom: 1.14, cx: 740, cy: 530 },
  { f: 378, zoom: 1.24, cx: 780, cy: 510 },
  { f: 458, zoom: 1.24, cx: 780, cy: 510 },
  { f: 472, zoom: 1.24, cx: 1220, cy: 480 },
  { f: 590, zoom: 1.24, cx: 1220, cy: 480 },
  { f: 610, zoom: 1.04, cx: 960, cy: 540 },
  { f: 694, zoom: 1.04, cx: 960, cy: 540 },
  { f: 712, zoom: 1.22, cx: 1240, cy: 470 },
  { f: 792, zoom: 1.22, cx: 1240, cy: 470 },
  { f: 806, zoom: 1.0, cx: 960, cy: 540 },
  { f: 900, zoom: 1.0, cx: 960, cy: 540 },
];

const getCamera = (frame: number) => {
  for (let i = 0; i < CAMERA_KEYS.length - 1; i++) {
    const a = CAMERA_KEYS[i];
    const b = CAMERA_KEYS[i + 1];
    if (frame >= a.f && frame <= b.f) {
      const t = easeInOutCubic(invLerp(a.f, b.f, frame));
      return {
        zoom: lerp(a.zoom, b.zoom, t),
        cx: lerp(a.cx, b.cx, t),
        cy: lerp(a.cy, b.cy, t),
      };
    }
  }
  return CAMERA_KEYS[CAMERA_KEYS.length - 1];
};

// Map outer perimeter fraction (0..1) to (x, y) for the yellow pencil
const outerPoint = (t: number) => {
  const { x, y, w, h } = LAYOUT.outer;
  const p = 2 * (w + h);
  let d = clamp(t) * p;
  if (d <= w) return { x: x + d, y };
  d -= w;
  if (d <= h) return { x: x + w, y: y + d };
  d -= h;
  if (d <= w) return { x: x + w - d, y: y + h };
  d -= w;
  return { x, y: y + h - d };
};

const timelinePoint = (t: number) => {
  const { x, y, w, h } = LAYOUT.timeline;
  const p = 2 * (w + h);
  let d = clamp(t) * p;
  if (d <= w) return { x: x + d, y };
  d -= w;
  if (d <= h) return { x: x + w, y: y + d };
  d -= h;
  if (d <= w) return { x: x + w - d, y: y + h };
  d -= w;
  return { x, y: y + h - d };
};

export const XiaoKeEditor: React.FC = () => {
  const frame = useCurrentFrame();

  // ---- 1. UI intro timings ----
  const outerDraw = easeInOutCubic(invLerp(20, 32, frame));
  const leftPanelIn = easeOutBack(invLerp(28, 36, frame), 1.5);
  const phoneIn = easeOutBack(invLerp(29, 38, frame), 1.6);
  const rightPanelIn = easeOutBack(invLerp(36, 44, frame), 1.5);
  const timelineDraw = easeInOutCubic(invLerp(38, 48, frame));
  const uiContentIn = smoothRange(frame, 29, 35);

  const pencilVisible = frame >= 21 && frame <= 48;
  const pencilPos = frame <= 32 ? outerPoint(outerDraw) : timelinePoint(timelineDraw);

  // ---- 2. Left Tab ----
  let leftTab: LeftTab = 'assets';
  if (frame >= 260 && frame < 360) leftTab = 'transitions';
  if (frame >= 360) leftTab = 'text';

  // ---- 3. Clips placement & trimming ----
  const deadAirRemoved = frame >= 224;
  const deadAirSnapT = easeOutBack(invLerp(226, 242, frame), 1.4);
  const deadAirWidthPx = 1.9 * LAYOUT.pxPerSec; // 201px

  const placedClips = {
    night: frame >= 75,
    ramen1: frame >= 92,
    deadAir: frame < 92 ? 0 : frame < 216 ? 1 : clamp(1 - invLerp(222, 230, frame)),
    deadAirFallY: frame >= 216 ? easeInOutCubic(invLerp(216, 226, frame)) * 185 : 0,
    deadAirRotate: frame >= 216 ? invLerp(216, 226, frame) * -28 : 0,
    ramen2: frame >= 92,
    ramen2Shift: deadAirRemoved ? deadAirSnapT * deadAirWidthPx : 0,
    shiba: frame >= 106,
    shibaShift: deadAirRemoved ? deadAirSnapT * deadAirWidthPx : 0,
    disco: frame >= 120,
    discoShift: deadAirRemoved ? deadAirSnapT * deadAirWidthPx : 0,
  };

  // Dragged flying assets
  let draggedAsset: ClipKind | undefined;
  let flyingAsset: { kind: ClipKind; x: number; y: number; rot: number; scale: number } | undefined;
  if (frame >= 64 && frame < 75) {
    draggedAsset = 'night';
    const t = easeInOutCubic(invLerp(64, 75, frame));
    flyingAsset = {
      kind: 'night',
      x: lerp(ASSET_CARD_CENTERS.night.x, secToX(1.2), t),
      y: lerp(ASSET_CARD_CENTERS.night.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 50,
      rot: Math.sin(t * Math.PI) * -12,
      scale: lerp(0.95, 1.05, t),
    };
  } else if (frame >= 79 && frame < 92) {
    draggedAsset = 'ramen';
    const t = easeInOutCubic(invLerp(79, 92, frame));
    flyingAsset = {
      kind: 'ramen',
      x: lerp(ASSET_CARD_CENTERS.ramen.x, secToX(3.5), t),
      y: lerp(ASSET_CARD_CENTERS.ramen.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 90,
      rot: Math.sin(t * Math.PI) * 14,
      scale: 0.9,
    };
  } else if (frame >= 94 && frame < 106) {
    draggedAsset = 'shiba';
    const t = easeInOutCubic(invLerp(94, 106, frame));
    flyingAsset = {
      kind: 'shiba',
      x: lerp(ASSET_CARD_CENTERS.shiba.x, secToX(7.2), t),
      y: lerp(ASSET_CARD_CENTERS.shiba.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 120,
      rot: lerp(-18, 8, t),
      scale: 0.85,
    };
  } else if (frame >= 108 && frame < 120) {
    draggedAsset = 'disco';
    const t = easeInOutCubic(invLerp(108, 120, frame));
    flyingAsset = {
      kind: 'disco',
      x: lerp(ASSET_CARD_CENTERS.disco.x, secToX(9.8), t),
      y: lerp(ASSET_CARD_CENTERS.disco.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 140,
      rot: lerp(14, -6, t),
      scale: 0.85,
    };
  }

  // ---- 4. Transitions ----
  let draggedTrans: 'rotate' | 'flip' | 'glitch' | undefined;
  let flyingBadge: { type: 'rotate' | 'flip' | 'glitch'; x: number; y: number } | undefined;
  const transPlaced = {
    rotate: frame >= 280,
    flip: frame >= 312,
    glitch: frame >= 344,
  };
  if (frame >= 266 && frame < 280) {
    draggedTrans = 'rotate';
    const t = easeInOutCubic(invLerp(266, 280, frame));
    flyingBadge = {
      type: 'rotate',
      x: lerp(TRANS_CARD_CENTERS.rotate.x, secToX(2.45), t),
      y: lerp(TRANS_CARD_CENTERS.rotate.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 80,
    };
  } else if (frame >= 292 && frame < 312) {
    draggedTrans = 'flip';
    const t = easeInOutCubic(invLerp(292, 312, frame));
    flyingBadge = {
      type: 'flip',
      x: lerp(TRANS_CARD_CENTERS.flip.x, secToX(5.35), t),
      y: lerp(TRANS_CARD_CENTERS.flip.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 230,
    };
  } else if (frame >= 332 && frame < 344) {
    draggedTrans = 'glitch';
    const t = easeInOutCubic(invLerp(332, 344, frame));
    flyingBadge = {
      type: 'glitch',
      x: lerp(TRANS_CARD_CENTERS.glitch.x, secToX(7.7), t),
      y: lerp(TRANS_CARD_CENTERS.glitch.y, LAYOUT.videoTrackY + 54, t) - Math.sin(t * Math.PI) * 180,
    };
  }

  // ---- 5. Playhead position (timeline seconds) ----
  let playheadSec = 0;
  if (frame < 75) playheadSec = 0;
  else if (frame < 155) playheadSec = 0.05;
  else if (frame < 175) playheadSec = lerp(0.05, 4.45, easeInOutCubic(invLerp(155, 175, frame)));
  else if (frame < 245) playheadSec = 4.45;
  else if (frame < 275) playheadSec = lerp(4.45, 3.8, easeInOutCubic(invLerp(245, 275, frame)));
  else if (frame < 292) playheadSec = lerp(3.8, 2.35, easeInOutCubic(invLerp(275, 292, frame)));
  else if (frame < 322) playheadSec = lerp(2.35, 3.2, easeInOutCubic(invLerp(292, 322, frame)));
  else if (frame < 338) playheadSec = lerp(3.2, 5.45, easeInOutCubic(invLerp(322, 338, frame)));
  else if (frame < 362) playheadSec = lerp(5.45, 7.8, easeInOutCubic(invLerp(338, 362, frame)));
  else if (frame < 385) playheadSec = lerp(7.8, 6.2, easeInOutCubic(invLerp(362, 385, frame)));
  else if (frame < 466) playheadSec = lerp(6.2, 6.65, easeInOutCubic(invLerp(385, 466, frame)));
  else if (frame < 610) playheadSec = lerp(6.65, 9.8, easeInOutCubic(invLerp(466, 610, frame)));
  else if (frame < 695) playheadSec = lerp(7.8, 10.2, (invLerp(610, 695, frame)));
  else if (frame < 800) playheadSec = 10.35;
  else playheadSec = 10.35;

  // ---- 6. Phone clip & overlays ----
  let phoneClip: ClipKind = 'night';
  let phoneBlurryFocus = false;
  let phoneTransType: 'none' | 'rotate' | 'flip' | 'glitch' = 'none';
  let phoneTransProgress = 1;

  if (frame >= 162 && frame < 224) {
    phoneClip = 'ramen';
    phoneBlurryFocus = frame >= 173 && frame < 224;
  } else if (frame >= 224 && frame < 280) {
    phoneClip = 'ramen';
  } else if (frame >= 280 && frame < 292) {
    phoneClip = 'night';
  } else if (frame >= 292 && frame < 326) {
    phoneClip = 'ramen';
    phoneTransType = 'rotate';
    phoneTransProgress = easeOutCubic(invLerp(292, 306, frame));
  } else if (frame >= 326 && frame < 344) {
    phoneClip = 'shiba';
    phoneTransType = 'flip';
    phoneTransProgress = easeInOutCubic(invLerp(326, 338, frame));
  } else if (frame >= 344 && frame < 362) {
    phoneClip = 'shiba';
  } else if (frame >= 362 && frame < 466) {
    phoneClip = 'shiba';
  } else if (frame >= 466 && frame < 800) {
    phoneClip = 'disco';
  } else if (frame >= 800) {
    // Finale highlight reel cycling cleanly inside phone!
    if (frame < 818) phoneClip = 'night';
    else if (frame < 834) phoneClip = 'ramen';
    else if (frame < 852) phoneClip = 'shiba';
    else phoneClip = 'disco';
  }

  // Glitch burst when playhead hits 故障 transition (frames 347..355)
  const glitchIntensity =
    frame >= 347 && frame <= 355 ? Math.sin(invLerp(347, 355, frame) * Math.PI) : 0;

  // Text clip + typo -> undo fix
  const textClipIn = smoothRange(frame, 368, 378);
  let textClipLabel = '';
  let phoneOverlayText = '';
  if (frame >= 378 && frame < 436) {
    const full = '前方高能频';
    const n = Math.min(full.length, Math.floor(invLerp(378, 405, frame) * full.length) + 1);
    phoneOverlayText = full.slice(0, n);
    textClipLabel = phoneOverlayText;
  } else if (frame >= 436 && frame < 466) {
    phoneOverlayText = '前方高能预警';
    textClipLabel = '前方高能预警';
  } else if (frame >= 834 && frame < 852) {
    phoneOverlayText = '前方高能预警';
    textClipLabel = '前方高能预警';
  } else if (frame >= 466) {
    textClipLabel = '前方高能预警';
  }

  // ---- 7. Adjustments ----
  const flashPct = frame < 474 ? 0 : lerp(0, 70, easeInOutCubic(invLerp(474, 502, frame)));
  const satOverflow = frame >= 512 && frame < 550;
  let satValue = 100;
  if (frame >= 504 && frame < 512) satValue = lerp(100, 220, invLerp(504, 512, frame));
  else if (frame >= 512 && frame < 550) satValue = 220;
  else if (frame >= 550 && frame < 562) satValue = lerp(220, 110, easeOutCubic(invLerp(550, 562, frame)));
  else if (frame >= 562) satValue = 110;
  const punchPct = frame < 562 ? 0 : lerp(0, 60, easeInOutCubic(invLerp(562, 588, frame)));

  // ---- 8. Beats & Export ----
  const beatMarkersProgress = invLerp(616, 668, frame);
  const beatPillHighlight = frame >= 614 && frame <= 650 ? 1 : 0;
  const phoneBeatPulse =
    punchPct > 10 && phoneClip === 'disco'
      ? Math.max(0, Math.sin((frame / 30) * 8.4)) ** 4
      : 0;

  let exportState: EditorState['exportState'] = 'idle';
  let exportPct = 0;
  if (frame >= 722 && frame < 770) {
    exportState = 'rendering';
    if (frame < 750) exportPct = lerp(0, 99, easeOutCubic(invLerp(722, 750, frame)));
    else exportPct = 99.99;
  } else if (frame >= 770) {
    exportState = 'done';
    exportPct = 100;
  }

  // ---- 9. Finale ----
  const finaleOverlay = smoothRange(frame, 796, 812);
  const finaleStampPop = popScale(frame, 858, 14, 2.0);

  // ---- 10. Mascot 小克 Choreography ----
  let mx = 310;
  let mFootY = 668;
  let mScaleX = 1;
  let mScaleY = 1;
  let mRot = 0;
  let mEye: MascotEye = 'normal';
  let mShades: SunglassesMode = 'none';
  let mShadesOffY = 0;
  let mWalk = 0;
  let mLeftUp = 0;
  let mRightUp = 0;
  let mWave = 0;
  let mLeftStretch: ArmStretch | undefined;
  let mRightStretch: ArmStretch | undefined;
  let mBubble: string | undefined;
  let mBubbleScale = 1;
  let mBubbleOffX = 0;
  let mDust = 0;
  let mQuestion = 0;
  let mascotVisible = frame >= 45;

  if (frame >= 45 && frame < 58) {
    // Pops out of titlebar & hops onto timeline!
    const t = easeInOutCubic(invLerp(45, 56, frame));
    mx = lerp(290, 310, t);
    mFootY = lerp(160, 668, t) - Math.sin(t * Math.PI) * 70;
    mScaleX = t > 0.85 ? 1.15 : 0.94;
    mScaleY = t > 0.85 ? 0.86 : 1.08;
    mDust = invLerp(53, 62, frame);
  } else if (frame >= 58 && frame < 130) {
    // Dragging all 4 clips
    mx = 312;
    mFootY = 668;
    mEye = frame < 114 ? 'sparkle' : 'happy';
    if (frame < 78) {
      mBubble = '开工!';
      mBubbleScale = popScale(frame, 58, 9, 1.8);
      mBubbleOffX = 64;
    }
    if (flyingAsset) {
      mLeftStretch = { tx: flyingAsset.x, ty: flyingAsset.y, bend: -55 };
    } else if (frame >= 112 && frame < 126) {
      mLeftUp = 1;
      mRightUp = 1;
      mFootY = 668 - Math.abs(Math.sin((frame - 112) * 0.5)) * 18;
    }
  } else if (frame >= 130 && frame < 260) {
    // Trimming dead air
    mx = 338;
    mFootY = 736;
    if (frame < 194) {
      mEye = frame >= 170 ? 'focused' : 'normal';
    } else if (frame < 218) {
      mEye = 'focused';
      const snip1 = invLerp(195, 204, frame);
      const snip2 = invLerp(206, 216, frame);
      const snipWave = Math.abs(Math.sin(frame * 0.9));
      const cutX = frame < 205 ? secToX(4.15) : secToX(6.05);
      mRightStretch = {
        tx: lerp(mx + 120, cutX, frame < 205 ? easeOutCubic(snip1) : easeOutCubic(snip2)),
        ty: LAYOUT.videoTrackY + 54,
        bend: -30,
        tip: 'scissors',
        snip: snipWave,
      };
    } else if (frame >= 244 && frame < 260) {
      mEye = 'happy';
      mBubble = '清爽!';
      mBubbleScale = popScale(frame, 244, 10, 1.9);
      mLeftStretch = { tx: 224, ty: 128, bend: -45 };
    } else {
      mEye = 'happy';
    }
  } else if (frame >= 260 && frame < 362) {
    // Transition dragging
    mx = 340;
    mFootY = 736;
    mEye = 'normal';
    if (flyingBadge) {
      mLeftStretch = { tx: flyingBadge.x, ty: flyingBadge.y, bend: -40 };
      mEye = 'sparkle';
    }
    if (frame >= 302 && frame < 316) {
      mLeftUp = 1;
      mRightUp = 1;
      mEye = 'happy';
    }
  } else if (frame >= 362 && frame < 466) {
    // Text typo & Ctrl+Z stomp
    if (frame < 382) {
      mx = 340;
      mFootY = 736;
      const t = easeInOutCubic(invLerp(362, 376, frame));
      mLeftStretch = {
        tx: lerp(TEXT_CARD_CENTERS.title.x, secToX(6.2), t),
        ty: lerp(TEXT_CARD_CENTERS.title.y, LAYOUT.textTrackY + 24, t),
        bend: -35,
      };
    } else {
      const walkT = easeInOutCubic(invLerp(382, 412, frame));
      mx = lerp(340, 488, walkT);
      mWalk = frame < 412 ? frame * 0.45 : 0;
      mFootY = 736;
      if (frame >= 406 && frame < 424) {
        mQuestion = popScale(frame, 406, 9, 2.0);
        mEye = 'flat';
      }
      if (frame >= 424 && frame < 444) {
        const jump = Math.sin(invLerp(424, 444, frame) * Math.PI);
        mFootY = 736 - jump * 62 + (frame >= 434 ? 22 : 0);
        mEye = frame >= 436 ? 'happy' : 'focused';
      }
      if (frame >= 444) {
        mEye = 'happy';
        mDust = invLerp(444, 456, frame);
      }
    }
  } else if (frame >= 466 && frame < 610) {
    // Adjustment sliders
    mx = lerp(488, 690, easeInOutCubic(invLerp(466, 478, frame)));
    mFootY = 740;
    if (frame < 504) {
      mEye = 'sparkle';
      const knobX = SLIDER_GEOM.x0 + (flashPct / 100) * SLIDER_GEOM.w;
      mRightStretch = {
        tx: knobX,
        ty: SLIDER_GEOM.flashY,
        bend: -40,
        tip: flashPct > 65 ? 'sparkle' : 'hand',
      };
    } else if (frame < 550) {
      mEye = satOverflow ? 'flat' : 'sparkle';
      mShades = satOverflow ? 'onEyes' : 'none';
      const ratio = satOverflow ? 1 : (satValue - 50) / 170;
      const knobX = SLIDER_GEOM.x0 + ratio * SLIDER_GEOM.w;
      mRightStretch = { tx: knobX, ty: SLIDER_GEOM.satY, bend: -20 };
      if (satOverflow && frame >= 522) {
        mBubble = '……太亮了';
        mBubbleScale = popScale(frame, 522, 10, 1.7);
        mBubbleOffX = -32;
      }
    } else if (frame < 564) {
      mShades = 'onEyes';
      const ratio = (satValue - 50) / 170;
      const knobX = SLIDER_GEOM.x0 + ratio * SLIDER_GEOM.w;
      mRightStretch = { tx: knobX, ty: SLIDER_GEOM.satY, bend: -20 };
    } else if (frame < 592) {
      mShades = 'onForehead';
      mEye = 'happy';
      const knobX = SLIDER_GEOM.x0 + (punchPct / 100) * SLIDER_GEOM.w;
      mRightStretch = { tx: knobX, ty: SLIDER_GEOM.punchY, bend: -15 };
    } else {
      mShades = 'onForehead';
      mEye = 'happy';
      mLeftUp = 1;
      mRightUp = 1;
      mBubble = '稳了';
      mBubbleScale = popScale(frame, 594, 10, 1.9);
    }
  } else if (frame >= 610 && frame < 698) {
    // Beat sync marker pulling
    mShades = 'onForehead';
    mEye = 'happy';
    const marchT = invLerp(618, 690, frame);
    mx = lerp(740, 1040, Math.sin(marchT * Math.PI * 0.5));
    mWalk = frame * 0.4;
    mFootY = 858 - Math.abs(Math.sin(frame * 0.35)) * 12;
    if (frame >= 614 && frame < 668) {
      mRightStretch = { tx: 1698, ty: LAYOUT.audioTrackY + 34, bend: -45 };
    } else {
      mLeftUp = 1;
      mRightUp = 1;
    }
  } else if (frame >= 698 && frame < 796) {
    // Export press + 99.99% wait + BONK!
    mx = 1320;
    mFootY = 740;
    mShades = 'onForehead';
    if (frame < 752) {
      mEye = 'sparkle';
      mRightStretch = { tx: 1756, ty: 56, bend: -28 };
    } else if (frame < 770) {
      mEye = 'flat';
      mBubble = '……';
      mBubbleScale = popScale(frame, 754, 8, 1.5);
    } else {
      // BONK! jump + shades slam down then back on forehead
      const bonkT = invLerp(770, 782, frame);
      mShades = bonkT < 0.7 ? 'onEyes' : 'onForehead';
      mShadesOffY = bonkT < 0.3 ? -28 * (1 - bonkT / 0.3) : 0;
      mEye = 'happy';
      mLeftUp = 1;
      mRightUp = 1;
      const j = Math.sin(bonkT * Math.PI);
      mFootY = 740 - j * 34;
      mScaleX = bonkT > 0.75 ? 1.12 : 1;
      mScaleY = bonkT > 0.75 ? 0.88 : 1;
      mDust = invLerp(774, 788, frame);
    }
  } else if (frame >= 796) {
    // Finale happy wave!
    mx = lerp(1320, 1520, easeInOutCubic(invLerp(796, 818, frame)));
    mFootY = 928;
    mShades = 'onForehead';
    mEye = 'happy';
    mRightUp = 1;
    mWave = Math.sin((frame - 810) * 0.28) * 16;
  }

  // Camera zoom/pan transform
  const cam = getCamera(frame);
  const camShake =
    glitchIntensity > 0.1
      ? (seededRand(frame * 17) - 0.5) * 16 * glitchIntensity
      : frame >= 224 && frame < 232
      ? Math.sin(frame * 2.5) * 5
      : frame >= 772 && frame < 780
      ? Math.sin(frame * 2.8) * 7
      : 0;

  // Trash can animation during cut
  const trashVisible = frame >= 216 && frame <= 248;
  const trashY =
    frame < 224
      ? lerp(1180, 960, easeOutBack(invLerp(216, 224, frame), 1.4))
      : frame > 238
      ? lerp(960, 1180, easeInOutCubic(invLerp(238, 248, frame)))
      : 960;
  const trashLid = frame >= 218 && frame < 226 ? 1 : 0;
  const trashShake = frame >= 226 && frame < 240 ? 1 - invLerp(226, 240, frame) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.paper, overflow: 'hidden' }}>
      {/* Procedural upbeat BGM + frame-exact cartoon SFX */}
      <Audio src={staticFile('soundtrack.mp3')} volume={1} />

      {/* Camera-transformed editor stage */}
      <div
        style={{
          position: 'absolute',
          width: CANVAS_WIDTH,
          height: CANVAS_HEIGHT,
          transformOrigin: '0 0',
          transform: `translate(${CANVAS_WIDTH / 2 + camShake}px, ${CANVAS_HEIGHT / 2}px) scale(${cam.zoom}) translate(${-cam.cx}px, ${-cam.cy}px)`,
        }}
      >
        <EditorShell
          state={{
            frame,
            outerDraw,
            leftPanelIn,
            phoneIn,
            rightPanelIn,
            timelineDraw,
            uiContentIn,
            leftTab,
            draggedAsset,
            draggedTrans,
            placedClips,
            cutLineProgress: invLerp(198, 206, frame),
            audioIn: smoothRange(frame, 120, 130),
            transPlaced,
            textClipIn,
            textClipLabel,
            beatMarkersProgress,
            beatPillHighlight,
            playheadSec,
            isPlaying: frame >= 150 && frame < 700,
            flashPct,
            satValue,
            satOverflow,
            punchPct,
            speedLabel: '1.0x',
            phonePoweredOn: frame >= 75,
            phoneClip,
            phoneBlurryFocus,
            phoneTransType,
            phoneTransProgress,
            phoneOverlayText,
            phoneBeatPulse,
            exportState,
            exportPct,
            finaleOverlay,
            finaleStampPop,
          }}
        />

        {/* Flying dragged asset card */}
        {flyingAsset && (
          <div
              style={{
                position: 'absolute',
                left: flyingAsset.x - 76,
                top: flyingAsset.y - 44,
                width: 152,
                height: 88,
                borderRadius: 12,
                border: `3px solid ${COLORS.ink}`,
                overflow: 'hidden',
                transform: `rotate(${flyingAsset.rot}deg) scale(${flyingAsset.scale})`,
                boxShadow: '6px 10px 0 rgba(43,33,28,0.18)',
                pointerEvents: 'none',
                zIndex: 8,
              }}
          >
            {renderClipArt(flyingAsset.kind, { frame, width: 152, height: 88, compact: true })}
          </div>
        )}

        {/* Props, SFX, Mascot SVG overlay (above EditorShell veil & phone!) */}
        <svg
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', zIndex: 10 }}
        >
          {/* Dead-air comment bubble */}
          {frame >= 174 && frame < 216 && (
            <g transform={`translate(${secToX(5.1)}, 684) scale(${popScale(frame, 174, 10, 1.7)})`}>
              <rect x={-114} y={-28} width={228} height={50} rx={16} fill={COLORS.cream} stroke={COLORS.ink} strokeWidth={3} />
              <polygon points="-8,20 8,20 0,34" fill={COLORS.cream} stroke={COLORS.ink} strokeWidth={3} />
              <rect x={-9} y={14} width={18} height={8} fill={COLORS.cream} />
              <text x={0} y={6} textAnchor="middle" fill={COLORS.ink} fontSize={23} fontWeight={700} fontFamily={FONTS.sans}>
                这段在发呆 zzz
              </text>
            </g>
          )}

          {/* Giant Ctrl+Z keycap */}
          {frame >= 404 && frame < 466 && (
            <CtrlZKeycap
              x={488}
              y={882}
              press={frame >= 430 && frame < 442 ? 1 : 0}
              scale={popScale(frame, 404, 10, 1.6)}
            />
          )}

          {/* Trash can (centered on dead-air clip!) */}
          {trashVisible && <TrashCan x={secToX(5.15)} y={trashY} lidOpen={trashLid} clangShake={trashShake} />}

          {/* Flying transition badge */}
          {flyingBadge && (
            <g transform={`translate(${flyingBadge.x}, ${flyingBadge.y})`}>
              <circle r={22} fill={flyingBadge.type === 'rotate' ? '#ddd6f2' : flyingBadge.type === 'flip' ? '#d7f0e4' : '#f8dbe6'} stroke={COLORS.ink} strokeWidth={3} />
              <circle r={7} fill={COLORS.ink} opacity={0.45} />
            </g>
          )}

          {/* Main character 小克 */}
          {mascotVisible && (
            <Mascot
              x={mx}
              footY={mFootY}
              scaleX={mScaleX}
              scaleY={mScaleY}
              rotate={mRot}
              eye={mEye}
              sunglasses={mShades}
              sunglassesOffsetY={mShadesOffY}
              walkPhase={mWalk}
              leftArmUp={mLeftUp}
              rightArmUp={mRightUp}
              waveDeg={mWave}
              leftStretch={mLeftStretch}
              rightStretch={mRightStretch}
              saturated={satOverflow}
              bubble={mBubble}
              bubbleScale={mBubbleScale}
              bubbleOffsetX={mBubbleOffX}
              dustPuff={mDust}
              questionPop={mQuestion}
              frame={frame}
            />
          )}

          {/* Comic SFX popups */}
          {frame >= 198 && frame < 218 && (
            <ComicWord text="嘶!" x={secToX(4.2)} y={598} scale={popScale(frame, 198, 8, 2.1)} fill="#f3a6c0" size={56} />
          )}
          {frame >= 209 && frame < 228 && (
            <ComicWord text="嘶!" x={secToX(6.0)} y={598} scale={popScale(frame, 209, 8, 2.1)} fill="#f3a6c0" size={56} rotate={8} />
          )}
          {frame >= 226 && frame < 245 && (
            <ComicWord text="哐当!" x={secToX(6.65)} y={928} scale={popScale(frame, 226, 8, 2.0)} fill={COLORS.gold} size={62} />
          )}
          {frame >= 300 && frame < 322 && (
            <ComicWord text="空心入网!" x={620} y={448} scale={popScale(frame, 300, 10, 2.0)} fill="#7fd8c0" size={52} rotate={-5} />
          )}
          {frame >= 428 && frame < 450 && (
            <ComicWord text="撤销!" x={528} y={548} scale={popScale(frame, 428, 9, 2.1)} fill="#7fd8c0" size={56} rotate={-8} />
          )}
          {frame >= 450 && frame < 466 && (
            <StampBadge text="已修正" x={1276} y={322} scale={popScale(frame, 450, 9, 1.8)} rotate={-9} />
          )}
          {frame >= 512 && frame < 550 && (
            <ComicWord
              text="饱和度:拉满"
              x={1240 + Math.sin(frame * 1.9) * 5}
              y={186 + Math.cos(frame * 2.2) * 3}
              scale={popScale(frame, 512, 8, 1.9)}
              fill="#ff4da6"
              size={64}
              rotate={-4}
            />
          )}
          {frame >= 650 && frame < 688 && (
            <ComicWord text="卡点!" x={342} y={718} scale={popScale(frame, 650, 10, 2.0)} fill="#8cd97c" size={58} rotate={-7} />
          )}
          {frame >= 774 && frame < 796 && (
            <>
              <ComicWord text="叮!" x={1440} y={248} scale={popScale(frame, 774, 8, 2.1)} fill="#85de97" size={62} rotate={-8} />
              <ComicWord text="BONK!" x={1152} y={572} scale={popScale(frame, 772, 8, 2.2)} fill={COLORS.gold} size={58} rotate={-10} />
            </>
          )}

          {/* Yellow hand-drawn pencil during UI draw-on */}
          <HandPencil x={pencilPos.x} y={pencilPos.y} visible={pencilVisible} />
        </svg>

        {/* RGB Glitch burst */}
        <GlitchBurstOverlay intensity={glitchIntensity} frame={frame} />
      </div>

      {/* Finale sticky note (stays crisp & unscaled on top) */}
      <FinaleNote frame={frame} />

      {/* Confetti at export complete (in-stage) & finale (full-screen) */}
      <ConfettiLayer
        frame={frame}
        startFrame={770}
        count={76}
      />

      {/* Act 1 Terminal intro */}
      <TerminalIntro frame={frame} />
    </AbsoluteFill>
  );
};
