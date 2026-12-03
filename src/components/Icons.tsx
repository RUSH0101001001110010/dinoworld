import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const IconBack = (p: P) => <svg {...base} {...p}><path d="M15 5l-7 7 7 7" /></svg>;
export const IconClose = (p: P) => <svg {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const IconSoundOn = (p: P) => <svg {...base} {...p}><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></svg>;
export const IconSoundOff = (p: P) => <svg {...base} {...p}><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" /><path d="M17 9l5 6M22 9l-5 6" /></svg>;
export const IconBook = (p: P) => <svg {...base} {...p}><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15z" /><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5" /><path d="M9 8h6" /></svg>;
export const IconCamera = (p: P) => <svg {...base} {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
export const IconCube = (p: P) => <svg {...base} {...p}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9" /></svg>;
export const IconMarker = (p: P) => <svg {...base} {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 8h3v3H8zM14 13h2v3h-3" /></svg>;
export const IconPrint = (p: P) => <svg {...base} {...p}><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" /><path d="M7 14h10v7H7z" /></svg>;
export const IconHeart = (p: P) => <svg {...base} {...p}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill="currentColor" /></svg>;
export const IconPlay = (p: P) => <svg {...base} {...p}><path d="M8 5l11 7-11 7z" fill="currentColor" /></svg>;
export const IconReplay = (p: P) => <svg {...base} {...p}><path d="M4 12a8 8 0 108-8H8" /><path d="M10 1L7 4l3 3" /></svg>;
export const IconFollow = (p: P) => <svg {...base} {...p}><circle cx="8" cy="7" r="3" /><path d="M3 20c0-3 2.5-5 5-5s5 2 5 5" /><path d="M15 11h6M18 8l3 3-3 3" /></svg>;
export const IconHome = (p: P) => <svg {...base} {...p}><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></svg>;
export const IconSpeech = (p: P) => <svg {...base} {...p}><path d="M4 5h16v11H9l-5 4z" /></svg>;
export const IconDownload = (p: P) => <svg {...base} {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>;

export function Footprint(p: P) {
  return (
    <svg viewBox="0 0 40 40" {...p}>
      <g fill="currentColor">
        <ellipse cx="20" cy="26" rx="8" ry="9" />
        <ellipse cx="10" cy="13" rx="3.2" ry="6" transform="rotate(-25 10 13)" />
        <ellipse cx="20" cy="9" rx="3.2" ry="6.5" />
        <ellipse cx="30" cy="13" rx="3.2" ry="6" transform="rotate(25 30 13)" />
      </g>
    </svg>
  );
}

export function EggIcon({ filled = true, color = '#FFF5E5', spot = '#91B89B', ...p }: P & { filled?: boolean; color?: string; spot?: string }) {
  return (
    <svg viewBox="0 0 26 32" {...p}>
      <path d="M13 1C6.5 1 1.5 11 1.5 18.5 1.5 26 6.8 31 13 31s11.5-5 11.5-12.5C24.5 11 19.5 1 13 1z" fill={filled ? color : 'none'} stroke="#315B43" strokeWidth="2" />
      {filled && <><circle cx="8.5" cy="15" r="2.4" fill={spot} /><circle cx="16.5" cy="10" r="1.8" fill="#FF9985" /><circle cx="17" cy="21" r="2.8" fill="#FFD76A" /></>}
    </svg>
  );
}
