/**
 * PlayWorld — the gameplay layer shared by every mode (WebXR world AR,
 * MindAR marker AR and the non-AR 3D preview). A mode supplies a parent
 * Object3D (an anchor, a marker group or a spot in a scene); PlayWorld owns
 * the eggs and babies placed there, the hatching timeline and tap handling.
 */
import * as THREE from 'three';
import { DINO_BY_ID, type DinoId, type Dinosaur } from '../data/dinosaurs';
import { buildDino, type Rig } from '../characters/DinoFactory';
import { DinoAnimator } from '../characters/DinoAnimator';
import { EggModel, EGG_H } from '../characters/Egg';
import { Particles, clamp01, dampAngle, easeOutBack } from '../three/toolkit';
import { sfx } from '../audio/sound';

export type EntityState = 'egg' | 'hatching' | 'baby';

export interface Entity {
  id: DinoId;
  dino: Dinosaur;
  holder: THREE.Group;     // positioned on the surface, uniform scale
  egg?: EggModel;
  rig?: Rig;
  anim?: DinoAnimator;
  state: EntityState;
  t: number;               // time in current state
  appearT: number;         // pop-in animation timer
  events: Set<string>;
  proxy: THREE.Mesh;       // generous invisible tap target
  follow: boolean;
  followOffset: number;
}

export interface WorldCallbacks {
  onEggTapped?(id: DinoId): void;
  onHatchStart?(id: DinoId): void;
  onHatched?(id: DinoId): void;
  onBabyTapped?(id: DinoId): void;
}

// snappy hatch: ~1.5 s of shaking/cracking, baby out at 1.5 s, all done by 3.6 s
const HATCH = { crackStart: 0.4, split: 1.5, emergeEnd: 1.8, stretchEnd: 3.2, done: 3.6 };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
const proxyGeo = new THREE.SphereGeometry(1, 10, 8);

export class PlayWorld {
  entities = new Map<DinoId, Entity>();
  particles: Particles;
  cb: WorldCallbacks = {};
  /** when false, tapping an egg only reports onEggTapped and the UI calls hatch() (storyboard screen 5) */
  autoHatch = true;
  cameraWorld = new THREE.Vector3();
  /** position the babies try to follow (world space, on the floor), or null */
  followTarget: THREE.Vector3 | null = null;

  constructor(public scene: THREE.Scene, public unit = 1) {
    this.particles = new Particles(500, unit);
    scene.add(this.particles);
  }

  has(id: DinoId) { return this.entities.has(id); }

  private makeHolder(id: DinoId, parent: THREE.Object3D, pos: THREE.Vector3, scale: number) {
    const holder = new THREE.Group();
    holder.position.copy(pos);
    holder.scale.setScalar(scale);
    holder.userData.entityId = id;
    parent.add(holder);
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.scale.set(0.55, 0.75, 0.55); proxy.position.y = 0.55;
    proxy.userData.entityId = id;
    holder.add(proxy);
    return { holder, proxy };
  }

  spawnEgg(id: DinoId, parent: THREE.Object3D, pos = new THREE.Vector3(), scale = 1): Entity {
    this.remove(id);
    const dino = DINO_BY_ID[id];
    const { holder, proxy } = this.makeHolder(id, parent, pos, scale);
    const egg = new EggModel(dino);
    holder.add(egg.group);
    const e: Entity = { id, dino, holder, egg, state: 'egg', t: 0, appearT: 0, events: new Set(), proxy, follow: false, followOffset: Math.random() * Math.PI * 2 };
    this.entities.set(id, e);
    return e;
  }

  spawnBaby(id: DinoId, parent: THREE.Object3D, pos = new THREE.Vector3(), scale = 1): Entity {
    this.remove(id);
    const dino = DINO_BY_ID[id];
    const { holder, proxy } = this.makeHolder(id, parent, pos, scale);
    const rig = buildDino(id);
    holder.add(rig.root);
    const anim = new DinoAnimator(rig);
    const e: Entity = { id, dino, holder, rig, anim, state: 'baby', t: 10, appearT: 0, events: new Set(), proxy, follow: false, followOffset: Math.random() * Math.PI * 2 };
    proxy.scale.set(0.6, rig.height * 0.6, 0.7); proxy.position.y = rig.height * 0.5;
    this.entities.set(id, e);
    return e;
  }

  remove(id: DinoId) {
    const e = this.entities.get(id);
    if (!e) return;
    e.holder.parent?.remove(e.holder);
    e.egg?.dispose();
    this.entities.delete(id);
  }

  clear() { [...this.entities.keys()].forEach((id) => this.remove(id)); }

  /** world-space point to emit effects at, inside an entity */
  private worldPoint(e: Entity, y: number, out = v1) {
    return e.holder.localToWorld(out.set(0, y, 0));
  }
  private worldScale(e: Entity) {
    e.holder.getWorldScale(v3);
    return v3.x;
  }

  discover(id: DinoId) {
    const e = this.entities.get(id);
    if (!e) return;
    e.appearT = 0;
    sfx.discover();
    const s = this.worldScale(e) / this.unit;
    this.particles.emit(this.worldPoint(e, EGG_H * 0.6), 40, { colors: ['#FFD76A', '#FFFFFF', '#C8E78A'], speed: 0.9 * s, up: 1.2 * s, size: 0.06 * s, grav: 1.2 * s, life: 1.4 });
  }

  hatch(id: DinoId) {
    const e = this.entities.get(id);
    if (!e || e.state !== 'egg') return;
    e.state = 'hatching'; e.t = 0; e.events.clear();
    this.cb.onHatchStart?.(id);
  }

  /** happy celebration after befriending */
  celebrate(id: DinoId) {
    const e = this.entities.get(id);
    if (!e?.anim) return;
    e.anim.play('happy', 'dance');
    const s = this.worldScale(e) / this.unit;
    const p = this.worldPoint(e, (e.rig?.height ?? 1) * 0.9);
    this.particles.emit(p, 70, { colors: ['#FFD76A', '#FF9985', '#C8E78A', '#A9D9EF', '#FFFFFF'], speed: 1.6 * s, up: 2.2 * s, size: 0.08 * s, grav: 2.4 * s, life: 1.6 });
  }

  say(id: DinoId) {
    const e = this.entities.get(id);
    if (e?.anim && !e.anim.busy) e.anim.play('talk');
  }

  react(id: DinoId) {
    const e = this.entities.get(id);
    if (!e?.anim) return;
    e.anim.play('react', 'talk');
    sfx.chirp(e.dino);
    const s = this.worldScale(e) / this.unit;
    this.particles.emit(this.worldPoint(e, (e.rig?.height ?? 1) * 1.0), 12, { colors: ['#FF9985', '#FFD76A'], speed: 0.5 * s, up: 0.9 * s, size: 0.05 * s, grav: 0.6 * s, life: 0.9 });
  }

  greet(id: DinoId) {
    const e = this.entities.get(id);
    if (!e?.anim) return;
    e.anim.play('greet', 'talk');
    sfx.chirp(e.dino, true);
  }

  setFollow(on: boolean) {
    this.entities.forEach((e) => {
      if (e.state !== 'baby') return;
      e.follow = on;
      if (on && e.holder.parent !== this.scene) this.scene.attach(e.holder); // keep world pose, detach from anchor
    });
  }

  /** Returns true when the tap hit an egg or baby. */
  tapRay(ray: THREE.Raycaster): boolean {
    const proxies: THREE.Object3D[] = [];
    this.entities.forEach((e) => { if (visibleInWorld(e.holder)) proxies.push(e.proxy); });
    const hit = ray.intersectObjects(proxies, false)[0];
    if (!hit) return false;
    const id = hit.object.userData.entityId as DinoId;
    const e = this.entities.get(id);
    if (!e) return false;
    if (e.state === 'egg') {
      sfx.tap();
      this.cb.onEggTapped?.(id);
      if (this.autoHatch) this.hatch(id);
    } else if (e.state === 'baby') {
      this.react(id);
      this.cb.onBabyTapped?.(id);
    }
    return true;
  }

  /** screen-space anchor for the speech bubble above a baby */
  bubbleAnchor(id: DinoId, camera: THREE.Camera, w: number, h: number): { x: number; y: number; visible: boolean } {
    const e = this.entities.get(id);
    if (!e?.rig || !visibleInWorld(e.holder)) return { x: 0, y: 0, visible: false };
    e.rig.headTop.getWorldPosition(v2);
    v2.project(camera);
    const visible = v2.z < 1 && v2.z > -1 && Math.abs(v2.x) < 1.3 && Math.abs(v2.y) < 1.3;
    return { x: (v2.x * 0.5 + 0.5) * w, y: (-v2.y * 0.5 + 0.5) * h, visible };
  }

  update(dt: number, camera: THREE.Camera) {
    // Only guard against long pauses (tab switch). Phone AR often renders at 10–20 fps, and a
    // tighter cap would make the game clock run slower than real time there.
    dt = Math.min(Math.max(dt, 0), 0.15);
    camera.getWorldPosition(this.cameraWorld);
    this.entities.forEach((e) => this.updateEntity(e, dt));
    this.particles.update(dt);
  }

  private updateEntity(e: Entity, dt: number) {
    e.t += dt;
    e.appearT += dt;
    const s = this.worldScale(e) / this.unit;

    if (e.state === 'egg' && e.egg) {
      const egg = e.egg;
      const pop = clamp01(e.appearT / 0.45);
      egg.group.scale.setScalar(Math.max(0.001, easeOutBack(pop)));
      // gentle bounce + glow while waiting to be tapped
      const bounce = Math.max(0, Math.sin(e.t * 2.4)) ** 3;
      egg.shake.position.y = bounce * 0.07;
      egg.shake.rotation.z = Math.sin(e.t * 2.4) * 0.06 * bounce;
      egg.glow.material.opacity = 0.45 + Math.sin(e.t * 3) * 0.2;
      const rm = egg.ring.material as THREE.MeshBasicMaterial;
      rm.opacity = 0.5 + Math.sin(e.t * 3) * 0.3;
      egg.ring.scale.setScalar(1 + Math.sin(e.t * 3) * 0.08);
      if (Math.random() < dt * 2.5) this.particles.emit(this.worldPoint(e, EGG_H * (0.4 + Math.random() * 0.6)), 1, { colors: ['#FFF5C2', '#FFFFFF'], speed: 0.25 * s, up: 0.5 * s, size: 0.05 * s, grav: -0.1 * s, life: 1.2 });
    }

    if (e.state === 'hatching' && e.egg) this.updateHatch(e, dt, s);

    if (e.rig && e.anim) {
      // look at the player and slowly turn the body towards them
      e.anim.lookTarget = this.cameraWorld;
      if (e.state === 'baby' || e.t > HATCH.stretchEnd - 1) {
        const parent = e.holder.parent;
        if (parent) {
          v1.copy(this.cameraWorld); parent.worldToLocal(v1);
          const yaw = Math.atan2(v1.x - e.holder.position.x, v1.z - e.holder.position.z);
          if (!e.anim.busy || e.anim.action === 'greet' || e.anim.action === 'notice') e.holder.rotation.y = dampAngle(e.holder.rotation.y, yaw, 2.5, dt);
        }
      }
      if (e.follow && this.followTarget && e.holder.parent === this.scene) this.updateFollow(e, dt);
      e.anim.update(dt);
    }
  }

  private updateFollow(e: Entity, dt: number) {
    const tgt = v1.copy(this.followTarget!);
    const r = 0.45 * this.unit;
    tgt.x += Math.cos(e.followOffset) * r; tgt.z += Math.sin(e.followOffset) * r;
    tgt.y = e.holder.position.y;
    const d = tgt.distanceTo(e.holder.position);
    const walking = d > 0.35 * this.unit;
    e.anim!.walking = walking;
    if (walking) {
      const step = Math.min(d, 0.45 * this.unit * dt);
      v2.subVectors(tgt, e.holder.position).normalize();
      e.holder.position.addScaledVector(v2, step);
      e.holder.rotation.y = dampAngle(e.holder.rotation.y, Math.atan2(v2.x, v2.z), 6, dt);
    }
  }

  private updateHatch(e: Entity, dt: number, s: number) {
    const egg = e.egg!; const t = e.t;
    const once = (k: string, fn: () => void) => { if (!e.events.has(k)) { e.events.add(k); fn(); } };
    egg.group.scale.setScalar(1);

    if (t < HATCH.split) {
      // 1–3: shaking that builds up while cracks spread
      const intensity = Math.min(1, t / HATCH.split) ** 1.5;
      const wob = Math.sin(t * (14 + intensity * 16));
      egg.shake.rotation.z = wob * (0.05 + intensity * 0.16);
      egg.shake.rotation.x = Math.cos(t * 11) * intensity * 0.06;
      egg.shake.position.y = Math.abs(Math.sin(t * 7)) * 0.03 * (1 + intensity * 2);
      egg.glow.material.opacity = 0.5 + intensity * 0.5;
      egg.glow.scale.setScalar(1.4 + intensity * 0.8);
      const shakeTick = Math.floor(t * 5);
      once(`shake${shakeTick}`, () => sfx.shake());
      if (t > HATCH.crackStart) {
        const cp = (t - HATCH.crackStart) / (HATCH.split - HATCH.crackStart);
        egg.drawCracks(cp);
        once(`crack${Math.floor(cp * 5)}`, () => sfx.crack());
      }
    } else {
      // 4–6: shell splits, pieces fly apart, baby emerges
      once('split', () => {
        egg.split();
        sfx.hatch();
        this.particles.emit(this.worldPoint(e, EGG_H * 0.6), 80, { colors: ['#FFFFFF', '#FFD76A', '#FFF1CF', e.dino.colors.body], speed: 1.8 * s, up: 2.0 * s, size: 0.08 * s, grav: 2.5 * s, life: 1.3 });
        const rig = buildDino(e.id);
        e.rig = rig;
        e.anim = new DinoAnimator(rig);
        e.anim.play('emerge', 'notice', 'greet', 'talk');
        rig.root.scale.setScalar(0.001);
        e.holder.add(rig.root);
        e.proxy.scale.set(0.6, rig.height * 0.6, 0.7); e.proxy.position.y = rig.height * 0.5;
        // face the player straight away
        const parent = e.holder.parent;
        if (parent) {
          v1.copy(this.cameraWorld); parent.worldToLocal(v1);
          e.holder.rotation.y = Math.atan2(v1.x - e.holder.position.x, v1.z - e.holder.position.z);
        }
      });
      const k = t - HATCH.split;
      egg.shake.rotation.set(0, 0, 0); egg.shake.position.y = 0;
      // top cap flies up and tumbles away
      const top = egg.top;
      top.position.set(-k * 0.5, Math.max(-0.3, k * 2.2 - k * k * 4.5), -k * 0.15);
      top.rotation.set(-k * 1.2, 0, k * 3.2);
      egg.updateFragments(dt);
      egg.glow.material.opacity = Math.max(0, 1 - k * 1.2);
      // baby pops out of the bottom shell
      if (e.rig) {
        const pk = clamp01(k / (HATCH.emergeEnd - HATCH.split));
        e.rig.root.scale.setScalar(Math.max(0.001, 0.45 + 0.55 * easeOutBack(pk)));
        e.rig.root.position.y = (1 - pk) * 0.15;
      }
      // bottom shell shrinks away once the baby is out
      const fade = clamp01((t - (HATCH.stretchEnd - 0.6)) / 0.9);
      egg.bottom.scale.setScalar(Math.max(0.001, 1 - fade));
      egg.fragments.forEach((f) => f.m.scale.setScalar(Math.max(0.001, 1 - fade)));
      top.scale.setScalar(Math.max(0.001, 1 - clamp01((k - 0.5) / 0.6)));

      once('notice', () => {
        if (t < HATCH.stretchEnd) return;
      });
      if (t > HATCH.stretchEnd) once('celebrate', () => {
        sfx.chirp(e.dino, true);
        this.particles.emit(this.worldPoint(e, (e.rig?.height ?? 1) * 1.05), 60, { colors: ['#FFD76A', '#FF9985', '#C8E78A', '#A9D9EF'], speed: 1.4 * s, up: 2 * s, size: 0.07 * s, grav: 2.2 * s, life: 1.5 });
      });
      if (t > HATCH.done) {
        egg.group.parent?.remove(egg.group);
        egg.dispose();
        e.egg = undefined;
        e.state = 'baby'; e.t = 0;
        this.cb.onHatched?.(e.id);
      }
    }
  }
}

function visibleInWorld(o: THREE.Object3D) {
  let p: THREE.Object3D | null = o;
  while (p) { if (!p.visible) return false; p = p.parent; }
  return true;
}
