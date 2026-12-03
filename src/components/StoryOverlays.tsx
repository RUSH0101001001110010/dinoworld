/**
 * Storyboard screens 5, 6, 7 and 9 as reusable pieces:
 *   FoundEgg    (5) "You found an Egg!" — Tap to Hatch
 *   HatchingHUD (6) "It's Hatching!" title + progress dots over the live AR view
 *   NewFriend   (7) teal header, the baby, name, species, quote, "Let's Be Friends!"
 *   ProfileBody (9) name, species, personality chips, Dino Facts, quote
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Button, IconButton } from './UI';
import { IconClose, IconHeart, IconPlay, IconSpeech } from './Icons';
import { CharacterArt, Rays, Sparkle, SpottedEgg } from './Art';
import { Wave } from './Chrome';
import { DINO_BY_ID, type DinoId } from '../data/dinosaurs';
import { sfx, speak } from '../audio/sound';

export function FoundEgg({ id, onHatch, onClose }: { id: DinoId; onHatch: () => void; onClose: () => void }) {
  const d = DINO_BY_ID[id];
  useEffect(() => { sfx.discover(); }, []);
  return (
    <div className="overlay" data-ui role="dialog" aria-label="You found an egg">
      <div className="wave-header" style={{ background: 'var(--sb-violet)', paddingBottom: 46 }}>
        <div className="sb-topbar">
          <IconButton label="Back to the camera" onClick={onClose}><IconClose /></IconButton>
          <span />
        </div>
        <h1 className="sb-title sb-title--light" style={{ textAlign: 'center', marginTop: 4 }}>You found<br />an Egg!</h1>
        <Wave color="var(--sb-cream)" />
      </div>
      <div style={{ position: 'relative', flex: 1, display: 'grid', placeItems: 'center', minHeight: 260 }}>
        <Rays style={{ position: 'absolute', right: '14%', top: 10, width: 70, transform: 'rotate(50deg)' }} className="rays" />
        <button data-ui aria-label="Tap to hatch" onClick={onHatch} style={{ width: 'min(52vw, 210px)' }}>
          <SpottedEgg style={{ width: '100%', height: 'auto', animation: 'wiggle 1.2s ease-in-out infinite', transformOrigin: '50% 90%' }} />
        </button>
        <p className="small" style={{ fontWeight: 800, color: 'var(--sb-plum-soft)' }}>Something is wiggling inside… it's {d.species.match(/^[aeiou]/i) ? 'an' : 'a'} {d.species} egg!</p>
      </div>
      <div className="sb-bottom">
        <Button variant="primary" icon={<IconPlay width={24} height={24} />} onClick={onHatch}>Tap to Hatch!</Button>
      </div>
    </div>
  );
}

export function HatchingHUD({ startedAt }: { startedAt: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setStep(Math.min(2, Math.floor((performance.now() - startedAt) / 1200))), 100);
    return () => window.clearInterval(t);
  }, [startedAt]);
  return (
    <div className="hatch-hud" aria-live="polite">
      <div style={{ transform: 'rotate(-4deg)' }}><h2>It's Hatching!</h2></div>
      <div className="hatch-dots">{[0, 1, 2].map((k) => <i key={k} className={k <= step ? 'on' : ''} />)}</div>
    </div>
  );
}

function Quote({ children }: { children: ReactNode }) {
  return <div className="sb-quote">{children}</div>;
}

export function NewFriend({ id, onBefriend, onDismiss, isFriend }: { id: DinoId; onBefriend?: () => void; onDismiss: () => void; isFriend: boolean }) {
  const d = DINO_BY_ID[id];
  return (
    <>
      <div className="overlay-dismiss" data-ui onClick={onDismiss} aria-label="Back to the camera" />
      <div className="overlay overlay--sheet" data-ui role="dialog" aria-label={`New friend: ${d.name}`}>
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 190, borderRadius: '30px 30px 0 0' }} aria-hidden>
          <path d="M0 0 H400 V110 C320 70 260 150 190 120 C120 92 60 140 0 160 Z" fill="var(--sb-teal)" />
        </svg>
        <div className="sb-topbar" style={{ paddingTop: 14 }}>
          <span />
          <IconButton label="Close" onClick={onDismiss}><IconClose /></IconButton>
        </div>
        <h1 className="sb-title sb-title--light" style={{ position: 'relative', textAlign: 'center', transform: 'rotate(-4deg)', marginTop: -14 }}>{isFriend ? 'My Friend!' : 'New Friend!'}</h1>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', height: 200, marginTop: 6 }}>
          <Rays style={{ position: 'absolute', right: '12%', top: 30, width: 56, transform: 'rotate(60deg)' }} className="rays" />
          <CharacterArt id={id} height={196} anim="bob" onClick={() => { sfx.chirp(d, true); speak(d.tapLines[0], d); }} />
        </div>
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <h2 className="sb-title" style={{ fontSize: 36 }}>{d.name}</h2>
          <p style={{ fontWeight: 700, color: 'var(--sb-plum)', fontSize: 15 }}>{d.species}</p>
        </div>
        <div className="sb-pad" style={{ marginTop: 12 }}>
          <Quote>“{d.introduction}” <span aria-hidden>😊</span></Quote>
          {d.flies && <p className="small center" style={{ marginTop: 8, color: 'var(--sb-plum-soft)', fontWeight: 700 }}>Psst — {d.name} is a flying reptile called a pterosaur, a cousin of the dinosaurs!</p>}
        </div>
        <div style={{ flex: 1 }} />
        <div className="sb-bottom">
          {onBefriend ? (
            <Button variant="primary" onClick={onBefriend}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>Let's Be Friends! <IconHeart width={22} height={22} /></span></Button>
          ) : (
            <Button variant="ghost" icon={<IconSpeech width={20} height={20} />} onClick={() => { sfx.chirp(d, true); speak(d.tapLines[Math.floor(Math.random() * d.tapLines.length)], d); }}>Say hi again</Button>
          )}
          <button data-ui className="small" style={{ fontWeight: 800, color: 'var(--sb-plum-soft)' }} onClick={onDismiss}>Keep exploring</button>
        </div>
      </div>
    </>
  );
}

export function ProfileBody({ id }: { id: DinoId }) {
  const d = DINO_BY_ID[id];
  return (
    <>
      <div style={{ textAlign: 'center' }}>
        <h2 className="sb-title" style={{ fontSize: 34 }}>{d.name}</h2>
        <p style={{ fontWeight: 700, color: 'var(--sb-plum)', fontSize: 14.5 }}>{d.species}</p>
      </div>
      <div className="trait-row">
        {d.traits.map((t) => <div className="trait" key={t.label}><span aria-hidden>{t.icon}</span><b>{t.label}</b></div>)}
      </div>
      <div className="facts-box">
        <h3 className="display">Dino Facts</h3>
        <ul>{d.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <p className="small" style={{ marginTop: 8, color: 'var(--sb-plum-soft)', fontWeight: 700 }}>
          <Sparkle width={14} height={14} style={{ verticalAlign: '-2px' }} /> <i>{d.scientificName}</i> · {d.meaning} · {d.diet}
        </p>
      </div>
      <div style={{ marginTop: 12 }}>
        <Quote>“{d.introduction}”</Quote>
      </div>
    </>
  );
}
