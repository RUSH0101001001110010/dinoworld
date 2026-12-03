/**
 * 3D Preview mode (no camera) — clearly labelled as non-AR. Lets the game be
 * played and demonstrated on any device: six eggs hidden around a forest clearing.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PlayWorld } from '../game/PlayWorld';
import { DINOSAURS, type DinoId } from '../data/dinosaurs';
import { progress } from '../game/progress';
import { forestClearing, skyBackground, bush } from '../three/environment';
import { standardLights } from '../three/toolkit';

export class PreviewMode {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  world: PlayWorld;
  controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private spots: THREE.Vector3[] = [];
  private focus: THREE.Vector3 | null = null;
  private camGoal: THREE.Vector3 | null = null;
  private down = { x: 0, y: 0, t: 0 };
  onFrame?: () => void;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'ar-canvas';
    container.appendChild(this.renderer.domElement);
    skyBackground(this.scene, '#A9D9EF', '#E9F4DA');
    standardLights(this.scene);
    this.scene.add(forestClearing(7, 3));
    this.world = new PlayWorld(this.scene, 1);
    this.camera.position.set(0, 7.5, 11);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.5, 0);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minDistance = 2.5; this.controls.maxDistance = 12;
    this.controls.enablePan = false;

    DINOSAURS.forEach((d, i) => {
      const a = (i / DINOSAURS.length) * Math.PI * 2 + 0.4;
      const r = 3.2 + (i % 2) * 0.9;
      const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
      this.spots.push(p);
      const b = bush(0.45 + (i % 3) * 0.08);
      const side = new THREE.Vector3(-p.z, 0, p.x).normalize().multiplyScalar(0.85 * (i % 2 ? 1 : -1));
      b.position.set(p.x * 1.08 + side.x, 0, p.z * 1.08 + side.z);
      this.scene.add(b);
    });
    this.populate();
    this.renderer.domElement.addEventListener('pointerdown', this.onDown);
    this.renderer.domElement.addEventListener('pointerup', this.onUp);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.clock.start();
    this.renderer.setAnimationLoop(this.loop);
  }

  populate() {
    DINOSAURS.forEach((d, i) => {
      if (this.world.has(d.id)) return;
      if (progress.isCollected(d.id) || progress.get().hatched.includes(d.id)) this.world.spawnBaby(d.id, this.scene, this.spots[i], 1);
      else this.world.spawnEgg(d.id, this.scene, this.spots[i], 1);
    });
  }

  focusOn(id: DinoId) {
    const i = DINOSAURS.findIndex((d) => d.id === id);
    if (i < 0) return;
    this.focus = this.spots[i].clone().setY(0.55);
    // fly the camera in close so the hatching is the star of the show
    const away = this.camera.position.clone().sub(this.focus).setY(0).normalize();
    this.camGoal = this.focus.clone().addScaledVector(away, 3.6).setY(2.1);
  }

  private onDown = (e: PointerEvent) => { this.down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.camGoal = null; };
  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 10 || performance.now() - this.down.t > 600) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.world.tapRay(this.raycaster);
    if (hit) {
      const id = [...this.world.entities.values()].find((en) => this.raycaster.intersectObject(en.proxy).length)?.id;
      if (id) this.focusOn(id);
    }
  };

  private loop = () => {
    const dt = this.clock.getDelta();
    if (this.focus) {
      this.controls.target.lerp(this.focus, 1 - Math.exp(-3 * dt));
      if (this.controls.target.distanceTo(this.focus) < 0.02) this.focus = null;
    }
    if (this.camGoal) {
      this.camera.position.lerp(this.camGoal, 1 - Math.exp(-2.5 * dt));
      if (this.camera.position.distanceTo(this.camGoal) < 0.03) this.camGoal = null;
    }
    this.controls.update();
    this.world.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.onFrame?.();
  };

  resize = () => {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 62 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.world.particles.setPixelScale(h * this.renderer.getPixelRatio());
  };

  stop() {
    window.removeEventListener('resize', this.resize);
    this.renderer.setAnimationLoop(null);
    this.controls.dispose();
    this.world.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
