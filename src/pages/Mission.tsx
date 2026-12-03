/** Storyboard screen 3 — Your Mission: one egg slot per missing baby. */
import type { Go } from '../App';
import { Button } from '../components/UI';
import { IconPlay } from '../components/Icons';
import { EggSlot, SpottedEgg } from '../components/Art';
import { TopBar } from '../components/Chrome';
import { MISSION } from '../data/story';
import { DINOSAURS, TOTAL_DINOS } from '../data/dinosaurs';
import { ARTS } from '../characters/thumbnails';
import { useProgress } from '../game/progress';

export function Mission({ go }: { go: Go }) {
  const { collected } = useProgress();
  return (
    <div className="sb-screen">
      <TopBar go={go} back={() => go('story')} />
      <div style={{ textAlign: 'center', marginTop: 2 }}>
        <h1 className="sb-title">{MISSION.title}</h1>
        <p className="sb-sub" style={{ marginTop: 4 }}>{MISSION.subtitle}</p>
      </div>

      <div className="sb-pad" style={{ marginTop: 14 }}>
        <div className="egg-grid" aria-label={`${collected.length} of ${TOTAL_DINOS} babies found`}>
          {DINOSAURS.map((d, i) => {
            const got = collected.includes(d.id);
            return (
              <div key={d.id} className="egg-grid__item" title={got ? d.name : 'Missing egg'} style={{ animation: `pop-in .45s ${i * 0.06}s cubic-bezier(.3,1.6,.5,1) both` }}>
                <EggSlot style={got ? { opacity: .45 } : undefined} />
                {got && <img src={ARTS[d.id]} alt={d.name} />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="sb-pad" style={{ marginTop: 16 }}>
        <div className="steps-card">
          {MISSION.steps.map((s, i) => (
            <div key={s.text}>
              <SpottedEgg className="step-egg" aria-hidden color={s.egg[0]} spots={[s.egg[1], s.egg[1], s.egg[1]]} outline={s.egg[1]} style={{ animationDelay: `${i * 0.18}s` }} />
              <span>{s.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1 }} />
      <div className="sb-bottom">
        <Button variant="primary" onClick={() => go('explore')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>Explore Now <IconPlay width={24} height={24} /></span>
        </Button>
      </div>
    </div>
  );
}
