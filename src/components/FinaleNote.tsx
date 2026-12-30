import React from 'react';
import { COLORS, easeOutBack, easeOutCubic, FONTS, invLerp } from '../theme';

export const FinaleNote: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < 798) return null;

  const enterT = easeOutBack(invLerp(798, 816, frame), 1.45);
  const line1 = '30 秒剪完，';
  const line2 = 'Opus 5.5';
  const line3 = '— 小克 收工';

  const c1 = Math.floor(invLerp(812, 836, frame) * line1.length);
  const c2 = Math.floor(invLerp(844, 868, frame) * line2.length);
  const underlineT = easeOutCubic(invLerp(868, 882, frame));
  const c3 = Math.floor(invLerp(874, 892, frame) * line3.length);
  const starPop = easeOutBack(invLerp(888, 898, frame), 2.2);

  return (
    <div
      style={{
        position: 'absolute',
        left: 62,
        top: 248,
        width: 556,
        height: 492,
        transform: `rotate(-3deg) scale(${enterT})`,
        transformOrigin: 'top center',
        pointerEvents: 'none',
      }}
    >
      {/* Shadow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translate(10px, 12px)',
          background: 'rgba(43,33,28,0.14)',
          borderRadius: 6,
        }}
      />
      {/* Paper body */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: COLORS.cream,
          border: `4px solid ${COLORS.ink}`,
          borderRadius: 6,
          padding: '54px 44px 36px',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {/* Subtle ruled notebook lines */}
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 28,
              right: 28,
              top: 118 + i * 62,
              height: 1.5,
              background: '#ede7da',
            }}
          />
        ))}

        {/* Line 1 */}
        <div
          style={{
            position: 'relative',
            fontFamily: FONTS.sans,
            fontSize: 44,
            fontWeight: 600,
            color: COLORS.ink,
            minHeight: 62,
            letterSpacing: 2,
            whiteSpace: 'nowrap',
          }}
        >
          {line1.slice(0, c1)}
        </div>

        {/* Line 2 big handwritten marker */}
        <div
          style={{
            position: 'relative',
            marginTop: 58,
            fontFamily: FONTS.hand,
            fontSize: 84,
            fontWeight: 800,
            color: COLORS.ink,
            minHeight: 102,
            letterSpacing: 2,
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
          }}
        >
          {line2.slice(0, c2)}
        </div>

        {/* Red hand-drawn underline */}
        <svg
          width="454"
          height="28"
          viewBox="0 0 454 28"
          style={{ position: 'relative', marginTop: 4, overflow: 'visible' }}
        >
          <path
            d="M 4 16 Q 180 6 446 14"
            fill="none"
            stroke="#e45746"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray="460"
            strokeDashoffset={460 * (1 - underlineT)}
          />
        </svg>

        {/* Signature line */}
        <div
          style={{
            position: 'relative',
            marginTop: 64,
            textAlign: 'right',
            fontFamily: FONTS.sans,
            fontSize: 40,
            fontWeight: 600,
            color: COLORS.inkSoft,
            letterSpacing: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            minHeight: 54,
            whiteSpace: 'nowrap',
          }}
        >
          <span>{line3.slice(0, c3)}</span>
          {starPop > 0.01 && (
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              style={{ transform: `scale(${starPop})` }}
            >
              <path
                d="M 18 2 Q 20 15 34 18 Q 20 21 18 34 Q 16 21 2 18 Q 16 15 18 2 Z"
                fill={COLORS.gold}
                stroke={COLORS.ink}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Yellow masking tape at top */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: -22,
          width: 170,
          height: 44,
          transform: 'translateX(-50%) rotate(1.5deg)',
          background: 'rgba(237, 203, 99, 0.86)',
          border: '2px solid rgba(180, 145, 45, 0.35)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
        }}
      />
    </div>
  );
};
