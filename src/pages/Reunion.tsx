/** Storyboard screen 11 — The Big Reunion: Mama Dino surrounded by her babies. */
import { useEffect, useMemo, useState } from 'react';
import type { Go } from '../App';
import { Button } from '../components/UI';
import { CharacterArt } from '../components/Art';
import { IconHeart } from '../components/Icons';
import { TopBar } from '../components/Chrome';
import { MAMA } from '../data/story';
import { DINOSAURS, DINO_BY_ID, TOTAL_DINOS, type DinoId } from '../data/dinosaurs';
import { progress, useProgress } from '../game/progress';
import { sfx, speak, stopSpeech } from '../audio/sound';

/** where each baby stands around Mama (left/bottom in % of the scene; h = art height in px) */
const SPOTS: Record<DinoId, { x: number; b: number; h: number; z: number }> = {
  noodles: { x: 62, b: 26, h: 150, z: 1 },
  floppy: { x: 58, b: 66, h: 84, z: 3 },
  spike: { x: 40, b: 22, h: 96, z: 2 },
  chompy: { x: 0, b: 2, h: 112, z: 3 },
  tricky: { x: 28, b: 0, h: 96, z: 4 },
  pebble: { x: 50, b: 0, h: 78, z: 5 },
  bubbles: { x: 70, b: 2, h: 108, z: 4 },
};

export function Reunion({ go }: { go: Go }) {
  const { collected } = useProgress();
  const [line, setLine] = useState(0);
  const all = collected.length >= TOTAL_DINOS;
  const babies = DINOSAURS.filter((d) => collected.includes(d.id));
  const confetti = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 4, dur: 3 + Math.random() * 3,
    color: ['#F59AA0', '#FFC23A', '#70BCAF', '#8864AE', '#8CC56B', '#fff'][i % 6], rot: Math.random() * 360,
  })), []);

  useEffect(() => { if (all) sfx.celebrate(); return () => stopSpeech(); }, [all]);
  useEffect(() => { if (all) { speak(MAMA.reunion[line], undefined, { mama: true }); sfx.mama(true); } }, [line, all]);

  const advance = () => {
    if (line < MAMA.reunion.length - 1) setLine(line + 1);
    else { progress.setReunionSeen(); go('complete'); }
  };

  return (
    <div className="sb-screen">
      {all && <div className="confetti" aria-hidden>{confetti.map((c, i) => <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`, transform: `rotate(${c.rot}deg)` }} />)}</div>}
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 300 }} aria-hidden>
        <path d="M0 0 H400 V200 C330 170 280 240 200 220 C130 202 70 250 0 236 Z" fill="var(--sb-coral)" />
      </svg>
      <div style={{ position: 'relative' }}>
        <TopBar go={go} back={() => go('collection')} />
        <h1 className="sb-title sb-title--light" style={{ textAlign: 'center', transform: 'rotate(-3deg)' }}>The Big<br />Reunion!</h1>
      </div>

      <div className="family-scene" style={{ position: 'relative', flex: 1, minHeight: 300, margin: '0 10px' }}>
        <IconHeart className="heart" width={30} height={30} style={{ left: '8%', top: '8%' }} />
        <IconHeart className="heart" width={24} height={24} style={{ right: '6%', top: '22%', animationDelay: '.8s' }} />
        <div style={{ position: 'absolute', left: '2%', bottom: '14%', zIndex: 1 }}>
          <CharacterArt id="mama" height={240} onClick={() => sfx.mama(true)} />
        </div>
        {babies.map((d, i) => {
          const s = SPOTS[d.id];
          return (
            <div key={d.id} style={{ position: 'absolute', left: `${s.x}%`, bottom: `${s.b}%`, zIndex: s.z }}>
              <CharacterArt id={d.id} height={s.h} anim="hop" delay={i * 0.13} onClick={() => sfx.chirp(DINO_BY_ID[d.id], true)} />
            </div>
          );
        })}
      </div>

      <div className="sb-pad">
        <div className="sb-quote" key={line} style={{ animation: 'bubble-in .35s ease both' }} aria-live="polite">
          {all ? <>{MAMA.reunion[line]} {line === MAMA.reunion.length - 1 && <IconHeart width={18} height={18} style={{ color: '#EB4F5E', verticalAlign: '-3px' }} />}</>
            : `I can see ${collected.length} of my ${TOTAL_DINOS} babies… please find the rest!`}
        </div>
      </div>
      <div className="sb-bottom">
        {all ? (
          <Button variant="primary" onClick={advance}>{line < MAMA.reunion.length - 1 ? 'Next' : 'Complete Adventure'}</Button>
        ) : (
          <Button variant="primary" onClick={() => go('explore')}>Keep exploring</Button>
        )}
      </div>
    </div>
  );
}
