/** Storyboard screen 2 — Meet Mama Dino. */
import { useEffect, useState } from 'react';
import type { Go } from '../App';
import { Button } from '../components/UI';
import { CharacterArt, IconArrow, Rays } from '../components/Art';
import { IconHeart } from '../components/Icons';
import { TopBar } from '../components/Chrome';
import { MAMA } from '../data/story';
import { MAMA_ART } from '../data/dinosaurs';
import { progress } from '../game/progress';
import { sfx, speak, stopSpeech } from '../audio/sound';

export function Story({ go }: { go: Go }) {
  const [i, setI] = useState(0);
  const lines = MAMA.intro;
  const last = i === lines.length - 1;
  useEffect(() => { speak(`${lines[i].head} ${lines[i].text}`, undefined, { mama: true }); sfx.mama(false); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeech(), []);

  const next = () => {
    if (!last) setI(i + 1);
    else { progress.setIntroSeen(); go('mission'); }
  };

  return (
    <div className="sb-screen">
      {/* coral backdrop with the sweeping curve from the storyboard */}
      <svg viewBox="0 0 400 520" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 430 }} aria-hidden>
        <path d="M0 0 H400 V300 C330 250 300 330 230 330 C150 330 120 420 0 440 Z" fill="var(--sb-coral)" />
      </svg>
      <div style={{ position: 'relative' }}>
        <TopBar go={go} back={() => go('welcome')} />
        <h1 className="sb-title sb-title--light" style={{ textAlign: 'center', marginTop: 6 }}>Meet<br />Mama Dino</h1>
      </div>

      <div style={{ position: 'relative', flex: 1, minHeight: 360 }}>
        <Rays style={{ position: 'absolute', left: '44%', top: 6, width: 54, transform: 'rotate(40deg)' }} className="rays" />
        <div style={{ position: 'absolute', left: -14, bottom: 0 }}>
          <CharacterArt id="mama" src={last ? MAMA_ART.art : MAMA_ART.worried} height={330} onClick={() => sfx.mama(false)} style={{ transformOrigin: '30% 100%' }} />
        </div>
        <div className="sb-dialog" key={i} style={{ position: 'absolute', right: 16, top: 104, width: 'min(62%, 230px)', animation: 'bubble-in .35s ease both' }} aria-live="polite">
          <div className="sb-dialog__head">{lines[i].head}</div>
          <p>{lines[i].text} {last && <IconHeart width={18} height={18} style={{ color: '#EB4F5E', verticalAlign: '-3px' }} />}</p>
          <div style={{ display: 'flex', gap: 5, marginTop: 10 }}>
            {lines.map((_, k) => <i key={k} style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 9, background: k === i ? 'var(--sb-coral)' : '#EBD6CC', transition: 'width .2s' }} />)}
          </div>
        </div>
      </div>

      <div className="sb-bottom">
        <Button variant="primary" onClick={next} icon={null}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>{last ? "I'll Help!" : 'Next'} <IconArrow width={24} height={24} /></span>
        </Button>
      </div>
    </div>
  );
}
