import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { sfx, unlockAudio } from '../audio/sound';
import { progress, useProgress } from '../game/progress';
import { DINOSAURS, TOTAL_DINOS, type DinoId } from '../data/dinosaurs';
import { EggIcon, IconSoundOff, IconSoundOn } from './Icons';
import { getThumbnails } from '../characters/thumbnails';

export function Logo({ size = 'small' }: { size?: 'small' | 'hero' }) {
  const letters = 'DINOWORLD'.split('');
  const colors = ['#FFD76A', '#FF9985', '#C8E78A', '#A9D9EF', '#FFD76A', '#FF9985', '#C8E78A', '#A9D9EF', '#FFD76A'];
  return (
    <span className={`logo logo--${size}`} aria-label="DINOWORLD">
      <span className="logo__word" aria-hidden>
        {letters.map((l, i) => (
          <span key={i} style={size === 'hero' ? { color: colors[i], transform: `rotate(${(i % 2 ? 1 : -1) * 3}deg) translateY(${i % 2 ? 2 : -2}px)` } : undefined}>{l}</span>
        ))}
      </span>
    </span>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'sun' | 'lime' | 'ghost'; block?: boolean; small?: boolean; icon?: ReactNode; silent?: boolean };
export function Button({ variant = 'primary', block, small, icon, children, className = '', onClick, silent, ...rest }: BtnProps) {
  return (
    <button
      data-ui
      className={`btn btn--${variant} ${block ? 'btn--block' : ''} ${small ? 'btn--sm' : ''} ${className}`}
      onClick={(e) => { unlockAudio(); if (!silent) sfx.tap(); onClick?.(e); }}
      {...rest}
    >
      {variant !== 'ghost' && <span className="btn__shine" />}
      {icon}
      <span>{children}</span>
    </button>
  );
}

export function IconButton({ label, dark, children, onClick, className = '' }: { label: string; dark?: boolean; children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <button data-ui aria-label={label} title={label} className={`icon-btn ${dark ? 'icon-btn--dark' : ''} ${className}`} onClick={() => { unlockAudio(); sfx.tap(); onClick(); }}>
      {children}
    </button>
  );
}

export function SoundToggle({ dark }: { dark?: boolean }) {
  const { soundOn } = useProgress();
  return (
    <IconButton dark={dark} label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={() => progress.setSound(!soundOn)}>
      {soundOn ? <IconSoundOn /> : <IconSoundOff />}
    </IconButton>
  );
}

export function EggCounter() {
  const { collected } = useProgress();
  const [bump, setBump] = useState(false);
  const prev = useRef(collected.length);
  useEffect(() => {
    if (collected.length !== prev.current) { setBump(true); const t = setTimeout(() => setBump(false), 650); prev.current = collected.length; return () => clearTimeout(t); }
  }, [collected.length]);
  return (
    <div className={`egg-counter ${bump ? 'bump' : ''}`} aria-label={`${collected.length} of ${TOTAL_DINOS} babies found`}>
      <EggIcon />
      <span>{collected.length}/{TOTAL_DINOS}</span>
    </div>
  );
}

export function useThumbs() {
  const [t, setT] = useState<Record<string, string> | null>(null);
  useEffect(() => { let alive = true; getThumbnails().then((x) => alive && setT(x)); return () => { alive = false; }; }, []);
  return t;
}

export function EggSlots() {
  const { collected } = useProgress();
  const thumbs = useThumbs();
  return (
    <div className="slots">
      {DINOSAURS.map((d) => {
        const got = collected.includes(d.id);
        return (
          <div key={d.id} className={`slot ${got ? 'slot--filled' : ''}`} title={got ? d.name : 'Missing egg'}>
            {got && thumbs?.[d.id] ? <img src={thumbs[d.id]} alt={d.name} /> : <span className="slot__q">?</span>}
          </div>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return <div className="progress" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><div className="progress__bar" style={{ width: `${Math.max(4, value * 100)}%` }} /></div>;
}

export function Toast({ text, img }: { text: string; img?: string }) {
  return <div className="toast" role="status">{img && <img src={img} alt="" />}<span>{text}</span></div>;
}

/** Typewriter text for dialogue */
export function Typewriter({ text, speed = 24, onDone }: { text: string; speed?: number; onDone?: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); }, [text]);
  useEffect(() => {
    if (n >= text.length) { onDone?.(); return; }
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + 2)), speed);
    return () => clearTimeout(t);
  }, [n, text]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span>{text.slice(0, n)}<span style={{ opacity: 0 }}>{text.slice(n)}</span></span>;
}

export function dinoName(id: DinoId) { return DINOSAURS.find((d) => d.id === id)?.name ?? id; }
