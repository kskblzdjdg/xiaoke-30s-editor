import React from 'react';
import { COLORS, FONTS } from '../theme';

export type ClipKind = 'night' | 'ramen' | 'shiba' | 'disco';

interface ClipArtProps {
  frame: number;
  width: number;
  height: number;
  blurryFocus?: boolean;
  saturationBoost?: number; // 1 = normal, >2 = oversaturated meme mode
  flashGlow?: number; // 0..1
  beatPulse?: number; // 0..1
  compact?: boolean;
}

export const NightCityArt: React.FC<ClipArtProps> = ({ frame, width, height, compact }) => {
  const t = frame / 30;
  const shootCycle = (t * 0.45) % 1;
  const showShoot = !compact && shootCycle < 0.35;
  const shootT = shootCycle / 0.35;

  const buildings = [
    { x: -2, w: 32, h: 165, c: '#35376a' },
    { x: 26, w: 38, h: 205, c: '#2d2f5e' },
    { x: 60, w: 34, h: 178, c: '#3b3c75' },
    { x: 92, w: 46, h: 222, c: '#282954' },
    { x: 134, w: 34, h: 158, c: '#393b72' },
    { x: 164, w: 42, h: 196, c: '#2b2d5a' },
    { x: 202, w: 36, h: 170, c: '#3e407a' },
    { x: 234, w: 44, h: 212, c: '#2d2f5e' },
    { x: 274, w: 34, h: 148, c: '#35376a' },
  ];

  const stars = [
    { x: 35, y: 55, r: 2.2 },
    { x: 78, y: 38, r: 3.1 },
    { x: 120, y: 82, r: 2.0 },
    { x: 62, y: 126, r: 4.5, star: true },
    { x: 148, y: 42, r: 2.5 },
    { x: 228, y: 52, r: 2.1 },
    { x: 245, y: 152, r: 3.0 },
    { x: 180, y: 172, r: 6.2, star: true },
    { x: 112, y: 162, r: 2.4 },
    { x: 40, y: 175, r: 1.8 },
  ];

  return (
    <svg
      width={width}
      height={height}
      viewBox={compact ? '0 40 280 330' : '0 0 280 430'}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="nightSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#262851" />
          <stop offset="52%" stopColor="#464883" />
          <stop offset="100%" stopColor="#6c69a8" />
        </linearGradient>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe878" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffe878" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="430" fill="url(#nightSkyGrad)" />
      {/* Stars */}
      {stars.map((s, idx) => {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 3.8 + idx * 1.7);
        if (s.star) {
          return (
            <path
              key={idx}
              d={`M ${s.x} ${s.y - s.r} Q ${s.x} ${s.y} ${s.x + s.r} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y + s.r} Q ${s.x} ${s.y} ${s.x - s.r} ${s.y} Q ${s.x} ${s.y} ${s.x} ${s.y - s.r} Z`}
              fill="#fff8d6"
              opacity={twinkle}
            />
          );
        }
        return <circle key={idx} cx={s.x} cy={s.y} r={s.r} fill="#fff7cc" opacity={twinkle} />;
      })}
      {/* Shooting star */}
      {showShoot && (
        <g opacity={1 - shootT}>
          <line
            x1={142 - shootT * 60}
            y1={28 + shootT * 46}
            x2={106 - shootT * 60}
            y2={56 + shootT * 46}
            stroke="#fff7d6"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={106 - shootT * 60} cy={56 + shootT * 46} r={3.5} fill="#ffffff" />
        </g>
      )}
      {/* Moon glow + crescent */}
      <circle cx="195" cy="108" r="68" fill="url(#moonGlow)" />
      <g transform={`translate(195, 108) rotate(${Math.sin(t * 1.2) * 3})`}>
        <path
          d="M 10 -34 A 34 34 0 1 0 36 18 A 26 26 0 1 1 10 -34 Z"
          fill="#ffe46b"
          stroke={COLORS.ink}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {/* Sleepy smile eye */}
        <path d="M -8 6 Q -3 11 2 6" fill="none" stroke={COLORS.ink} strokeWidth={2.5} strokeLinecap="round" />
      </g>
      {/* Back skyline layer */}
      <rect x="0" y="255" width="280" height="175" fill="#212246" />
      {/* Buildings */}
      {buildings.map((b, i) => {
        const top = 430 - b.h;
        const rows = Math.floor((b.h - 24) / 22);
        const cols = Math.max(2, Math.floor((b.w - 8) / 12));
        return (
          <g key={i}>
            <rect
              x={b.x}
              y={top}
              width={b.w}
              height={b.h + 4}
              fill={b.c}
              stroke="#1b1b38"
              strokeWidth={2.8}
            />
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const seed = (i * 19 + r * 7 + c * 11) % 13;
                if (seed > 6) return null;
                const lit = seed === 0 ? 0.5 + 0.5 * Math.sin(t * 4 + i + r) : 1;
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={b.x + 6 + c * 12}
                    y={top + 12 + r * 22}
                    width={6}
                    height={9}
                    rx={1}
                    fill={seed % 2 === 0 ? '#ffd86b' : '#ffe99d'}
                    opacity={lit * 0.92}
                  />
                );
              })
            )}
            {i === 3 && (
              <>
                <line x1={b.x + 23} y1={top} x2={b.x + 23} y2={top - 16} stroke="#1b1b38" strokeWidth={2.5} />
                <circle
                  cx={b.x + 23}
                  cy={top - 18}
                  r={3}
                  fill="#ff5c5c"
                  opacity={Math.sin(t * 6) > 0 ? 1 : 0.25}
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const RamenArt: React.FC<ClipArtProps> = ({ frame, width, height, blurryFocus, compact }) => {
  const t = frame / 30;
  const liftY = Math.sin(t * 3.1) * 8;
  const steamOff = (t * 28) % 60;

  return (
    <svg
      width={width}
      height={height}
      viewBox={compact ? '0 110 280 265' : '0 0 280 430'}
      preserveAspectRatio="xMidYMid slice"
      style={
        blurryFocus
          ? { filter: 'grayscale(1) blur(5px) brightness(0.92)' }
          : undefined
      }
    >
      <defs>
        <linearGradient id="ramenWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8e9b4" />
          <stop offset="100%" stopColor="#e8cd8b" />
        </linearGradient>
      </defs>
      {/* Wall */}
      <rect width="280" height="315" fill="url(#ramenWall)" />
      {/* Wood table */}
      <rect x="0" y="310" width="280" height="120" fill="#d9ad71" stroke={COLORS.ink} strokeWidth={3} />
      <line x1="0" y1="342" x2="280" y2="342" stroke="#c39356" strokeWidth={2} />
      <line x1="0" y1="382" x2="280" y2="382" stroke="#c39356" strokeWidth={2} />
      {/* Blue noren curtain */}
      <g>
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={10 + i * 66}
            y={0}
            width={62}
            height={78}
            fill="#344a85"
            stroke={COLORS.ink}
            strokeWidth={2.5}
          />
        ))}
        <circle cx="41" cy="44" r="6" fill="#fefdf7" />
        <text x="103" y="53" textAnchor="middle" fill="#fefdf7" fontSize="30" fontWeight="700" fontFamily={FONTS.sans}>
          拉
        </text>
        <text x="169" y="53" textAnchor="middle" fill="#fefdf7" fontSize="30" fontWeight="700" fontFamily={FONTS.sans}>
          面
        </text>
        <circle cx="235" cy="44" r="6" fill="#fefdf7" />
      </g>
      {/* Rising steam */}
      {!blurryFocus && (
        <g fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.55}>
          {[96, 140, 186].map((sx, idx) => (
            <path
              key={sx}
              d={`M ${sx} ${205 - (steamOff + idx * 14) % 50} Q ${sx - 12} ${180 - (steamOff + idx * 14) % 50} ${sx + 8} ${155 - (steamOff + idx * 14) % 50} T ${sx} ${118 - (steamOff + idx * 14) % 50}`}
            />
          ))}
        </g>
      )}
      {/* Bowl shadow */}
      <ellipse cx="140" cy="348" rx="78" ry="12" fill="#8b6232" opacity={0.35} />
      {/* Bowl base */}
      <path d="M 94 328 L 186 328 L 192 346 L 88 346 Z" fill="#fcfaf2" stroke={COLORS.ink} strokeWidth={3} />
      {/* Bowl body */}
      <path
        d="M 40 232 C 42 308 76 336 140 336 C 204 336 238 308 240 232 Z"
        fill="#fcfaf2"
        stroke={COLORS.ink}
        strokeWidth={3.2}
      />
      {/* Red greek-key rim decoration */}
      <path
        d="M 44 246 C 95 268 185 268 236 246 L 234 270 C 185 292 95 292 46 270 Z"
        fill="#f7efe4"
        stroke="#c93a3a"
        strokeWidth={2.5}
      />
      {Array.from({ length: 10 }).map((_, i) => {
        const px = 54 + i * 18;
        const arcY = 256 + Math.sin((i / 9) * Math.PI) * 10;
        return (
          <path
            key={i}
            d={`M ${px} ${arcY} h 11 v 11 h -7 v -5 h 3`}
            fill="none"
            stroke="#c93a3a"
            strokeWidth={2.1}
          />
        );
      })}
      {/* Broth */}
      <ellipse cx="140" cy="232" rx="100" ry="30" fill="#d9a155" stroke={COLORS.ink} strokeWidth={3} />
      <ellipse cx="140" cy="232" rx="90" ry="24" fill="#c78a3e" />
      {/* Nori sheets */}
      <rect x="160" y="176" width="38" height="44" rx={2} transform="rotate(8 179 198)" fill="#2d4732" stroke={COLORS.ink} strokeWidth={2.5} />
      <rect x="172" y="182" width="32" height="38" rx={2} transform="rotate(14 188 201)" fill="#3b5b41" stroke={COLORS.ink} strokeWidth={2} />
      {/* Chashu */}
      <ellipse cx="98" cy="218" rx="22" ry="13" fill="#e8b89b" stroke="#854534" strokeWidth={2.5} />
      <ellipse cx="98" cy="218" rx="14" ry="7" fill="#c97466" opacity={0.6} />
      {/* Half egg */}
      <g transform="translate(86, 240)">
        <ellipse cx="0" cy="0" rx="19" ry="13" fill="#fefdf7" stroke={COLORS.ink} strokeWidth={2.5} />
        <ellipse cx="2" cy="1" rx="10" ry="7.5" fill="#f7a828" />
        <circle cx="-1" cy="-2" r="2.5" fill="#ffe17c" />
      </g>
      {/* Narutomaki */}
      <g transform="translate(182, 240)">
        <ellipse cx="0" cy="0" rx="18" ry="12" fill="#fefdf7" stroke={COLORS.ink} strokeWidth={2.4} />
        <path
          d="M 0 0 m -2 0 a 2 2 0 1 0 4 0 a 5 5 0 1 0 -10 0 a 8 8 0 1 0 16 0"
          fill="none"
          stroke="#e86f93"
          strokeWidth={2.3}
        />
      </g>
      {/* Noodles in bowl */}
      <g stroke="#f7e2a0" strokeWidth={4} fill="none">
        <path d="M 105 248 Q 130 228 165 248" />
        <path d="M 118 253 Q 145 232 172 252" />
      </g>
      {/* Lifted noodles + chopsticks */}
      <g transform={`translate(0, ${liftY})`}>
        {[-12, -7, -2, 3, 8, 13].map((ox, i) => (
          <path
            key={i}
            d={`M ${142 + ox * 0.6} 145 Q ${138 + ox} 195 ${136 + ox * 1.15} 245`}
            fill="none"
            stroke={i % 2 === 0 ? '#f8e6ad' : '#eed286'}
            strokeWidth={4}
            strokeLinecap="round"
          />
        ))}
        {[-12, -7, -2, 3, 8, 13].map((ox, i) => (
          <path
            key={`o-${i}`}
            d={`M ${142 + ox * 0.6} 145 Q ${138 + ox} 195 ${136 + ox * 1.15} 245`}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={1.1}
            opacity={0.4}
          />
        ))}
        {/* Chopsticks */}
        <polygon points="128,144 278,44 282,54 134,152" fill="#d9a566" stroke={COLORS.ink} strokeWidth={2.6} />
        <polygon points="134,154 280,68 282,78 139,161" fill="#c79153" stroke={COLORS.ink} strokeWidth={2.6} />
      </g>
    </svg>
  );
};

export const ShibaArt: React.FC<ClipArtProps> = ({ frame, width, height, compact }) => {
  const t = frame / 30;
  const bob = Math.sin(t * 5.2) * 5;
  const tilt = Math.sin(t * 2.6) * 3.5;
  const tailWag = Math.sin(t * 14) * 16;

  return (
    <svg
      width={width}
      height={height}
      viewBox={compact ? '0 85 280 295' : '0 0 280 430'}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="280" height="430" fill="#d3efe6" />
      {/* Subtle polka dots */}
      {Array.from({ length: 10 }).map((_, r) =>
        Array.from({ length: 7 }).map((__, c) => (
          <circle
            key={`${r}-${c}`}
            cx={c * 46 + (r % 2 === 0 ? 18 : 40)}
            cy={r * 46 + 16}
            r={5}
            fill="#e4f7f1"
          />
        ))
      )}
      {/* Floating hearts */}
      <g transform={`translate(56, ${118 + Math.sin(t * 4) * 6}) scale(0.95) rotate(-12)`}>
        <path
          d="M 0 10 C -18 -6 -10 -22 0 -10 C 10 -22 18 -6 0 10 Z"
          fill="#f472a1"
          stroke={COLORS.ink}
          strokeWidth={2.6}
        />
      </g>
      <g transform={`translate(216, ${78 + Math.cos(t * 4.6) * 6}) scale(1.25) rotate(14)`}>
        <path
          d="M 0 10 C -18 -6 -10 -22 0 -10 C 10 -22 18 -6 0 10 Z"
          fill="#f472a1"
          stroke={COLORS.ink}
          strokeWidth={2.6}
        />
      </g>
      {/* Shiba body */}
      <g transform={`translate(0, ${bob})`}>
        {/* Wagging curly tail */}
        <g transform={`translate(218, 280) rotate(${tailWag})`}>
          <circle cx="14" cy="-8" r="24" fill="#d98b47" stroke={COLORS.ink} strokeWidth={3.2} />
          <circle cx="14" cy="-8" r="11" fill="#f7e2be" />
        </g>
        {/* Shoulders / Torso */}
        <path
          d="M 30 432 C 30 330 62 280 140 280 C 218 280 250 330 250 432 Z"
          fill="#d98b47"
          stroke={COLORS.ink}
          strokeWidth={3.5}
        />
        {/* White belly */}
        <ellipse cx="140" cy="368" rx="68" ry="62" fill="#fffdf6" />
        {/* Red collar + golden bell */}
        <path
          d="M 80 294 Q 140 318 200 294"
          fill="none"
          stroke="#d94c4c"
          strokeWidth={14}
          strokeLinecap="round"
        />
        <path
          d="M 80 294 Q 140 318 200 294"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={3}
          strokeLinecap="round"
          transform="translate(0,-6)"
        />
        <circle cx="140" cy="316" r="11" fill="#f7d147" stroke={COLORS.ink} strokeWidth={2.8} />
        <line x1="133" y1="318" x2="147" y2="318" stroke={COLORS.ink} strokeWidth={2.2} />
        {/* Head */}
        <g transform={`translate(140, 212) rotate(${tilt})`}>
          {/* Ears */}
          <path
            d="M -68 -24 L -56 -108 L -8 -58 Z"
            fill="#d98b47"
            stroke={COLORS.ink}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <path d="M -56 -34 L -49 -86 L -22 -52 Z" fill="#f2b8ad" />
          <path
            d="M 68 -24 L 56 -108 L 8 -58 Z"
            fill="#d98b47"
            stroke={COLORS.ink}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <path d="M 56 -34 L 49 -86 L 22 -52 Z" fill="#f2b8ad" />
          {/* Head shape */}
          <ellipse cx="0" cy="0" rx="82" ry="70" fill="#d98b47" stroke={COLORS.ink} strokeWidth={3.5} />
          {/* Cream cheeks / muzzle */}
          <path
            d="M -79 14 C -74 -12 -32 -12 0 12 C 32 -12 74 -12 79 14 C 76 54 44 68 0 68 C -44 68 -76 54 -79 14 Z"
            fill="#fffdf6"
          />
          {/* Brows */}
          <ellipse cx="-26" cy="-34" rx="10" ry="6" fill="#fffdf6" />
          <ellipse cx="26" cy="-34" rx="10" ry="6" fill="#fffdf6" />
          {/* Happy eyes */}
          <path d="M -42 -6 Q -32 -22 -22 -6" fill="none" stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" />
          <path d="M 22 -6 Q 32 -22 42 -6" fill="none" stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" />
          {/* Blush */}
          <ellipse cx="-52" cy="18" rx="14" ry="8" fill="#ffb8c4" opacity={0.85} />
          <ellipse cx="52" cy="18" rx="14" ry="8" fill="#ffb8c4" opacity={0.85} />
          {/* Nose & tongue */}
          <ellipse cx="0" cy="10" rx="9" ry="6.5" fill={COLORS.ink} />
          <path d="M 0 16 L 0 24 M -12 22 Q -6 30 0 24 Q 6 30 12 22" fill="none" stroke={COLORS.ink} strokeWidth={3} strokeLinecap="round" />
          <path d="M -5 28 Q 0 42 5 28 Z" fill="#f07892" stroke={COLORS.ink} strokeWidth={2} />
        </g>
      </g>
    </svg>
  );
};

export const DiscoArt: React.FC<ClipArtProps> = ({ frame, width, height, beatPulse = 0, compact }) => {
  const t = frame / 30;
  const danceBounce = Math.abs(Math.sin(t * 7.2)) * 14 + beatPulse * 10;
  const sway = Math.sin(t * 3.6) * 8;
  const armWave = Math.sin(t * 7.2) * 26;
  const rayRot = Math.sin(t * 1.4) * 14;

  const tilesCols = 7;
  const tilesRows = 5;
  const tilePalette = ['#395394', '#506cb5', '#7e6fbc', '#46c6d9', '#f28bb2', '#523c8a', '#6485d6'];

  return (
    <svg
      width={width}
      height={height}
      viewBox={compact ? '0 32 280 335' : '0 0 280 430'}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="discoBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a4f9c" />
          <stop offset="55%" stopColor="#9f7ec6" />
          <stop offset="100%" stopColor="#c995d4" />
        </linearGradient>
      </defs>
      <rect width="280" height="430" fill="url(#discoBg)" />
      {/* Light rays from disco ball */}
      <g transform={`translate(140, 74) rotate(${rayRot})`} opacity={0.34}>
        {[-65, -40, -18, 6, 30, 56].map((ang, i) => (
          <polygon
            key={i}
            points="0,0 -24,380 24,380"
            transform={`rotate(${ang})`}
            fill={i % 2 === 0 ? '#ffffff' : '#f9d4ff'}
          />
        ))}
      </g>
      {/* Back wall floor horizon */}
      <rect x="0" y="292" width="280" height="138" fill="#2c2b59" />
      {/* Perspective checkered dance floor */}
      {Array.from({ length: tilesRows }).map((_, r) => {
        const y0 = 310 + r * 24 + r * r * 1.8;
        const y1 = 310 + (r + 1) * 24 + (r + 1) * (r + 1) * 1.8;
        const spread0 = 280 + r * 40;
        const spread1 = 280 + (r + 1) * 40;
        return Array.from({ length: tilesCols }).map((__, c) => {
          const x0L = 140 - spread0 / 2 + (c / tilesCols) * spread0;
          const x0R = 140 - spread0 / 2 + ((c + 1) / tilesCols) * spread0;
          const x1L = 140 - spread1 / 2 + (c / tilesCols) * spread1;
          const x1R = 140 - spread1 / 2 + ((c + 1) / tilesCols) * spread1;
          const idx = (r * 3 + c * 2 + Math.floor(t * 5)) % tilePalette.length;
          return (
            <polygon
              key={`${r}-${c}`}
              points={`${x0L},${y0} ${x0R},${y0} ${x1R},${y1} ${x1L},${y1}`}
              fill={tilePalette[idx]}
              opacity={0.85}
            />
          );
        });
      })}
      {/* Twinkling stars */}
      {[
        { x: 52, y: 120, s: 9 },
        { x: 222, y: 108, s: 8 },
        { x: 86, y: 185, s: 6 },
        { x: 205, y: 182, s: 10 },
        { x: 42, y: 245, s: 5 },
      ].map((st, i) => {
        const sc = 0.65 + 0.45 * Math.sin(t * 6 + i * 1.3);
        return (
          <path
            key={i}
            transform={`translate(${st.x}, ${st.y}) scale(${sc})`}
            d={`M 0 ${-st.s} Q 0 0 ${st.s} 0 Q 0 0 0 ${st.s} Q 0 0 ${-st.s} 0 Q 0 0 0 ${-st.s} Z`}
            fill={i % 2 === 0 ? '#ffe96b' : '#ffffff'}
            stroke={COLORS.ink}
            strokeWidth={1.2}
          />
        );
      })}
      {/* Hanging disco ball */}
      <line x1="140" y1="0" x2="140" y2="48" stroke={COLORS.ink} strokeWidth={2.5} />
      <g transform="translate(140, 74)">
        <circle r="30" fill="#d8e3f5" stroke={COLORS.ink} strokeWidth={3} />
        <clipPath id="discoBallClip">
          <circle r="29" />
        </clipPath>
        <g clipPath="url(#discoBallClip)">
          {[-20, -10, 0, 10, 20].map((y, r) => (
            <line key={`h${r}`} x1="-30" y1={y} x2="30" y2={y} stroke="#7c8db5" strokeWidth={1.4} />
          ))}
          {[-20, -10, 0, 10, 20].map((x, c) => (
            <line key={`v${c}`} x1={x} y1="-30" x2={x} y2="30" stroke="#7c8db5" strokeWidth={1.4} />
          ))}
          <rect
            x={-16 + ((t * 25) % 24)}
            y={-18}
            width={10}
            height={10}
            fill="#fff9d0"
            opacity={0.9}
          />
          <rect
            x={10 - ((t * 18) % 28)}
            y={4}
            width={9}
            height={9}
            fill="#ffffff"
            opacity={0.85}
          />
        </g>
        <ellipse cx="-10" cy="-10" rx="8" ry="5" fill="#ffffff" opacity={0.6} />
      </g>
      {/* Dancing mini 小克 */}
      <g transform={`translate(${140 + sway}, ${286 - danceBounce})`}>
        {/* Floor shadow */}
        <ellipse cx="0" cy={52 + danceBounce * 0.65} rx={52 - danceBounce * 0.6} ry={9} fill="#1b1936" opacity={0.35} />
        {/* Legs */}
        {[-38, -22, 22, 38].map((lx, i) => (
          <rect
            key={i}
            x={lx - 6}
            y={20}
            width={12}
            height={28}
            rx={3}
            fill={COLORS.mascot}
            stroke={COLORS.ink}
            strokeWidth={3}
            transform={`rotate(${(i % 2 === 0 ? 1 : -1) * Math.sin(t * 7.2) * 14} ${lx} 22)`}
          />
        ))}
        {/* Arms waving */}
        <path
          d={`M -56 -4 Q -92 ${-10 + armWave * 0.5} -84 ${-34 + armWave}`}
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={`M -56 -4 Q -92 ${-10 + armWave * 0.5} -84 ${-34 + armWave}`}
          fill="none"
          stroke={COLORS.mascot}
          strokeWidth={7.5}
          strokeLinecap="round"
        />
        <circle cx={-84} cy={-34 + armWave} r={7.5} fill={COLORS.mascotHi} stroke={COLORS.ink} strokeWidth={2.5} />

        <path
          d={`M 56 -4 Q 92 ${-10 - armWave * 0.5} 84 ${-34 - armWave}`}
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={`M 56 -4 Q 92 ${-10 - armWave * 0.5} 84 ${-34 - armWave}`}
          fill="none"
          stroke={COLORS.mascot}
          strokeWidth={7.5}
          strokeLinecap="round"
        />
        <circle cx={84} cy={-34 - armWave} r={7.5} fill={COLORS.mascotHi} stroke={COLORS.ink} strokeWidth={2.5} />

        {/* Body */}
        <g transform={`rotate(${Math.sin(t * 7.2) * 5})`}>
          <rect
            x={-60}
            y={-40}
            width={120}
            height={68}
            rx={10}
            fill={COLORS.mascot}
            stroke={COLORS.ink}
            strokeWidth={3.5}
          />
          <rect x={-52} y={-34} width={104} height={14} rx={5} fill={COLORS.mascotHi} opacity={0.55} />
          {/* Happy ^ ^ eyes */}
          <path d="M -28 -6 Q -18 -20 -8 -6" fill="none" stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" />
          <path d="M 8 -6 Q 18 -20 28 -6" fill="none" stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" />
          {/* Cute sparkle on cheek */}
          <path d="M 42 4 Q 42 10 48 10 Q 42 10 42 16 Q 42 10 36 10 Q 42 10 42 4 Z" fill="#fff8cc" />
        </g>
      </g>
    </svg>
  );
};

export const renderClipArt = (kind: ClipKind, props: ClipArtProps): React.ReactNode => {
  switch (kind) {
    case 'night':
      return <NightCityArt {...props} />;
    case 'ramen':
      return <RamenArt {...props} />;
    case 'shiba':
      return <ShibaArt {...props} />;
    case 'disco':
      return <DiscoArt {...props} />;
  }
};
