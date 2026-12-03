/**
 * Procedural 3D versions of the approved DINOWORLD characters (see
 * reference/character-lineup.jpg), built from Three.js geometry so they can be
 * placed in AR. Colours come from data/dinosaurs.ts; each species keeps its
 * signature silhouette (frill & horns, plates, long neck, armour, crest, wings).
 *
 * Units: a baby is ~1 unit tall, faces +Z, feet on y = 0.
 */
import * as THREE from 'three';
import { DINO_BY_ID, type DinoId } from '../data/dinosaurs';
import { at, ball, blobShadow, cone, cyl, toon } from '../three/toolkit';

export interface Rig {
  id: DinoId | 'mama';
  root: THREE.Group;     // placed in the world; yaw = facing
  pivot: THREE.Group;    // hops, squash & stretch, spins
  head: THREE.Group;     // look-at / nods
  eyes: THREE.Group[];   // blink (scale.y)
  eyeOpen: number;
  tail: THREE.Group[];
  neck: THREE.Group[];
  arms: THREE.Group[];
  legs: THREE.Object3D[];
  wings: THREE.Group[];
  flies: boolean;
  jaw?: THREE.Group;
  jawRest: number;
  headTop: THREE.Object3D; // anchor for speech bubbles
  height: number;
}

const DARK = '#2A2233';
const WHITE = '#FFFFFF';

/** 'black' = glossy black bead eyes (most characters); 'sclera' = white eye + big pupil (Spike, Noodles) */
function eye(size: number, open = 1, style: 'black' | 'sclera' = 'black') {
  const g = new THREE.Group();
  if (style === 'sclera') {
    g.add(ball(size * 1.15, WHITE, 1, 1.12, 0.7));
    g.add(at(ball(size * 0.78, DARK, 1, 1.08, 0.5), size * 0.05, -size * 0.04, size * 0.5));
  } else {
    g.add(ball(size, DARK, 1, 1.15, 0.62));
  }
  const hz = style === 'sclera' ? 0.98 : 0.66; // sparkles sit in front of the pupil
  g.add(at(ball(size * 0.3, WHITE, 1, 1, 0.5), size * 0.25, size * 0.32, size * hz));
  g.add(at(ball(size * 0.13, WHITE, 1, 1, 0.5), -size * 0.22, -size * 0.25, size * (hz + 0.02)));
  g.scale.y = open;
  return g;
}

function smile(width: number, open = false) {
  if (open) {
    // big open happy mouth (Chompy, Bubbles, Floppy)
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CircleGeometry(width, 24, Math.PI, Math.PI), toon('#7A2A2E'));
    g.add(m);
    const tongue = new THREE.Mesh(new THREE.CircleGeometry(width * 0.55, 20, Math.PI, Math.PI), toon('#FF8E9A'));
    tongue.position.set(0, -width * 0.4, 0.002); g.add(tongue);
    return g;
  }
  const m = new THREE.Mesh(new THREE.TorusGeometry(width, width * 0.18, 8, 20, Math.PI), toon(DARK));
  m.rotation.z = Math.PI;
  return m;
}

function face(head: THREE.Group, o: { eyeX: number; eyeY: number; eyeZ: number; eyeSize: number; cheek: string; mouthY?: number; mouthZ?: number; mouthW?: number; open?: number; noMouth?: boolean; turn?: number; style?: 'black' | 'sclera'; openMouth?: boolean }) {
  const eyes: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const e = eye(o.eyeSize, o.open ?? 1, o.style);
    e.position.set(s * o.eyeX, o.eyeY, o.eyeZ);
    e.rotation.y = s * (o.turn ?? 0.35);
    head.add(e); eyes.push(e);
    const ch = ball(o.eyeSize * 0.62, o.cheek, 1, 0.6, 0.3);
    ch.position.set(s * (o.eyeX + o.eyeSize * 0.5), o.eyeY - o.eyeSize * 1.3, o.eyeZ - o.eyeSize * 0.2);
    ch.rotation.y = s * 0.5;
    head.add(ch);
  }
  if (!o.noMouth) {
    const m = smile(o.mouthW ?? o.eyeSize * 0.7, o.openMouth);
    m.position.set(0, o.mouthY ?? o.eyeY - o.eyeSize * 1.6, o.mouthZ ?? o.eyeZ + 0.02);
    head.add(m);
  }
  return eyes;
}

function chain(count: number, r0: number, r1: number, step: number, dir: THREE.Vector3, color: string, sx = 1) {
  const segs: THREE.Group[] = [];
  const d = dir.clone().normalize().multiplyScalar(step);
  let parent: THREE.Group | null = null;
  const base = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    if (parent) g.position.copy(d);
    const r = r0 + (r1 - r0) * (i / Math.max(1, count - 1));
    g.add(ball(r, color, sx, 1, 1.25));
    (parent ?? base).add(g);
    segs.push(g);
    parent = g;
  }
  return { base, segs };
}

function leg(r: number, h: number, body: string) {
  const g = new THREE.Group();
  g.add(at(cyl(r, h, body), 0, h / 2, 0));
  g.add(at(ball(r * 1.15, body, 1.05, 0.55, 1.2), 0, r * 0.35, r * 0.2));
  for (const x of [-0.5, 0, 0.5]) g.add(at(ball(r * 0.28, '#FFF4DE'), x * r * 0.9, r * 0.25, r * 1.2));
  return g;
}

function quadLegs(pivot: THREE.Group, body: string, x: number, zf: number, zb: number, r: number, hf: number, hb: number) {
  const legs: THREE.Object3D[] = [];
  for (const [lx, lz, h] of [[-x, zf, hf], [x, zf, hf], [-x, zb, hb], [x, zb, hb]] as const) {
    const l = leg(r, h, body);
    l.position.set(lx, 0, lz);
    pivot.add(l); legs.push(l);
  }
  return legs;
}

function bipedLegs(pivot: THREE.Group, color: string, x: number, thighR: number) {
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.add(at(ball(thighR, color, 1, 1.1, 1.05), 0, thighR * 1.4, -0.02));
    g.add(at(ball(thighR * 0.85, color, 1, 0.5, 1.45), 0, thighR * 0.4, thighR * 0.35));
    for (const cx of [-0.5, 0, 0.5]) g.add(at(ball(thighR * 0.22, '#FFF4DE'), cx * thighR * 0.8, thighR * 0.25, thighR * 1.5));
    g.position.set(s * x, 0, 0);
    pivot.add(g); legs.push(g);
  }
  return legs;
}

function tinyArms(pivot: THREE.Group, color: string, x: number, y: number, z: number, len: number) {
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * x, y, z);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(len * 0.32, len, 4, 10), toon(color));
    a.position.set(0, -len * 0.3, len * 0.35);
    a.rotation.x = -1.0;
    g.add(a);
    g.rotation.z = s * 0.2;
    pivot.add(g); arms.push(g);
  }
  return arms;
}

function spots(pivot: THREE.Group, color: string, list: [number, number, number, number][]) {
  for (const [x, y, z, r] of list) pivot.add(at(ball(r, color, 1, 0.5, 1), x, y, z));
}

function base(id: Rig['id']) {
  const root = new THREE.Group();
  root.name = `dino-${id}`;
  const pivot = new THREE.Group();
  root.add(pivot);
  return { root, pivot };
}

function rig(partial: Partial<Rig> & Pick<Rig, 'id' | 'root' | 'pivot' | 'head' | 'eyes' | 'headTop' | 'height'>): Rig {
  return { eyeOpen: 1, tail: [], neck: [], arms: [], legs: [], wings: [], flies: false, jawRest: 0, ...partial };
}

/* ------------------------------------------------------------------ */

function buildTricky(): Rig {
  const c = DINO_BY_ID.tricky.colors;
  const { root, pivot } = base('tricky');
  pivot.add(at(ball(0.42, c.body, 1, 0.86, 1.12), 0, 0.5, -0.02));
  pivot.add(at(ball(0.3, c.belly, 0.85, 0.75, 0.7), 0, 0.42, 0.2));
  const legs = quadLegs(pivot, c.body, 0.24, 0.27, -0.28, 0.12, 0.3, 0.3);

  const head = new THREE.Group(); head.position.set(0, 0.7, 0.42); pivot.add(head);
  // big round green frill with a darker rim and cream scallops
  const frillTilt = 0.35;
  const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 36), toon(c.body));
  frill.rotation.x = Math.PI / 2 - frillTilt; frill.position.set(0, 0.12, -0.12); head.add(frill);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 8, 36), toon(c.spot));
  rim.rotation.x = -frillTilt; rim.position.set(0, 0.12, -0.1); head.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const b = ball(0.085, c.accent, 1, 1, 0.55);
    b.position.set(Math.cos(a) * 0.53, 0.12 + Math.sin(a) * 0.53 * Math.cos(frillTilt), -0.12 - Math.sin(a) * 0.53 * Math.sin(frillTilt));
    head.add(b);
  }
  head.add(at(ball(0.33, c.face ?? c.body, 1.05, 0.95, 0.95), 0, 0.03, 0.12));
  head.add(at(ball(0.18, c.face ?? c.body, 1.1, 0.8, 1), 0, -0.1, 0.34));
  for (const s of [-1, 1]) {
    const h = cone(0.06, 0.26, c.accent); h.position.set(s * 0.15, 0.3, 0.18); h.rotation.x = 0.55; h.rotation.z = -s * 0.2; head.add(h);
  }
  const nose = cone(0.05, 0.14, c.accent); nose.position.set(0, 0.06, 0.46); nose.rotation.x = 0.7; head.add(nose);
  const eyes = face(head, { eyeX: 0.15, eyeY: 0.08, eyeZ: 0.36, eyeSize: 0.07, cheek: c.cheek, mouthY: -0.12, mouthZ: 0.5, mouthW: 0.07 });
  const t = chain(5, 0.15, 0.05, 0.1, new THREE.Vector3(0, -0.2, -1), c.body);
  t.base.position.set(0, 0.45, -0.48); pivot.add(t.base);
  const headTop = at(new THREE.Object3D(), 0, 0.68, -0.1); head.add(headTop);
  root.add(blobShadow(0.62));
  return rig({ id: 'tricky', root, pivot, head, eyes, tail: t.segs, legs, headTop, height: 1.2 });
}

function buildChompy(): Rig {
  const c = DINO_BY_ID.chompy.colors;
  const { root, pivot } = base('chompy');
  pivot.add(at(ball(0.37, c.body, 1, 1.05, 0.95), 0, 0.55, 0));
  pivot.add(at(ball(0.3, c.belly, 0.88, 1, 0.78), 0, 0.52, 0.13));
  spots(pivot, c.spot, [[0.0, 0.88, -0.22, 0.06], [0.17, 0.74, -0.24, 0.05], [-0.15, 0.7, -0.27, 0.05]]);
  const legs = bipedLegs(pivot, c.body, 0.2, 0.15);
  const arms = tinyArms(pivot, c.body, 0.24, 0.68, 0.22, 0.09);

  const head = new THREE.Group(); head.position.set(0, 0.96, 0.08); pivot.add(head);
  head.add(at(ball(0.38, c.body, 1.05, 0.92, 1.08), 0, 0.1, 0.08));
  head.add(at(ball(0.26, c.body, 1, 0.55, 1), 0, 0.06, 0.34));
  for (const s of [-1, 1]) head.add(at(ball(0.022, '#C4621E'), s * 0.07, 0.15, 0.58));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.02, 0.12); head.add(jaw);
  jaw.add(at(ball(0.22, '#8E2F33', 1, 0.3, 1), 0, 0.02, 0.22));
  jaw.add(at(ball(0.14, '#FF8E9A', 1, 0.25, 0.9), 0, 0.04, 0.26));
  jaw.add(at(ball(0.25, c.belly, 1, 0.42, 1.06), 0, -0.05, 0.2));
  const eyes = face(head, { eyeX: 0.17, eyeY: 0.24, eyeZ: 0.4, eyeSize: 0.085, cheek: c.cheek, noMouth: true, turn: 0.45, style: 'sclera' });
  const t = chain(6, 0.22, 0.05, 0.12, new THREE.Vector3(0, -0.35, -1), c.body);
  t.base.position.set(0, 0.45, -0.32); pivot.add(t.base);
  const headTop = at(new THREE.Object3D(), 0, 0.55, 0.1); head.add(headTop);
  root.add(blobShadow(0.55));
  return rig({ id: 'chompy', root, pivot, head, eyes, tail: t.segs, arms, legs, jaw, jawRest: 0.35, headTop, height: 1.4 });
}

function buildSpike(): Rig {
  const c = DINO_BY_ID.spike.colors;
  const { root, pivot } = base('spike');
  pivot.add(at(ball(0.42, c.body, 1, 0.88, 1.22), 0, 0.48, 0));
  pivot.add(at(ball(0.34, c.belly, 0.9, 0.62, 1.0), 0, 0.38, 0.08));
  // stripes across the back
  for (let i = 0; i < 4; i++) {
    const s = ball(0.4, c.spot, 1.04, 0.12, 0.16);
    s.position.set(0, 0.6, 0.25 - i * 0.18); s.rotation.x = 0.1 * (i - 1.5);
    pivot.add(s);
  }
  const legs = quadLegs(pivot, c.body, 0.24, 0.3, -0.3, 0.12, 0.24, 0.28);
  // big yellow plates in two alternating rows
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const z = 0.4 - t * 0.9;
    const y = 0.48 + 0.37 * Math.sqrt(Math.max(0, 1 - Math.pow(z / 0.52, 2)));
    const size = 0.1 + 0.08 * Math.sin(Math.PI * t);
    const p = cone(size * 0.9, size * 2.0, c.accent);
    p.scale.z = 0.28 * size * 2;
    p.position.set((i % 2 ? 1 : -1) * 0.07, y + size * 0.8, z);
    p.rotation.z = (i % 2 ? -1 : 1) * 0.18;
    pivot.add(p);
  }
  const head = new THREE.Group(); head.position.set(0, 0.48, 0.5); pivot.add(head);
  head.add(at(ball(0.26, c.body, 1, 0.86, 1.12), 0, 0.02, 0.1));
  head.add(at(ball(0.17, c.body, 1.05, 0.72, 1), 0, -0.04, 0.28));
  const eyes = face(head, { eyeX: 0.13, eyeY: 0.09, eyeZ: 0.25, eyeSize: 0.065, cheek: c.cheek, style: 'sclera', mouthY: -0.08, mouthZ: 0.44, mouthW: 0.05 });
  const t = chain(5, 0.15, 0.06, 0.11, new THREE.Vector3(0, -0.12, -1), c.body);
  t.base.position.set(0, 0.46, -0.5); pivot.add(t.base);
  const tip = t.segs[t.segs.length - 1];
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, 0.2], [1, 0.2]]) {
    const sp = cone(0.03, 0.17, c.accent);
    sp.position.set(sx * 0.06, 0.05 * sy, -0.02);
    sp.rotation.z = -sx * 1.0; sp.rotation.x = -0.5 * sy;
    tip.add(sp);
  }
  const headTop = at(new THREE.Object3D(), 0, 0.8, -0.3); head.add(headTop);
  root.add(blobShadow(0.62));
  return rig({ id: 'spike', root, pivot, head, eyes, tail: t.segs, legs, headTop, height: 1.1 });
}

function buildNoodles(): Rig {
  const c = DINO_BY_ID.noodles.colors;
  const { root, pivot } = base('noodles');
  const body = ball(0.4, c.body, 1, 0.85, 1.2); body.position.set(0, 0.56, -0.05); body.rotation.x = -0.12; pivot.add(body);
  pivot.add(at(ball(0.32, c.belly, 0.9, 0.66, 1.0), 0, 0.48, 0.08));
  const legs = quadLegs(pivot, c.body, 0.22, 0.25, -0.3, 0.12, 0.38, 0.32);
  const n = chain(6, 0.14, 0.11, 0.12, new THREE.Vector3(0, 1, 0.3), c.body);
  n.base.position.set(0, 0.74, 0.3); pivot.add(n.base);
  // cream under-neck stripe
  n.segs.forEach((s) => s.add(at(ball(0.1, c.belly, 0.9, 1, 0.6), 0, 0, 0.08)));
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.04);
  n.segs[n.segs.length - 1].add(head);
  head.add(at(ball(0.2, c.body, 1.05, 0.92, 1.2), 0, 0.04, 0.08));
  head.add(at(ball(0.14, c.belly, 1, 0.6, 1), 0, -0.06, 0.18));
  const eyes = face(head, { eyeX: 0.11, eyeY: 0.1, eyeZ: 0.17, eyeSize: 0.075, cheek: c.cheek, style: 'sclera', mouthY: -0.02, mouthZ: 0.32, mouthW: 0.045 });
  const t = chain(6, 0.14, 0.04, 0.11, new THREE.Vector3(0, -0.2, -1), c.body);
  t.base.position.set(0, 0.5, -0.5); pivot.add(t.base);
  const headTop = at(new THREE.Object3D(), 0, 0.32, 0); head.add(headTop);
  root.add(blobShadow(0.6));
  return rig({ id: 'noodles', root, pivot, head, eyes, tail: t.segs, neck: n.segs, legs, headTop, height: 1.7 });
}

function buildPebble(): Rig {
  const c = DINO_BY_ID.pebble.colors;
  const armor = c.armor ?? '#4B4F68';
  const { root, pivot } = base('pebble');
  pivot.add(at(ball(0.44, c.body, 1.2, 0.7, 1.18), 0, 0.36, 0));
  pivot.add(at(ball(0.34, c.belly, 1.05, 0.5, 0.95), 0, 0.28, 0.12));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(armor));
  const SX = 0.56, SY = 0.38, SZ = 0.55, CY = 0.4;
  shell.scale.set(SX, SY, SZ); shell.position.y = CY; pivot.add(shell);
  for (const [th, count] of [[0.0, 1], [0.6, 6], [1.05, 10], [1.42, 14]] as const) {
    for (let k = 0; k < count; k++) {
      const ph = (k / count) * Math.PI * 2 + th;
      const x = SX * Math.sin(th) * Math.cos(ph), y = SY * Math.cos(th), z = SZ * Math.sin(th) * Math.sin(ph);
      if (th > 1.3) {
        const sp = cone(0.045, 0.11, c.accent);
        sp.position.set(x * 1.02, CY + y, z * 1.02);
        sp.lookAt(sp.position.clone().multiplyScalar(2)); sp.rotateX(Math.PI / 2);
        pivot.add(sp);
      } else pivot.add(at(ball(0.065, c.accent, 1, 0.55, 1), x, CY + y + 0.005, z));
    }
  }
  const legs = quadLegs(pivot, c.body, 0.3, 0.26, -0.26, 0.12, 0.2, 0.2);
  const head = new THREE.Group(); head.position.set(0, 0.36, 0.52); pivot.add(head);
  head.add(at(ball(0.26, c.body, 1.15, 0.8, 1), 0, 0.02, 0.08));
  head.add(at(ball(0.16, c.belly, 1.1, 0.55, 0.9), 0, -0.06, 0.22));
  head.add(at(ball(0.18, armor, 1.3, 0.4, 0.9), 0, 0.16, -0.02));
  const eyes = face(head, { eyeX: 0.13, eyeY: 0.08, eyeZ: 0.25, eyeSize: 0.06, cheek: c.cheek, mouthY: -0.07, mouthZ: 0.36, mouthW: 0.05 });
  const t = chain(5, 0.11, 0.06, 0.11, new THREE.Vector3(0, -0.08, -1), c.body);
  t.base.position.set(0, 0.32, -0.58); pivot.add(t.base);
  const club = t.segs[t.segs.length - 1];
  club.add(at(ball(0.15, armor, 1.35, 0.8, 1), 0, 0, -0.08));
  for (const s of [-1, 1]) club.add(at(ball(0.06, c.accent), s * 0.17, 0, -0.08));
  const headTop = at(new THREE.Object3D(), 0, 0.62, -0.4); head.add(headTop);
  root.add(blobShadow(0.7));
  return rig({ id: 'pebble', root, pivot, head, eyes, tail: t.segs, legs, headTop, height: 0.9 });
}

function buildBubbles(): Rig {
  const c = DINO_BY_ID.bubbles.colors;
  const { root, pivot } = base('bubbles');
  pivot.add(at(ball(0.36, c.body, 1, 1, 1.05), 0, 0.53, 0));
  pivot.add(at(ball(0.29, c.belly, 0.88, 0.95, 0.78), 0, 0.5, 0.13));
  spots(pivot, c.spot, [[0.13, 0.85, -0.15, 0.05], [-0.15, 0.8, -0.1, 0.05], [0.0, 0.72, -0.3, 0.06], [0.2, 0.62, -0.22, 0.04]]);
  const legs = bipedLegs(pivot, c.body, 0.2, 0.14);
  const arms = tinyArms(pivot, c.body, 0.25, 0.64, 0.2, 0.12);
  const head = new THREE.Group(); head.position.set(0, 0.92, 0.12); pivot.add(head);
  head.add(at(ball(0.3, c.body, 1, 0.95, 1.05), 0, 0.06, 0.06));
  head.add(at(ball(0.2, c.belly, 1.1, 0.48, 1.1), 0, -0.07, 0.27));
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0.14), new THREE.Vector3(0, 0.4, -0.06), new THREE.Vector3(0, 0.46, -0.36), new THREE.Vector3(0, 0.38, -0.64),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.085, 12, false), toon(c.accent)));
  head.add(at(ball(0.085, c.accent), 0, 0.38, -0.64));
  const eyes = face(head, { eyeX: 0.14, eyeY: 0.13, eyeZ: 0.32, eyeSize: 0.075, cheek: c.cheek, style: 'sclera', turn: 0.45, openMouth: true, mouthY: -0.06, mouthZ: 0.4, mouthW: 0.08 });
  const t = chain(6, 0.2, 0.05, 0.12, new THREE.Vector3(0, -0.3, -1), c.body);
  t.base.position.set(0, 0.42, -0.3); pivot.add(t.base);
  const headTop = at(new THREE.Object3D(), 0, 0.6, -0.1); head.add(headTop);
  root.add(blobShadow(0.55));
  return rig({ id: 'bubbles', root, pivot, head, eyes, tail: t.segs, arms, legs, headTop, height: 1.4 });
}

function buildFloppy(): Rig {
  const c = DINO_BY_ID.floppy.colors;
  const { root, pivot } = base('floppy');
  const body = new THREE.Group(); body.position.y = 0.42; pivot.add(body);
  body.add(ball(0.24, c.body, 1, 0.92, 1.25));
  body.add(at(ball(0.19, c.belly, 0.9, 0.85, 0.8), 0, -0.02, 0.1));
  const head = new THREE.Group(); head.position.set(0, 0.26, 0.2); body.add(head);
  head.add(ball(0.21, c.body, 1, 0.95, 1.05));
  const beak = cone(0.075, 0.44, '#FFB23A'); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.03, 0.38); head.add(beak);
  const lower = cone(0.05, 0.3, '#FFD27A'); lower.rotation.x = Math.PI / 2 + 0.25; lower.position.set(0, -0.09, 0.3); head.add(lower);
  const crest = cone(0.06, 0.34, c.accent); crest.rotation.x = -Math.PI / 2 - 0.55; crest.position.set(0, 0.12, -0.22); head.add(crest);
  const eyes = face(head, { eyeX: 0.11, eyeY: 0.07, eyeZ: 0.15, eyeSize: 0.06, cheek: c.cheek, noMouth: true, turn: 0.5 });
  // membrane wings: skin stretched from a long finger
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.04); wingShape.quadraticCurveTo(0.45, 0.16, 0.86, 0.06); wingShape.quadraticCurveTo(0.5, -0.05, 0.42, -0.3); wingShape.quadraticCurveTo(0.2, -0.18, 0, -0.2); wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape, 12);
  const wingMat = new THREE.MeshToonMaterial({ color: c.accent, side: THREE.DoubleSide, gradientMap: (toon(c.accent) as THREE.MeshToonMaterial).gradientMap });
  const wings: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.16, 0.08, 0.02);
    const m = new THREE.Mesh(wingGeo, wingMat); m.rotation.x = -Math.PI / 2; m.scale.x = s;
    w.add(m);
    const arm = cyl(0.025, 0.84, c.body); arm.rotation.z = Math.PI / 2; arm.position.set(s * 0.42, 0.005, -0.03); w.add(arm);
    body.add(w); wings.push(w);
  }
  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const l = at(ball(0.05, '#FFB23A', 1, 1.4, 1), s * 0.08, -0.22, -0.04); body.add(l); legs.push(l); }
  const tail = cone(0.04, 0.22, c.body); tail.rotation.x = -Math.PI / 2 - 0.3; tail.position.set(0, -0.02, -0.34); body.add(tail);
  const headTop = at(new THREE.Object3D(), 0, 0.35, 0); head.add(headTop);
  root.add(blobShadow(0.45, 0.25));
  return rig({ id: 'floppy', root, pivot, head, eyes, legs, wings, flies: true, headTop, height: 1.25 });
}

/** Mama Dino — purple, extremely long neck, pink belly. ~2.5× a baby. */
export function buildMama(): Rig {
  const c = { body: '#B58BE0', belly: '#F4C6EA', spot: '#9B6CCB', cheek: '#FF9EC0' };
  const { root, pivot } = base('mama');
  const body = ball(0.55, c.body, 1, 0.82, 1.25); body.position.set(0, 0.72, 0); pivot.add(body);
  pivot.add(at(ball(0.44, c.belly, 0.9, 0.68, 1.02), 0, 0.62, 0.14));
  spots(pivot, c.spot, [[0.25, 1.12, -0.1, 0.09], [-0.2, 1.14, 0.12, 0.08], [0.05, 1.1, -0.4, 0.07], [-0.3, 1.0, -0.3, 0.07], [0.3, 0.98, 0.25, 0.06]]);
  const legs = quadLegs(pivot, c.body, 0.32, 0.38, -0.38, 0.15, 0.45, 0.42);
  const n = chain(8, 0.22, 0.15, 0.17, new THREE.Vector3(0, 1, 0.3), c.body);
  n.base.position.set(0, 0.98, 0.48); pivot.add(n.base);
  n.segs.forEach((s) => s.add(at(ball(0.14, c.belly, 0.9, 1, 0.6), 0, 0, 0.1)));
  const head = new THREE.Group(); head.position.set(0, 0.14, 0.06); n.segs[n.segs.length - 1].add(head);
  head.add(at(ball(0.3, c.body, 1.1, 0.88, 1.15), 0, 0.04, 0.12));
  const eyes = face(head, { eyeX: 0.15, eyeY: 0.12, eyeZ: 0.34, eyeSize: 0.065, cheek: c.cheek, mouthY: -0.04, mouthZ: 0.45, mouthW: 0.08 });
  const t = chain(7, 0.22, 0.06, 0.15, new THREE.Vector3(0, -0.25, -1), c.body);
  t.base.position.set(0, 0.7, -0.62); pivot.add(t.base);
  const headTop = at(new THREE.Object3D(), 0, 0.5, 0); head.add(headTop);
  root.add(blobShadow(0.9));
  return rig({ id: 'mama', root, pivot, head, eyes, tail: t.segs, neck: n.segs, legs, headTop, height: 2.4 });
}

const BUILDERS: Record<DinoId, () => Rig> = {
  tricky: buildTricky, chompy: buildChompy, spike: buildSpike, noodles: buildNoodles, pebble: buildPebble, bubbles: buildBubbles, floppy: buildFloppy,
};

export function buildDino(id: DinoId): Rig {
  return BUILDERS[id]();
}
