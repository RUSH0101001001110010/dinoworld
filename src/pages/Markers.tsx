/** Printable egg cards (markers) for Marker AR — one per baby. */
import type { Go } from '../App';
import { IconButton } from '../components/UI';
import { IconBack, IconDownload, IconPrint } from '../components/Icons';
import { Wave } from '../components/Chrome';
import { CharacterArt } from '../components/Art';
import { DINOSAURS, TOTAL_DINOS } from '../data/dinosaurs';
import { ARTS } from '../characters/thumbnails';
import { markerUrl } from '../ar/markers';
import { sfx } from '../audio/sound';

const STEPS = [
  { icon: '🖨️', title: 'Print', text: 'or show on a tablet', bg: '#FFE1C2' },
  { icon: '🏡', title: 'Lay flat', text: 'in a bright spot', bg: '#DDF1D0' },
  { icon: '📷', title: 'Scan', text: 'tap the egg!', bg: '#E8DDF8' },
];

export function Markers({ go }: { go: Go }) {
  return (
    <div className="sb-screen cards-page">
      <div className="cards-head no-print">
        <div className="sb-topbar">
          <IconButton label="Back" onClick={() => (window.history.length > 1 ? window.history.back() : go('ar'))}><IconBack /></IconButton>
          <button data-ui className="cards-print" onClick={() => { sfx.tap(); window.print(); }}><IconPrint width={20} height={20} /> Print all</button>
        </div>
        <div className="cards-head__body">
          <h1 className="pick-title">Egg Cards</h1>
          <p className="pick-sub">Print them, hide them, find all {TOTAL_DINOS} babies!</p>
        </div>
        <CharacterArt id="pebble" height={92} anim="bob" className="cards-head__dino" />
        <Wave color="var(--sb-cream)" />
      </div>

      <div className="sb-pad no-print">
        <div className="cards-steps">
          {STEPS.map((s, i) => (
            <div key={s.title} className="cards-step" style={{ background: s.bg }}>
              <span className="cards-step__n">{i + 1}</span>
              <span className="cards-step__icon" aria-hidden>{s.icon}</span>
              <b>{s.title}</b>
              <small>{s.text}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="sb-pad">
        <div className="marker-grid cards-grid">
          {DINOSAURS.map((d) => (
            <div key={d.id} className="marker-tile cards-tile" style={{ background: `linear-gradient(180deg, ${d.tint}66, #fff 46%)` }}>
              <img src={markerUrl(d.order)} alt={`DINOWORLD egg card ${d.order} — ${d.name}`} loading="lazy" />
              <div className="cards-tile__foot no-print">
                <img src={ARTS[d.id]} alt="" className="cards-tile__face" />
                <span className="cards-tile__name"><b>{d.name}</b><small>Card {d.order}</small></span>
                <a href={markerUrl(d.order)} download={`dinoworld-egg-card-${d.order}-${d.id}.png`} className="cards-dl" aria-label={`Download egg card ${d.order}`}><IconDownload width={18} height={18} /></a>
              </div>
            </div>
          ))}
        </div>
        <p className="pick-note no-print" style={{ margin: '16px 0 24px' }}>Make each card at least 10 cm wide. Egg cards are for <b>Marker AR</b>; Magic Camera (World AR on Android) doesn't need them.</p>
      </div>
    </div>
  );
}
