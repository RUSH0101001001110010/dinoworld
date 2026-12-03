/** Stylised prehistoric forest props, all procedural. */
import * as THREE from 'three';
import { at, ball, cone, cyl, toon } from './toolkit';

export function tree(h = 2.4, kind: 'pine' | 'round' | 'palm' = 'round') {
  const g = new THREE.Group();
  g.add(at(cyl(0.09 * h / 2.4, h * 0.5, '#8A6A4A'), 0, h * 0.25, 0));
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) g.add(at(cone(0.62 - i * 0.14, 0.9, i % 2 ? '#4E7E58' : '#3F6E4B'), 0, h * 0.5 + i * 0.42, 0));
  } else if (kind === 'palm') {
    for (let i = 0; i < 7; i++) {
      const leaf = ball(0.45, i % 2 ? '#6FA35F' : '#5C9254', 1, 0.12, 0.35, true);
      const a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.38, h * 0.52, Math.sin(a) * 0.38);
      leaf.rotation.y = -a; leaf.rotation.z = -0.35;
      g.add(leaf);
    }
    g.add(at(ball(0.12, '#8A6A4A'), 0, h * 0.52, 0));
  } else {
    g.add(at(ball(0.7, '#5C9254', 1, 0.9, 1, true), 0, h * 0.62, 0));
    g.add(at(ball(0.5, '#6FA35F', 1, 0.9, 1, true), 0.38, h * 0.72, 0.2));
    g.add(at(ball(0.45, '#4E7E58', 1, 0.9, 1, true), -0.35, h * 0.58, -0.1));
  }
  return g;
}

export function bush(s = 0.5, color = '#6FA35F') {
  const g = new THREE.Group();
  g.add(at(ball(s, color, 1.2, 0.8, 1, true), 0, s * 0.5, 0));
  g.add(at(ball(s * 0.7, '#7DB46A', 1, 0.8, 1, true), s * 0.6, s * 0.4, s * 0.2));
  g.add(at(ball(s * 0.65, '#5C9254', 1, 0.8, 1, true), -s * 0.6, s * 0.35, -s * 0.1));
  return g;
}

export function fern(s = 0.5) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const leaf = ball(s, i % 2 ? '#7DB46A' : '#91B89B', 0.18, 0.06, 1, true);
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.sin(a) * s * 0.7, s * 0.35, Math.cos(a) * s * 0.7);
    leaf.rotation.y = a; leaf.rotation.x = -0.5;
    g.add(leaf);
  }
  return g;
}

export function rock(s = 0.3) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), toon('#B9B2A3'));
  m.scale.y = 0.6; m.position.y = s * 0.3; m.rotation.y = Math.random() * 3;
  return m;
}

export function flower(color = '#FF9985') {
  const g = new THREE.Group();
  g.add(at(cyl(0.012, 0.2, '#5C9254'), 0, 0.1, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(at(ball(0.035, color, 1, 0.5, 1, true), Math.cos(a) * 0.04, 0.2, Math.sin(a) * 0.04)); }
  g.add(at(ball(0.025, '#FFD76A', 1, 1, 1, true), 0, 0.21, 0));
  return g;
}

export function nest(r = 0.6) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.28, 10, 28), toon('#C9A36B'));
  m.rotation.x = Math.PI / 2; m.position.y = r * 0.2; m.scale.z = 0.7;
  g.add(m);
  for (let i = 0; i < 16; i++) {
    const s = cyl(0.015, r * 0.9, i % 2 ? '#B08A55' : '#DDBA80');
    const a = (i / 16) * Math.PI * 2;
    s.position.set(Math.cos(a) * r, r * 0.3, Math.sin(a) * r);
    s.rotation.set(Math.PI / 2, 0, a + 0.6);
    g.add(s);
  }
  const floor = at(new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 24), toon('#A8854F')), 0, 0.03, 0);
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  return g;
}

export function ground(radius = 8, color = '#9CC77F') {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), toon(color));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** A complete little forest clearing used by the 3D preview, story and reunion scenes. */
export function forestClearing(radius = 7, seed = 1) {
  const g = new THREE.Group();
  let s = seed;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  g.add(ground(radius + 6, '#8CBB72'));
  const inner = ground(radius * 0.55, '#A6D38A'); inner.position.y = 0.002; g.add(inner);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + r() * 0.2;
    const d = radius + r() * 2.5;
    const kinds = ['pine', 'round', 'palm'] as const;
    const t = tree(2.2 + r() * 1.6, kinds[i % 3]);
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    t.rotation.y = r() * 6;
    g.add(t);
  }
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = radius * (0.55 + r() * 0.4);
    const b = i % 3 === 0 ? rock(0.15 + r() * 0.2) : i % 3 === 1 ? fern(0.3 + r() * 0.2) : flower(['#FF9985', '#FFD76A', '#A9D9EF'][i % 3]);
    b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    g.add(b);
  }
  // distant volcano
  const v = cone(4, 5, '#7C8F7A'); v.position.set(-6, 2.4, -16); g.add(v);
  const cap = cone(1.3, 1.2, '#E4806B'); cap.position.set(-6, 4.4, -16); g.add(cap);
  return g;
}

export function skyBackground(scene: THREE.Scene, top = '#A9D9EF', bottom = '#FFF5E5') {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
  scene.fog = new THREE.Fog(new THREE.Color(bottom), 12, 30);
}
