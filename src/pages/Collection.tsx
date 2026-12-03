/** Storyboard screen 8 — My Dino Family. */
import type { Go } from '../App';
import { EggSlot } from '../components/Art';
import { BottomNav, TopBar } from '../components/Chrome';
import { DINOSAURS, TOTAL_DINOS } from '../data/dinosaurs';
import { ARTS } from '../characters/thumbnails';
import { useProgress } from '../game/progress';
import { sfx } from '../audio/sound';

export function Collection({ go }: { go: Go }) {
  const { collected } = useProgress();
  const all = collected.length >= TOTAL_DINOS;
  return (
    <div className="sb-screen sb-with-nav">
      <TopBar go={go} back={() => go('explore')} />
      <div style={{ textAlign: 'center' }}>
        <h1 className="sb-title sb-tilt" style={{ transform: 'rotate(-3deg)' }}>My Dino Family</h1>
        <p className="sb-sub" style={{ marginTop: 6 }}>{collected.length} / {TOTAL_DINOS} Babies Found</p>
      </div>
      <div className="sb-pad" style={{ marginTop: 16 }}>
        <div className="family-grid">
          {DINOSAURS.map((d, i) => {
            const got = collected.includes(d.id);
            return got ? (
              <button key={d.id} data-ui className="family-card" style={{ background: `linear-gradient(180deg, ${d.tint}55, #fff 70%)`, animation: `pop-in .4s ${i * 0.05}s both` }}
                onClick={() => { sfx.tap(); go('profile', d.id); }} aria-label={`${d.name} the ${d.species}`}>
                <img src={ARTS[d.id]} alt="" />
                <b>{d.name}</b>
              </button>
            ) : (
              <div key={d.id} className="family-card family-card--locked" aria-label="Not found yet" style={{ animation: `pop-in .4s ${i * 0.05}s both` }}>
                <div className="family-card__lock"><EggSlot lock style={{ width: '64%', height: 'auto' }} /></div>
                <b style={{ color: '#9C7E66' }}>???</b>
              </div>
            );
          })}
        </div>
        {all ? (
          <button data-ui className="btn btn--sun" style={{ width: '100%', marginTop: 16 }} onClick={() => go('reunion')}>Bring them to Mama!</button>
        ) : (
          <p className="small center" style={{ marginTop: 14, fontWeight: 700, color: 'var(--sb-plum-soft)' }}>Tap the play button to keep hunting for eggs.</p>
        )}
      </div>
      <BottomNav go={go} active="book" />
    </div>
  );
}
