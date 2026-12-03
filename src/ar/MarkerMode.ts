/**
 * Image-marker AR fallback (iPhone Safari and any browser without WebXR AR).
 * Uses MindAR's image tracker (vendored locally in /public/vendor/mindar) on the
 * live rear-camera feed. Each printed egg card (one per baby) anchors its own egg.
 * Honest limitation: content is anchored to the printed marker, not to arbitrary
 * floor surfaces.
 */
import * as THREE from 'three';
import { PlayWorld } from '../game/PlayWorld';
import { DINOSAURS, type DinoId } from '../data/dinosaurs';
import { TARGETS_URL, markerUrl } from './markers';
import { progress } from '../game/progress';
import { standardLights } from '../three/toolkit';

/* minimal typing of the MindAR image API we use */
interface MindController {
  addImageTargetsFromBuffer(buf: ArrayBuffer): { dimensions: [number, number][] };
  getProjectionMatrix(): number[];
  dummyRun(v: HTMLVideoElement): Promise<void> | void;
  processVideo(v: HTMLVideoElement): void;
  stopProcessVideo(): void;
  dispose?(): void;
  inputWidth: number; inputHeight: number;
}
interface MindCompiler {
  compileImageTargets(imgs: HTMLImageElement[], progress: (p: number) => void): Promise<unknown>;
  exportData(): Uint8Array | ArrayBuffer;
}
interface MindModule {
  Controller: new (o: Record<string, unknown>) => MindController;
  Compiler: new () => MindCompiler;
}

let modPromise: Promise<MindModule> | null = null;
export function loadMindAR(): Promise<MindModule> {
  if (!modPromise) {
    const url = new URL('/vendor/mindar/mindar-image.prod.js', window.location.origin).href;
    modPromise = import(/* @vite-ignore */ url) as Promise<MindModule>;
  }
  return modPromise;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image(); i.crossOrigin = 'anonymous';
    i.onload = () => res(i); i.onerror = rej; i.src = src;
  });
}

export async function compileTargets(images: HTMLImageElement[], onProgress: (p: number) => void): Promise<ArrayBuffer> {
  const { Compiler } = await loadMindAR();
  const c = new Compiler();
  await c.compileImageTargets(images, onProgress);
  const data = c.exportData();
  return data instanceof ArrayBuffer ? data : (data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
}

async function getTargets(onStatus: (s: string, p?: number) => void): Promise<ArrayBuffer> {
  try {
    const r = await fetch(TARGETS_URL);
    if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 1000) return b; }
  } catch { /* fall through */ }
  onStatus('Preparing marker tracking (first time only)…', 0);
  const imgs = await Promise.all(DINOSAURS.map((d) => loadImage(markerUrl(d.order))));
  return compileTargets(imgs, (p) => onStatus('Preparing marker tracking (first time only)…', p));
}

export interface MarkerCallbacks {
  onStatus(s: string, p?: number): void;
  onTargetFound(id: DinoId): void;
  onTargetLost(id: DinoId): void;
  onFrame?(): void;
}

export const MARKER_SCALE = 0.55;

export class MarkerMode {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 10000);
  world: PlayWorld;
  private video = document.createElement('video');
  private stream: MediaStream | null = null;
  private controller: MindController | null = null;
  private anchors: THREE.Group[] = [];
  private found = new Set<number>();
  private post: THREE.Matrix4[] = [];
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private stopped = false;

  constructor(private container: HTMLElement, private cb: MarkerCallbacks) {
    this.video.setAttribute('playsinline', ''); this.video.setAttribute('muted', ''); this.video.setAttribute('autoplay', '');
    this.video.muted = true;
    this.video.className = 'ar-video';
    container.appendChild(this.video);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'ar-canvas';
    container.appendChild(this.renderer.domElement);
    standardLights(this.scene, 1.1);
    this.world = new PlayWorld(this.scene, MARKER_SCALE);
  }

  /** Call from a user tap: requests the rear camera, then starts tracking. */
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is not available in this browser.');
    this.cb.onStatus('Waiting for camera permission…');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    if (this.stopped) { this.stream.getTracks().forEach((t) => t.stop()); return; }
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => undefined);
    await new Promise<void>((res) => { if (this.video.videoWidth) res(); else this.video.onloadedmetadata = () => res(); });
    // MindAR reads frames with drawImage(video, 0, 0, video.width, video.height): a <video>'s
    // width/height attributes are 0 unless set, which would feed the tracker empty frames.
    this.syncVideoSize();

    this.cb.onStatus('Loading the dino tracker…');
    const [{ Controller }, targets] = await Promise.all([loadMindAR(), getTargets(this.cb.onStatus)]);
    if (this.stopped) return;

    const controller = new Controller({
      inputWidth: this.video.videoWidth,
      inputHeight: this.video.videoHeight,
      maxTrack: 1,
      warmupTolerance: 2, // show the egg after 2 good frames instead of 5
      missTolerance: 10, // don't drop it the moment the hand wobbles
      onUpdate: (data: { type: string; targetIndex: number; worldMatrix: number[] | null }) => {
        if (data.type !== 'updateMatrix') return;
        const a = this.anchors[data.targetIndex];
        if (!a) return;
        if (data.worldMatrix) {
          const m = new THREE.Matrix4();
          m.elements = [...data.worldMatrix];
          m.multiply(this.post[data.targetIndex]);
          a.matrix.copy(m);
          a.visible = true;
          if (!this.found.has(data.targetIndex)) { this.found.add(data.targetIndex); this.onFound(data.targetIndex); }
        } else {
          a.visible = false;
          if (this.found.has(data.targetIndex)) { this.found.delete(data.targetIndex); this.cb.onTargetLost(DINOSAURS[data.targetIndex].id); }
        }
      },
    });
    this.controller = controller;
    const { dimensions } = controller.addImageTargetsFromBuffer(targets);
    dimensions.forEach(([w, h], i) => {
      const pm = new THREE.Matrix4().compose(new THREE.Vector3(w / 2, w / 2 + (h - w) / 2, 0), new THREE.Quaternion(), new THREE.Vector3(w, w, w));
      this.post.push(pm);
      const anchor = new THREE.Group();
      anchor.matrixAutoUpdate = false; anchor.visible = false;
      // marker lies flat on a table: rotate so the dino's "up" points out of the paper
      const upright = new THREE.Group(); upright.rotation.x = Math.PI / 2;
      anchor.add(upright);
      anchor.userData.upright = upright;
      this.scene.add(anchor);
      this.anchors.push(anchor);
    });
    this.populate();

    this.resize();
    window.addEventListener('resize', this.resize);
    this.cb.onStatus('Warming up…');
    await controller.dummyRun(this.video);
    if (this.stopped) return;
    controller.processVideo(this.video);
    this.cb.onStatus('');
    this.clock.start();
    this.renderer.setAnimationLoop(this.loop);
  }

  /** eggs for missing babies, babies for already-befriended ones */
  populate() {
    DINOSAURS.forEach((d, i) => {
      const parent = this.anchors[i]?.userData.upright as THREE.Group | undefined;
      if (!parent) return;
      const existing = this.world.entities.get(d.id);
      if (existing) return;
      if (progress.isCollected(d.id) || progress.get().hatched.includes(d.id)) this.world.spawnBaby(d.id, parent, new THREE.Vector3(), MARKER_SCALE);
      else this.world.spawnEgg(d.id, parent, new THREE.Vector3(), MARKER_SCALE);
    });
  }

  private onFound(i: number) {
    const id = DINOSAURS[i].id;
    const e = this.world.entities.get(id);
    if (e?.state === 'egg') this.world.discover(id);
    else if (e?.state === 'baby') this.world.greet(id);
    this.cb.onTargetFound(id);
  }

  /** keep the video's width/height attributes equal to the real camera frame size */
  private syncVideoSize() {
    const v = this.video;
    if (v.videoWidth && (v.width !== v.videoWidth || v.height !== v.videoHeight)) {
      v.width = v.videoWidth; v.height = v.videoHeight;
      return true;
    }
    return false;
  }

  private loop = () => {
    if (this.syncVideoSize()) this.resize(); // e.g. the phone rotated
    const dt = this.clock.getDelta();
    this.world.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.cb.onFrame?.();
  };

  resize = () => {
    const c = this.container, v = this.video, ctl = this.controller;
    const cw = c.clientWidth, chh = c.clientHeight;
    if (!v.videoWidth || !cw) return;
    const va = v.videoWidth / v.videoHeight, ca = cw / chh;
    let vw: number, vh: number;
    if (va > ca) { vh = chh; vw = vh * va; } else { vw = cw; vh = vw / va; }
    v.style.width = `${vw}px`; v.style.height = `${vh}px`;
    v.style.left = `${-(vw - cw) / 2}px`; v.style.top = `${-(vh - chh) / 2}px`;
    if (ctl) {
      const m = ctl.getProjectionMatrix();
      const fov = 2 * Math.atan((1 / m[5]) * (chh / vh)) * 180 / Math.PI;
      this.camera.fov = fov;
      this.camera.near = m[14] / (m[10] - 1);
      this.camera.far = m[14] / (m[10] + 1);
    }
    this.camera.aspect = cw / chh;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(cw, chh);
    this.world.particles.setPixelScale(chh * this.renderer.getPixelRatio());
  };

  tap(clientX: number, clientY: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.world.tapRay(this.raycaster);
  }

  stop() {
    this.stopped = true;
    window.removeEventListener('resize', this.resize);
    this.renderer.setAnimationLoop(null);
    try { this.controller?.stopProcessVideo(); this.controller?.dispose?.(); } catch { /* */ }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.world.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.video.remove();
  }
}
