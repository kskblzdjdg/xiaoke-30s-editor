import React from 'react';
import { COLORS, easeInCubic, FONTS, invLerp, lerp } from '../theme';

interface TerminalIntroProps {
  frame: number;
}

const SEGMENTS_L1 = [
  { text: 'const ', color: '#7c65d6', italic: true },
  { text: '剪辑软件', color: '#45a889', italic: true },
  { text: ' = ', color: COLORS.ink },
  { text: '小克', color: COLORS.mascot },
  { text: '.写代码()', color: COLORS.ink },
];

const SEGMENTS_L2 = [
  { text: '剪辑软件', color: '#45a889' },
  { text: '.画出(', color: COLORS.ink },
  { text: '时间轴, 预览, 面板', color: '#c48f1f' },
  { text: ')', color: COLORS.ink },
];

const SEGMENTS_L3 = [
  { text: '小克', color: COLORS.mascot },
  { text: '.钻进去()', color: COLORS.ink },
];

const renderTypedSegments = (
  segments: { text: string; color: string; italic?: boolean }[],
  charsVisible: number
) => {
  let rem = Math.max(0, Math.floor(charsVisible));
  return segments.map((seg, i) => {
    if (rem <= 0) return null;
    const take = seg.text.slice(0, rem);
    rem -= take.length;
    return (
      <span
        key={i}
        style={{
          color: seg.color,
          fontStyle: seg.italic ? 'italic' : 'normal',
        }}
      >
        {take}
      </span>
    );
  });
};

export const TerminalIntro: React.FC<TerminalIntroProps> = ({ frame }) => {
  if (frame > 34) return null;

  const l1Len = SEGMENTS_L1.reduce((a, s) => a + s.text.length, 0);
  const l2Len = SEGMENTS_L2.reduce((a, s) => a + s.text.length, 0);
  const l3Len = SEGMENTS_L3.reduce((a, s) => a + s.text.length, 0);

  const l1Chars = invLerp(0, 9, frame) * l1Len;
  const l2Chars = invLerp(9, 17, frame) * l2Len;
  const l3Chars = invLerp(17, 23, frame) * l3Len;

  const activeLine = frame < 9 ? 1 : frame < 17 ? 2 : 3;

  // Shrink and fly up to top-left while fading out
  const exitT = easeInCubic(invLerp(20, 31, frame));
  const cx = lerp(960, 415, exitT);
  const cy = lerp(540, 62, exitT);
  const scale = lerp(1, 0.44, exitT);
  const opacity = 1 - invLerp(25, 32, frame);

  const cursorBlink = Math.floor(frame / 4) % 2 === 0 || frame < 20;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        pointerEvents: 'none',
        opacity,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: cx - 490,
          top: cy - 152,
          width: 980,
          height: 304,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background: COLORS.cream,
          border: `4px solid ${COLORS.ink}`,
          borderRadius: 16,
          boxShadow: '6px 8px 0px rgba(43,33,28,0.14)',
          overflow: 'hidden',
        }}
      >
        {/* Titlebar */}
        <div
          style={{
            height: 44,
            background: '#fff7eb',
            borderBottom: `3px solid ${COLORS.ink}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 18px',
          }}
        >
          <div style={{ display: 'flex', gap: 10 }}>
            {[COLORS.trafficRed, COLORS.trafficYellow, COLORS.trafficGreen].map((c, i) => (
              <div
                key={i}
                style={{
                  width: 15,
                  height: 15,
                  borderRadius: '50%',
                  background: c,
                  border: `2.5px solid ${COLORS.ink}`,
                }}
              />
            ))}
          </div>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 20,
              color: COLORS.inkMuted,
              fontWeight: 500,
              letterSpacing: 1,
            }}
          >
            小克.js — 终端
          </div>
          <div style={{ width: 64 }} />
        </div>

        {/* Code lines */}
        <div
          style={{
            padding: '28px 34px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            fontFamily: FONTS.mono,
            fontSize: 38,
            fontWeight: 600,
            lineHeight: 1.35,
          }}
        >
          {[
            { num: 1, segs: SEGMENTS_L1, vis: l1Chars },
            { num: 2, segs: SEGMENTS_L2, vis: l2Chars },
            { num: 3, segs: SEGMENTS_L3, vis: l3Chars },
          ].map((line) => (
            <div key={line.num} style={{ display: 'flex', alignItems: 'center', minHeight: 50 }}>
              <span
                style={{
                  width: 52,
                  color: COLORS.inkLight,
                  fontSize: 28,
                  fontWeight: 500,
                }}
              >
                {line.num}
              </span>
              <span style={{ whiteSpace: 'pre', fontFamily: `${FONTS.mono}, ${FONTS.sans}` }}>
                {renderTypedSegments(line.segs, line.vis)}
                {activeLine === line.num && cursorBlink && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 11,
                      height: 40,
                      background: COLORS.mascot,
                      verticalAlign: 'middle',
                      marginLeft: 4,
                      borderRadius: 2,
                    }}
                  />
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
