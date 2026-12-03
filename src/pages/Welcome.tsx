/** Storyboard screen 1 — Welcome: Chompy popping out of an egg. */
import { useEffect, useState } from 'react';
import type { Go } from '../App';
import { Button, IconButton } from '../components/UI';
import { IconPlay, IconSoundOff, IconSoundOn } from '../components/Icons';
import { CharacterArt, EggShellFront, IconDots, Rays } from '../components/Art';
import { AppMenu } from '../components/Chrome';
import { GAME } from '../data/story';
import { DINO_BY_ID, TOTAL_DINOS } from '../data/dinosaurs';
import { progress, useProgress } from '../game/progress';
import { sfx, speak, startAmbience } from '../audio/sound';

/** one colour per character: Mama, Chompy, Tricky, Floppy, Spike, Bubbles, Noodles, Pebble, Mama */
const TITLE_COLORS = ['#9B6FD6', '#F28A2E', '#6DB33F', '#F6B21B', '#7F89E0', '#E8655A', '#4FAE8B', '#E9A928', '#9B6FD6'];

function Bush({ x, s = 1, c = '#7DBA5C' }: { x: string; s?: number; c?: string }) {
  return (
    <svg viewBox="0 0 120 90" style={{ position: 'absolute', bottom: 0, left: x, width: 120 * s, height: 90 * s }} aria-hidden>
      <path d="M8 90 C0 60 22 40 40 50 C42 20 82 14 88 44 C108 36 124 64 112 90 Z" fill={c} />
      <path d="M40 50 C46 62 44 76 40 90" stroke="#5E9E48" strokeWidth="3" fill="none" />
    </svg>
  );
}

export function Welcome({ go }: { go: Go }) {
  const p = useProgress();
  const [menu, setMenu] = useState(false);
  const started = p.introSeen || p.collected.length > 0;
  useEffect(() => { document.title = 'DINOWORLD'; }, []);

  const start = () => {
    startAmbience();
    if (!started) { go('story'); return; }
    if (p.collected.length >= TOTAL_DINOS) go(p.reunionSeen ? 'collection' : 'reunion');
    else go('explore');
  };

  return (
    <div className="sb-screen">
      <div className="sb-topbar">
        <span style={{ width: 44 }} />
        <div className="sb-topbar__right">
          <IconButton label={p.soundOn ? 'Mute sound' : 'Turn sound on'} className="icon-btn--purple" onClick={() => progress.setSound(!p.soundOn)}>
            {p.soundOn ? <IconSoundOn /> : <IconSoundOff />}
          </IconButton>
          <IconButton label="Menu" className="dots-btn" onClick={() => setMenu(true)}><IconDots /></IconButton>
        </div>
      </div>

      <div style={{ position: 'relative', textAlign: 'center', marginTop: 22 }}>
        <Rays style={{ position: 'absolute', left: 'calc(50% - 50px)', top: -40, width: 100 }} className="rays" />
        <h1 className="hero-title" aria-label={GAME.title}>
          {GAME.title.split('').map((ch, i) => (
            <span key={i} aria-hidden style={{ color: TITLE_COLORS[i % TITLE_COLORS.length], animationDelay: `${i * 0.09}s` }}>{ch}</span>
          ))}
        </h1>
        <p className="hero-tagline">{GAME.tagline}</p>
      </div>

      <div style={{ position: 'relative', flex: 1, minHeight: 300, marginTop: 8 }}>
        <Bush x="-30px" s={1.2} />
        <Bush x="calc(100% - 110px)" s={1.1} c="#8CC56B" />
        <div style={{ position: 'absolute', left: '50%', bottom: 4, width: 250, height: 330, transform: 'translateX(-50%)' }}>
          <Rays style={{ position: 'absolute', right: -18, top: 70, width: 64, transform: 'rotate(60deg)' }} className="rays" />
          <div style={{ position: 'absolute', left: 30, right: 30, bottom: 74, display: 'flex', justifyContent: 'center' }}>
            <CharacterArt id="chompy" height={225} anim="hop" onClick={() => { sfx.chirp(DINO_BY_ID.chompy, true); speak('Rawr! Adventure time!', DINO_BY_ID.chompy); }} />
          </div>
          <EggShellFront style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', pointerEvents: 'none' }} />
        </div>
      </div>

      <div className="sb-bottom">
        <Button variant="primary" icon={<IconPlay width={26} height={26} />} onClick={start}>
          {started ? 'Continue Adventure' : 'Start Adventure'}
        </Button>
        {started && (
          <button data-ui className="small" style={{ fontWeight: 800, color: 'var(--sb-plum-soft)', textDecoration: 'underline' }}
            onClick={() => { if (confirm('Start a brand-new adventure? Your Dino Family will be cleared.')) { progress.reset(); startAmbience(); go('story'); } }}>
            New game
          </button>
        )}
      </div>
      {menu && <AppMenu go={go} onClose={() => setMenu(false)} />}
    </div>
  );
}
