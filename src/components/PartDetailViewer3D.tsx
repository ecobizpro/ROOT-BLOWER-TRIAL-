import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPartDetailMesh, type BuiltPartDetail } from '../three/buildPartDetailMesh';
import type { LobeType } from '../data/blowerPhysics';

export type PartDisplayStyle = 'shadedEdges' | 'shaded' | 'wireframe';

export interface PartDetailViewerHandle {
  resetCamera: () => void;
  capturePng: () => string | null;
}

interface PartDetailViewer3DProps {
  partNo: number;
  lobeType: LobeType;
  displayStyle: PartDisplayStyle;
  autoRotate: boolean;
}

function applyPartDisplayStyle(part: BuiltPartDetail, displayStyle: PartDisplayStyle) {
  const isWire = displayStyle === 'wireframe';
  const showEdges = displayStyle === 'shadedEdges' || isWire;

  part.edgeLines.forEach((l) => {
    l.visible = showEdges;
  });

  const visited = new Set<THREE.Material>();
  part.allMeshes.forEach((m) => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((raw) => {
      if (!raw || visited.has(raw)) return;
      visited.add(raw);
      const mat = raw as THREE.MeshStandardMaterial;
      if (mat.userData._origOpacity === undefined) {
        mat.userData._origOpacity = mat.opacity;
        mat.userData._origTransparent = mat.transparent;
      }
      let dirty = false;
      if ('wireframe' in mat && mat.wireframe !== isWire) {
        mat.wireframe = isWire;
        dirty = true;
      }
      const targetOpacity = isWire ? Math.max(0.85, Number(mat.userData._origOpacity)) : Number(mat.userData._origOpacity);
      const targetTransparent = isWire ? false : Boolean(mat.userData._origTransparent);
      if (mat.opacity !== targetOpacity) {
        mat.opacity = targetOpacity;
        dirty = true;
      }
      if (mat.transparent !== targetTransparent) {
        mat.transparent = targetTransparent;
        dirty = true;
      }
      if (dirty) mat.needsUpdate = true;
    });
  });
}

export const PartDetailViewer3D = forwardRef<
  PartDetailViewerHandle,
  PartDetailViewer3DProps
>(function PartDetailViewer3D({ partNo, lobeType, displayStyle, autoRotate }, ref) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    currentPart: BuiltPartDetail | null;
  } | null>(null);

  const stateRef = useRef({ autoRotate, displayStyle });
  stateRef.current = { autoRotate, displayStyle };

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return;
      ctx.camera.position.set(2.2, 1.45, 2.45);
      ctx.controls.target.set(0, 0, 0);
      ctx.controls.update();
    },
    capturePng: () => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return null;
      ctx.renderer.render(ctx.scene, ctx.camera);
      return ctx.renderer.domElement.toDataURL('image/png');
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(100, container.clientWidth);
    const height = Math.max(100, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EDF2F7');

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 50);
    camera.position.set(2.2, 1.45, 2.45);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    // Daylight studio 3-point lighting rig
    const hemi = new THREE.HemisphereLight('#ffffff', '#cbd5e1', 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff8eb', 2.0);
    key.position.set(3.5, 4.8, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 15;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#dbeafe', 0.95);
    rim.position.set(-3.2, 2.0, -3.0);
    scene.add(rim);

    // Subtle engineering reference grid underneath part
    const grid = new THREE.GridHelper(4.4, 16, '#94a3b8', '#cbd5e1');
    grid.position.y = -1.08;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.3;
    controls.maxDistance = 6.5;
    controls.target.set(0, 0, 0);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const initialPart = buildPartDetailMesh(partNo, lobeType);
    scene.add(initialPart.group);

    sceneCtxRef.current = {
      scene,
      camera,
      renderer,
      controls,
      currentPart: initialPart,
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(80, Math.floor(entry.contentRect.width));
        const h = Math.max(80, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let disposed = false;
    let last = performance.now();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const ctx = sceneCtxRef.current;
      if (ctx?.currentPart && stateRef.current.autoRotate) {
        ctx.currentPart.group.rotation.y += dt * 0.55;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      sceneCtxRef.current?.currentPart?.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneCtxRef.current = null;
    };
  }, []);

  // Swap procedural part geometry whenever partNo or lobeType changes
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    if (ctx.currentPart) {
      ctx.scene.remove(ctx.currentPart.group);
      ctx.currentPart.dispose();
    }
    const next = buildPartDetailMesh(partNo, lobeType);
    ctx.scene.add(next.group);
    ctx.currentPart = next;

    // Reset framing cleanly for the newly selected part
    ctx.camera.position.set(2.2, 1.45, 2.45);
    ctx.controls.target.set(0, 0, 0);
    ctx.controls.update();

    // Apply current display style immediately
    applyPartDisplayStyle(next, displayStyle);
  }, [partNo, lobeType]);

  // Apply displayStyle toggle without rebuilding geometry
  useEffect(() => {
    const part = sceneCtxRef.current?.currentPart;
    if (!part) return;
    applyPartDisplayStyle(part, displayStyle);
  }, [displayStyle]);

  return (
    <div className="relative w-full h-full min-h-[260px]">
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        aria-label={`Model 3D Detail Part ${partNo}`}
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EDF2F7] text-xs text-slate-600">
          Konteks WebGL terputus sementara...
        </div>
      )}
    </div>
  );
});
