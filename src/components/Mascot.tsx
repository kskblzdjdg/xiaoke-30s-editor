import React from 'react';
import { COLORS, FONTS } from '../theme';

export type MascotEye = 'normal' | 'sparkle' | 'focused' | 'happy' | 'flat';
export type SunglassesMode = 'none' | 'onEyes' | 'onForehead' | 'bonking';

export interface ArmStretch {
  /** Target X in canvas coordinates */
  tx: number;
  /** Target Y in canvas coordinates */
  ty: number;
  /** Curvature offset perpendicular to vector */
  bend?: number;
  /** Optional small tool or sparkle at hand tip */
  tip?: 'hand' | 'sparkle' | 'scissors';
  /** Scissors snip angle (0..1) */
  snip?: number;
}

export interface MascotProps {
  /** Center X of mascot body in canvas coords */
  x: number;
  /** Bottom Y of mascot feet in canvas coords */
  footY: number;
  scaleX?: number;
  scaleY?: number;
  rotate?: number;
  eye?: MascotEye;
  sunglasses?: SunglassesMode;
  sunglassesOffsetY?: number;
  /** Leg swing animation phase */
  walkPhase?: number;
  /** Raise left/right stubby arms (0 = resting, 1 = high up cheering) */
  leftArmUp?: number;
  rightArmUp?: number;
  /** Wave angle on right arm */
  waveDeg?: number;
  /** Stretched left rubber-hose arm */
  leftStretch?: ArmStretch;
  /** Stretched right rubber-hose arm */
  rightStretch?: ArmStretch;
  /** Oversaturated bright red mode when saturation hits 爆表!! */
  saturated?: boolean;
  /** Speech bubble text above head */
  bubble?: string;
  bubbleScale?: number;
  bubbleOffsetX?: number;
  /** Dust puffs under feet (0..1) */
  dustPuff?: number;
  /** Small ? icon above head */
  questionPop?: number;
  frame: number;
}

const BODY_W = 148;
const BODY_H = 88;
const LEG_H = 30;
const LEG_W = 16;

const renderStretchedArm = (
  sx: number,
  sy: number,
  arm: ArmStretch,
  bodyColor: string,
  hiColor: string,
  frame: number
) => {
  const dx = arm.tx - sx;
  const dy = arm.ty - sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const bend = arm.bend ?? 0;
  const cx = (sx + arm.tx) / 2 + nx * bend;
  const cy = (sy + arm.ty) / 2 + ny * bend;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  return (
    <g>
      {/* Thick ink outline */}
      <path
        d={`M ${sx} ${sy} Q ${cx} ${cy} ${arm.tx} ${arm.ty}`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={16}
        strokeLinecap="round"
      />
      {/* Terracotta inner fill */}
      <path
        d={`M ${sx} ${sy} Q ${cx} ${cy} ${arm.tx} ${arm.ty}`}
        fill="none"
        stroke={bodyColor}
        strokeWidth={9.5}
        strokeLinecap="round"
      />
      {/* Tip hand */}
      <circle cx={arm.tx} cy={arm.ty} r={8.5} fill={hiColor} stroke={COLORS.ink} strokeWidth={3} />
      {arm.tip === 'sparkle' && (
        <g transform={`translate(${arm.tx}, ${arm.ty}) rotate(${frame * 6})`}>
          <path
            d="M 0 -20 Q 0 0 20 0 Q 0 0 0 20 Q 0 0 -20 0 Q 0 0 0 -20 Z"
            fill="#fff8a6"
            stroke={COLORS.ink}
            strokeWidth={2}
          />
        </g>
      )}
      {arm.tip === 'scissors' && (
        <g transform={`translate(${arm.tx}, ${arm.ty}) rotate(${angleDeg})`}>
          {(() => {
            const snipDeg = 8 + (arm.snip ?? 0) * 24;
            return (
              <>
                <g transform={`rotate(${-snipDeg})`}>
                  <path
                    d="M -6 0 L 34 -4 L 38 0 L -6 4 Z"
                    fill="#dfe5ec"
                    stroke={COLORS.ink}
                    strokeWidth={2.4}
                    strokeLinejoin="round"
                  />
                  <circle cx="-12" cy="-7" r="7" fill="none" stroke="#e05c4d" strokeWidth={4} />
                  <circle cx="-12" cy="-7" r="7" fill="none" stroke={COLORS.ink} strokeWidth={1.6} />
                </g>
                <g transform={`rotate(${snipDeg})`}>
                  <path
                    d="M -6 0 L 34 4 L 38 0 L -6 -4 Z"
                    fill="#cfd7e2"
                    stroke={COLORS.ink}
                    strokeWidth={2.4}
                    strokeLinejoin="round"
                  />
                  <circle cx="-12" cy="7" r="7" fill="none" stroke="#e05c4d" strokeWidth={4} />
                  <circle cx="-12" cy="7" r="7" fill="none" stroke={COLORS.ink} strokeWidth={1.6} />
                </g>
                <circle cx="0" cy="0" r="3" fill={COLORS.ink} />
              </>
            );
          })()}
        </g>
      )}
    </g>
  );
};

export const Mascot: React.FC<MascotProps> = ({
  x,
  footY,
  scaleX = 1,
  scaleY = 1,
  rotate = 0,
  eye = 'normal',
  sunglasses = 'none',
  sunglassesOffsetY = 0,
  walkPhase = 0,
  leftArmUp = 0,
  rightArmUp = 0,
  waveDeg = 0,
  leftStretch,
  rightStretch,
  saturated = false,
  bubble,
  bubbleScale = 1,
  bubbleOffsetX = 0,
  dustPuff = 0,
  questionPop = 0,
  frame,
}) => {
  const bodyColor = saturated ? '#ff3a0f' : COLORS.mascot;
  const hiColor = saturated ? '#ff6f3d' : COLORS.mascotHi;
  const darkColor = saturated ? '#c92300' : COLORS.mascotDark;

  const bodyCenterY = footY - LEG_H - BODY_H / 2;
  const leftShoulderX = x - BODY_W / 2 + 4;
  const rightShoulderX = x + BODY_W / 2 - 4;
  const shoulderY = bodyCenterY + 2;

  const lSwing = Math.sin(walkPhase) * 14;
  const rSwing = -Math.sin(walkPhase) * 14;

  const bubbleY = bodyCenterY - BODY_H / 2 - 54;

  return (
    <g>
      {/* Dust puffs under feet (canvas coords) */}
      {dustPuff > 0 && dustPuff < 1 && (
        <g opacity={1 - dustPuff}>
          {[-68, -42, 42, 68].map((ox, i) => (
            <circle
              key={i}
              cx={x + ox * (0.7 + dustPuff * 0.7)}
              cy={footY - 6 - dustPuff * 12}
              r={10 + dustPuff * 10}
              fill="#fefdf7"
              stroke={COLORS.ink}
              strokeWidth={2.4}
            />
          ))}
        </g>
      )}

      {/* Stretched rubber-hose arms rendered in canvas coords behind body edge */}
      {leftStretch &&
        renderStretchedArm(leftShoulderX, shoulderY, leftStretch, bodyColor, hiColor, frame)}
      {rightStretch &&
        renderStretchedArm(rightShoulderX, shoulderY, rightStretch, bodyColor, hiColor, frame)}

      {/* Main body anchored at feet */}
      <g transform={`translate(${x}, ${footY}) rotate(${rotate}) scale(${scaleX}, ${scaleY})`}>
        {/* 4 stubby legs */}
        {[
          { lx: -50, ang: lSwing },
          { lx: -30, ang: rSwing },
          { lx: 30, ang: lSwing },
          { lx: 50, ang: rSwing },
        ].map((leg, i) => (
          <g key={i} transform={`translate(${leg.lx}, ${-LEG_H - 4}) rotate(${leg.ang})`}>
            <rect
              x={-LEG_W / 2}
              y={0}
              width={LEG_W}
              height={LEG_H + 4}
              rx={4}
              fill={darkColor}
              stroke={COLORS.ink}
              strokeWidth={3.2}
            />
          </g>
        ))}

        {/* Stubby left arm if not stretched */}
        {!leftStretch && (
          <g transform={`translate(${-BODY_W / 2 + 2}, ${-LEG_H - BODY_H * 0.44})`}>
            {leftArmUp > 0.05 ? (
              <g transform={`rotate(${-leftArmUp * 8})`}>
                <path
                  d={`M 0 0 Q ${-22 * leftArmUp} ${-10 * leftArmUp} ${-38 * leftArmUp - 6} ${-48 * leftArmUp}`}
                  fill="none"
                  stroke={COLORS.ink}
                  strokeWidth={18}
                  strokeLinecap="round"
                />
                <path
                  d={`M 0 0 Q ${-22 * leftArmUp} ${-10 * leftArmUp} ${-38 * leftArmUp - 6} ${-48 * leftArmUp}`}
                  fill="none"
                  stroke={bodyColor}
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                <circle
                  cx={-38 * leftArmUp - 6}
                  cy={-48 * leftArmUp}
                  r={8.5}
                  fill={hiColor}
                  stroke={COLORS.ink}
                  strokeWidth={2.8}
                />
              </g>
            ) : (
              <rect
                x={-17}
                y={-9}
                width={19}
                height={20}
                rx={5}
                fill={bodyColor}
                stroke={COLORS.ink}
                strokeWidth={3.2}
              />
            )}
          </g>
        )}

        {/* Stubby right arm if not stretched */}
        {!rightStretch && (
          <g transform={`translate(${BODY_W / 2 - 2}, ${-LEG_H - BODY_H * 0.44})`}>
            {rightArmUp > 0.05 ? (
              <g transform={`rotate(${waveDeg})`}>
                <path
                  d={`M 0 0 Q ${22 * rightArmUp} ${-10 * rightArmUp} ${38 * rightArmUp + 6} ${-48 * rightArmUp}`}
                  fill="none"
                  stroke={COLORS.ink}
                  strokeWidth={18}
                  strokeLinecap="round"
                />
                <path
                  d={`M 0 0 Q ${22 * rightArmUp} ${-10 * rightArmUp} ${38 * rightArmUp + 6} ${-48 * rightArmUp}`}
                  fill="none"
                  stroke={bodyColor}
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                <circle
                  cx={38 * rightArmUp + 6}
                  cy={-48 * rightArmUp}
                  r={8.5}
                  fill={hiColor}
                  stroke={COLORS.ink}
                  strokeWidth={2.8}
                />
              </g>
            ) : (
              <rect
                x={-2}
                y={-9}
                width={19}
                height={20}
                rx={5}
                fill={bodyColor}
                stroke={COLORS.ink}
                strokeWidth={3.2}
              />
            )}
          </g>
        )}

        {/* Rounded terracotta box body */}
        <g transform={`translate(0, ${-LEG_H - BODY_H})`}>
          <rect
            x={-BODY_W / 2}
            y={0}
            width={BODY_W}
            height={BODY_H}
            rx={14}
            fill={bodyColor}
            stroke={COLORS.ink}
            strokeWidth={3.8}
          />
          {/* Top inner sheen */}
          <rect
            x={-BODY_W / 2 + 8}
            y={7}
            width={BODY_W - 16}
            height={16}
            rx={7}
            fill={hiColor}
            opacity={0.55}
          />
          {/* Bottom subtle bevel */}
          <rect
            x={-BODY_W / 2 + 6}
            y={BODY_H - 14}
            width={BODY_W - 12}
            height={9}
            rx={4}
            fill={darkColor}
            opacity={0.3}
          />

          {/* Face expressions */}
          {eye === 'normal' && (
            <g>
              <rect x={-30} y={28} width={11} height={24} rx={5.5} fill={COLORS.ink} />
              <circle cx={-26.5} cy={34} r={2.5} fill="#fefdf7" />
              <rect x={19} y={28} width={11} height={24} rx={5.5} fill={COLORS.ink} />
              <circle cx={22.5} cy={34} r={2.5} fill="#fefdf7" />
            </g>
          )}
          {eye === 'sparkle' && (
            <g transform="translate(0, 42)">
              {[-25, 25].map((ex, i) => (
                <path
                  key={i}
                  transform={`translate(${ex}, 0) scale(${1 + Math.sin(frame * 0.45 + i) * 0.1})`}
                  d="M 0 -17 Q 3 -3 15 0 Q 3 3 0 17 Q -3 3 -15 0 Q -3 -3 0 -17 Z"
                  fill="#ffe457"
                  stroke={COLORS.ink}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
              ))}
            </g>
          )}
          {eye === 'focused' && (
            <g>
              <line x1={-36} y1={32} x2={-14} y2={41} stroke={COLORS.ink} strokeWidth={4.5} strokeLinecap="round" />
              <line x1={36} y1={32} x2={14} y2={41} stroke={COLORS.ink} strokeWidth={4.5} strokeLinecap="round" />
              <circle cx={-22} cy={43} r={3.5} fill={COLORS.ink} />
              <circle cx={22} cy={43} r={3.5} fill={COLORS.ink} />
            </g>
          )}
          {eye === 'happy' && (
            <g fill="none" stroke={COLORS.ink} strokeWidth={4.2} strokeLinecap="round">
              <path d="M -38 44 Q -24 27 -10 44" />
              <path d="M 10 44 Q 24 27 38 44" />
            </g>
          )}
          {eye === 'flat' && (
            <g stroke={COLORS.ink} strokeWidth={4.5} strokeLinecap="round">
              <line x1={-34} y1={41} x2={-14} y2={41} />
              <line x1={14} y1={41} x2={34} y2={41} />
            </g>
          )}

          {/* Sunglasses */}
          {sunglasses !== 'none' && (
            <g
              transform={`translate(0, ${
                sunglasses === 'onEyes'
                  ? 32 + sunglassesOffsetY
                  : sunglasses === 'onForehead'
                  ? -12 + sunglassesOffsetY
                  : -20 + sunglassesOffsetY
              })`}
            >
              <line x1={-46} y1={3} x2={46} y2={3} stroke="#1a1512" strokeWidth={5} />
              <path
                d="M -44 0 L -6 0 L -8 22 Q -25 27 -42 20 Z"
                fill="#181412"
                stroke="#0f0c0a"
                strokeWidth={2}
              />
              <path
                d="M 6 0 L 44 0 L 42 20 Q 25 27 8 22 Z"
                fill="#181412"
                stroke="#0f0c0a"
                strokeWidth={2}
              />
              {/* Gloss streak */}
              <line x1={-36} y1={5} x2={-28} y2={16} stroke="#ffffff" strokeWidth={2.5} opacity={0.45} strokeLinecap="round" />
              <line x1={14} y1={5} x2={22} y2={16} stroke="#ffffff" strokeWidth={2.5} opacity={0.45} strokeLinecap="round" />
            </g>
          )}
        </g>
      </g>

      {/* Question mark */}
      {questionPop > 0.01 && (
        <text
          x={x + 12}
          y={bubbleY + 26}
          textAnchor="middle"
          fill="#f7c836"
          stroke={COLORS.ink}
          strokeWidth={5}
          paintOrder="stroke fill"
          fontSize={44 * questionPop}
          fontWeight={900}
          fontFamily={FONTS.comic}
        >
          ?
        </text>
      )}

      {/* Speech bubble */}
      {bubble && bubbleScale > 0.01 && (
        <g transform={`translate(${x + bubbleOffsetX}, ${bubbleY}) scale(${bubbleScale})`}>
          {(() => {
            const w = Math.max(118, bubble.length * 28 + 38);
            const h = 58;
            return (
              <>
                <rect
                  x={-w / 2 + 4}
                  y={-h / 2 + 5}
                  width={w}
                  height={h}
                  rx={20}
                  fill={COLORS.ink}
                  opacity={0.14}
                />
                <rect
                  x={-w / 2}
                  y={-h / 2}
                  width={w}
                  height={h}
                  rx={20}
                  fill={COLORS.cream}
                  stroke={COLORS.ink}
                  strokeWidth={3.2}
                />
                <polygon
                  points={`-10,${h / 2 - 2} 10,${h / 2 - 2} 0,${h / 2 + 15}`}
                  fill={COLORS.cream}
                  stroke={COLORS.ink}
                  strokeWidth={3.2}
                  strokeLinejoin="round"
                />
                <rect x={-11} y={h / 2 - 6} width={22} height={8} fill={COLORS.cream} />
                <text
                  x={0}
                  y={9}
                  textAnchor="middle"
                  fill={COLORS.ink}
                  fontSize={29}
                  fontWeight={700}
                  fontFamily={FONTS.sans}
                >
                  {bubble}
                </text>
              </>
            );
          })()}
        </g>
      )}
    </g>
  );
};
