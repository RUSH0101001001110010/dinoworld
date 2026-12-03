/** A small self-contained Three.js canvas for non-AR screens (welcome, story, profiles, reunion). */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export interface StageCtx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  size: { w: number; h: number };
}
export interface StageHandlers {
  update?(dt: number, t: number): void;
  tap?(raycaster: THREE.Raycaster): void;
  resize?(w: number, h: number): void;
  dispose?(): void;
}

export function MiniStage({ setup, className, alpha = true, fov = 35 }: { setup: (ctx: StageCtx) => StageHandlers; className?: string; alpha?: boolean; fov?: number }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    const ctx: StageCtx = { scene, camera, renderer, size: { w: 1, h: 1 } };
    const h = setup(ctx);
    const resize = () => {
      const w = el.clientWidth || 1, hh = el.clientHeight || 1;
      ctx.size = { w, h: hh };
      renderer.setSize(w, hh);
      camera.aspect = w / hh; camera.updateProjectionMatrix();
      h.resize?.(w, hh);
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    const clock = new THREE.Clock();
    let t = 0;
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05); t += dt;
      h.update?.(dt, t);
      renderer.render(scene, camera);
    });
    const ray = new THREE.Raycaster();
    const onTap = (e: PointerEvent) => {
      if (!h.tap) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      h.tap(ray);
    };
    renderer.domElement.addEventListener('pointerup', onTap);
    return () => {
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerup', onTap);
      renderer.setAnimationLoop(null);
      h.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={host} className={className} />;
}
