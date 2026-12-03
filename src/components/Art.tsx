/**
 * Storyboard illustrations: character art (the individual PNGs cut from the approved
 * lineup), spotted eggs, the egg-shell from the welcome screen, trophy, sparkle rays,
 * the explore map and small icons. Pure SVG/CSS — no external images.
 */
import { useState, type CSSProperties, type SVGProps } from 'react';
import { ARTS } from '../characters/thumbnails';
import { DINO_BY_ID, type DinoId } from '../data/dinosaurs';

type P = SVGProps<SVGSVGElement>;

/* ---------- characters ---------- */

export function CharacterArt({ id, height, anim = 'bob', style, className = '', onClick, delay = 0, src }: {
  id: DinoId | 'mama'; height: number | string; anim?: 'bob' | 'fly' | 'hop' | 'none'; style?: CSSProperties; className?: string; onClick?: () => void; delay?: number; src?: string;
}) {
  const [tap, setTap] = useState(0);
  const flies = id !== 'mama' && DINO_BY_ID[id].flies;
  const a = anim === 'bob' && flies ? 'fly' : anim;
  const name = id === 'mama' ? 'Mama Dino' : DINO_BY_ID[id].name;
  return (
    <img
      key={tap}
      src={src ?? ARTS[id]}
      alt={name}
      draggable={false}
      className={`char-art ${tap ? 'char-art--tap' : a !== 'none' ? `char-art--${a}` : ''} ${className}`}
      style={{ height, width: 'auto', animationDelay: tap ? '0s' : `${delay}s`, ...style }}
      onClick={() => { setTap((t) => t + 1); onClick?.(); }}
      onAnimationEnd={(e) => { if (e.animationName === 'char-tap') setTap(0); }}
    />
  );
}

/* ---------- eggs ---------- */

const EGG_PATH = 'M50 4C26 4 6 44 6 74c0 28 20 46 44 46s44-18 44-46C94 44 74 4 50 4z';

export function SpottedEgg({ color = '#FCEDE3', spots = ['#F2A3A6', '#F2A3A6', '#F2A3A6'], outline = '#F1D5C4', shine = true, ...p }: P & { color?: string; spots?: string[]; outline?: string; shine?: boolean }) {
  return (
    <svg viewBox="0 0 100 124" {...p}>
      <path d={EGG_PATH} fill={color} stroke={outline} strokeWidth="3" />
      <ellipse cx="30" cy="62" rx="9" ry="10" fill={spots[0]} />
      <ellipse cx="62" cy="38" rx="7" ry="8" fill={spots[1]} />
      <ellipse cx="70" cy="78" rx="11" ry="11" fill={spots[2]} />
      <ellipse cx="38" cy="98" rx="7" ry="6" fill={spots[1]} />
      <ellipse cx="52" cy="66" rx="4.5" ry="5" fill={spots[2]} />
      <ellipse cx="44" cy="24" rx="4" ry="4.5" fill={spots[0]} />
      {shine && <path d="M30 28c-6 10-10 22-10 32" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".75" />}
    </svg>
  );
}

/** pastel egg slot from the mission screen; tinted per character */
export function EggSlot({ tint = '#F7DCC4', spot = '#EDBA97', lock = false, ...p }: P & { tint?: string; spot?: string; lock?: boolean }) {
  return (
    <svg viewBox="0 0 100 124" {...p}>
      <path d={EGG_PATH} fill={tint} />
      <ellipse cx="32" cy="58" rx="8" ry="9" fill={spot} />
      <ellipse cx="62" cy="36" rx="6" ry="7" fill={spot} />
      <ellipse cx="68" cy="80" rx="10" ry="10" fill={spot} />
      <ellipse cx="38" cy="98" rx="6" ry="5" fill={spot} />
      <path d="M28 30c-5 9-8 18-9 26" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".6" />
      {lock && <g transform="translate(50 74)" fill="#A88A72"><rect x="-13" y="-6" width="26" height="20" rx="5" /><path d="M-8 -6v-6a8 8 0 0116 0v6" fill="none" stroke="#A88A72" strokeWidth="5" /></g>}
    </svg>
  );
}

/** cracked lower shell that Chompy pops out of on the welcome screen */
export function EggShellFront(p: P) {
  return (
    <svg viewBox="0 0 220 130" {...p}>
      <path d="M8 30 L34 6 L58 34 L84 4 L110 32 L136 2 L160 30 L186 4 L212 28 C214 92 172 128 110 128 C48 128 6 92 8 30 Z" fill="#FCEDE3" stroke="#F1D5C4" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="54" cy="74" rx="14" ry="13" fill="#F2A3A6" />
      <ellipse cx="150" cy="88" rx="17" ry="15" fill="#F2A3A6" />
      <ellipse cx="104" cy="58" rx="9" ry="8" fill="#F2A3A6" />
      <ellipse cx="186" cy="54" rx="8" ry="8" fill="#F2A3A6" />
      <ellipse cx="96" cy="106" rx="9" ry="7" fill="#F2A3A6" />
    </svg>
  );
}

/** a few egg-shell shards for decoration */
export function Shards(p: P) {
  return (
    <svg viewBox="0 0 120 40" {...p}>
      <path d="M6 34 L18 14 L30 30 Z" fill="#F6B9A3" />
      <path d="M84 36 L96 18 L112 32 Z" fill="#F6B9A3" />
    </svg>
  );
}

/* ---------- sparkles & rays ---------- */

export function Rays({ color = '#FFC23A', ...p }: P & { color?: string }) {
  const rays = [-62, -36, -12, 12, 36, 62];
  return (
    <svg viewBox="-60 -60 120 60" {...p}>
      {rays.map((a) => (
        <line key={a} x1="0" y1="-30" x2="0" y2="-52" stroke={color} strokeWidth="7" strokeLinecap="round" transform={`rotate(${a})`} />
      ))}
    </svg>
  );
}

export function Sparkle({ color = '#FFC23A', ...p }: P & { color?: string }) {
  return <svg viewBox="0 0 24 24" {...p}><path d="M12 1c1 6 4 9 11 11-7 2-10 5-11 11-1-6-4-9-11-11 7-2 10-5 11-11z" fill={color} /></svg>;
}

/* ---------- trophy ---------- */

export function Trophy(p: P) {
  return (
    <svg viewBox="0 0 160 170" {...p}>
      <path d="M40 22 C10 22 8 70 50 74" fill="none" stroke="#F49B12" strokeWidth="12" strokeLinecap="round" />
      <path d="M120 22 C150 22 152 70 110 74" fill="none" stroke="#F49B12" strokeWidth="12" strokeLinecap="round" />
      <path d="M34 12 H126 V44 C126 82 104 100 80 100 C56 100 34 82 34 44 Z" fill="#FCB52A" />
      <path d="M48 20 V46 C48 66 58 80 70 86" fill="none" stroke="#FFE08A" strokeWidth="8" strokeLinecap="round" />
      <rect x="70" y="98" width="20" height="22" fill="#F49B12" />
      <path d="M44 120 H116 L122 148 H38 Z" fill="#6E4A2E" />
      <rect x="32" y="146" width="96" height="14" rx="6" fill="#57391F" />
      <path d="M80 34 l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff" opacity=".95" />
      <rect x="56" y="128" width="48" height="10" rx="5" fill="#FCB52A" />
    </svg>
  );
}

/* ---------- icons ---------- */

const ib = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const IconDots = (p: P) => <svg viewBox="0 0 24 24" {...p}><g fill="currentColor"><rect x="4" y="4" width="6.5" height="6.5" rx="2.2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2.2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2.2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2.2" /></g></svg>;
export const IconLock = (p: P) => <svg {...ib} {...p}><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>;
export const IconBulb = (p: P) => <svg {...ib} {...p}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" fill="currentColor" stroke="none" /></svg>;
export const IconNext = (p: P) => <svg {...ib} {...p}><path d="M9 5l7 7-7 7" /></svg>;
export const IconArrow = (p: P) => <svg {...ib} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IconMap = (p: P) => <svg {...ib} {...p}><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></svg>;
export const IconReticle = (p: P) => <svg {...ib} {...p}><path d="M4 9V5a1 1 0 011-1h4M15 4h4a1 1 0 011 1v4M20 15v4a1 1 0 01-1 1h-4M9 20H5a1 1 0 01-1-1v-4" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /></svg>;
export const IconStar = (p: P) => <svg viewBox="0 0 24 24" {...p}><path d="M12 2l3 6.5 7 .9-5.1 4.8 1.3 7L12 17.8 5.8 21.2l1.3-7L2 9.4l7-.9z" fill="currentColor" /></svg>;
export const IconCheckBadge = (p: P) => <svg viewBox="0 0 28 28" {...p}><circle cx="14" cy="14" r="13" fill="#5E9B5B" /><path d="M8 14.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const IconBookFilled = (p: P) => <svg {...ib} {...p}><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z" fill="currentColor" stroke="none" /><path d="M12 6v13.5" stroke="#4F3268" strokeWidth="1.6" /></svg>;
export const IconHomeFilled = (p: P) => <svg {...ib} {...p}><path d="M3.5 11L12 3.8l8.5 7.2V20a1 1 0 01-1 1H15v-6H9v6H4.5a1 1 0 01-1-1z" fill="currentColor" stroke="none" /></svg>;

/* ---------- explore map ---------- */

/** positions (in % of the map card) of the seven hidden eggs, in story order */
export const MAP_SPOTS: { x: number; y: number; place: string }[] = [
  { x: 24, y: 30, place: 'Fern Forest' },
  { x: 70, y: 22, place: 'Volcano Path' },
  { x: 50, y: 44, place: 'Sunny Meadow' },
  { x: 80, y: 50, place: 'Tall Trees' },
  { x: 22, y: 63, place: 'Rocky Hill' },
  { x: 62, y: 74, place: 'Blue Lake' },
  { x: 36, y: 88, place: 'Cloud Cliffs' },
];

export function MapIllustration(p: P) {
  const tree = (x: number, y: number, s = 1, c = '#5FA35A') => (
    <g transform={`translate(${x} ${y}) scale(${s})`} key={`${x}-${y}`}>
      <rect x="-2.5" y="0" width="5" height="10" rx="2" fill="#9C6B43" />
      <circle cx="0" cy="-6" r="10" fill={c} />
      <circle cx="-6" cy="-1" r="7" fill={c} />
      <circle cx="6" cy="-1" r="7" fill={c} />
      <circle cx="-3" cy="-10" r="3.5" fill="#fff" opacity=".18" />
    </g>
  );
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" {...p}>
      <rect width="300" height="400" fill="#BFE3C2" />
      <path d="M0 0 H300 V120 C240 140 180 100 120 120 C70 136 30 110 0 128 Z" fill="#CDEBA8" />
      <path d="M0 210 C60 190 120 230 180 214 C230 200 270 220 300 206 V400 H0 Z" fill="#B3DB8E" />
      {/* volcano */}
      <path d="M180 92 L212 30 L226 30 L262 92 Z" fill="#B98763" />
      <path d="M205 44 L212 30 L226 30 L233 44 C226 50 214 50 205 44 Z" fill="#F07A55" />
      <circle cx="222" cy="18" r="7" fill="#E9E1D8" opacity=".9" /><circle cx="232" cy="9" r="5" fill="#E9E1D8" opacity=".7" />
      {/* lake */}
      <ellipse cx="190" cy="300" rx="62" ry="30" fill="#8FD0E6" />
      <ellipse cx="175" cy="292" rx="22" ry="6" fill="#fff" opacity=".45" />
      {/* rocky hill */}
      <path d="M20 268 Q50 220 96 262 Z" fill="#C9B79C" />
      <circle cx="48" cy="258" r="9" fill="#B19E83" />
      {/* cliffs + clouds */}
      <path d="M0 352 Q60 330 140 360 L140 400 H0 Z" fill="#E6D3B3" />
      <g fill="#fff" opacity=".9"><ellipse cx="254" cy="372" rx="28" ry="10" /><ellipse cx="270" cy="364" rx="16" ry="10" /></g>
      {/* dotted trail */}
      <path d="M72 120 C120 140 190 70 210 96 S170 180 150 176 S240 196 240 200 S110 236 66 252 S200 296 186 296 S120 360 108 352" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round" opacity=".95" />
      {/* forest */}
      {[ [20, 70], [44, 54], [60, 90], [14, 112], [262, 150], [282, 182], [244, 184], [118, 60], [270, 250], [120, 230] ].map(([x, y], i) => tree(x, y, 1 + (i % 3) * 0.12, i % 2 ? '#6DB262' : '#4F9752'))}
      {/* flowers */}
      {[ [140, 190, '#F59AA0'], [160, 170, '#FFC94D'], [96, 200, '#fff'], [230, 120, '#F59AA0'], [60, 320, '#FFC94D'], [100, 300, '#F59AA0'] ].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r="4" fill={c as string} />)}
      {/* nest (Mama's home) */}
      <g transform="translate(150 140)">
        <ellipse cx="0" cy="6" rx="26" ry="9" fill="#A97A4D" />
        <ellipse cx="0" cy="2" rx="20" ry="6" fill="#7E5634" />
      </g>
    </svg>
  );
}
