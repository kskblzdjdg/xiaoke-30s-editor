import React from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, COLORS, FONTS, seededRand } from '../theme';

interface ComicWordProps {
  text: string;
  x: number;
  y: number;
  scale: number;
  rotate?: number;
  fill?: string;
  stroke?: string;
  size?: number;
  opacity?: number;
}

export const ComicWord: React.FC<ComicWordProps> = ({
  text,
  x,
  y,
  scale,
  rotate = -6,
  fill = COLORS.gold,
  stroke = COLORS.ink,
  size = 64,
  opacity = 1,
}) => {
  if (scale <= 0.01 || opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
      {/* Solid cartoon shadow */}
      <text
        x={5}
        y={6}
        textAnchor="middle"
        fill={stroke}
        fontSize={size}
        fontWeight={900}
        fontFamily={FONTS.comic}
        stroke={stroke}
        strokeWidth={14}
        strokeLinejoin="round"
        paintOrder="stroke fill"
        opacity={0.9}
      >
        {text}
      </text>
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fill={fill}
        fontSize={size}
        fontWeight={900}
        fontFamily={FONTS.comic}
        stroke={stroke}
        strokeWidth={13}
        strokeLinejoin="round"
        paintOrder="stroke fill"
      >
        {text}
      </text>
    </g>
  );
};

export const StampBadge: React.FC<{
  text: string;
  x: number;
  y: number;
  scale: number;
  rotate?: number;
  opacity?: number;
}> = ({ text, x, y, scale, rotate = -8, opacity = 1 }) => {
  if (scale <= 0.01 || opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`} opacity={opacity}>
      <rect
        x={-114}
        y={-42}
        width={228}
        height={84}
        rx={12}
        fill={COLORS.cream}
        fillOpacity={0.9}
        stroke={COLORS.stampGreen}
        strokeWidth={5}
      />
      <rect
        x={-105}
        y={-33}
        width={210}
        height={66}
        rx={8}
        fill="none"
        stroke={COLORS.stampGreen}
        strokeWidth={2.5}
      />
      <text
        x={0}
        y={15}
        textAnchor="middle"
        fill={COLORS.stampGreen}
        fontSize={44}
        fontWeight={800}
        fontFamily={FONTS.sans}
        letterSpacing={4}
      >
        {text}
      </text>
    </g>
  );
};

export const HandPencil: React.FC<{ x: number; y: number; visible: boolean }> = ({
  x,
  y,
  visible,
}) => {
  if (!visible) return null;
  return (
    <g transform={`translate(${x}, ${y}) rotate(-42)`}>
      {/* Wood cone tip */}
      <polygon points="0,0 14,-8 14,8" fill="#f3cfa3" stroke={COLORS.ink} strokeWidth={2.6} strokeLinejoin="round" />
      {/* Graphite tip */}
      <polygon points="0,0 5.5,-3 5.5,3" fill={COLORS.ink} />
      {/* Body */}
      <rect x="14" y="-8" width="44" height="16" fill="#f4cb4c" stroke={COLORS.ink} strokeWidth={2.6} />
      <line x1="14" y1="-2" x2="58" y2="-2" stroke="#dfa930" strokeWidth={2} />
      {/* Ferrule */}
      <rect x="58" y="-8" width="9" height="16" fill="#cbd3dc" stroke={COLORS.ink} strokeWidth={2.6} />
      {/* Eraser */}
      <path d="M 67 -8 L 75 -8 Q 79 -8 79 0 Q 79 8 75 8 L 67 8 Z" fill="#f08f9f" stroke={COLORS.ink} strokeWidth={2.6} />
    </g>
  );
};

export const TrashCan: React.FC<{
  x: number;
  y: number;
  lidOpen: number; // 0..1
  clangShake: number; // 0..1
}> = ({ x, y, lidOpen, clangShake }) => {
  const shakeX = Math.sin(clangShake * 38) * 5 * clangShake;
  const lidDeg = -lidOpen * 42;
  return (
    <g transform={`translate(${x + shakeX}, ${y})`}>
      {/* Clang motion lines */}
      {clangShake > 0.08 && (
        <g stroke={COLORS.ink} strokeWidth={3.5} strokeLinecap="round" opacity={clangShake}>
          <line x1="-68" y1="-110" x2="-92" y2="-130" />
          <line x1="68" y1="-110" x2="92" y2="-130" />
          <line x1="-74" y1="-55" x2="-100" y2="-52" />
          <line x1="74" y1="-55" x2="100" y2="-52" />
        </g>
      )}
      {/* Can body */}
      <path
        d="M -52 -102 L 52 -102 L 42 48 Q 0 58 -42 48 Z"
        fill="#a3acb5"
        stroke={COLORS.ink}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {/* Vertical grooves */}
      {[-28, -10, 10, 28].map((gx) => (
        <line key={gx} x1={gx} y1={-88} x2={gx * 0.8} y2={38} stroke="#6f7882" strokeWidth={5} strokeLinecap="round" />
      ))}
      <rect x="-56" y="-110" width="112" height="12" rx={5} fill="#b9c2cb" stroke={COLORS.ink} strokeWidth={3.2} />
      {/* Lid */}
      <g transform={`translate(-56, -112) rotate(${lidDeg})`}>
        <rect x="-4" y="-14" width="120" height="14" rx={6} fill="#9aa3ad" stroke={COLORS.ink} strokeWidth={3.2} />
        <rect x="40" y="-26" width="32" height="12" rx={4} fill="#8a939e" stroke={COLORS.ink} strokeWidth={3.2} />
      </g>
    </g>
  );
};

export const CtrlZKeycap: React.FC<{
  x: number;
  y: number;
  press: number; // 0 = up, 1 = depressed
  scale: number;
}> = ({ x, y, press, scale }) => {
  if (scale <= 0.01) return null;
  const depth = 16 * (1 - press * 0.68);
  const topY = press * 10;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Shadow */}
      <rect x={-136} y={-50 + depth + 6} width={272} height={116} rx={22} fill={COLORS.ink} opacity={0.14} />
      {/* Side base */}
      <rect x={-136} y={-50 + depth} width={272} height={116} rx={22} fill="#cfc8bc" stroke={COLORS.ink} strokeWidth={4} />
      {/* Keycap top */}
      <rect x={-136} y={-54 + topY} width={272} height={112} rx={22} fill="#fcfaf2" stroke={COLORS.ink} strokeWidth={4} />
      <text
        x={0}
        y={16 + topY}
        textAnchor="middle"
        fill={COLORS.ink}
        fontSize={62}
        fontWeight={800}
        fontFamily={FONTS.sans}
        letterSpacing={1}
      >
        Ctrl+Z
      </text>
    </g>
  );
};

const CONFETTI_COLORS = ['#f4c84c', '#f06292', '#4db89f', '#7e6fbc', '#e26c52', '#52b4f2', '#79c993'];

export const ConfettiLayer: React.FC<{
  frame: number;
  startFrame: number;
  count?: number;
  burstOrigin?: { x: number; y: number };
}> = ({ frame, startFrame, count = 72, burstOrigin }) => {
  const local = frame - startFrame;
  if (local < 0) return null;
  const t = local / 30;

  return (
    <svg
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const rx = seededRand(i * 3.1 + 1.7);
        const ry = seededRand(i * 7.3 + 2.9);
        const spd = 45 + seededRand(i * 11.7) * 90;
        const rot = (seededRand(i * 5.9) * 360 + t * (90 + i * 7)) % 360;
        const sway = Math.sin(t * (2.5 + rx * 2) + i) * 32;

        let px = rx * CANVAS_WIDTH + sway;
        let py = ((ry * -400 + t * spd) % (CANVAS_HEIGHT + 160)) - 60;
        if (burstOrigin && t < 1.8) {
          const ang = (rx - 0.5) * Math.PI * 1.4 - Math.PI / 2;
          const v = 180 + ry * 360;
          px = burstOrigin.x + Math.cos(ang) * v * t;
          py = burstOrigin.y + Math.sin(ang) * v * t + 260 * t * t;
        }
        const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const w = 8 + (i % 3) * 4;
        const h = 5 + ((i + 1) % 3) * 3;
        const opacity = t < 0.2 ? t / 0.2 : 0.9;
        return (
          <rect
            key={i}
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={1.5}
            fill={col}
            opacity={opacity}
            transform={`translate(${px}, ${py}) rotate(${rot})`}
          />
        );
      })}
    </svg>
  );
};

export const GlitchBurstOverlay: React.FC<{ intensity: number; frame: number }> = ({
  intensity,
  frame,
}) => {
  if (intensity <= 0.01) return null;
  const bands = [
    { top: 4, h: 3.5, col: 'rgba(255,40,120,0.42)' },
    { top: 14, h: 1.8, col: 'rgba(0,220,255,0.55)' },
    { top: 23, h: 5.5, col: 'rgba(255,215,0,0.28)' },
    { top: 34, h: 2.2, col: 'rgba(0,240,255,0.5)' },
    { top: 42, h: 6.0, col: 'rgba(255,45,140,0.34)' },
    { top: 53, h: 2.0, col: 'rgba(130,90,255,0.45)' },
    { top: 64, h: 4.0, col: 'rgba(0,220,255,0.42)' },
    { top: 75, h: 2.4, col: 'rgba(255,60,120,0.42)' },
    { top: 86, h: 3.2, col: 'rgba(0,220,255,0.38)' },
  ];
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: intensity,
        zIndex: 20,
      }}
    >
      {/* Subtle RGB edge framing flash */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: `inset ${10 * intensity}px 0 0 rgba(0,225,255,0.45), inset ${-10 * intensity}px 0 0 rgba(255,40,120,0.45)`,
        }}
      />
      {bands.map((b, i) => {
        const shift = (seededRand(frame * 17 + i * 9.3) - 0.5) * 140 * intensity;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${b.top}%`,
              height: `${b.h}%`,
              transform: `translateX(${shift}px)`,
              background: b.col,
              mixBlendMode: 'multiply',
            }}
          />
        );
      })}
      {/* White crisp digital tear lines */}
      {[19, 49, 71].map((y, i) => (
        <div
          key={`l-${i}`}
          style={{
            position: 'absolute',
            left: `${12 + seededRand(frame * 7 + i) * 35}%`,
            width: `${28 + seededRand(frame * 11 + i) * 30}%`,
            top: `${y}%`,
            height: 2,
            background: '#ffffff',
            opacity: 0.85,
          }}
        />
      ))}
    </div>
  );
};
