/** Storyboard screen 10 — Explore: illustrated map of where the eggs are hiding. */
import type { SVGProps } from 'react';
import type { Go } from '../App';
import { IconButton } from '../components/UI';
import { EggSlot, MapIllustration, MAP_SPOTS, SpottedEgg } from '../components/Art';
import { BottomNav, TopBar } from '../components/Chrome';
import { IconCamera } from '../components/Icons';
import { DINOSAURS, TOTAL_DINOS } from '../data/dinosaurs';
import { ARTS } from '../characters/thumbnails';
import { useProgress } from '../game/progress';

function Pin(p: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" {...p}><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7z" fill="currentColor" /><circle cx="12" cy="9" r="2.6" fill="var(--sb-cream)" /></svg>;
}

export function ExploreMap({ go }: { go: Go }) {
  const { collected } = useProgress();
  const next = DINOSAURS.find((d) => !collected.includes(d.id));
  const done = collected.length >= TOTAL_DINOS;
  return (
    <div className="sb-screen sb-with-nav">
      <TopBar go={go} back={() => go('mission')} right={<IconButton label="Open AR camera" onClick={() => go('ar')}><IconCamera /></IconButton>} />
      <h1 className="sb-title" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 calc(var(--safe-left) + 26px)', fontSize: 34 }}>
        <Pin width={30} height={30} style={{ color: 'var(--sb-plum)' }} /> Explore
      </h1>
      <p style={{ padding: '2px calc(var(--safe-left) + 26px) 0', fontWeight: 700, color: 'var(--sb-plum-soft)', fontSize: 14.5 }}>
        {done ? 'Every egg is home! Visit Mama for the big reunion.' : `${collected.length} / ${TOTAL_DINOS} found · tap the wobbling egg to search for it in AR`}
      </p>

      <div className="map-card">
        <MapIllustration className="map-bg" />
        {DINOSAURS.map((d, i) => {
          const s = MAP_SPOTS[i];
          const got = collected.includes(d.id);
          const isNext = next?.id === d.id;
          return (
            <button key={d.id} data-ui className={`map-egg ${isNext ? 'map-egg--next' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }}
              aria-label={got ? `${d.name} found at ${s.place}` : `Hidden egg at ${s.place}`}
              onClick={() => (got ? go('profile', d.id) : go('ar'))}>
              {got ? <img src={ARTS[d.id]} alt="" style={{ width: 62 }} /> : isNext ? <SpottedEgg /> : <EggSlot />}
              <span className="map-label" style={{ top: '100%' }}>{got ? d.name : s.place}</span>
            </button>
          );
        })}
        {done && (
          <button data-ui className="btn btn--sun" style={{ position: 'absolute', left: '50%', bottom: 16, transform: 'translateX(-50%)', fontSize: 17, whiteSpace: 'nowrap' }} onClick={() => go('reunion')}>
            Go to the reunion
          </button>
        )}
      </div>
      <BottomNav go={go} active="map" />
    </div>
  );
}
