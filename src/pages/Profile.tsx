/** Storyboard screen 9 — character profile with back / next arrows. */
import { useEffect, useState } from 'react';
import type { Go } from '../App';
import { CharacterArt, IconNext } from '../components/Art';
import { IconBack, IconCube } from '../components/Icons';
import { DinoViewer } from '../components/DinoViewer';
import { BottomNav, TopBar, Wave } from '../components/Chrome';
import { ProfileBody } from '../components/StoryOverlays';
import { DINO_BY_ID, DINOSAURS, type DinoId } from '../data/dinosaurs';
import { useProgress } from '../game/progress';
import { sfx, speak, stopSpeech } from '../audio/sound';

export function Profile({ go, id }: { go: Go; id: DinoId }) {
  const { collected } = useProgress();
  const [view3d, setView3d] = useState(false);
  // only befriended babies can be browsed; fall back to the first friend
  const list = DINOSAURS.filter((d) => collected.includes(d.id));
  const d = collected.includes(id) ? DINO_BY_ID[id] : list[0];
  useEffect(() => () => stopSpeech(), []);
  useEffect(() => { if (!d) go('collection'); }, [d, go]);
  if (!d) return null;
  const idx = list.findIndex((x) => x.id === d.id);
  const step = (k: number) => { sfx.tap(); go('profile', list[(idx + k + list.length) % list.length].id); };

  return (
    <div className="sb-screen sb-with-nav">
      <div className="profile-hero" style={{ background: 'transparent' }}>
        <div className="profile-hero__blob" style={{ background: '#F8A94B' }} />
        <div style={{ position: 'absolute', inset: '0 0 auto 0' }}><TopBar go={go} back={() => go('collection')} /></div>
        {list.length > 1 && <button data-ui className="profile-nav" style={{ left: 14 }} aria-label="Previous friend" onClick={() => step(-1)}><IconBack /></button>}
        {list.length > 1 && <button data-ui className="profile-nav" style={{ right: 14 }} aria-label="Next friend" onClick={() => step(1)}><IconNext /></button>}
        {view3d ? (
          <div style={{ position: 'absolute', inset: '40px 40px 30px' }}><DinoViewer id={d.id} className="profile-3d" /></div>
        ) : (
          <CharacterArt id={d.id} height={205} style={{ position: 'relative', marginBottom: 30, maxWidth: '80%', objectFit: 'contain' }}
            onClick={() => { const line = d.tapLines[Math.floor(Math.random() * d.tapLines.length)]; sfx.chirp(d, true); speak(line, d); }} />
        )}
        <button data-ui className="profile-3d-toggle" onClick={() => { sfx.tap(); setView3d((v) => !v); }}><IconCube width={16} height={16} /> {view3d ? '2D art' : 'See in 3D'}</button>
        <Wave color="var(--sb-cream)" className="wave-header__wave" />
      </div>
      <div className="sb-pad" style={{ marginTop: -14, position: 'relative' }}>
        <ProfileBody id={d.id} />
        <p className="small center" style={{ marginTop: 10, color: 'var(--sb-plum-soft)', fontWeight: 700 }}>{idx + 1} of {list.length} friends · tap {d.name} to hear them talk</p>
      </div>
      <BottomNav go={go} active="book" />
    </div>
  );
}
