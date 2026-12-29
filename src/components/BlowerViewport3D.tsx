import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applyEngineeringModeVisuals,
  buildRootsBlowerAssembly,
  type BlowerAssemblyRefs,
  type DisplayStyle,
} from '../three/rootsBlowerAssembly';
import { sampleJetColormap } from '../three/rootsProfiles';
import type {
  BlowerParams,
  EngineeringMode,
  LobeType,
} from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computeBorePoint,
  computePackageDimensions,
} from '../data/boreCatalog';

export type CameraPreset = 'iso' | 'front' | 'side' | 'top' | 'rotor';

export interface BlowerViewportHandle {
  setCameraPreset: (preset: CameraPreset) => void;
  capturePng: () => string | null;
}

interface BlowerViewport3DProps {
  params: BlowerParams;
  mode: EngineeringMode;
  compareMode: boolean;
  displayStyle: DisplayStyle;
  streamlinesVisible: boolean;
  cfdMeshVisible: boolean;
  hiddenParts: Record<string, boolean>;
  selectedPartId: string | null;
  selectedBoreMm?: number;
  onSelectPart: (partId: string | null) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { pos: [3.15, 2.25, 3.55], target: [0.15, 0.85, 0.05] },
  front: { pos: [0.15, 1.05, 4.45], target: [0.15, 0.92, 0] },
  side: { pos: [4.6, 1.12, 0.1], target: [0.4, 0.92, 0] },
  top: { pos: [0.15, 5.1, 0.15], target: [0.15, 0.6, 0] },
  rotor: { pos: [0.68, 0.72, 1.72], target: [0.68, 0.64, 0] },
};

const COMPARE_PRESET = {
  pos: [0.0, 2.65, 6.0] as [number, number, number],
  target: [0.0, 0.92, 0.0] as [number, number, number],
};

// Reusable math objects outside render loop (Zero GC)
const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function createStudioGradientTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#D4E1EE');
  grad.addColorStop(0.55, '#EEF3F8');
  grad.addColorStop(1.0, '#DCE5EF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const BlowerViewport3D = forwardRef<
  BlowerViewportHandle,
  BlowerViewport3DProps
>(function BlowerViewport3D(
  {
    params,
    mode,
    compareMode,
    displayStyle,
    streamlinesVisible,
    cfdMeshVisible,
    hiddenParts,
    selectedBoreMm = 125,
    onSelectPart,
  },
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    params,
    mode,
    compareMode,
    displayStyle,
    streamlinesVisible,
    cfdMeshVisible,
    hiddenParts,
    selectedBoreMm,
    onSelectPart,
  });
  stateRef.current = {
    params,
    mode,
    compareMode,
    displayStyle,
    streamlinesVisible,
    cfdMeshVisible,
    hiddenParts,
    selectedBoreMm,
    onSelectPart,
  };

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    primaryAssembly: BlowerAssemblyRefs | null;
    secondaryAssembly: BlowerAssemblyRefs | null;
    primaryLobe: LobeType;
    camTransition: {
      active: boolean;
      pos: THREE.Vector3;
      target: THREE.Vector3;
    };
  } | null>(null);

  useImperativeHandle(ref, () => ({
    setCameraPreset(preset: CameraPreset) {
      const ctx = sceneRefs.current;
      if (!ctx) return;
      const cfg =
        stateRef.current.compareMode && preset === 'iso'
          ? COMPARE_PRESET
          : CAMERA_PRESETS[preset];
      ctx.camTransition.pos.set(...cfg.pos);
      ctx.camTransition.target.set(...cfg.target);
      ctx.camTransition.active = true;
    },
    capturePng() {
      const ctx = sceneRefs.current;
      if (!ctx) return null;
      ctx.renderer.render(ctx.scene, ctx.camera);
      return ctx.renderer.domElement.toDataURL('image/png');
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    const scene = new THREE.Scene();
    const bgTex = createStudioGradientTexture();
    scene.background = bgTex;
    scene.fog = new THREE.FogExp2(0xe6eef6, 0.028);

    // Studio Environment Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.3;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.495;

    const camTransition = {
      active: false,
      pos: new THREE.Vector3(...CAMERA_PRESETS.iso.pos),
      target: new THREE.Vector3(...CAMERA_PRESETS.iso.target),
    };
    controls.addEventListener('start', () => {
      camTransition.active = false;
    });

    // Daylight Studio 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.95);
    keyLight.position.set(5.5, 7.5, 4.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.95);
    rimLight.position.set(-5.0, 4.0, -4.5);
    scene.add(rimLight);

    // Subtle Shadow Receiver Plane + Light CAD Grid
    const floorGeo = new THREE.PlaneGeometry(36, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(16, 32, 0xb8c5d6, 0xd8e1ec);
    gridHelper.position.y = 0.002;
    scene.add(gridHelper);

    // Soft radial contact shadow under skid frame
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(64, 64, 14, 64, 64, 60);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlaneGeo = new THREE.PlaneGeometry(4.6, 2.7);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.set(0.15, 0.004, 0);
    scene.add(shadowPlane);

    const primary = buildRootsBlowerAssembly(stateRef.current.params.lobeType);
    applyEngineeringModeVisuals(
      primary,
      stateRef.current.mode,
      stateRef.current.params.cutaway,
      stateRef.current.params.pressureKpa,
      stateRef.current.params.lobeType,
      stateRef.current.displayStyle,
      stateRef.current.streamlinesVisible,
      stateRef.current.cfdMeshVisible,
      stateRef.current.hiddenParts
    );
    scene.add(primary.root);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      primaryAssembly: primary,
      secondaryAssembly: null,
      primaryLobe: stateRef.current.params.lobeType,
      camTransition,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Click Raycasting for Sub-Assembly Inspection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const targets: THREE.Object3D[] = [];
      if (sceneRefs.current?.primaryAssembly) {
        targets.push(sceneRefs.current.primaryAssembly.root);
      }
      if (sceneRefs.current?.secondaryAssembly?.root.visible) {
        targets.push(sceneRefs.current.secondaryAssembly.root);
      }
      const hits = raycaster.intersectObjects(targets, true);
      const hitWithPart = hits.find((h) => h.object.userData?.partId);
      stateRef.current.onSelectPart(
        hitWithPart ? String(hitWithPart.object.userData.partId) : null
      );
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let rotorAngle = 0;
    let simTime = 0;
    let explodedCurrent = stateRef.current.params.exploded;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const animateAssembly = (
      asm: BlowerAssemblyRefs,
      lobe: LobeType,
      dt: number,
      currentMode: EngineeringMode,
      curParams: BlowerParams
    ) => {
      const phaseOffset = lobe === 'bilobes' ? Math.PI / 2 : 0;
      asm.rotorLeft.rotation.z = rotorAngle;
      asm.rotorRight.rotation.z = -rotorAngle + phaseOffset;
      asm.gearLeft.rotation.z = rotorAngle;
      asm.gearRight.rotation.z = -rotorAngle;

      asm.pulleyBlower.rotation.z = rotorAngle;
      asm.pulleyMotor.rotation.z = rotorAngle * (0.175 / 0.13);

      explodedCurrent = THREE.MathUtils.damp(
        explodedCurrent,
        curParams.exploded,
        6.5,
        dt
      );

      asm.basePositions.forEach((basePos, obj) => {
        const expVec = asm.explodedVectors.get(obj);
        if (expVec) {
          obj.position.copy(basePos).addScaledVector(expVec, explodedCurrent);
        }
      });

      if (currentMode === 'fea') {
        const defScale =
          (curParams.feaDeformScale / 40) *
          (curParams.pressureKpa / 80) *
          (lobe === 'bilobes' ? 1.0 : 0.72);
        asm.groups.rotors.position.y += 0.025 * defScale;
        asm.groups.intakeSilencer.position.x += 0.032 * defScale;
        asm.groups.dischargeSilencer.position.y -= 0.028 * defScale;
      }

      if (currentMode === 'vibration') {
        const vibFreq =
          curParams.vibrationMode === 1
            ? 8.5
            : curParams.vibrationMode === 2
            ? 14.5
            : 22.0;
        const amp = (lobe === 'bilobes' ? 0.036 : 0.017) * (curParams.pressureKpa / 60);
        const s1 = Math.sin(simTime * vibFreq);
        const s2 = Math.cos(simTime * vibFreq);

        if (curParams.vibrationMode === 1) {
          asm.groups.electricMotor.rotation.z = s1 * amp * 1.4;
          asm.groups.bareShaftBlower.position.y += s1 * amp * 0.7;
          asm.groups.intakeSilencer.rotation.z = s1 * amp * 1.6;
        } else if (curParams.vibrationMode === 2) {
          asm.groups.intakeSilencer.rotation.z = s1 * amp * 2.4;
          asm.groups.intakeSilencer.rotation.x = s2 * amp * 1.2;
          asm.groups.dischargeSilencer.position.y += s1 * amp * 0.8;
        } else {
          asm.groups.rotors.position.x += s1 * amp * 0.85;
          asm.groups.rotors.position.y += s2 * amp * 0.65;
          asm.groups.dischargeSilencer.rotation.y = s1 * amp * 1.8;
        }
      }

      if (currentMode === 'cfd' && asm.cfdGroup.visible) {
        const flowSpeed = (0.35 + (curParams.rpm / 2900) * 0.65) * (curParams.playing ? 1 : 0.15);
        const pulseCount = lobe === '3lobes' ? 6 : 4;
        const rippleAmp = lobe === '3lobes' ? 0.10 : 0.32;

        for (let i = 0; i < asm.cfdParticleSeeds.length; i++) {
          const seed = asm.cfdParticleSeeds[i];
          const curve = asm.cfdCurves[seed.curveIdx];
          const baseT = (seed.phase + simTime * flowSpeed * seed.speedScale) % 1;
          const pulseWave = Math.sin(rotorAngle * pulseCount + baseT * 6.0) * rippleAmp;
          const t = Math.max(0, Math.min(1, baseT + (baseT > 0.55 ? pulseWave * 0.025 : 0)));

          curve.getPointAt(t, _vec3);
          const pScale = t > 0.58 ? 0.95 + Math.max(0, pulseWave) * 0.45 : 0.85;
          _scale.setScalar(pScale);
          _quat.identity();
          _mat4.compose(_vec3, _quat, _scale);
          asm.cfdParticles.setMatrixAt(i, _mat4);

          const pVal = Math.min(
            1,
            t * (0.45 + 0.55 * (curParams.pressureKpa / 80)) +
              (t > 0.55 ? Math.max(0, pulseWave) * 0.35 : 0)
          );
          sampleJetColormap(pVal, _color);
          asm.cfdParticles.setColorAt(i, _color);
        }
        asm.cfdParticles.instanceMatrix.needsUpdate = true;
        if (asm.cfdParticles.instanceColor) {
          asm.cfdParticles.instanceColor.needsUpdate = true;
        }
      }
    };

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { params: curParams, mode: curMode, compareMode: curCompare } = stateRef.current;

      if (curParams.playing) {
        const visualOmega = (curParams.rpm / 1500) * 2.4;
        rotorAngle += visualOmega * dt;
        simTime += dt;
      }

      if (camTransition.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.pos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.pos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.pos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.target.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.target.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.target.z, 5.5, dt);
        if (
          camera.position.distanceTo(camTransition.pos) < 0.02 &&
          controls.target.distanceTo(camTransition.target) < 0.02
        ) {
          camTransition.active = false;
        }
      }

      controls.update();

      const ctx = sceneRefs.current;
      if (ctx?.primaryAssembly) {
        const primaryLobe = curCompare ? '3lobes' : curParams.lobeType;
        const boreSpec =
          BORE_CLASS_CATALOG.find((s) => s.boreMm === stateRef.current.selectedBoreMm) ??
          BORE_CLASS_CATALOG[5];
        const pt = computeBorePoint(
          boreSpec,
          primaryLobe,
          Math.min(boreSpec.rpmMax, Math.max(boreSpec.rpmMin, curParams.rpm)),
          Math.min(boreSpec.maxPressureKpa, curParams.pressureKpa)
        );
        const pkg = computePackageDimensions(boreSpec, pt.motorKw);
        const targetScale = curCompare
          ? 1.0
          : Math.min(1.36, Math.max(0.62, pkg.scaleBlower3D * 0.65 + pkg.scaleSkidX3D * 0.35));

        const nextScale = THREE.MathUtils.damp(
          ctx.primaryAssembly.root.scale.x,
          targetScale,
          6.0,
          dt
        );
        ctx.primaryAssembly.root.scale.setScalar(nextScale);
        animateAssembly(ctx.primaryAssembly, primaryLobe, dt, curMode, curParams);
        if (curCompare && ctx.secondaryAssembly) {
          ctx.secondaryAssembly.root.scale.setScalar(1.0);
          animateAssembly(ctx.secondaryAssembly, 'bilobes', dt, curMode, curParams);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      sceneRefs.current?.primaryAssembly?.dispose();
      sceneRefs.current?.secondaryAssembly?.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      shadowTex.dispose();
      bgTex.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;

    const targetPrimaryLobe: LobeType = compareMode ? '3lobes' : params.lobeType;

    if (ctx.primaryLobe !== targetPrimaryLobe) {
      if (ctx.primaryAssembly) {
        ctx.scene.remove(ctx.primaryAssembly.root);
        ctx.primaryAssembly.dispose();
      }
      const nextPrimary = buildRootsBlowerAssembly(targetPrimaryLobe);
      ctx.scene.add(nextPrimary.root);
      ctx.primaryAssembly = nextPrimary;
      ctx.primaryLobe = targetPrimaryLobe;
    }

    if (compareMode) {
      if (!ctx.secondaryAssembly) {
        const sec = buildRootsBlowerAssembly('bilobes');
        ctx.scene.add(sec.root);
        ctx.secondaryAssembly = sec;
      }
      ctx.primaryAssembly!.root.position.set(-2.05, 0, 0);
      ctx.secondaryAssembly.root.position.set(1.85, 0, 0);
      ctx.secondaryAssembly.root.visible = true;

      ctx.camTransition.pos.set(...COMPARE_PRESET.pos);
      ctx.camTransition.target.set(...COMPARE_PRESET.target);
      ctx.camTransition.active = true;
    } else {
      ctx.primaryAssembly!.root.position.set(0, 0, 0);
      if (ctx.secondaryAssembly) {
        ctx.secondaryAssembly.root.visible = false;
      }
    }

    if (ctx.primaryAssembly) {
      applyEngineeringModeVisuals(
        ctx.primaryAssembly,
        mode,
        params.cutaway,
        params.pressureKpa,
        targetPrimaryLobe,
        displayStyle,
        streamlinesVisible,
        cfdMeshVisible,
        hiddenParts
      );
    }
    if (ctx.secondaryAssembly && compareMode) {
      applyEngineeringModeVisuals(
        ctx.secondaryAssembly,
        mode,
        params.cutaway,
        params.pressureKpa,
        'bilobes',
        displayStyle,
        streamlinesVisible,
        cfdMeshVisible,
        hiddenParts
      );
    }
  }, [
    params.lobeType,
    params.cutaway,
    params.pressureKpa,
    mode,
    compareMode,
    displayStyle,
    streamlinesVisible,
    cfdMeshVisible,
    hiddenParts,
  ]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        aria-label="Viewport 3D CAD & CAE Roots Blower"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EBF1F7] text-slate-700 text-sm">
          Konteks WebGL terputus sementara — memulihkan tampilan 3D...
        </div>
      )}
    </div>
  );
});
