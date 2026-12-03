/**
 * WebXR world-tracking AR (Android Chrome & other WebXR immersive-ar browsers).
 *  - immersive-ar session with the rear camera (the browser asks for camera permission)
 *  - Hit Test API → real-world surface detection + placement reticle
 *  - Anchors API (when available) keeps placed eggs locked to the real world
 *  - DOM Overlay so the React UI floats over the camera
 */
import * as THREE from 'three';
import { PlayWorld } from '../game/PlayWorld';
import { reticleMesh } from '../characters/Egg';
import { standardLights } from '../three/toolkit';
import type { DinoId } from '../data/dinosaurs';

export interface XRCallbacks {
  onSurface(found: boolean): void;
  onEnd(): void;
  onFrame?(): void;
}

/** ~22 cm tall babies in the real world */
export const XR_SCALE = 0.22;

export async function isWebXRARSupported(): Promise<boolean> {
  try {
    if (!window.isSecureContext || !navigator.xr) return false;
    return await navigator.xr.isSessionSupported('immersive-ar');
  } catch { return false; }
}

interface AnchorRec { group: THREE.Group; anchor?: XRAnchor }

export class WebXRMode {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, 1, 0.01, 30);
  world: PlayWorld;
  session: XRSession | null = null;
  private reticle = reticleMesh();
  private hitSource: XRHitTestSource | null = null;
  private lastHit: XRHitTestResult | null = null;
  private surface = false;
  private anchors: AnchorRec[] = [];
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private canvasHost: HTMLDivElement;
  placing = true;

  constructor(private overlay: HTMLElement, private cb: XRCallbacks) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.xr.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvasHost = document.createElement('div');
    this.canvasHost.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
    this.canvasHost.appendChild(this.renderer.domElement);
    document.body.appendChild(this.canvasHost);

    standardLights(this.scene, 1.1);
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;
    this.scene.add(this.reticle);
    this.world = new PlayWorld(this.scene, XR_SCALE);
    this.world.particles.setPixelScale(window.innerHeight * Math.min(window.devicePixelRatio, 2));
  }

  /** Must be called directly from a user tap. */
  async start() {
    const xr = navigator.xr!;
    const session = await xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'],
      optionalFeatures: ['dom-overlay', 'anchors', 'local-floor'],
      domOverlay: { root: this.overlay },
    } as XRSessionInit);
    this.session = session;
    this.renderer.xr.setReferenceSpaceType('local');
    await this.renderer.xr.setSession(session);
    const viewer = await session.requestReferenceSpace('viewer');
    this.hitSource = (await session.requestHitTestSource?.({ space: viewer })) ?? null;
    session.addEventListener('select', this.onSelect);
    session.addEventListener('end', this.onEnd);
    // taps on overlay UI must not also count as taps in the 3D world
    this.overlay.addEventListener('beforexrselect', this.onBeforeSelect as EventListener);
    this.clock.start();
    this.renderer.setAnimationLoop(this.onFrame);
  }

  private onBeforeSelect = (e: Event) => {
    const t = e.target as HTMLElement | null;
    if (t && t.closest('[data-ui]')) e.preventDefault();
  };

  private onEnd = () => {
    this.renderer.setAnimationLoop(null);
    this.hitSource?.cancel?.();
    this.hitSource = null;
    this.session = null;
    this.cb.onEnd();
  };

  private lastT = 0;
  private onFrame = (t: number, frame?: XRFrame) => {
    // use the XR frame timestamp: it matches the camera's real frame timing
    const clockDt = this.clock.getDelta();
    const dt = this.lastT && t > this.lastT ? (t - this.lastT) / 1000 : clockDt;
    this.lastT = t;
    if (!frame) return;
    const ref = this.renderer.xr.getReferenceSpace();
    if (!ref) return;

    // surface detection
    let found = false;
    if (this.hitSource) {
      const results = frame.getHitTestResults(this.hitSource);
      for (const r of results) {
        const pose = r.getPose(ref);
        if (!pose) continue;
        const m = new THREE.Matrix4().fromArray(pose.transform.matrix);
        const up = new THREE.Vector3(0, 1, 0).transformDirection(m);
        if (up.y < 0.75) continue; // floors and tables only
        const p = new THREE.Vector3().setFromMatrixPosition(m);
        this.reticle.matrix.makeTranslation(p.x, p.y, p.z);
        this.lastHit = r;
        found = true;
        break;
      }
    }
    if (found !== this.surface) { this.surface = found; this.cb.onSurface(found); }
    this.reticle.visible = found && this.placing;
    if (this.reticle.visible) {
      const s = 1 + Math.sin(performance.now() / 300) * 0.08;
      this.reticle.matrix.scale(new THREE.Vector3(s, s, s));
      (this.reticle.userData.feet as THREE.Group).rotation.y += dt * 1.2;
    }

    // keep anchored content locked to the real world
    for (const a of this.anchors) {
      if (!a.anchor) continue;
      if (frame.trackedAnchors && !frame.trackedAnchors.has(a.anchor)) continue;
      const pose = frame.getPose(a.anchor.anchorSpace, ref);
      if (pose) {
        const p = pose.transform.position;
        a.group.position.set(p.x, p.y, p.z);
      }
    }

    const xrCam = this.renderer.xr.getCamera();
    this.world.followTarget = this.world.followTarget ?? null;
    if (this.world.followTarget) {
      xrCam.getWorldPosition(this.world.followTarget);
      this.world.followTarget.y = 0;
    }
    this.world.update(dt, xrCam);
    this.renderer.render(this.scene, this.camera);
    this.cb.onFrame?.();
  };

  private onSelect = (e: XRInputSourceEvent) => {
    const ref = this.renderer.xr.getReferenceSpace();
    if (!ref) return;
    const pose = e.frame.getPose(e.inputSource.targetRaySpace, ref);
    if (pose) {
      const m = new THREE.Matrix4().fromArray(pose.transform.matrix);
      const origin = new THREE.Vector3().setFromMatrixPosition(m);
      const dir = new THREE.Vector3(0, 0, -1).transformDirection(m);
      this.raycaster.set(origin, dir);
      if (this.world.tapRay(this.raycaster)) return;
    }
    if (this.placing) this.onPlaceRequest?.();
  };

  onPlaceRequest?: () => void;

  get surfaceFound() { return this.surface; }

  /** Places an egg for `id` at the reticle. Returns false when no surface is detected. */
  placeEgg(id: DinoId): boolean {
    if (!this.surface || !this.lastHit) return false;
    const group = new THREE.Group();
    group.position.setFromMatrixPosition(this.reticle.matrix);
    this.scene.add(group);
    const rec: AnchorRec = { group };
    this.anchors.push(rec);
    const hit = this.lastHit as XRHitTestResult & { createAnchor?: () => Promise<XRAnchor> };
    hit.createAnchor?.().then((a) => { rec.anchor = a; }).catch(() => { /* anchors unsupported: stays in local space */ });
    this.world.spawnEgg(id, group, new THREE.Vector3(), XR_SCALE);
    this.world.discover(id);
    return true;
  }

  /** screen size for projecting speech bubbles */
  bubbleCamera(): THREE.Camera {
    const c = this.renderer.xr.getCamera();
    return c.cameras?.[0] ?? c;
  }

  setFollow(on: boolean) {
    this.world.followTarget = on ? new THREE.Vector3() : null;
    this.world.setFollow(on);
  }

  async stop() {
    try { await this.session?.end(); } catch { /* already ended */ }
    this.overlay.removeEventListener('beforexrselect', this.onBeforeSelect as EventListener);
    this.renderer.setAnimationLoop(null);
    this.anchors.forEach((a) => a.anchor?.delete?.());
    this.world.clear();
    this.renderer.dispose();
    this.canvasHost.remove();
  }
}
