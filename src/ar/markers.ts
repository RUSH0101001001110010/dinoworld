/**
 * Seven printable (one per baby) DINOWORLD egg markers for the MindAR image-tracking mode.
 * Each one is generated deterministically (seeded) and is deliberately busy,
 * asymmetric and high-contrast, which gives natural-feature trackers plenty of
 * corners to lock onto. The canonical PNGs + compiled targets live in /public/markers.
 */
import { DINOSAURS, type Dinosaur } from '../data/dinosaurs';

export const MARKER_SIZE = 1024;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function egg(g: CanvasRenderingContext2D, cx: number, cy: number, h: number) {
  const w = h * 0.76;
  g.beginPath();
  g.moveTo(cx, cy - h / 2);
  g.bezierCurveTo(cx + w * 0.62, cy - h / 2, cx + w * 0.62, cy + h / 2, cx, cy + h / 2);
  g.bezierCurveTo(cx - w * 0.62, cy + h / 2, cx - w * 0.62, cy - h / 2, cx, cy - h / 2);
  g.closePath();
}

function footprint(g: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.ellipse(0, s * 0.3, s * 0.42, s * 0.5, 0, 0, Math.PI * 2); g.fill();
  for (const a of [-0.55, 0, 0.55]) {
    g.beginPath(); g.ellipse(Math.sin(a) * s * 0.75, -Math.cos(a) * s * 0.55, s * 0.16, s * 0.34, a, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export function drawMarker(canvas: HTMLCanvasElement, d: Dinosaur) {
  const S = MARKER_SIZE;
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d')!;
  const r = rng(d.order * 7919 + 101);
  g.fillStyle = d.marker.bg; g.fillRect(0, 0, S, S);

  // dense random high-contrast shapes (features for the tracker)
  const inks = [d.marker.ink, '#111111', '#FFFFFF', d.colors.spot, d.colors.body];
  for (let i = 0; i < 190; i++) {
    const x = r() * S, y = r() * S, s = 14 + r() * 70;
    g.fillStyle = inks[Math.floor(r() * inks.length)];
    g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
    const k = Math.floor(r() * 5);
    g.beginPath();
    if (k === 0) g.arc(0, 0, s / 2, 0, Math.PI * 2);
    else if (k === 1) g.rect(-s / 2, -s / 3, s, s * 0.66);
    else if (k === 2) { g.moveTo(0, -s / 2); g.lineTo(s / 2, s / 2); g.lineTo(-s / 2, s / 2); g.closePath(); }
    else if (k === 3) { g.rect(-s / 2, -s / 10, s, s / 5); }
    else { g.moveTo(0, -s / 2); g.lineTo(s / 4, 0); g.lineTo(0, s / 2); g.lineTo(-s / 4, 0); g.closePath(); }
    g.fill();
    g.restore();
  }
  // footprints trail
  g.fillStyle = '#111111';
  for (let i = 0; i < 7; i++) footprint(g, 120 + i * 130, 900 - (i % 2) * 60 - i * 20, 34, 0.9 + (i % 2) * 0.3);

  // central card with egg + number
  const cw = 560, ch = 560, cx = (S - cw) / 2 + 30, cy = (S - ch) / 2 - 40;
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.roundRect(cx, cy, cw, ch, 60); g.fill();
  g.lineWidth = 16; g.strokeStyle = '#111111'; g.stroke();
  g.fillStyle = d.colors.body; egg(g, cx + 190, cy + 290, 380); g.fill();
  g.lineWidth = 12; g.strokeStyle = '#111111'; g.stroke();
  g.fillStyle = d.colors.spot;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(cx + 120 + r() * 140, cy + 160 + r() * 260, 14 + r() * 22, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#111111'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(cx + 80, cy + 280);
  for (let i = 1; i <= 8; i++) g.lineTo(cx + 80 + i * 28, cy + 280 + (i % 2 ? -26 : 18));
  g.stroke();
  g.fillStyle = '#111111';
  g.font = '900 220px "Baloo 2", system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(d.order), cx + 430, cy + 230);
  g.font = '800 54px "Baloo 2", system-ui, sans-serif';
  g.fillText(d.name.toUpperCase(), cx + 430, cy + 400);
  let fs = 30;
  do { g.font = `700 ${fs}px Nunito, system-ui, sans-serif`; fs -= 1; } while (g.measureText(d.species).width > 220 && fs > 16);
  g.fillStyle = d.marker.ink;
  g.fillText(d.species, cx + 430, cy + 450);

  // asymmetric corner glyphs + border
  g.fillStyle = '#111111';
  g.fillRect(0, 0, S, 26); g.fillRect(0, S - 26, S, 26); g.fillRect(0, 0, 26, S); g.fillRect(S - 26, 0, 26, S);
  g.fillRect(40, 40, 120, 40); g.fillRect(40, 40, 40, 120);
  g.beginPath(); g.arc(S - 100, 100, 50, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(S - 100, 100, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111111';
  g.font = '900 40px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('DINOWORLD', 60, S - 60);
}

export function markerUrl(order: number) { return `/markers/marker-${order}.png`; }
export const TARGETS_URL = '/markers/targets.mind';
export const MARKER_DINOS = DINOSAURS;
