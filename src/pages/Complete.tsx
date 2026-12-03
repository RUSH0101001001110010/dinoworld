/** Storyboard screen 12 — Adventure Complete! */
import { useEffect } from 'react';
import type { Go } from '../App';
import { Button } from '../components/UI';
import { IconCheckBadge, Rays, Trophy } from '../components/Art';
import { IconReplay } from '../components/Icons';
import { TopBar, Wave } from '../components/Chrome';
import { COMPLETE } from '../data/story';
import { progress } from '../game/progress';
import { sfx } from '../audio/sound';

export function Complete({ go }: { go: Go }) {
  useEffect(() => { sfx.celebrate(); }, []);
  return (
    <div className="sb-screen" style={{ background: 'var(--sb-purple-2)' }}>
      <div style={{ position: 'relative', background: 'var(--sb-cream)', paddingBottom: 30 }}>
        <TopBar go={go} back={() => go('reunion')} />
        <Wave color="var(--sb-purple-2)" />
      </div>
      <h1 className="sb-title sb-title--light" style={{ textAlign: 'center', transform: 'rotate(-3deg)', marginTop: 4 }}>Adventure<br />Complete!</h1>
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', margin: '18px 0 10px' }}>
        <Rays style={{ position: 'absolute', left: '50%', top: -6, width: 220, transform: 'translateX(-50%)' }} className="rays" />
        <Trophy className="trophy" style={{ width: 150, height: 'auto', position: 'relative' }} />
      </div>
      <div className="sb-pad">
        <div className="checklist">
          {COMPLETE.checklist.map((c) => <div key={c}><IconCheckBadge /> <span>{c}</span></div>)}
        </div>
      </div>
      <div style={{ flex: 1 }} />
      <div className="sb-bottom">
        <Button variant="ghost" onClick={() => { progress.reset(); go('story'); }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>Play Again <IconReplay width={22} height={22} /></span>
        </Button>
        <button data-ui className="small" style={{ color: '#EBDDF6', fontWeight: 800 }} onClick={() => go('collection')}>View my Dino Family</button>
      </div>
    </div>
  );
}
