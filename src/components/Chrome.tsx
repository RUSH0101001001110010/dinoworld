/**
 * Screen chrome shared by the storyboard screens: wave headers, the top bar
 * (back circle + 2×2 dots menu), the app menu sheet and the bottom navigation.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Go } from '../App';
import { IconButton } from './UI';
import { IconBack, IconBook, IconHome, IconMarker, IconReplay, IconSoundOff, IconSoundOn } from './Icons';
import { IconBookFilled, IconDots, IconMap } from './Art';
import { progress, useProgress } from '../game/progress';
import { sfx, unlockAudio } from '../audio/sound';
import { IconPlay } from './Icons';

export function Wave({ color, flip = false, className = 'wave-header__wave' }: { color: string; flip?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 44" preserveAspectRatio="none" aria-hidden style={flip ? { transform: 'scaleY(-1)' } : undefined}>
      <path d="M0 18 C60 2 110 40 190 26 C260 14 320 0 400 20 V44 H0 Z" fill={color} />
    </svg>
  );
}

/** coloured header with a wavy cream bottom edge */
export function WaveHeader({ color, bg = 'var(--sb-cream)', children, style }: { color: string; bg?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="wave-header" style={{ background: color, ...style }}>
      {children}
      <Wave color={bg} />
    </div>
  );
}

export function TopBar({ go, back, light = false, right }: { go: Go; back?: () => void; light?: boolean; right?: ReactNode }) {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <div className="sb-topbar">
        {back ? <IconButton label="Back" onClick={back} className={light ? '' : ''}><IconBack /></IconButton> : <span style={{ width: 44 }} />}
        <div className="sb-topbar__right">
          {right}
          <IconButton label="Menu" className="dots-btn" onClick={() => setMenu(true)}><IconDots /></IconButton>
        </div>
      </div>
      {menu && <AppMenu go={go} onClose={() => setMenu(false)} />}
    </>
  );
}

export function AppMenu({ go, onClose }: { go: Go; onClose: () => void }) {
  const { soundOn, collected } = useProgress();
  const item = (icon: ReactNode, label: string, fn: () => void) => (
    <button data-ui className="menu-item" onClick={() => { unlockAudio(); sfx.tap(); fn(); }}>{icon}<span>{label}</span></button>
  );
  return (
    <div className="backdrop" data-ui onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet">
        <div className="sheet__grab" />
        <h2 className="display" style={{ fontSize: 26, color: 'var(--sb-plum)' }}>Menu</h2>
        <div className="menu-list">
          {item(soundOn ? <IconSoundOn /> : <IconSoundOff />, soundOn ? 'Sound: on' : 'Sound: off', () => progress.setSound(!soundOn))}
          {item(<IconHome />, 'Home', () => { onClose(); go('welcome'); })}
          {item(<IconMap />, 'Explore map', () => { onClose(); go('explore'); })}
          {item(<IconBookFilled />, `My Dino Family (${collected.length})`, () => { onClose(); go('collection'); })}
          {item(<IconMarker />, 'Printable egg markers', () => { onClose(); go('markers'); })}
          {item(<IconReplay />, 'Start a new adventure', () => {
            if (window.confirm('Start over? Your Dino Family will be cleared.')) { progress.reset(); onClose(); go('welcome'); }
          })}
        </div>
      </div>
    </div>
  );
}

export function BottomNav({ go, active }: { go: Go; active: 'home' | 'book' | 'map' }) {
  const tap = (fn: () => void) => () => { unlockAudio(); sfx.tap(); fn(); };
  return (
    <nav className="bottom-nav" data-ui aria-label="Main">
      <button className={`bottom-nav__btn ${active === 'home' ? 'bottom-nav__btn--active' : ''}`} aria-label="Home" onClick={tap(() => go('welcome'))}><IconHome /></button>
      <button className="bottom-nav__play" aria-label="Explore in AR" onClick={tap(() => go('ar'))}><IconPlay /></button>
      <button className={`bottom-nav__btn ${active === 'book' ? 'bottom-nav__btn--active' : ''}`} aria-label="My Dino Family" onClick={tap(() => go('collection'))}><IconBook /></button>
    </nav>
  );
}
