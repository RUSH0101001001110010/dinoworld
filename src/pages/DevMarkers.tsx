/**
 * Developer tool (dev server only, #/dev/markers): draws the six markers, saves the
 * PNGs to /public/markers and compiles them into a MindAR targets.mind file.
 */
import { useRef, useState } from 'react';
import type { Go } from '../App';
import { Button } from '../components/UI';
import { DINOSAURS } from '../data/dinosaurs';
import { drawMarker } from '../ar/markers';
import { compileTargets } from '../ar/MarkerMode';

async function save(name: string, body: Blob | ArrayBuffer) {
  const r = await fetch(`/__save-marker?name=${name}`, { method: 'POST', body });
  if (!r.ok) throw new Error(`save ${name} failed (${r.status})`);
}

export function DevMarkers({ go }: { go: Go }) {
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const add = (s: string) => setLog((l) => [...l, s]);

  const run = async () => {
    setBusy(true);
    try {
      await document.fonts.ready;
      const imgs: HTMLImageElement[] = [];
      host.current!.innerHTML = '';
      for (const d of DINOSAURS) {
        const c = document.createElement('canvas');
        drawMarker(c, d);
        c.style.width = '120px';
        host.current!.appendChild(c);
        const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
        await save(`marker-${d.order}.png`, blob);
        const img = new Image();
        img.src = URL.createObjectURL(blob);
        await img.decode();
        imgs.push(img);
        add(`saved marker-${d.order}.png`);
      }
      add('compiling targets (this takes a while)…');
      const t0 = performance.now();
      let last = -10;
      const buf = await compileTargets(imgs, (p) => { if (p - last >= 10) { last = p; add(`  ${p.toFixed(0)}%`); } });
      await save('targets.mind', buf);
      add(`saved targets.mind (${(buf.byteLength / 1024).toFixed(0)} KB) in ${((performance.now() - t0) / 1000).toFixed(1)} s — DONE`);
    } catch (e) {
      add(`ERROR: ${(e as Error).message}`);
    }
    setBusy(false);
  };

  return (
    <div className="screen screen--cream">
      <h1 className="title">Marker compiler</h1>
      <p className="subtitle">Dev-only tool. Run with <code>npm run dev</code>.</p>
      <div className="row" style={{ marginTop: 12 }}>
        <Button onClick={run} disabled={busy || !import.meta.env.DEV} id="compile-btn">{busy ? 'Working…' : 'Generate & compile'}</Button>
        <Button variant="ghost" onClick={() => go('welcome')}>Home</Button>
      </div>
      <div ref={host} className="row" style={{ flexWrap: 'wrap', marginTop: 12 }} />
      <pre id="compile-log" style={{ fontSize: 12, whiteSpace: 'pre-wrap', marginTop: 12 }}>{log.join('\n')}</pre>
    </div>
  );
}
