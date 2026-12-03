/** Live, animated 3D preview of one baby dinosaur (tap it!). */
import { useImperativeHandle, forwardRef, useRef } from 'react';
import * as THREE from 'three';
import { MiniStage } from './MiniStage';
import { buildDino } from '../characters/DinoFactory';
import { DinoAnimator, type DinoAction } from '../characters/DinoAnimator';
import { DINO_BY_ID, type DinoId } from '../data/dinosaurs';
import { standardLights } from '../three/toolkit';
import { ground } from '../three/environment';
import { sfx } from '../audio/sound';

export interface DinoViewerHandle { play(a: DinoAction): void }

export const DinoViewer = forwardRef<DinoViewerHandle, { id: DinoId; className?: string; onTap?: () => void }>(function DinoViewer({ id, className, onTap }, ref) {
  const anim = useRef<DinoAnimator | null>(null);
  useImperativeHandle(ref, () => ({ play: (a) => anim.current?.play(a, 'talk') }), []);
  return (
    <MiniStage
      className={className}
      setup={({ scene, camera }) => {
        standardLights(scene, 1.05);
        const g = ground(1.4, DINO_BY_ID[id].colors.belly);
        scene.add(g);
        const rig = buildDino(id);
        scene.add(rig.root);
        const a = new DinoAnimator(rig);
        anim.current = a;
        a.play('greet');
        const h = rig.height;
        camera.position.set(0, h * 0.75, 3.1 + h * 0.6);
        camera.lookAt(0, h * 0.45, 0);
        const look = new THREE.Vector3();
        return {
          update(dt, t) {
            rig.root.rotation.y = Math.sin(t * 0.4) * 0.5 + 0.35;
            a.lookTarget = camera.getWorldPosition(look);
            a.update(dt);
          },
          tap(ray) {
            if (ray.intersectObject(rig.root, true).length) { a.play('react', 'talk'); sfx.chirp(DINO_BY_ID[id]); onTap?.(); }
          },
        };
      }}
    />
  );
});
