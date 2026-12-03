/**
 * The dinosaur egg: a speckled 3D egg whose texture gains real cracks while it
 * hatches, then splits along a jagged seam into two shell halves plus fragments.
 */
import * as THREE from 'three';
import type { Dinosaur } from '../data/dinosaurs';
import { blobShadow, glowSprite, radialTexture, toon } from '../three/toolkit';

export const EGG_H = 0.72;
export const EGG_W = 0.27;

function eggPoint(a: number, th: number, out: THREE.Vector3) {
  const yn = -Math.cos(a);
  const r = EGG_W * Math.sin(a) * (1 - 0.14 * yn);
  out.set(r * Math.cos(th), ((yn + 1) / 2) * EGG_H, r * Math.sin(th));
  return out;
}

const zig = (x: number) => { const f = x - Math.floor(x); return f < 0.5 ? f * 4 - 1 : 3 - f * 4; };
const SPLIT = (th: number) => Math.PI * 0.56 + 0.075 * zig((th / (Math.PI * 2)) * 9);

function shellGeometry(aFrom: (th: number) => number, aTo: (th: number) => number, segU = 56, segV = 22) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= segU; i++) {
    const th = (i / segU) * Math.PI * 2;
    const a0 = aFrom(th), a1 = aTo(th);
    for (let j = 0; j <= segV; j++) {
      const a = a0 + (a1 - a0) * (j / segV);
      eggPoint(a, th, v);
      pos.push(v.x, v.y, v.z);
      uv.push(i / segU, a / Math.PI);
    }
  }
  const row = segV + 1;
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
    const a = i * row + j, b = (i + 1) * row + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let wholeGeo: THREE.BufferGeometry | null = null, topGeo: THREE.BufferGeometry | null = null, bottomGeo: THREE.BufferGeometry | null = null;
function geos() {
  if (!wholeGeo) {
    wholeGeo = shellGeometry(() => 0.0001, () => Math.PI - 0.0001);
    bottomGeo = shellGeometry(() => 0.0001, SPLIT);
    topGeo = shellGeometry(SPLIT, () => Math.PI - 0.0001);
  }
  return { whole: wholeGeo!, top: topGeo!, bottom: bottomGeo! };
}

function seeded(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export class EggModel {
  group = new THREE.Group();
  shake = new THREE.Group();
  whole: THREE.Mesh; top: THREE.Mesh; bottom: THREE.Mesh;
  glow: THREE.Sprite; ring: THREE.Mesh;
  fragments: { m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3 }[] = [];
  private canvas = document.createElement('canvas');
  private base = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private crackP = -1;
  private rnd: () => number;

  constructor(public dino: Dinosaur) {
    this.rnd = seeded(dino.order * 977 + 13);
    const W = 512, H = 256;
    this.canvas.width = this.base.width = W; this.canvas.height = this.base.height = H;
    const g = this.base.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#FFFDF7'); gr.addColorStop(1, '#F4E6CC');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const cols = [dino.colors.body, dino.colors.spot, dino.colors.accent === '#FFFFFF' || dino.colors.accent === '#FFF1CF' ? dino.colors.cheek : dino.colors.accent];
    for (let i = 0; i < 46; i++) {
      const x = this.rnd() * W, y = 20 + this.rnd() * (H - 40), r = 5 + this.rnd() * 15;
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = 0.85;
      g.beginPath(); g.ellipse(x, y, r * 1.3, r, this.rnd() * 3, 0, Math.PI * 2); g.fill();
      if (x < r * 2) { g.beginPath(); g.ellipse(x + W, y, r * 1.3, r, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.drawCracks(0);

    const outer = new THREE.MeshToonMaterial({ map: this.tex, side: THREE.DoubleSide, gradientMap: (toon('#fff') as THREE.MeshToonMaterial).gradientMap });
    const gg = geos();
    this.whole = new THREE.Mesh(gg.whole, outer);
    this.top = new THREE.Mesh(gg.top, outer);
    this.bottom = new THREE.Mesh(gg.bottom, outer);
    this.top.visible = this.bottom.visible = false;

    this.shake.add(this.whole, this.top, this.bottom);
    this.group.add(this.shake);
    this.group.add(blobShadow(0.32, 0.4));

    this.glow = glowSprite('#FFE9A0', 1.4);
    this.glow.position.y = EGG_H * 0.5;
    this.glow.renderOrder = -2;
    this.group.add(this.glow);

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.42, 48),
      new THREE.MeshBasicMaterial({ color: '#C8E78A', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.006;
    this.group.add(this.ring);

    const fragMat = toon('#FBF1DC');
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.045 + this.rnd() * 0.04), fragMat);
      m.visible = false;
      this.group.add(m);
      this.fragments.push({ m, v: new THREE.Vector3(), spin: new THREE.Vector3() });
    }
  }

  /** p: 0 → no cracks, 1 → crack all the way round */
  drawCracks(p: number) {
    if (Math.abs(p - this.crackP) < 0.01) return;
    this.crackP = p;
    const g = this.canvas.getContext('2d')!;
    const W = this.canvas.width, H = this.canvas.height;
    g.drawImage(this.base, 0, 0);
    if (p <= 0) { this.tex.needsUpdate = true; return; }
    const yAt = (u: number) => (1 - SPLIT(u * Math.PI * 2) / Math.PI) * H;
    const draw = (from: number, to: number) => {
      g.beginPath();
      const steps = Math.max(2, Math.ceil(Math.abs(to - from) * 200));
      for (let i = 0; i <= steps; i++) {
        let u = from + (to - from) * (i / steps);
        u = ((u % 1) + 1) % 1;
        const x = u * W, y = yAt(u);
        if (i === 0 || x < 2) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#5A4632'; g.lineWidth = 3.2;
    const c = 0.25, half = Math.min(0.5, p * 0.5);
    draw(c, c + half); draw(c, c - half);
    // little branching hairline cracks
    g.lineWidth = 1.8;
    const branches = Math.floor(p * 10);
    for (let i = 0; i < branches; i++) {
      const u = ((c + (i % 2 ? 1 : -1) * (i / 10) * half * 1.8) % 1 + 1) % 1;
      const x = u * W, y = yAt(u);
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + (i % 3 - 1) * 8, y + (i % 2 ? -16 : 14));
      g.lineTo(x + (i % 3 - 1) * 12 + 4, y + (i % 2 ? -26 : 22));
      g.stroke();
    }
    this.tex.needsUpdate = true;
  }

  split() {
    this.whole.visible = false;
    this.top.visible = this.bottom.visible = true;
    for (const f of this.fragments) {
      const a = this.rnd() * Math.PI * 2;
      f.m.visible = true;
      f.m.position.set(Math.cos(a) * EGG_W * 0.9, EGG_H * 0.56, Math.sin(a) * EGG_W * 0.9);
      f.v.set(Math.cos(a) * (0.8 + this.rnd()), 1.4 + this.rnd() * 1.2, Math.sin(a) * (0.8 + this.rnd()));
      f.spin.set(this.rnd() * 10, this.rnd() * 10, this.rnd() * 10);
    }
  }

  updateFragments(dt: number) {
    for (const f of this.fragments) {
      if (!f.m.visible) continue;
      f.v.y -= 6 * dt;
      f.m.position.addScaledVector(f.v, dt);
      if (f.m.position.y < 0.02) { f.m.position.y = 0.02; f.v.multiplyScalar(0.3); f.v.y = Math.abs(f.v.y) * 0.3; f.spin.multiplyScalar(0.5); }
      f.m.rotation.x += f.spin.x * dt; f.m.rotation.y += f.spin.y * dt; f.m.rotation.z += f.spin.z * dt;
    }
  }

  dispose() {
    this.tex.dispose();
    (this.whole.material as THREE.Material).dispose();
  }
}

export function reticleMesh() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.095, 40), new THREE.MeshBasicMaterial({ color: '#C8E78A', transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshBasicMaterial({ color: '#FFF5E5', side: THREE.DoubleSide }));
  dot.rotation.x = -Math.PI / 2;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(200,231,138,0.9)', 'rgba(200,231,138,0)', 'retglow'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2;
  const feet = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const toe = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), new THREE.MeshBasicMaterial({ color: '#C8E78A', side: THREE.DoubleSide }));
    const a = -0.5 + i * 0.5;
    toe.position.set(Math.sin(a) * 0.13, 0, -Math.cos(a) * 0.13);
    toe.rotation.x = -Math.PI / 2;
    feet.add(toe);
  }
  g.add(glow, ring, dot, feet);
  g.userData.ring = ring; g.userData.glow = glow; g.userData.feet = feet;
  return g;
}
