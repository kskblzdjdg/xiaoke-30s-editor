import React from 'react';
import {
  COLORS,
  FONTS,
  formatTimecode,
  invLerp,
  LAYOUT,
  lerp,
  popScale,
  secToX,
  seededRand,
  smoothRange,
} from '../theme';
import { ClipKind, renderClipArt } from './ClipsArt';
import { ComicWord } from './ComicFx';

export type LeftTab = 'assets' | 'transitions' | 'text';
export type ExportState = 'idle' | 'rendering' | 'done';

export interface EditorState {
  frame: number;
  // Intro draw-on progress (0..1)
  outerDraw: number;
  leftPanelIn: number;
  phoneIn: number;
  rightPanelIn: number;
  timelineDraw: number;
  uiContentIn: number;
  // Active tab & dimmed dragged cards
  leftTab: LeftTab;
  draggedAsset?: ClipKind;
  draggedTrans?: 'rotate' | 'flip' | 'glitch';
  // Timeline state
  placedClips: {
    night: boolean;
    ramen1: boolean;
    deadAir: number; // 0 = removed, 1 = present
    deadAirFallY: number;
    deadAirRotate: number;
    ramen2: boolean;
    ramen2Shift: number; // px offset before snapping left
    shiba: boolean;
    shibaShift: number;
    disco: boolean;
    discoShift: number;
  };
  cutLineProgress: number; // 0..1 scissor flash line on ramen clip
  audioIn: number; // 0..1
  transPlaced: { rotate: boolean; flip: boolean; glitch: boolean };
  textClipIn: number; // 0..1
  textClipLabel: string;
  beatMarkersProgress: number; // 0..1 (0 = hidden, 1 = all shown)
  beatPillHighlight: number; // 0..1
  playheadSec: number;
  isPlaying: boolean;
  // Adjustments
  flashPct: number; // 0..70
  satValue: number; // 100..220 (220 = 爆表!!)
  satOverflow: boolean;
  punchPct: number; // 0..60
  speedLabel: string;
  // Phone content
  phonePoweredOn: boolean;
  phoneClip: ClipKind;
  phoneBlurryFocus: boolean;
  phoneTransType?: 'none' | 'rotate' | 'flip' | 'glitch';
  phoneTransProgress: number; // 0..1
  phoneOverlayText: string;
  phoneBeatPulse: number; // 0..1
  // Export
  exportState: ExportState;
  exportPct: number; // 0..100 (or 99.99)
  // Finale overlay inside phone + soft veil
  finaleOverlay: number; // 0..1
  finaleStampPop: number; // 0..1
}

const ASSET_CARDS: { kind: ClipKind; label: string; dur: string }[] = [
  { kind: 'night', label: '夜景.mp4', dur: '2.4s' },
  { kind: 'ramen', label: '拉面.mp4', dur: '4.6s' },
  { kind: 'shiba', label: '柴犬.mov', dur: '2.4s' },
  { kind: 'disco', label: '小克蹦迪.mp4', dur: '2.8s' },
];

export const ASSET_CARD_CENTERS: Record<ClipKind, { x: number; y: number }> = {
  night: { x: 136, y: 230 },
  ramen: { x: 316, y: 230 },
  shiba: { x: 136, y: 368 },
  disco: { x: 316, y: 368 },
};

export const TRANS_CARD_CENTERS = {
  rotate: { x: 136, y: 215 },
  flip: { x: 316, y: 215 },
  glitch: { x: 136, y: 342 },
} as const;

export const TEXT_CARD_CENTERS = {
  title: { x: 228, y: 222 },
} as const;

export const SLIDER_GEOM = {
  x0: 1532,
  w: 316,
  flashY: 248,
  satY: 345,
  punchY: 441,
  speedY: 538,
} as const;

const TRANSITION_ITEMS = [
  { id: 'rotate', label: '旋转', bg: '#ddd6f2' },
  { id: 'flip', label: '翻页', bg: '#d7f0e4' },
  { id: 'glitch', label: '故障', bg: '#f8dbe6' },
  { id: 'zoom', label: '缩放', bg: '#d8edfb' },
  { id: 'slide', label: '滑动', bg: '#fdf1c4' },
  { id: 'dissolve', label: '溶解', bg: '#e9e4dc' },
] as const;

const TransitionIcon: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'rotate':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46">
          <path d="M 23 11 A 12 12 0 1 1 12 28" fill="none" stroke="#5f7a8a" strokeWidth={8} strokeLinecap="round" />
          <polygon points="10,19 20,24 10,31" fill="#5f7a8a" />
          <circle cx="23" cy="23" r="4" fill="#d7f0e4" />
        </svg>
      );
    case 'flip':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46">
          <rect x="11" y="9" width="22" height="28" rx={3} fill="#fffdf7" stroke={COLORS.ink} strokeWidth={2.5} />
          <path d="M 15 16 H 28 M 15 22 H 26 M 15 28 H 22" stroke={COLORS.ink} strokeWidth={2} strokeLinecap="round" />
          <polygon points="27,37 33,31 33,37" fill="#9cd4bd" stroke={COLORS.ink} strokeWidth={2} />
        </svg>
      );
    case 'glitch':
      return (
        <svg width="48" height="46" viewBox="0 0 48 46">
          <line x1="6" y1="15" x2="6" y2="31" stroke={COLORS.ink} strokeWidth={2.5} strokeLinecap="round" />
          <line x1="42" y1="15" x2="42" y2="31" stroke={COLORS.ink} strokeWidth={2.5} strokeLinecap="round" />
          <rect x="11" y="12" width="26" height="22" rx={5} fill="#c0b7ea" stroke={COLORS.ink} strokeWidth={2.5} />
          <line x1="18" y1="23" x2="24" y2="23" stroke={COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
          <line x1="29" y1="19" x2="29" y2="27" stroke={COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
        </svg>
      );
    case 'zoom':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46">
          <circle cx="20" cy="20" r="11" fill="#ffffff" stroke={COLORS.ink} strokeWidth={2.8} />
          <path d="M 20 15 V 25 M 15 20 H 25" stroke={COLORS.ink} strokeWidth={2.8} strokeLinecap="round" />
          <line x1="28" y1="28" x2="36" y2="36" stroke="#b5594c" strokeWidth={5.5} strokeLinecap="round" />
          <line x1="28" y1="28" x2="36" y2="36" stroke={COLORS.ink} strokeWidth={2} strokeLinecap="round" />
        </svg>
      );
    case 'slide':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46">
          <path d="M 6 16 H 13 M 4 23 H 12 M 6 30 H 13" stroke={COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
          <rect x="16" y="10" width="22" height="26" rx={5} fill="#4fc4b1" stroke={COLORS.ink} strokeWidth={2.6} />
          <path d="M 24 17 L 31 23 L 24 29" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg width="46" height="46" viewBox="0 0 46 46">
          <rect x="10" y="9" width="18" height="18" rx={4} fill="#9378e6" stroke={COLORS.ink} strokeWidth={2.4} />
          <rect
            x="20"
            y="19"
            width="18"
            height="18"
            rx={4}
            fill="#e9e4dc"
            fillOpacity={0.7}
            stroke={COLORS.ink}
            strokeWidth={2.2}
            strokeDasharray="3 3"
          />
        </svg>
      );
  }
};

const FilmstripClip: React.FC<{
  kind: ClipKind;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tileCount: number;
  frame: number;
  borderColor: string;
  opacity?: number;
  rotate?: number;
}> = ({ kind, x, y, w, h, label, tileCount, frame, borderColor, opacity = 1, rotate = 0 }) => {
  if (w < 8 || opacity <= 0.01) return null;
  const tileW = w / tileCount;
  const cid = `clip-${kind}-${Math.round(x)}-${Math.round(w)}`;
  return (
    <g transform={rotate ? `rotate(${rotate} ${x + w / 2} ${y + h / 2})` : undefined} opacity={opacity}>
      <defs>
        <clipPath id={cid}>
          <rect x={x} y={y} width={w} height={h} rx={12} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${cid})`}>
        {Array.from({ length: tileCount }).map((_, i) => (
          <g key={i} transform={`translate(${x + i * tileW}, ${y})`}>
            {renderClipArt(kind, {
              frame: Math.floor(frame * 0.2) + i * 18,
              width: tileW + 1,
              height: h,
              compact: true,
            })}
          </g>
        ))}
      </g>
      {/* Filmstrip pill label */}
      <rect x={x + 8} y={y + 8} width={Math.min(w - 16, label.length * 14 + 22)} height={26} rx={8} fill="#fefdf7" fillOpacity={0.92} />
      <text
        x={x + 17}
        y={y + 27}
        fill={COLORS.ink}
        fontSize={16}
        fontWeight={600}
        fontFamily={FONTS.sans}
      >
        {label}
      </text>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="none" stroke={borderColor} strokeWidth={3} />
    </g>
  );
};

export const EditorShell: React.FC<{ state: EditorState }> = ({ state }) => {
  const { frame } = state;

  // Clip geometry on timeline
  const nightX = secToX(0);
  const nightW = 2.4 * LAYOUT.pxPerSec; // 254px
  const ramen1X = nightX + nightW + 10;
  const ramen1W = 1.75 * LAYOUT.pxPerSec; // 185px
  const deadAirX = ramen1X + ramen1W;
  const deadAirW = 1.9 * LAYOUT.pxPerSec; // 201px
  const ramen2BaseX = deadAirX + deadAirW;
  const ramen2X = ramen2BaseX - state.placedClips.ramen2Shift;
  const ramen2W = 1.05 * LAYOUT.pxPerSec; // 111px
  const shibaX = ramen2BaseX + ramen2W + 10 - state.placedClips.shibaShift;
  const shibaW = 2.25 * LAYOUT.pxPerSec; // 238px
  const discoX = ramen2BaseX + ramen2W + 10 + shibaW + 10 - state.placedClips.discoShift;
  const discoW = 2.8 * LAYOUT.pxPerSec; // 297px

  const playheadX = secToX(state.playheadSec);

  // Outer perimeter length for pencil draw-on animation
  const outerPerim = 2 * (LAYOUT.outer.w + LAYOUT.outer.h);
  const timelinePerim = 2 * (LAYOUT.timeline.w + LAYOUT.timeline.h);

  // Phone internal screen geometry
  const scrX = LAYOUT.phone.x + LAYOUT.phone.bezel;
  const scrY = LAYOUT.phone.y + LAYOUT.phone.bezel;
  const scrW = LAYOUT.phone.w - LAYOUT.phone.bezel * 2;
  const scrH = LAYOUT.phone.h - LAYOUT.phone.bezel * 2;

  const satCss = state.satOverflow
    ? 'saturate(3.1) contrast(1.22) brightness(1.06)'
    : `saturate(${state.satValue / 100})`;
  const phoneScale = 1 + state.phoneBeatPulse * (state.punchPct / 100) * 0.14;

  const clipCount =
    (state.placedClips.night ? 1 : 0) +
    (state.placedClips.ramen1 ? 1 : 0) +
    (state.placedClips.shiba ? 1 : 0) +
    (state.placedClips.disco ? 1 : 0);

  const totalDurLabel =
    clipCount === 0
      ? '0:00.0'
      : state.placedClips.deadAir > 0.5
      ? '0:12.2'
      : frame >= 650
      ? '0:10.5'
      : '0:10.4';

  const activeTimecode = formatTimecode(frame);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Outer window background fill */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.outer.x,
          top: LAYOUT.outer.y,
          width: LAYOUT.outer.w,
          height: LAYOUT.outer.h,
          borderRadius: LAYOUT.outer.r,
          background: COLORS.paper,
          opacity: invLerp(20, 32, frame),
        }}
      />

      {/* Topbar background */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.topBar.x,
          top: LAYOUT.topBar.y,
          width: LAYOUT.topBar.w,
          height: LAYOUT.topBar.h,
          borderRadius: `${LAYOUT.outer.r}px ${LAYOUT.outer.r}px 0 0`,
          background: COLORS.titleBar,
          borderBottom: `3px solid ${COLORS.ink}`,
          opacity: state.uiContentIn,
          display: 'flex',
          alignItems: 'center',
          padding: '0 22px',
          boxSizing: 'border-box',
        }}
      >
        {/* Traffic lights */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {[COLORS.trafficRed, COLORS.trafficYellow, COLORS.trafficGreen].map((c, i) => (
            <div
              key={i}
              style={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: c,
                border: `2.5px solid ${COLORS.ink}`,
              }}
            />
          ))}
        </div>

        {/* Clapperboard icon */}
        <svg width="34" height="34" viewBox="0 0 36 36" style={{ marginLeft: 18 }}>
          <rect x="4" y="14" width="26" height="17" rx={3} fill="#e87f68" stroke={COLORS.ink} strokeWidth={2.5} />
          <g transform="rotate(-14 6 14)">
            <rect x="4" y="6" width="26" height="8" rx={2} fill="#fcfaf2" stroke={COLORS.ink} strokeWidth={2.5} />
            <path d="M 10 6 L 7 14 M 18 6 L 15 14 M 26 6 L 23 14" stroke={COLORS.ink} strokeWidth={2.5} />
          </g>
        </svg>

        <span
          style={{
            marginLeft: 12,
            fontFamily: FONTS.sans,
            fontSize: 28,
            fontWeight: 600,
            color: COLORS.ink,
            letterSpacing: 0.4,
          }}
        >
          小克剪辑_最终版_打死不改(3).mp4
        </span>

        {/* Center timecode pill */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <div
            style={{
              background: '#221c18',
              color: '#fdfaf5',
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 600,
              padding: '8px 26px',
              borderRadius: 10,
              letterSpacing: 2,
              minWidth: 184,
              textAlign: 'center',
            }}
          >
            {activeTimecode}
          </div>
        </div>

        <span
          style={{
            position: 'absolute',
            left: '57.6%',
            fontFamily: FONTS.sans,
            fontSize: 18,
            color: COLORS.inkMuted,
          }}
        >
          · 已自动保存
        </span>

        {/* Right badges & export button */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              padding: '6px 16px',
              borderRadius: 10,
              border: `2.8px solid ${COLORS.ink}`,
              background: COLORS.cream,
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 600,
              color: COLORS.ink,
            }}
          >
            1080p
          </div>

          <div
            style={{
              position: 'relative',
              width: 246,
              height: 48,
              borderRadius: 12,
              border: `3px solid ${COLORS.ink}`,
              background:
                state.exportState === 'done'
                  ? COLORS.greenDone
                  : state.exportState === 'rendering'
                  ? '#fbe48e'
                  : COLORS.teal,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              boxShadow: '0 3px 0 rgba(43,33,28,0.18)',
            }}
          >
            {state.exportState === 'rendering' && (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${Math.min(100, state.exportPct)}%`,
                  background: `repeating-linear-gradient(-45deg, ${COLORS.gold}, ${COLORS.gold} 14px, #f7d46c 14px, #f7d46c 28px)`,
                }}
              />
            )}
            <span
              style={{
                position: 'relative',
                fontFamily: FONTS.sans,
                fontSize: 23,
                fontWeight: 700,
                color: state.exportState === 'rendering' ? COLORS.ink : '#fefdf7',
                letterSpacing: 1,
              }}
            >
              {state.exportState === 'done'
                ? '完成 ✓'
                : state.exportState === 'rendering'
                ? `渲染中 ${state.exportPct === 99.99 ? '99.99' : Math.floor(state.exportPct)}%`
                : '⬆  导出'}
            </span>
          </div>
        </div>
      </div>

      {/* Left panel: 素材 / 转场 / 文字 */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.leftPanel.x,
          top: LAYOUT.leftPanel.y,
          width: LAYOUT.leftPanel.w,
          height: LAYOUT.leftPanel.h,
          borderRadius: LAYOUT.leftPanel.r,
          background: COLORS.panel,
          border: `3.2px solid ${COLORS.ink}`,
          boxShadow: '0 4px 0 rgba(43,33,28,0.08)',
          opacity: state.leftPanelIn,
          transform: `scale(${lerp(0.92, 1, state.leftPanelIn)})`,
          transformOrigin: 'center center',
          padding: 16,
          boxSizing: 'border-box',
        }}
      >
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
          {(
            [
              { id: 'assets', label: '素材' },
              { id: 'transitions', label: '转场' },
              { id: 'text', label: '文字' },
            ] as const
          ).map((tab) => {
            const active = state.leftTab === tab.id;
            return (
              <div
                key={tab.id}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 12,
                  border: `2.6px solid ${active ? COLORS.ink : COLORS.inkLight}`,
                  background: active ? COLORS.gold : '#f2ede2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONTS.sans,
                  fontSize: 20,
                  fontWeight: active ? 700 : 500,
                  color: active ? COLORS.ink : COLORS.inkMuted,
                }}
              >
                {tab.label}
              </div>
            );
          })}
        </div>

        {/* Assets tab content */}
        {state.leftTab === 'assets' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 14px' }}>
            {ASSET_CARDS.map((card) => {
              const dimmed = state.draggedAsset === card.kind;
              return (
                <div key={card.kind} style={{ opacity: dimmed ? 0.35 : 1 }}>
                  <div
                    style={{
                      position: 'relative',
                      height: 92,
                      borderRadius: 12,
                      border: `2.8px solid ${COLORS.ink}`,
                      overflow: 'hidden',
                      background: COLORS.panelAlt,
                    }}
                  >
                    {renderClipArt(card.kind, { frame: 15, width: 166, height: 92, compact: true })}
                    <div
                      style={{
                        position: 'absolute',
                        right: 6,
                        bottom: 5,
                        padding: '1px 7px',
                        borderRadius: 6,
                        background: 'rgba(29,25,23,0.78)',
                        color: '#ffffff',
                        fontFamily: FONTS.mono,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {card.dur}
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      textAlign: 'center',
                      fontFamily: FONTS.sans,
                      fontSize: 16,
                      color: COLORS.inkSoft,
                      fontWeight: 500,
                    }}
                  >
                    {card.label}
                  </div>
                </div>
              );
            })}
            {[0, 1].map((idx) => (
              <div key={idx}>
                <div
                  style={{
                    height: 92,
                    borderRadius: 12,
                    border: `2.4px dashed #cfc5b8`,
                    background: '#faf7f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 34,
                    color: '#a89d90',
                  }}
                >
                  +
                </div>
                <div
                  style={{
                    marginTop: 5,
                    textAlign: 'center',
                    fontFamily: FONTS.sans,
                    fontSize: 15,
                    color: '#b0a599',
                  }}
                >
                  导入素材
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transitions tab content */}
        {state.leftTab === 'transitions' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 14px' }}>
            {TRANSITION_ITEMS.map((item) => {
              const dimmed = state.draggedTrans === item.id;
              return (
                <div key={item.id} style={{ opacity: dimmed ? 0.35 : 1 }}>
                  <div
                    style={{
                      height: 92,
                      borderRadius: 12,
                      border: `2.8px solid ${COLORS.ink}`,
                      background: item.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <TransitionIcon id={item.id} />
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      textAlign: 'center',
                      fontFamily: FONTS.sans,
                      fontSize: 16,
                      color: COLORS.inkSoft,
                      fontWeight: 600,
                    }}
                  >
                    {item.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Text tab content */}
        {state.leftTab === 'text' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                position: 'relative',
                height: 112,
                borderRadius: 14,
                border: `2.8px solid ${COLORS.ink}`,
                background: '#fdf5d6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ position: 'absolute', top: 8, left: 12, fontSize: 13, color: COLORS.inkMuted, fontFamily: FONTS.sans }}>
                标题款
              </span>
              <span
                style={{
                  fontFamily: FONTS.comic,
                  fontSize: 38,
                  fontWeight: 900,
                  color: '#ffd94a',
                  WebkitTextStroke: `2.5px ${COLORS.ink}`,
                  paintOrder: 'stroke fill',
                  textShadow: `2px 3px 0 ${COLORS.ink}`,
                }}
              >
                前方高能
              </span>
            </div>
            <div
              style={{
                position: 'relative',
                height: 112,
                borderRadius: 14,
                border: `2.8px solid ${COLORS.ink}`,
                background: '#fce6ee',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ position: 'absolute', top: 8, left: 12, fontSize: 13, color: COLORS.inkMuted, fontFamily: FONTS.sans }}>
                气泡
              </span>
              <div
                style={{
                  padding: '8px 46px',
                  borderRadius: 999,
                  border: `2.5px solid #e686a4`,
                  background: '#ffffff',
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: 600,
                  color: '#e07a9a',
                }}
              >
                好耶～
              </div>
            </div>
            <div
              style={{
                position: 'relative',
                height: 112,
                borderRadius: 14,
                border: `2.8px solid ${COLORS.ink}`,
                background: '#2c2238',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ position: 'absolute', top: 8, left: 12, fontSize: 13, color: '#9f94b0', fontFamily: FONTS.sans }}>
                霓虹
              </span>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 30,
                  fontWeight: 700,
                  color: '#ffffff',
                  textShadow: '0 0 12px #d96bff, 0 0 24px #a64dff',
                  letterSpacing: 2,
                }}
              >
                霓虹 NEON
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right panel: 调整 */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.rightPanel.x,
          top: LAYOUT.rightPanel.y,
          width: LAYOUT.rightPanel.w,
          height: LAYOUT.rightPanel.h,
          borderRadius: LAYOUT.rightPanel.r,
          background: COLORS.panel,
          border: `3.2px solid ${COLORS.ink}`,
          boxShadow: '0 4px 0 rgba(43,33,28,0.08)',
          opacity: state.rightPanelIn,
          transform: `scale(${lerp(0.92, 1, state.rightPanelIn)})`,
          transformOrigin: 'center center',
          padding: '22px 28px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 26 }}>
          <span style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 700, color: COLORS.ink }}>
            调整
          </span>
          <svg width="26" height="26" viewBox="0 0 28 28">
            <path
              d="M 14 2 Q 16 12 26 14 Q 16 16 14 26 Q 12 16 2 14 Q 12 12 14 2 Z"
              fill={COLORS.gold}
              stroke={COLORS.ink}
              strokeWidth={2.2}
            />
          </svg>
        </div>

        {(
          [
            {
              label: '闪光',
              valText: `${Math.round(state.flashPct)}%`,
              ratio: state.flashPct / 100,
              danger: false,
            },
            {
              label: '饱和度',
              valText: state.satOverflow ? '爆表!!' : `${Math.round(state.satValue)}%`,
              ratio: state.satOverflow ? 1 : (state.satValue - 50) / 170,
              danger: state.satOverflow,
            },
            {
              label: '缩放冲击',
              valText: `${Math.round(state.punchPct)}%`,
              ratio: state.punchPct / 100,
              danger: false,
            },
            {
              label: '速度',
              valText: state.speedLabel,
              ratio: 0.5,
              danger: false,
            },
          ] as const
        ).map((s) => (
          <div key={s.label} style={{ marginBottom: 38 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
              <span style={{ fontFamily: FONTS.sans, fontSize: 22, color: COLORS.ink, fontWeight: 500 }}>
                {s.label}
              </span>
              <span
                style={{
                  fontFamily: s.danger ? FONTS.sans : FONTS.mono,
                  fontSize: 21,
                  fontWeight: s.danger ? 800 : 600,
                  color: s.danger ? COLORS.red : COLORS.inkMuted,
                  transform: s.danger ? 'translateY(-10px)' : undefined,
                }}
              >
                {s.valText}
              </span>
            </div>
            <div
              style={{
                position: 'relative',
                height: 12,
                borderRadius: 999,
                background: '#ebe5d9',
                border: `2px solid ${COLORS.ink}`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${Math.max(0, Math.min(1, s.ratio)) * 100}%`,
                  borderRadius: 999,
                  background: s.danger ? '#f02f1f' : COLORS.teal,
                }}
              />
              {/* Knob */}
              <div
                style={{
                  position: 'absolute',
                  left: `${Math.max(0, Math.min(1, s.ratio)) * 100}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: COLORS.cream,
                  border: `3px solid ${COLORS.ink}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 0 rgba(0,0,0,0.18)',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: s.danger ? '#f02f1f' : COLORS.pinkHot,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Center Phone Preview (rendered above timeline & cream spotlight veil!) */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.phone.x,
          top: LAYOUT.phone.y,
          width: LAYOUT.phone.w,
          height: LAYOUT.phone.h,
          transform: `scale(${state.phoneIn})`,
          transformOrigin: 'center center',
          zIndex: 5,
        }}
      >
        {/* Soft shadow */}
        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: -14,
            height: 24,
            borderRadius: '50%',
            background: 'rgba(43,33,28,0.16)',
            filter: 'blur(8px)',
          }}
        />
        {/* Side buttons */}
        <div style={{ position: 'absolute', left: -5, top: 82, width: 6, height: 28, background: COLORS.phoneBlack, borderRadius: 3 }} />
        <div style={{ position: 'absolute', left: -5, top: 120, width: 6, height: 34, background: COLORS.phoneBlack, borderRadius: 3 }} />
        <div style={{ position: 'absolute', right: -5, top: 112, width: 6, height: 48, background: COLORS.phoneBlack, borderRadius: 3 }} />

        {/* Phone bezel */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: LAYOUT.phone.r,
            background: COLORS.phoneBlack,
            boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
          }}
        />

        {/* Phone screen */}
        <div
          style={{
            position: 'absolute',
            left: LAYOUT.phone.bezel,
            top: LAYOUT.phone.bezel,
            width: scrW,
            height: scrH,
            borderRadius: LAYOUT.phone.r - 10,
            background: '#171412',
            overflow: 'hidden',
          }}
        >
          {state.phonePoweredOn && (
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: `scale(${phoneScale})${
                  state.phoneTransType === 'rotate'
                    ? ` rotate(${(1 - state.phoneTransProgress) * -14}deg) scale(${0.86 + state.phoneTransProgress * 0.14})`
                    : ''
                }`,
                transformOrigin: 'center center',
                filter: satCss,
              }}
            >
              {renderClipArt(state.phoneClip, {
                frame,
                width: scrW,
                height: scrH,
                blurryFocus: state.phoneBlurryFocus,
                beatPulse: state.phoneBeatPulse,
              })}

              {/* Page flip transition wipe */}
              {state.phoneTransType === 'flip' && state.phoneTransProgress > 0 && state.phoneTransProgress < 1 && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: `${(1 - state.phoneTransProgress) * 100}%`,
                      overflow: 'hidden',
                      borderRight: `4px solid ${COLORS.ink}`,
                      boxShadow: '10px 0 18px rgba(0,0,0,0.28)',
                    }}
                  >
                    {renderClipArt('ramen', { frame, width: scrW, height: scrH })}
                  </div>
                </>
              )}

              {/* Flash glow overlay when 闪光 > 0 */}
              {state.flashPct > 5 && state.phoneClip === 'disco' && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'radial-gradient(circle at 50% 24%, rgba(255,255,255,0.42), rgba(255,255,255,0) 62%)',
                    opacity: (state.flashPct / 100) * (0.55 + 0.45 * Math.sin(frame * 0.35)),
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          )}

          {/* Blurry focus reticle UI */}
          {state.phoneBlurryFocus && (
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
              <svg width={scrW} height={scrH} viewBox={`0 0 ${scrW} ${scrH}`}>
                <circle
                  cx={scrW / 2}
                  cy={scrH / 2 - 42}
                  r={38 + Math.sin(frame * 0.25) * 4}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={4}
                  opacity={0.92}
                />
                <text
                  x={scrW / 2}
                  y={scrH / 2 + 26}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={24}
                  fontWeight={600}
                  fontFamily={FONTS.sans}
                >
                  对焦中
                </text>
                {/* Corner brackets */}
                <path d="M 28 360 V 388 H 56" fill="none" stroke="#fff" strokeWidth={4} opacity={0.85} />
                <path d="M 244 360 V 388 H 216" fill="none" stroke="#fff" strokeWidth={4} opacity={0.85} />
              </svg>
            </div>
          )}

          {/* Phone text overlay (前方高能预警 / typo 前方高能频) */}
          {state.phoneOverlayText && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 108,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.comic,
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#ffd94a',
                  WebkitTextStroke: `2.8px ${COLORS.ink}`,
                  paintOrder: 'stroke fill',
                  textShadow: `2px 3px 0 ${COLORS.ink}`,
                  letterSpacing: 1,
                }}
              >
                {state.phoneOverlayText}
              </span>
            </div>
          )}

          {/* Finale TikTok/Douyin-style social UI overlay */}
          {state.finaleOverlay > 0.01 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: state.finaleOverlay,
                pointerEvents: 'none',
              }}
            >
              {/* Subtle bottom gradient for legibility */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 110,
                  background: 'linear-gradient(to top, rgba(20,16,32,0.58), transparent)',
                }}
              />
              {/* Right action stack */}
              <div
                style={{
                  position: 'absolute',
                  right: 12,
                  bottom: 120,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                {/* Avatar */}
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: COLORS.mascot,
                    border: '2.5px solid #ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: COLORS.ink,
                    fontWeight: 900,
                    fontSize: 16,
                  }}
                >
                  ••
                </div>
                {/* Heart */}
                <div style={{ textAlign: 'center' }}>
                  <svg width="32" height="32" viewBox="0 0 32 32">
                    <path
                      d="M 16 27 C 4 19 4 9 11 7 C 14 6 16 9 16 9 C 16 9 18 6 21 7 C 28 9 28 19 16 27 Z"
                      fill="#ff78a5"
                      stroke={COLORS.ink}
                      strokeWidth={2}
                    />
                  </svg>
                  <div style={{ fontSize: 12, color: '#fff', fontFamily: FONTS.mono, fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>
                    10.2w
                  </div>
                </div>
                {/* Comment */}
                <div style={{ textAlign: 'center' }}>
                  <svg width="30" height="30" viewBox="0 0 32 32">
                    <path
                      d="M 5 7 H 27 V 21 H 15 L 9 27 V 21 H 5 Z"
                      fill="#fffdf7"
                      stroke={COLORS.ink}
                      strokeWidth={2.2}
                    />
                    <circle cx="11" cy="14" r="1.8" fill={COLORS.ink} />
                    <circle cx="16" cy="14" r="1.8" fill={COLORS.ink} />
                    <circle cx="21" cy="14" r="1.8" fill={COLORS.ink} />
                  </svg>
                  <div style={{ fontSize: 12, color: '#fff', fontFamily: FONTS.mono, fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>
                    2333
                  </div>
                </div>
                {/* Share */}
                <div style={{ textAlign: 'center' }}>
                  <svg width="30" height="28" viewBox="0 0 32 32">
                    <path
                      d="M 18 7 L 28 15 L 18 23 V 18 C 11 18 7 21 4 25 C 6 16 11 12 18 12 Z"
                      fill="#fffdf7"
                      stroke={COLORS.ink}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div style={{ fontSize: 12, color: '#fff', fontFamily: FONTS.sans, fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>
                    分享
                  </div>
                </div>
              </div>

              {/* Bottom author caption */}
              <div style={{ position: 'absolute', left: 16, bottom: 18 }}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 700, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
                  @小克 · Opus 5.5
                </div>
                <div style={{ marginTop: 4, fontFamily: FONTS.sans, fontSize: 13.5, color: '#f3edff', textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>
                  #AI剪辑  #卡点  #code2video
                </div>
              </div>

              {/* Stamp 拿捏了! on disco */}
              {state.finaleStampPop > 0.01 && (
                <svg
                  width={scrW}
                  height={scrH}
                  viewBox={`0 0 ${scrW} ${scrH}`}
                  style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
                >
                  <ComicWord
                    text="拿捏了!"
                    x={scrW * 0.48}
                    y={scrH * 0.41}
                    scale={state.finaleStampPop}
                    rotate={-10}
                    fill="#ffe04d"
                    size={54}
                  />
                </svg>
              )}
            </div>
          )}

          {/* Dynamic Island pill */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 12,
              transform: 'translateX(-50%)',
              width: 64,
              height: 14,
              borderRadius: 999,
              background: COLORS.phoneBlack,
            }}
          />
        </div>

        {/* Transport buttons below phone */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
            opacity: state.uiContentIn,
          }}
        >
          <span style={{ fontSize: 18, color: COLORS.ink, fontWeight: 900 }}>|◀</span>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: `2.4px solid ${COLORS.ink}`,
              background: COLORS.cream,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 900,
              color: COLORS.ink,
            }}
          >
            {state.isPlaying ? '❚❚' : '▶'}
          </div>
          <span style={{ fontSize: 18, color: COLORS.ink, fontWeight: 900 }}>▶|</span>
        </div>
      </div>

      {/* Bottom Timeline panel fill */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.timeline.x,
          top: LAYOUT.timeline.y,
          width: LAYOUT.timeline.w,
          height: LAYOUT.timeline.h,
          borderRadius: LAYOUT.timeline.r,
          background: COLORS.panel,
          opacity: invLerp(38, 48, frame),
        }}
      />

      {/* Timeline SVG contents */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
      >
        {/* Outer window border drawn by pencil */}
        <rect
          x={LAYOUT.outer.x}
          y={LAYOUT.outer.y}
          width={LAYOUT.outer.w}
          height={LAYOUT.outer.h}
          rx={LAYOUT.outer.r}
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={3.6}
          strokeDasharray={outerPerim}
          strokeDashoffset={outerPerim * (1 - state.outerDraw)}
        />

        {/* Timeline panel border drawn by pencil */}
        <rect
          x={LAYOUT.timeline.x}
          y={LAYOUT.timeline.y}
          width={LAYOUT.timeline.w}
          height={LAYOUT.timeline.h}
          rx={LAYOUT.timeline.r}
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={3.2}
          strokeDasharray={timelinePerim}
          strokeDashoffset={timelinePerim * (1 - state.timelineDraw)}
        />

        {/* Timeline internal tracks */}
        {state.timelineDraw > 0.7 && (
          <g opacity={invLerp(0.7, 1, state.timelineDraw)}>
            {/* Ruler horizontal line */}
            <line
              x1={LAYOUT.timeline.x + 12}
              y1={LAYOUT.rulerY}
              x2={LAYOUT.timeline.x + LAYOUT.timeline.w - 12}
              y2={LAYOUT.rulerY}
              stroke="#d5cdc0"
              strokeWidth={2}
            />
            {Array.from({ length: 17 }).map((_, sec) => {
              const x = secToX(sec);
              if (x > LAYOUT.timeline.x + LAYOUT.timeline.w - 16) return null;
              const isMajor = sec % 2 === 0;
              return (
                <g key={sec}>
                  <line
                    x1={x}
                    y1={isMajor ? LAYOUT.rulerY - 16 : LAYOUT.rulerY - 8}
                    x2={x}
                    y2={LAYOUT.rulerY}
                    stroke={COLORS.inkSoft}
                    strokeWidth={isMajor ? 2.4 : 1.6}
                  />
                  {isMajor && (
                    <text
                      x={x}
                      y={LAYOUT.rulerY - 26}
                      textAnchor="middle"
                      fill={COLORS.inkSoft}
                      fontSize={20}
                      fontFamily={FONTS.mono}
                      fontWeight={500}
                    >
                      0:{String(sec).padStart(2, '0')}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Track background lanes */}
            <rect x={LAYOUT.rulerStartX - 10} y={LAYOUT.textTrackY} width={1706} height={LAYOUT.textTrackH} rx={10} fill={COLORS.trackBg} />
            <rect x={LAYOUT.rulerStartX - 10} y={LAYOUT.videoTrackY} width={1706} height={LAYOUT.videoTrackH} rx={12} fill={COLORS.trackBg} />
            <rect x={LAYOUT.rulerStartX - 10} y={LAYOUT.audioTrackY} width={1706} height={LAYOUT.audioTrackH} rx={10} fill={COLORS.trackBg} />

            {/* Track header icons */}
            <g>
              <rect
                x={LAYOUT.trackHeadersX}
                y={LAYOUT.textTrackY + 2}
                width={LAYOUT.trackHeaderW}
                height={LAYOUT.textTrackH - 4}
                rx={12}
                fill="#fef3c7"
                stroke={COLORS.ink}
                strokeWidth={2.8}
              />
              <text x={LAYOUT.trackHeadersX + 33} y={LAYOUT.textTrackY + 34} textAnchor="middle" fill={COLORS.ink} fontSize={26} fontWeight={700} fontFamily={FONTS.sans}>
                T
              </text>

              <rect
                x={LAYOUT.trackHeadersX}
                y={LAYOUT.videoTrackY + 2}
                width={LAYOUT.trackHeaderW}
                height={LAYOUT.videoTrackH - 4}
                rx={14}
                fill={COLORS.tealMint}
                stroke={COLORS.ink}
                strokeWidth={2.8}
              />
              <polygon
                points={`${LAYOUT.trackHeadersX + 26},${LAYOUT.videoTrackY + 38} ${LAYOUT.trackHeadersX + 26},${LAYOUT.videoTrackY + 70} ${LAYOUT.trackHeadersX + 50},${LAYOUT.videoTrackY + 54}`}
                fill={COLORS.ink}
              />

              <rect
                x={LAYOUT.trackHeadersX}
                y={LAYOUT.audioTrackY + 2}
                width={LAYOUT.trackHeaderW}
                height={LAYOUT.audioTrackH - 4}
                rx={12}
                fill="#ece8f8"
                stroke={COLORS.ink}
                strokeWidth={2.8}
              />
              <text x={LAYOUT.trackHeadersX + 33} y={LAYOUT.audioTrackY + 45} textAnchor="middle" fill={COLORS.ink} fontSize={30} fontWeight={700}>
                ♪
              </text>
            </g>

            {/* Video clips */}
            {state.placedClips.night && (
              <FilmstripClip
                kind="night"
                x={nightX}
                y={LAYOUT.videoTrackY}
                w={nightW}
                h={LAYOUT.videoTrackH}
                label="夜景.mp4"
                tileCount={3}
                frame={frame}
                borderColor="#2e2d5c"
              />
            )}
            {state.placedClips.ramen1 && (
              <FilmstripClip
                kind="ramen"
                x={ramen1X}
                y={LAYOUT.videoTrackY}
                w={ramen1W}
                h={LAYOUT.videoTrackH}
                label="拉面.mp4"
                tileCount={2}
                frame={frame}
                borderColor="#784f26"
              />
            )}
            {/* Dead-air hatched segment inside 拉面.mp4 */}
            {state.placedClips.deadAir > 0.01 && (
              <g
                opacity={state.placedClips.deadAir}
                transform={`translate(0, ${state.placedClips.deadAirFallY}) rotate(${state.placedClips.deadAirRotate} ${deadAirX + deadAirW / 2} ${LAYOUT.videoTrackY + LAYOUT.videoTrackH / 2})`}
              >
                <defs>
                  <pattern id="deadHatch" width="16" height="16" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <rect width="16" height="16" fill="#7d7771" />
                    <line x1="0" y1="0" x2="0" y2="16" stroke="#625c56" strokeWidth="6" />
                  </pattern>
                </defs>
                <rect
                  x={deadAirX}
                  y={LAYOUT.videoTrackY}
                  width={deadAirW}
                  height={LAYOUT.videoTrackH}
                  rx={6}
                  fill="url(#deadHatch)"
                  stroke={COLORS.ink}
                  strokeWidth={2.4}
                />
                {/* Two focus reticles inside dead segment */}
                {[deadAirX + 54, deadAirX + deadAirW - 54].map((cx, i) => (
                  <g key={i} opacity={0.7}>
                    <circle cx={cx} cy={LAYOUT.videoTrackY + 54} r={20} fill="none" stroke="#3c3732" strokeWidth={2.4} />
                    <path d={`M ${cx - 26} ${LAYOUT.videoTrackY + 34} v -10 h 10 M ${cx + 26} ${LAYOUT.videoTrackY + 34} v -10 h -10 M ${cx - 26} ${LAYOUT.videoTrackY + 74} v 10 h 10 M ${cx + 26} ${LAYOUT.videoTrackY + 74} v 10 h -10`} fill="none" stroke="#3c3732" strokeWidth={2.2} />
                  </g>
                ))}
              </g>
            )}
            {state.placedClips.ramen2 && (
              <FilmstripClip
                kind="ramen"
                x={ramen2X}
                y={LAYOUT.videoTrackY}
                w={ramen2W}
                h={LAYOUT.videoTrackH}
                label="拉面.mp4"
                tileCount={1}
                frame={frame}
                borderColor="#784f26"
              />
            )}
            {state.placedClips.shiba && (
              <FilmstripClip
                kind="shiba"
                x={shibaX}
                y={LAYOUT.videoTrackY}
                w={shibaW}
                h={LAYOUT.videoTrackH}
                label="柴犬.mov"
                tileCount={3}
                frame={frame}
                borderColor="#2d6e58"
              />
            )}
            {state.placedClips.disco && (
              <FilmstripClip
                kind="disco"
                x={discoX}
                y={LAYOUT.videoTrackY}
                w={discoW}
                h={LAYOUT.videoTrackH}
                label="小克蹦迪.mp4"
                tileCount={4}
                frame={frame}
                borderColor="#3e3373"
              />
            )}

            {/* Scissor cut flash */}
            {state.cutLineProgress > 0 && state.cutLineProgress < 1 && (
              <line
                x1={deadAirX}
                y1={LAYOUT.videoTrackY - 14}
                x2={deadAirX}
                y2={LAYOUT.videoTrackY + LAYOUT.videoTrackH + 14}
                stroke="#ffffff"
                strokeWidth={5 * (1 - state.cutLineProgress)}
              />
            )}

            {/* Transition badges sitting on seams */}
            {state.transPlaced.rotate && (
              <g transform={`translate(${nightX + nightW + 5}, ${LAYOUT.videoTrackY + LAYOUT.videoTrackH / 2})`}>
                <circle r={17} fill="#ddd6f2" stroke={COLORS.ink} strokeWidth={2.5} />
                <path d="M 0 -7 A 7 7 0 1 1 -6 3" fill="none" stroke={COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
              </g>
            )}
            {state.transPlaced.flip && (
              <g transform={`translate(${shibaX - 5}, ${LAYOUT.videoTrackY + LAYOUT.videoTrackH / 2})`}>
                <circle r={17} fill="#d7f0e4" stroke={COLORS.ink} strokeWidth={2.5} />
                <rect x="-7" y="-8" width="14" height="16" rx={2} fill="#fff" stroke={COLORS.ink} strokeWidth={2} />
                <line x1="-4" y1="-2" x2="4" y2="-2" stroke={COLORS.ink} strokeWidth={1.6} />
                <line x1="-4" y1="3" x2="3" y2="3" stroke={COLORS.ink} strokeWidth={1.6} />
              </g>
            )}
            {state.transPlaced.glitch && (
              <g transform={`translate(${discoX - 5}, ${LAYOUT.videoTrackY + LAYOUT.videoTrackH / 2})`}>
                <circle r={17} fill="#f8dbe6" stroke={COLORS.ink} strokeWidth={2.5} />
                <rect x="-8" y="-6" width="16" height="12" rx={3} fill="#b7aee6" stroke={COLORS.ink} strokeWidth={2} />
                <line x1="-3" y1="0" x2="3" y2="0" stroke={COLORS.ink} strokeWidth={2} />
              </g>
            )}

            {/* Text track yellow bar */}
            {state.textClipIn > 0.01 && (
              <g opacity={state.textClipIn}>
                <rect
                  x={shibaX - 8}
                  y={LAYOUT.textTrackY + 10}
                  width={shibaW - 12}
                  height={30}
                  rx={8}
                  fill="#f4cc50"
                  stroke={COLORS.ink}
                  strokeWidth={2.6}
                />
                <text
                  x={shibaX + 4}
                  y={LAYOUT.textTrackY + 31}
                  fill={COLORS.ink}
                  fontSize={16}
                  fontWeight={700}
                  fontFamily={FONTS.sans}
                >
                  T {state.textClipLabel}
                </text>
              </g>
            )}

            {/* Audio track waveform */}
            {state.audioIn > 0.01 && (
              <g opacity={state.audioIn}>
                <rect
                  x={LAYOUT.rulerStartX}
                  y={LAYOUT.audioTrackY}
                  width={1500}
                  height={LAYOUT.audioTrackH}
                  rx={12}
                  fill="#eceaf8"
                  stroke={COLORS.ink}
                  strokeWidth={2.6}
                />
                {/* Waveform bars */}
                {Array.from({ length: 168 }).map((_, i) => {
                  const bx = LAYOUT.rulerStartX + 12 + i * 8.8;
                  const amp = 8 + Math.abs(Math.sin(i * 0.42)) * 18 * (0.45 + 0.55 * seededRand(i * 3.7));
                  return (
                    <line
                      key={i}
                      x1={bx}
                      y1={LAYOUT.audioTrackY + 33 - amp}
                      x2={bx}
                      y2={LAYOUT.audioTrackY + 33 + amp}
                      stroke={COLORS.lavenderWave}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                    />
                  );
                })}
                <rect x={LAYOUT.rulerStartX + 12} y={LAYOUT.audioTrackY + 8} width={118} height={22} rx={6} fill="#fefdf7" fillOpacity={0.9} />
                <text x={LAYOUT.rulerStartX + 20} y={LAYOUT.audioTrackY + 24} fill={COLORS.inkSoft} fontSize={14} fontWeight={600} fontFamily={FONTS.sans}>
                  ♪ bgm_小克.wav
                </text>
              </g>
            )}

            {/* Beat markers row under audio */}
            {state.beatMarkersProgress > 0.01 && (
              <g>
                {Array.from({ length: 28 }).map((_, i) => {
                  const thresh = i / 28;
                  if (state.beatMarkersProgress < thresh) return null;
                  const mx = LAYOUT.rulerStartX + 16 + i * 54;
                  const localPop = popScale(state.beatMarkersProgress * 100, thresh * 100, 10, 1.8);
                  return (
                    <g
                      key={i}
                      transform={`translate(${mx}, ${LAYOUT.beatY}) scale(${localPop || 1})`}
                    >
                      <polygon points="-7,-6 7,-6 0,7" fill={COLORS.gold} stroke={COLORS.ink} strokeWidth={2.1} strokeLinejoin="round" />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Beat pill button on far right of audio track */}
            {state.audioIn > 0.5 && (
              <g transform={`translate(1686, ${LAYOUT.audioTrackY + 4}) scale(${1 + state.beatPillHighlight * 0.08})`}>
                <rect
                  x={0}
                  y={0}
                  width={158}
                  height={58}
                  rx={12}
                  fill={state.beatPillHighlight > 0.2 ? COLORS.gold : '#f7d66b'}
                  stroke={COLORS.ink}
                  strokeWidth={3}
                />
                <text
                  x={79}
                  y={38}
                  textAnchor="middle"
                  fill={COLORS.ink}
                  fontSize={26}
                  fontWeight={800}
                  fontFamily={FONTS.sans}
                >
                  ▼ 卡点
                </text>
              </g>
            )}

            {/* Subtle dotted divider */}
            <line
              x1={LAYOUT.timeline.x + 28}
              y1={966}
              x2={LAYOUT.timeline.x + LAYOUT.timeline.w - 28}
              y2={966}
              stroke="#dcd4c6"
              strokeWidth={2}
              strokeDasharray="3 7"
            />

            {/* Zoom slider bottom-left */}
            <text x={72} y={1020} fill={COLORS.inkLight} fontSize={22} fontFamily={FONTS.mono}>
              -
            </text>
            <line x1={96} y1={1014} x2={244} y2={1014} stroke="#cbc2b5" strokeWidth={3} strokeLinecap="round" />
            <circle cx={154} cy={1014} r={9} fill={COLORS.cream} stroke="#a69c8e" strokeWidth={2.6} />
            <text x={254} y={1020} fill={COLORS.inkLight} fontSize={22} fontFamily={FONTS.mono}>
              +
            </text>

            {/* Footer count */}
            <text
              x={LAYOUT.timeline.x + LAYOUT.timeline.w - 24}
              y={1022}
              textAnchor="end"
              fill={COLORS.inkMuted}
              fontSize={20}
              fontFamily={FONTS.sans}
            >
              片段 {clipCount} · 总时长 {totalDurLabel}
            </text>

            {/* Red Playhead */}
            <g transform={`translate(${playheadX}, ${LAYOUT.rulerY - 16})`}>
              <line x1={0} y1={12} x2={0} y2={310} stroke={COLORS.redPlayhead} strokeWidth={4} />
              <polygon
                points="-13,-14 13,-14 13,4 0,18 -13,4"
                fill={COLORS.redPlayhead}
                stroke={COLORS.ink}
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
            </g>
          </g>
        )}
      </svg>

      {/* Soft cream spotlight veil during Finale (below phone zIndex:5!) */}
      {state.finaleOverlay > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: COLORS.paper,
            opacity: state.finaleOverlay * 0.56,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />
      )}
    </div>
  );
};
