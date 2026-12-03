import * as THREE from 'three';

/* ---------- toon materials ---------- */

let gradient: THREE.DataTexture | null = null;
function gradientMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 230, 230, 230, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map<string, THREE.Material>();
export function toon(color: string | number): THREE.MeshToonMaterial {
  const key = `toon:${color}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: gradientMap() });
    matCache.set(key, m);
  }
  return m as THREE.MeshToonMaterial;
}
export function basic(color: string | number): THREE.MeshBasicMaterial {
  const key = `basic:${color}`;
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color) }); matCache.set(key, m); }
  return m as THREE.MeshBasicMaterial;
}

/* ---------- shared unit geometries ---------- */

export const GEO = {
  sphere: new THREE.SphereGeometry(1, 32, 24),
  sphereLow: new THREE.SphereGeometry(1, 16, 12),
  hemi: new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
  cone: new THREE.ConeGeometry(1, 1, 16),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  plane: new THREE.PlaneGeometry(1, 1),
};

export function ball(r: number, color: string, sx = 1, sy = 1, sz = 1, low = false) {
  const m = new THREE.Mesh(low ? GEO.sphereLow : GEO.sphere, toon(color));
  m.scale.set(r * sx, r * sy, r * sz);
  return m;
}
export function cone(r: number, h: number, color: string) {
  const m = new THREE.Mesh(GEO.cone, toon(color));
  m.scale.set(r, h, r);
  return m;
}
export function cyl(r: number, h: number, color: string) {
  const m = new THREE.Mesh(GEO.cyl, toon(color));
  m.scale.set(r, h, r);
  return m;
}
export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

/* ---------- canvas textures ---------- */

const texCache = new Map<string, THREE.Texture>();
export function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', key = 'radial') {
  const k = `${key}:${inner}:${outer}`;
  const hit = texCache.get(k); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(k, t);
  return t;
}

export function starTexture() {
  const hit = texCache.get('star'); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2; const r = i % 2 ? 6 : 30;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.fill();
  const t = new THREE.CanvasTexture(c);
  texCache.set('star', t);
  return t;
}

/** soft contact shadow that grounds characters on real surfaces */
export function blobShadow(radius: number, opacity = 0.35) {
  const m = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({ map: radialTexture('rgba(20,30,20,1)', 'rgba(20,30,20,0)', 'shadow'), transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(radius * 2, radius * 2, 1);
  m.position.y = 0.004;
  m.renderOrder = -1;
  return m;
}

export function glowSprite(color: string, size: number) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 'glow'),
    color: new THREE.Color(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8,
  }));
  s.scale.set(size, size, 1);
  return s;
}

/* ---------- particles ---------- */

const PVERT = /* glsl */`
  attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
  varying float vAlpha; varying vec3 vColor;
  uniform float uScale;
  void main() {
    vAlpha = aAlpha; vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(-mv.z, 0.001);
    gl_Position = projectionMatrix * mv;
  }`;
const PFRAG = /* glsl */`
  uniform sampler2D uMap; varying float vAlpha; varying vec3 vColor;
  void main() {
    vec4 t = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(vColor * t.rgb, t.a * vAlpha);
  }`;

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; r: number; g: number; b: number; drag: number; grav: number }

/** Lightweight GPU particle system for sparkles, confetti and celebration bursts. */
export class Particles extends THREE.Points {
  private ps: P[] = [];
  private cap: number;
  private pos: Float32Array; private col: Float32Array; private size: Float32Array; private alpha: Float32Array;
  constructor(cap = 400, private worldScale = 1, additive = true) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(cap * 3), col = new Float32Array(cap * 3), size = new Float32Array(cap), alpha = new Float32Array(cap);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uMap: { value: starTexture() }, uScale: { value: 600 } },
    });
    super(geo, mat);
    this.cap = cap; this.pos = pos; this.col = col; this.size = size; this.alpha = alpha;
    this.frustumCulled = false;
    this.renderOrder = 10;
  }
  setPixelScale(heightPx: number) { (this.material as THREE.ShaderMaterial).uniforms.uScale.value = heightPx * 0.9; }
  emit(origin: THREE.Vector3, count: number, opts: { colors?: string[]; speed?: number; up?: number; spread?: number; life?: number; size?: number; grav?: number; drag?: number } = {}) {
    const colors = (opts.colors ?? ['#FFD76A', '#FFFFFF', '#C8E78A']).map((c) => new THREE.Color(c));
    const s = this.worldScale;
    for (let i = 0; i < count && this.ps.length < this.cap; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed ?? 1.2) * (0.4 + Math.random() * 0.8) * s;
      const spread = opts.spread ?? 1;
      const c = colors[i % colors.length];
      const life = (opts.life ?? 1.1) * (0.6 + Math.random() * 0.6);
      this.ps.push({
        x: origin.x, y: origin.y, z: origin.z,
        vx: Math.cos(a) * sp * spread, vy: ((opts.up ?? 1.5) * (0.5 + Math.random())) * s, vz: Math.sin(a) * sp * spread,
        life, max: life, size: (opts.size ?? 0.09) * s * (0.6 + Math.random() * 0.8),
        r: c.r, g: c.g, b: c.b, drag: opts.drag ?? 1.5, grav: (opts.grav ?? 2.5) * s,
      });
    }
  }
  update(dt: number) {
    const ps = this.ps;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (let i = 0; i < this.cap; i++) {
      const p = ps[i];
      if (p) {
        this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
        this.col[i * 3] = p.r; this.col[i * 3 + 1] = p.g; this.col[i * 3 + 2] = p.b;
        const k = p.life / p.max;
        this.size[i] = p.size * (0.4 + 0.6 * k); this.alpha[i] = Math.min(1, k * 2);
      } else { this.alpha[i] = 0; this.size[i] = 0; }
    }
    const g = this.geometry;
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
  }
}

export function standardLights(scene: THREE.Object3D, intensity = 1) {
  const hemi = new THREE.HemisphereLight(0xfffbea, 0x6c8f6a, 2.2 * intensity);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6 * intensity);
  sun.position.set(2, 4, 3);
  scene.add(hemi, sun);
  return { hemi, sun };
}

export const easeOutBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function dampAngle(cur: number, target: number, k: number, dt: number) {
  let d = target - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return cur + d * (1 - Math.exp(-k * dt));
}
