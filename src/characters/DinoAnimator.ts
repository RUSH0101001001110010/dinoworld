/**
 * Procedural animation for the dinosaur rigs: breathing idle, blinking,
 * head tracking, tail wag, greeting, happy jumps, dance, tap reactions,
 * the post-hatch stretch and a hop-walk used for following / the reunion.
 */
import * as THREE from 'three';
import type { Rig } from './DinoFactory';
import { clamp01, lerp } from '../three/toolkit';

export type DinoAction = 'greet' | 'happy' | 'dance' | 'react' | 'emerge' | 'notice' | 'talk';

const DUR: Record<DinoAction, number> = { greet: 1.2, happy: 1.15, dance: 2.2, react: 0.45, emerge: 1.5, notice: 0.6, talk: 1.8 };

const tmp = new THREE.Vector3();

export class DinoAnimator {
  t = Math.random() * 10;
  action: DinoAction | null = null;
  private at = 0;
  private queue: DinoAction[] = [];
  private blinkIn = 1 + Math.random() * 3;
  private blinkT = -1;
  private yaw = 0; private pitch = 0;
  lookTarget: THREE.Vector3 | null = null;
  walking = false;
  worried = false;
  speed = 1;
  private lift = 0;

  constructor(public rig: Rig) {}

  play(a: DinoAction, ...then: DinoAction[]) {
    this.action = a; this.at = 0; this.queue = then;
  }
  get busy() { return this.action !== null && this.action !== 'talk'; }

  update(dt: number) {
    const r = this.rig;
    dt *= this.speed;
    this.t += dt;
    const t = this.t;

    // reset pose
    r.pivot.position.set(0, 0, 0);
    r.pivot.rotation.set(0, 0, 0);
    let sx = 1, sy = 1, sz = 1;
    let headYaw = 0, headPitch = 0, headRoll = 0;
    let tailAmp = 0.18, tailSpeed = 3;
    let armSwing = Math.sin(t * 2) * 0.1;
    let jawOpen = 0;
    let eyeMul = 1;
    let lookWeight = this.lookTarget ? 0.85 : 0;

    // idle: breathing + gentle wandering gaze
    const breath = Math.sin(t * 2.2);
    sy += breath * 0.018; sx -= breath * 0.008; sz -= breath * 0.008;
    headYaw = Math.sin(t * 0.5) * 0.3 + Math.sin(t * 1.3) * 0.1;
    headPitch = Math.sin(t * 0.7) * 0.06;
    if (this.worried) {
      headYaw = Math.sin(t * 1.6) * 0.55;
      headPitch = 0.12 + Math.sin(t * 0.9) * 0.05;
      headRoll = Math.sin(t * 0.8) * 0.12;
      tailAmp = 0.06; tailSpeed = 1.2;
      lookWeight *= 0.2;
    }
    if (this.walking) {
      const w = Math.abs(Math.sin(t * 9));
      r.pivot.position.y += w * 0.06;
      r.pivot.rotation.z = Math.sin(t * 9) * 0.06;
      tailAmp = 0.3; tailSpeed = 9;
      r.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 9 + (i % 2) * Math.PI + (i > 1 ? Math.PI : 0)) * 0.35; });
    } else r.legs.forEach((l) => { l.rotation.x = 0; });

    // actions
    if (this.action) {
      this.at += dt;
      const d = DUR[this.action];
      const p = clamp01(this.at / d);
      switch (this.action) {
        case 'emerge': {
          if (p < 0.35) {
            const k = p / 0.35;
            sy *= lerp(0.75, 1.18, k); sx *= lerp(1.15, 0.92, k); sz *= lerp(1.15, 0.92, k);
            headPitch = -0.55 * k; armSwing = -1.2 * k; eyeMul = 0.08;
          } else if (p < 0.55) {
            const k = (p - 0.35) / 0.2;
            sy *= lerp(1.18, 1, k); sx *= lerp(0.92, 1, k); sz *= lerp(0.92, 1, k);
            headPitch = lerp(-0.55, 0, k); armSwing = lerp(-1.2, 0, k);
            eyeMul = k < 0.3 ? 0.08 : (k > 0.55 && k < 0.7 ? 0.1 : 1);
          } else {
            const k = (p - 0.55) / 0.45;
            headYaw = Math.sin(k * Math.PI * 2) * 0.75; headPitch = -0.05;
          }
          lookWeight = 0; tailAmp = 0.1;
          break;
        }
        case 'notice': {
          lookWeight = 1;
          eyeMul = 1 + 0.35 * Math.sin(Math.PI * clamp01(p * 2));
          r.pivot.position.y += Math.max(0, Math.sin(Math.PI * clamp01((p - 0.3) / 0.4))) * 0.12;
          tailAmp = 0.4; tailSpeed = 10;
          break;
        }
        case 'greet': {
          const hop = Math.abs(Math.sin(p * Math.PI * 2));
          r.pivot.position.y += hop * 0.16;
          const land = 1 - hop;
          sy *= 1 + hop * 0.08 - land * 0.04;
          headRoll = Math.sin(p * Math.PI * 3) * 0.3;
          armSwing = -0.6 + Math.sin(t * 18) * 0.6;
          tailAmp = 0.45; tailSpeed = 12; jawOpen = Math.sin(p * Math.PI) * 0.45;
          lookWeight = 0.9;
          break;
        }
        case 'happy': {
          const hop = Math.abs(Math.sin(p * Math.PI * 3));
          r.pivot.position.y += hop * 0.22;
          r.pivot.rotation.y = p * Math.PI * 2;
          sy *= 1 + hop * 0.1; armSwing = -1 + Math.sin(t * 20) * 0.4;
          tailAmp = 0.5; tailSpeed = 14; jawOpen = 0.35; headPitch = -0.2;
          lookWeight = 0;
          break;
        }
        case 'dance': {
          const beat = t * 4.2;
          r.pivot.rotation.z = Math.sin(beat) * 0.22;
          r.pivot.position.y += Math.abs(Math.sin(beat)) * 0.1;
          headRoll = -Math.sin(beat) * 0.3; headPitch = Math.sin(beat * 2) * 0.12;
          armSwing = Math.sin(beat) * 1.1; tailAmp = 0.5; tailSpeed = 8.4; jawOpen = 0.25;
          lookWeight = 0.4;
          break;
        }
        case 'react': {
          const k = Math.sin(p * Math.PI);
          if (p < 0.5) { sy *= 1 - k * 0.22; sx *= 1 + k * 0.14; sz *= 1 + k * 0.14; }
          else { sy *= 1 + k * 0.12; sx *= 1 - k * 0.06; sz *= 1 - k * 0.06; r.pivot.position.y += k * 0.08; }
          eyeMul = p < 0.4 ? 0.15 : 1; jawOpen = 0.4 * k; tailAmp = 0.5; tailSpeed = 14;
          break;
        }
        case 'talk': {
          jawOpen = Math.abs(Math.sin(t * 13)) * 0.35;
          headPitch += Math.sin(t * 9) * 0.05; headRoll += Math.sin(t * 3) * 0.08;
          break;
        }
      }
      if (this.at >= d) {
        const next = this.queue.shift();
        this.action = next ?? null; this.at = 0;
      }
    }

    // look at target (the player / camera)
    if (this.lookTarget && lookWeight > 0) {
      tmp.copy(this.lookTarget);
      r.root.worldToLocal(tmp);
      const ty = Math.atan2(tmp.x, tmp.z);
      const tp = -Math.atan2(tmp.y - r.height * 0.8, Math.hypot(tmp.x, tmp.z));
      headYaw = lerp(headYaw, THREE.MathUtils.clamp(ty, -0.9, 0.9), lookWeight);
      headPitch = lerp(headPitch, THREE.MathUtils.clamp(tp, -0.6, 0.45), lookWeight);
    }
    const k = 1 - Math.exp(-8 * dt);
    this.yaw += (headYaw - this.yaw) * k;
    this.pitch += (headPitch - this.pitch) * k;

    if (r.neck.length) {
      const n = r.neck.length;
      r.neck.forEach((s, i) => {
        s.rotation.y = (this.yaw / n) * 0.8 + Math.sin(t * 1.2 - i * 0.4) * 0.03;
        s.rotation.x = (this.pitch / n) * 0.6 + Math.sin(t * 1.5 - i * 0.5) * 0.02;
      });
      r.head.rotation.set(this.pitch * 0.5, this.yaw * 0.3, headRoll);
    } else {
      r.head.rotation.set(this.pitch, this.yaw, headRoll);
    }

    r.pivot.scale.set(sx, sy, sz);
    r.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * tailSpeed - i * 0.7) * tailAmp * (0.5 + i * 0.15); s.rotation.x = Math.sin(t * 1.3 - i * 0.5) * 0.04; });
    r.arms.forEach((a, i) => { a.rotation.x = armSwing * (i === 0 ? 1 : (this.action === 'dance' ? -1 : 1)); });
    if (r.jaw) r.jaw.rotation.x = r.jawRest + jawOpen + Math.max(0, Math.sin(t * 0.7)) * 0.04;

    // flying characters hover and flap their wings
    if (r.flies) {
      const target = this.action === 'emerge' ? 0 : 0.45;
      this.lift += (target - this.lift) * (1 - Math.exp(-3 * dt));
      r.pivot.position.y += this.lift + Math.sin(t * 2.2) * 0.05 * this.lift;
      const flap = this.action === 'emerge' ? 0.15 : (this.action === 'happy' || this.action === 'greet' ? 14 : 8);
      r.wings.forEach((w, i) => { w.rotation.z = (i === 0 ? -1 : 1) * (0.1 + Math.sin(t * flap) * (flap > 1 ? 0.55 : 0.1)); });
    }

    // blink
    this.blinkIn -= dt;
    if (this.blinkIn <= 0 && this.blinkT < 0) { this.blinkT = 0; this.blinkIn = 2 + Math.random() * 3.5; }
    let blink = 1;
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      blink = 1 - Math.sin(clamp01(this.blinkT / 0.16) * Math.PI) * 0.92;
      if (this.blinkT > 0.16) this.blinkT = -1;
    }
    const eyeY = r.eyeOpen * blink * eyeMul;
    const eyeS = eyeMul > 1 ? eyeMul : 1;
    r.eyes.forEach((e) => { e.scale.set(eyeS, Math.max(0.05, eyeY), eyeS); });
  }
}
