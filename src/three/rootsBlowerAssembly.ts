import * as THREE from 'three';
import {
  createFigure8BorePoints,
  createRootsLobeShape,
  sampleJetColormap,
} from './rootsProfiles';
import type { EngineeringMode, LobeType } from '../data/blowerPhysics';

export type DisplayStyle = 'shadedEdges' | 'shaded' | 'wireframe';

export interface BlowerAssemblyRefs {
  root: THREE.Group;
  groups: {
    baseFrame: THREE.Group;
    bareShaftBlower: THREE.Group;
    rotors: THREE.Group;
    electricMotor: THREE.Group;
    beltDrive: THREE.Group;
    intakeSilencer: THREE.Group;
    dischargeSilencer: THREE.Group;
  };
  rotorLeft: THREE.Group;
  rotorRight: THREE.Group;
  gearLeft: THREE.Mesh;
  gearRight: THREE.Mesh;
  pulleyMotor: THREE.Group;
  pulleyBlower: THREE.Group;
  casingShellMeshes: THREE.Mesh[];
  silencerShellMeshes: THREE.Mesh[];
  beltGuardMesh: THREE.Mesh;
  edgeLines: THREE.LineSegments[];
  edgeMat: THREE.LineBasicMaterial;
  cfdWireOverlays: THREE.Mesh[];
  allMeshes: THREE.Mesh[];
  cfdGroup: THREE.Group;
  cfdParticles: THREE.InstancedMesh;
  cfdCurves: THREE.CatmullRomCurve3[];
  cfdParticleSeeds: { curveIdx: number; phase: number; speedScale: number }[];
  basePositions: Map<THREE.Object3D, THREE.Vector3>;
  explodedVectors: Map<THREE.Object3D, THREE.Vector3>;
  feaColorMeshes: { mesh: THREE.Mesh; baseColor: THREE.Color; stressFactor: number }[];
  dispose: () => void;
}

function makePerforatedGuardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < 128; y += 16) {
    for (let x = 8; x < 128; x += 16) {
      ctx.beginPath();
      ctx.arc(x + ((y / 16) % 2) * 8, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

function makeNameplateTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(label, 16, 38);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('ROOTS BLOWER · DN125', 16, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tagPart(obj: THREE.Object3D, partId: string) {
  obj.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createFlange(
  outerR: number,
  innerR: number,
  thickness: number,
  boltCount: number,
  mat: THREE.Material,
  boltMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness / 2, 0);
  const flangeMesh = new THREE.Mesh(geo, mat);
  g.add(flangeMesh);

  const boltR = (outerR + innerR) * 0.52;
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, thickness + 0.025, 6);
  const bolts = new THREE.InstancedMesh(boltGeo, boltMat, boltCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * boltR, 0, Math.sin(a) * boltR);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  bolts.computeBoundingSphere();
  g.add(bolts);
  return g;
}

function createTimingGear(
  pitchR: number,
  teeth: number,
  thickness: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const outerR = pitchR + 0.016;
  const rootR = pitchR - 0.018;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.75;
    if (i === 0) shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    else shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, pitchR * 0.28, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -thickness / 2);
  return new THREE.Mesh(geo, mat);
}

export function buildRootsBlowerAssembly(lobeType: LobeType): BlowerAssemblyRefs {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // --- Materials Palette (Industrial CAD PBR) ---
  const matFrameSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x293548,
      metalness: 0.72,
      roughness: 0.42,
    })
  );
  const matRubberPad = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161920,
      metalness: 0.08,
      roughness: 0.88,
    })
  );
  const matBlowerCastIron = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e5c8a,
      metalness: 0.55,
      roughness: 0.36,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    })
  );
  const matMotorBody = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2d4a6e,
      metalness: 0.58,
      roughness: 0.38,
      clearcoat: 0.2,
    })
  );
  const matMachinedSteel = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.18,
      anisotropy: 0.75,
    })
  );
  const matRotorSteel = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8c4d4,
      metalness: 0.88,
      roughness: 0.22,
      anisotropy: 0.65,
    })
  );
  const matBronzeGear = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc79246,
      metalness: 0.86,
      roughness: 0.26,
    })
  );
  const matIntakeSilencer = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e9c,
      metalness: 0.52,
      roughness: 0.38,
    })
  );
  const matDischargeSilencer = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.68,
      roughness: 0.35,
    })
  );
  const matSafetyYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.35,
      roughness: 0.45,
    })
  );
  const matBeltRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.1,
      roughness: 0.8,
    })
  );
  const matHardwareBolt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.25,
    })
  );
  const matBrassValve = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      metalness: 0.85,
      roughness: 0.24,
    })
  );

  const guardTex = trackTex(makePerforatedGuardTexture());
  const matGuard = trackMat(
    new THREE.MeshStandardMaterial({
      map: guardTex,
      metalness: 0.45,
      roughness: 0.45,
      transparent: true,
      opacity: 0.88,
    })
  );

  const nameplateTex = trackTex(
    makeNameplateTexture(lobeType === '3lobes' ? '3-LOBE TRI-ROTOR' : '2-LOBE BI-ROTOR')
  );
  const matNameplate = trackMat(
    new THREE.MeshStandardMaterial({
      map: nameplateTex,
      metalness: 0.4,
      roughness: 0.4,
    })
  );

  const feaColorMeshes: BlowerAssemblyRefs['feaColorMeshes'] = [];
  const registerFea = (mesh: THREE.Mesh, stressFactor: number) => {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat && mat.color) {
      feaColorMeshes.push({
        mesh,
        baseColor: mat.color.clone(),
        stressFactor,
      });
    }
  };

  const isBiVertical = lobeType === 'bilobes';

  // =========================================================================
  // 1. BASE SKID FRAME (Dudukan Bareshaft Roots Blower + Electromotor + Silencer)
  // =========================================================================
  const baseFrame = new THREE.Group();

  // 4 Vibration Isolator Rubber Mounts (y = 0 to 0.08)
  const isoPositions: [number, number][] = [
    [-1.48, -0.78],
    [1.58, -0.78],
    [-1.48, 0.78],
    [1.58, 0.78],
  ];
  const isoGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 20));
  const isoPlateGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.02, 0.22));
  isoPositions.forEach(([ix, iz]) => {
    const pad = new THREE.Mesh(isoGeo, matRubberPad.clone());
    pad.position.set(ix, 0.03, iz);
    baseFrame.add(pad);

    const topPlate = new THREE.Mesh(isoPlateGeo, matFrameSteel.clone());
    topPlate.position.set(ix, 0.07, iz);
    baseFrame.add(topPlate);
  });

  // Longitudinal C-Channel Rails (y = 0.08 to 0.26, X = -1.65 to +1.80)
  const longRailGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.18, 0.09));
  [-0.78, 0.78].forEach((zPos) => {
    const rail = new THREE.Mesh(longRailGeo, matFrameSteel.clone());
    rail.position.set(0.075, 0.17, zPos);
    registerFea(rail, 0.42);
    baseFrame.add(rail);

    // Upper & lower C-channel flange lips for authentic UNP 120 look
    const lipGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.024, 0.13));
    const topLip = new THREE.Mesh(lipGeo, matFrameSteel.clone());
    topLip.position.set(0.075, 0.248, zPos + (zPos < 0 ? 0.02 : -0.02));
    registerFea(topLip, 0.45);
    baseFrame.add(topLip);

    const botLip = new THREE.Mesh(lipGeo, matFrameSteel.clone());
    botLip.position.set(0.075, 0.092, zPos + (zPos < 0 ? 0.02 : -0.02));
    baseFrame.add(botLip);
  });

  // Transverse Cross-Beams
  const crossX = [-1.58, -1.10, -0.48, 0.22, 0.98, 1.72];
  const crossGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.16, 1.48));
  crossX.forEach((cx) => {
    const beam = new THREE.Mesh(crossGeo, matFrameSteel.clone());
    beam.position.set(cx, 0.17, 0);
    registerFea(beam, cx > 0.1 && cx < 1.1 ? 0.58 : 0.32);
    baseFrame.add(beam);
  });

  // Motor Slide Rails (Left side: X = -1.28 to -0.38)
  const slideRailGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.06, 0.10));
  [-0.36, 0.36].forEach((mz) => {
    const sr = new THREE.Mesh(slideRailGeo, matFrameSteel.clone());
    sr.position.set(-0.82, 0.28, mz);
    registerFea(sr, 0.52);
    baseFrame.add(sr);

    // Belt tension jack screw
    const jackGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12));
    jackGeo.rotateZ(Math.PI / 2);
    const jack = new THREE.Mesh(jackGeo, matMachinedSteel);
    jack.position.set(-1.31, 0.28, mz);
    baseFrame.add(jack);
  });

  // Low-profile skid mounting rails & center cross-beam flush at Y = 0.25 so blower feet bolt directly onto skid
  const centerBeam = new THREE.Mesh(crossGeo, matFrameSteel.clone());
  centerBeam.position.set(0.68, 0.17, 0);
  registerFea(centerBeam, 0.68);
  baseFrame.add(centerBeam);

  const mountPadGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.08, 0.14));
  [-0.27, 0.27].forEach((pz) => {
    const pad = new THREE.Mesh(mountPadGeo, matFrameSteel.clone());
    pad.position.set(0.68, 0.21, pz);
    registerFea(pad, 0.72);
    baseFrame.add(pad);
  });

  // Discharge Silencer Support Cradle (mounted over X = 1.72 cross-beam)
  const cradleX = 1.72;
  const cradleHeight = isBiVertical ? 0.37 : 0.16;
  const cradleCenterY = isBiVertical ? 0.435 : 0.33;
  const cradleSaddleY = isBiVertical ? 0.795 : 0.585;

  const cradleLegGeo = trackGeo(new THREE.BoxGeometry(0.14, cradleHeight, 0.44));
  const cradleLeg = new THREE.Mesh(cradleLegGeo, matFrameSteel.clone());
  cradleLeg.position.set(cradleX, cradleCenterY, 0);
  registerFea(cradleLeg, 0.48);
  baseFrame.add(cradleLeg);

  const saddleCurveGeo = trackGeo(
    new THREE.CylinderGeometry(0.19, 0.19, 0.16, 20, 1, false, Math.PI * 0.65, Math.PI * 0.7)
  );
  saddleCurveGeo.rotateZ(Math.PI / 2);
  const saddle = new THREE.Mesh(saddleCurveGeo, matFrameSteel.clone());
  saddle.position.set(cradleX, cradleSaddleY, 0);
  baseFrame.add(saddle);

  // Anchor Bolts (InstancedMesh)
  const anchorBoltGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6));
  const anchorBolts = new THREE.InstancedMesh(anchorBoltGeo, matHardwareBolt, 16);
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  isoPositions.forEach(([ix, iz]) => {
    [
      [-0.07, -0.07],
      [0.07, -0.07],
      [-0.07, 0.07],
      [0.07, 0.07],
    ].forEach(([dx, dz]) => {
      dummy.position.set(ix + dx, 0.095, iz + dz);
      dummy.updateMatrix();
      anchorBolts.setMatrixAt(bIdx++, dummy.matrix);
    });
  });
  anchorBolts.instanceMatrix.needsUpdate = true;
  anchorBolts.computeBoundingSphere();
  baseFrame.add(anchorBolts);

  tagPart(baseFrame, 'baseFrame');
  root.add(baseFrame);

  // =========================================================================
  // 2. BARE-SHAFT ROOTS BLOWER & INTERMESHING ROTORS
  // =========================================================================
  const bareShaftBlower = new THREE.Group();
  const rotors = new THREE.Group();
  const casingShellMeshes: THREE.Mesh[] = [];

  const blowerCenterX = 0.68;
  const blowerCenterY = isBiVertical ? 0.80 : 0.59;
  const pitchR = 0.17; // Center distance between rotors = 2 * 0.17 = 0.34
  const rotorLength = 0.56;

  // --- Figure-8 Casing Shell (Horizontal for 3-Lobe, Vertical Stacked for Bi-Lobe) ---
  const rawBorePts = createFigure8BorePoints(lobeType, pitchR, 40);
  const borePts = isBiVertical
    ? rawBorePts.map((p) => ({ x: -p.y, y: p.x }))
    : rawBorePts;
  const casingShape = new THREE.Shape();
  // Outer elliptical profile with 0.065 wall thickness
  const outerW = isBiVertical
    ? pitchR * 1.54 + 0.065
    : pitchR + pitchR * 1.38 + 0.065;
  const outerH = isBiVertical
    ? pitchR + pitchR * 1.54 + 0.065
    : pitchR * 1.38 + 0.065;
  casingShape.absellipse(0, 0, outerW, outerH, 0, Math.PI * 2, false, 0);

  const boreHole = new THREE.Path();
  if (borePts.length > 0) {
    boreHole.moveTo(borePts[0].x, borePts[0].y);
    for (let i = 1; i < borePts.length; i++) {
      boreHole.lineTo(borePts[i].x, borePts[i].y);
    }
    boreHole.closePath();
    casingShape.holes.push(boreHole);
  }

  const casingGeo = trackGeo(
    new THREE.ExtrudeGeometry(casingShape, {
      depth: rotorLength + 0.04,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  casingGeo.translate(0, 0, -(rotorLength + 0.04) / 2);
  const casingMat = trackMat(matBlowerCastIron.clone());
  const casingMesh = new THREE.Mesh(casingGeo, casingMat);
  casingMesh.position.set(blowerCenterX, blowerCenterY, 0);
  registerFea(casingMesh, 0.78);
  casingShellMeshes.push(casingMesh);
  bareShaftBlower.add(casingMesh);

  // Cooling Ribs on Casing Exterior
  const ribGeo = trackGeo(
    new THREE.BoxGeometry(isBiVertical ? outerW * 1.65 : outerW * 2.04, 0.025, 0.025)
  );
  for (let rz = -0.24; rz <= 0.24; rz += 0.08) {
    const ribTop = new THREE.Mesh(ribGeo, matBlowerCastIron.clone());
    ribTop.position.set(blowerCenterX, blowerCenterY + outerH + 0.01, rz);
    casingShellMeshes.push(ribTop);
    bareShaftBlower.add(ribTop);
  }

  // Nameplate (Front upper end-plate for vertical Bi-Lobe so -X inlet and +X outlet stay unobstructed; -X side for 3-Lobe)
  const plateGeo = trackGeo(
    isBiVertical
      ? new THREE.BoxGeometry(0.24, 0.09, 0.015)
      : new THREE.BoxGeometry(0.015, 0.12, 0.28)
  );
  const plateMesh = new THREE.Mesh(plateGeo, matNameplate);
  if (isBiVertical) {
    plateMesh.position.set(blowerCenterX, blowerCenterY + 0.37, rotorLength / 2 + 0.068);
  } else {
    plateMesh.position.set(blowerCenterX - outerW - 0.008, blowerCenterY, 0);
  }
  bareShaftBlower.add(plateMesh);

  // Inlet Flange Neck: Left Side (-X) for Vertical Bi-Lobe, Top (+Y) for 3-Lobe
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.14, 24));
  if (isBiVertical) {
    const leftNeck = new THREE.Mesh(neckGeo, matBlowerCastIron.clone());
    leftNeck.rotation.z = Math.PI / 2;
    leftNeck.position.set(blowerCenterX - outerW - 0.04, blowerCenterY, 0);
    bareShaftBlower.add(leftNeck);

    const leftFlange = createFlange(0.18, 0.11, 0.032, 8, matBlowerCastIron.clone(), matHardwareBolt);
    leftFlange.rotation.z = Math.PI / 2;
    leftFlange.position.set(blowerCenterX - outerW - 0.11, blowerCenterY, 0);
    bareShaftBlower.add(leftFlange);
  } else {
    const topNeck = new THREE.Mesh(neckGeo, matBlowerCastIron.clone());
    topNeck.position.set(blowerCenterX, blowerCenterY + outerH + 0.05, 0);
    bareShaftBlower.add(topNeck);

    const topFlange = createFlange(0.18, 0.11, 0.032, 8, matBlowerCastIron.clone(), matHardwareBolt);
    topFlange.position.set(blowerCenterX, blowerCenterY + outerH + 0.12, 0);
    bareShaftBlower.add(topFlange);
  }

  // Discharge Flange Neck: Side Outlet (+X) for both 3-Lobe and Vertical Bi-Lobe
  const sideNeck = new THREE.Mesh(neckGeo, matBlowerCastIron.clone());
  sideNeck.rotation.z = -Math.PI / 2;
  sideNeck.position.set(blowerCenterX + outerW + 0.04, blowerCenterY, 0);
  bareShaftBlower.add(sideNeck);

  const sideFlange = createFlange(0.18, 0.11, 0.032, 8, matBlowerCastIron.clone(), matHardwareBolt);
  sideFlange.rotation.z = -Math.PI / 2;
  sideFlange.position.set(blowerCenterX + outerW + 0.11, blowerCenterY, 0);
  bareShaftBlower.add(sideFlange);

  // Front & Rear End-Plates + Bearing Housings + Timing Gear Cover
  const endPlateShape = new THREE.Shape();
  endPlateShape.absellipse(0, 0, outerW + 0.025, outerH + 0.025, 0, Math.PI * 2, false, 0);
  const endPlateGeo = trackGeo(
    new THREE.ExtrudeGeometry(endPlateShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    })
  );
  endPlateGeo.translate(0, 0, -0.0225);

  const frontEndPlate = new THREE.Mesh(endPlateGeo, matBlowerCastIron.clone());
  frontEndPlate.position.set(blowerCenterX, blowerCenterY, rotorLength / 2 + 0.04);
  casingShellMeshes.push(frontEndPlate);
  bareShaftBlower.add(frontEndPlate);

  const rearEndPlate = new THREE.Mesh(endPlateGeo, matBlowerCastIron.clone());
  rearEndPlate.position.set(blowerCenterX, blowerCenterY, -rotorLength / 2 - 0.04);
  casingShellMeshes.push(rearEndPlate);
  bareShaftBlower.add(rearEndPlate);

  // Blower Mounting Feet sitting directly flush on the skid frame (Y = 0.25)
  const blowerFootGeo = trackGeo(
    new THREE.BoxGeometry(isBiVertical ? 0.56 : 0.62, 0.09, 0.12)
  );
  const footBracketGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.11));
  const footBoltGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.025, 6));
  const boltOffsetX = isBiVertical ? 0.22 : 0.24;
  [-0.27, 0.27].forEach((fz) => {
    const footY = 0.295;
    const foot = new THREE.Mesh(blowerFootGeo, matBlowerCastIron.clone());
    foot.position.set(blowerCenterX, footY, fz);
    registerFea(foot, 0.66);
    bareShaftBlower.add(foot);

    if (isBiVertical) {
      // Cast-iron saddle gusset tying the vertical casing bottom solidly to the skid foot
      const bracket = new THREE.Mesh(footBracketGeo, matBlowerCastIron.clone());
      bracket.position.set(blowerCenterX, 0.36, fz);
      registerFea(bracket, 0.68);
      bareShaftBlower.add(bracket);
    }

    [-boltOffsetX, boltOffsetX].forEach((bx) => {
      const bolt = new THREE.Mesh(footBoltGeo, matHardwareBolt);
      bolt.position.set(blowerCenterX + bx, footY + 0.055, fz);
      bareShaftBlower.add(bolt);
    });
  });

  // Drive-End Bearing Housing (Front +Z)
  const deBearingHousings: THREE.Mesh[] = [];
  const bearingGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.13, 24));
  bearingGeo.rotateX(Math.PI / 2);
  [-pitchR, pitchR].forEach((offset) => {
    const bh = new THREE.Mesh(bearingGeo, matBlowerCastIron.clone());
    bh.position.set(
      isBiVertical ? blowerCenterX : blowerCenterX + offset,
      isBiVertical ? blowerCenterY + offset : blowerCenterY,
      rotorLength / 2 + 0.12
    );
    bareShaftBlower.add(bh);
    deBearingHousings.push(bh);
  });

  // Rear Timing Gear Cover (-Z)
  const gearCoverShape = new THREE.Shape();
  gearCoverShape.absellipse(0, 0, outerW * 0.92, outerH * 0.88, 0, Math.PI * 2, false, 0);
  const gearCoverGeo = trackGeo(
    new THREE.ExtrudeGeometry(gearCoverShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  gearCoverGeo.translate(0, 0, -0.15);
  const gearCover = new THREE.Mesh(gearCoverGeo, matBlowerCastIron.clone());
  gearCover.position.set(blowerCenterX, blowerCenterY, -rotorLength / 2 - 0.06);
  casingShellMeshes.push(gearCover);
  bareShaftBlower.add(gearCover);

  // Oil Sight Glass on Timing Gear Cover
  const sightGlassGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 18));
  sightGlassGeo.rotateX(Math.PI / 2);
  const sightGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.2, roughness: 0.15 })
  );
  const sightGlass = new THREE.Mesh(sightGlassGeo, sightGlassMat);
  sightGlass.position.set(
    isBiVertical ? blowerCenterX + 0.12 : blowerCenterX,
    isBiVertical ? blowerCenterY - 0.22 : blowerCenterY - 0.12,
    -rotorLength / 2 - 0.22
  );
  bareShaftBlower.add(sightGlass);

  // Bare Input Drive Shaft (bottom rotor for Vertical Bi-Lobe, left rotor for 3-Lobe)
  const driveShaftX = isBiVertical ? blowerCenterX : blowerCenterX - pitchR;
  const driveShaftY = isBiVertical ? blowerCenterY - pitchR : blowerCenterY;
  const drivenShaftX = isBiVertical ? blowerCenterX : blowerCenterX + pitchR;
  const drivenShaftY = isBiVertical ? blowerCenterY + pitchR : blowerCenterY;

  const inputShaftGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.26, 24));
  inputShaftGeo.rotateX(Math.PI / 2);
  const inputShaft = new THREE.Mesh(inputShaftGeo, matMachinedSteel.clone());
  inputShaft.position.set(driveShaftX, driveShaftY, rotorLength / 2 + 0.26);
  registerFea(inputShaft, 0.96); // Peak torsion+bending stress at drive shaft overhang!
  bareShaftBlower.add(inputShaft);

  // --- Intermeshing Rotors + Timing Gears ---
  const lobeShape = createRootsLobeShape(lobeType, pitchR, 24);
  const lobeGeo = trackGeo(
    new THREE.ExtrudeGeometry(lobeShape, {
      depth: rotorLength,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
      steps: 1,
    })
  );
  lobeGeo.translate(0, 0, -rotorLength / 2);

  const rotorShaftGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, rotorLength + 0.34, 24));
  rotorShaftGeo.rotateX(Math.PI / 2);

  const rotorLeft = new THREE.Group();
  rotorLeft.position.set(driveShaftX, driveShaftY, 0);
  const lobeLeftMesh = new THREE.Mesh(lobeGeo, matRotorSteel.clone());
  registerFea(lobeLeftMesh, 0.92);
  const shaftLeftMesh = new THREE.Mesh(rotorShaftGeo, matMachinedSteel.clone());
  registerFea(shaftLeftMesh, 0.95);
  rotorLeft.add(lobeLeftMesh, shaftLeftMesh);

  const rotorRight = new THREE.Group();
  rotorRight.position.set(drivenShaftX, drivenShaftY, 0);
  const lobeRightMesh = new THREE.Mesh(lobeGeo, matRotorSteel.clone());
  registerFea(lobeRightMesh, 0.88);
  const shaftRightMesh = new THREE.Mesh(rotorShaftGeo, matMachinedSteel.clone());
  registerFea(shaftRightMesh, 0.85);
  rotorRight.add(lobeRightMesh, shaftRightMesh);

  // Timing Gears inside rear cover
  const gearLeft = createTimingGear(pitchR, 24, 0.055, matBronzeGear.clone());
  gearLeft.geometry = trackGeo(gearLeft.geometry);
  gearLeft.position.set(driveShaftX, driveShaftY, -rotorLength / 2 - 0.12);
  const gearRight = createTimingGear(pitchR, 24, 0.055, matBronzeGear.clone());
  gearRight.geometry = trackGeo(gearRight.geometry);
  gearRight.position.set(drivenShaftX, drivenShaftY, -rotorLength / 2 - 0.12);

  rotors.add(rotorLeft, rotorRight, gearLeft, gearRight);

  tagPart(bareShaftBlower, 'bareShaftBlower');
  tagPart(rotors, 'rotors');
  root.add(bareShaftBlower);
  root.add(rotors);

  // =========================================================================
  // 3. ELECTRIC MOTOR (Electromotor TEFC 3-Phase Induction)
  // =========================================================================
  const electricMotor = new THREE.Group();
  const motorX = -0.82;
  const motorY = 0.64;

  // Stator Cylindrical Body
  const statorGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.68, 32));
  statorGeo.rotateX(Math.PI / 2);
  const statorMesh = new THREE.Mesh(statorGeo, matMotorBody.clone());
  statorMesh.position.set(motorX, motorY, 0.02);
  registerFea(statorMesh, 0.35);
  electricMotor.add(statorMesh);

  // Radial Cooling Fins (InstancedMesh)
  const finCount = 24;
  const finGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.045, 0.56));
  const fins = new THREE.InstancedMesh(finGeo, matMotorBody.clone(), finCount);
  for (let i = 0; i < finCount; i++) {
    const a = (i / finCount) * Math.PI * 2;
    // Skip bottom where mounting feet sit
    const rFin = a > Math.PI * 1.28 && a < Math.PI * 1.72 ? 0.265 : 0.285;
    dummy.position.set(motorX + Math.cos(a) * rFin, motorY + Math.sin(a) * rFin, 0.02);
    dummy.rotation.set(0, 0, a - Math.PI / 2);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  fins.computeBoundingSphere();
  electricMotor.add(fins);

  // Rear Fan Cowl (-Z)
  const cowlGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.28, 0.22, 28));
  cowlGeo.rotateX(Math.PI / 2);
  const cowl = new THREE.Mesh(cowlGeo, matMotorBody.clone());
  cowl.position.set(motorX, motorY, -0.42);
  electricMotor.add(cowl);

  // Front End-Shield & Motor Shaft (+Z)
  const shieldGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.27, 0.12, 28));
  shieldGeo.rotateX(Math.PI / 2);
  const shield = new THREE.Mesh(shieldGeo, matMotorBody.clone());
  shield.position.set(motorX, motorY, 0.42);
  electricMotor.add(shield);

  const motorShaftGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.28, 20));
  motorShaftGeo.rotateX(Math.PI / 2);
  const motorShaft = new THREE.Mesh(motorShaftGeo, matMachinedSteel.clone());
  motorShaft.position.set(motorX, motorY, 0.58);
  registerFea(motorShaft, 0.72);
  electricMotor.add(motorShaft);

  // Motor Mounting Feet
  const mFootGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.09, 0.54));
  [-0.36, 0.36].forEach((fx) => {
    const mf = new THREE.Mesh(mFootGeo, matMotorBody.clone());
    mf.position.set(motorX + fx * 0.56, 0.36, 0.02);
    registerFea(mf, 0.52);
    electricMotor.add(mf);
  });
  const mFootBaseGeo = trackGeo(new THREE.BoxGeometry(0.64, 0.05, 0.56));
  const mFootBase = new THREE.Mesh(mFootBaseGeo, matMotorBody.clone());
  mFootBase.position.set(motorX, 0.335, 0.02);
  registerFea(mFootBase, 0.54);
  electricMotor.add(mFootBase);

  // Terminal Junction Box (Top-left) + Eyebolt
  const tBoxGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.18));
  const tBox = new THREE.Mesh(tBoxGeo, matMotorBody.clone());
  tBox.position.set(motorX - 0.22, motorY + 0.25, 0.06);
  electricMotor.add(tBox);

  const eyeGeo = trackGeo(new THREE.TorusGeometry(0.045, 0.012, 10, 20));
  const eyebolt = new THREE.Mesh(eyeGeo, matMachinedSteel);
  eyebolt.position.set(motorX, motorY + 0.33, 0.02);
  electricMotor.add(eyebolt);

  tagPart(electricMotor, 'electricMotor');
  root.add(electricMotor);

  // =========================================================================
  // 4. V-BELT PULLEYS & SAFETY GUARD
  // =========================================================================
  const beltDrive = new THREE.Group();
  const pulleyZ = 0.66;
  const rMotorPulley = 0.13;
  const rBlowerPulley = 0.175;
  const blowerPulleyX = driveShaftX;
  const blowerPulleyY = driveShaftY;

  const buildPulley = (radius: number) => {
    const pg = new THREE.Group();
    const rimGeo = trackGeo(new THREE.CylinderGeometry(radius, radius, 0.085, 32));
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, matFrameSteel.clone());
    pg.add(rim);

    // Taper-lock hub & spoke visual markings so rotation is clearly visible
    const hubGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 0.095, 20));
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, matMachinedSteel.clone());
    pg.add(hub);

    const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.75, 0.024, 0.092));
    const spoke1 = new THREE.Mesh(spokeGeo, matMachinedSteel);
    const spoke2 = new THREE.Mesh(spokeGeo, matMachinedSteel);
    spoke2.rotation.z = Math.PI / 2;
    pg.add(spoke1, spoke2);
    return pg;
  };

  const pulleyMotor = buildPulley(rMotorPulley);
  pulleyMotor.position.set(motorX, motorY, pulleyZ);
  beltDrive.add(pulleyMotor);

  const pulleyBlower = buildPulley(rBlowerPulley);
  pulleyBlower.position.set(blowerPulleyX, blowerPulleyY, pulleyZ);
  beltDrive.add(pulleyBlower);

  // 3x Closed-Loop V-Belts connecting Motor Pulley to Blower Pulley
  const p1 = new THREE.Vector2(motorX, motorY);
  const p2 = new THREE.Vector2(blowerPulleyX, blowerPulleyY);
  const dir = p2.clone().sub(p1);
  const dist = dir.length();
  const baseAngle = Math.atan2(dir.y, dir.x);
  const tangentSin = (rBlowerPulley - rMotorPulley) / dist;
  const beta = Math.asin(Math.max(-0.99, Math.min(0.99, tangentSin)));

  const beltPath = new THREE.Shape();
  // Outer loop around both pulleys
  const startA = baseAngle + Math.PI / 2 + beta;
  const endA = baseAngle - Math.PI / 2 - beta;
  beltPath.absarc(p1.x, p1.y, rMotorPulley + 0.014, startA, endA + Math.PI * 2, false);
  beltPath.absarc(p2.x, p2.y, rBlowerPulley + 0.014, endA, startA, false);
  beltPath.closePath();

  const innerBeltHole = new THREE.Path();
  innerBeltHole.absarc(p1.x, p1.y, rMotorPulley - 0.004, startA, endA + Math.PI * 2, false);
  innerBeltHole.absarc(p2.x, p2.y, rBlowerPulley - 0.004, endA, startA, false);
  innerBeltHole.closePath();
  beltPath.holes.push(innerBeltHole);

  const beltGeo = trackGeo(
    new THREE.ExtrudeGeometry(beltPath, {
      depth: 0.016,
      bevelEnabled: false,
      curveSegments: 24,
    })
  );
  [-0.024, 0, 0.024].forEach((bz) => {
    const beltMesh = new THREE.Mesh(beltGeo, matBeltRubber.clone());
    beltMesh.position.set(0, 0, pulleyZ + bz - 0.008);
    registerFea(beltMesh, 0.62);
    beltDrive.add(beltMesh);
  });

  // Safety Belt Guard (Semi-transparent perforated cover)
  const guardShape = new THREE.Shape();
  guardShape.absarc(p1.x, p1.y, rMotorPulley + 0.06, startA, endA + Math.PI * 2, false);
  guardShape.absarc(p2.x, p2.y, rBlowerPulley + 0.06, endA, startA, false);
  guardShape.closePath();

  const guardGeo = trackGeo(
    new THREE.ExtrudeGeometry(guardShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 24,
    })
  );
  const beltGuardMesh = new THREE.Mesh(guardGeo, matGuard);
  beltGuardMesh.position.set(0, 0, pulleyZ - 0.07);
  beltDrive.add(beltGuardMesh);

  // Guard Mounting Bracket
  const bracketGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.18));
  const bracket = new THREE.Mesh(bracketGeo, matSafetyYellow);
  bracket.position.set(motorX + 0.4, motorY - 0.1, pulleyZ - 0.12);
  beltDrive.add(bracket);

  tagPart(beltDrive, 'beltDrive');
  root.add(beltDrive);

  // =========================================================================
  // 5. INTAKE SILENCER (Left Side Elbow + Vertical Filter for Bi-Lobe; Top Vertical for 3-Lobe)
  // =========================================================================
  const intakeSilencer = new THREE.Group();
  const silencerShellMeshes: THREE.Mesh[] = [];
  const inPortX = blowerCenterX - outerW - 0.142;
  const filterX = isBiVertical ? -0.14 : blowerCenterX;
  const intakeY0 = isBiVertical ? 1.12 : blowerCenterY + outerH + 0.15;

  if (isBiVertical) {
    // Left-side (-X) Mating Flange + 90-degree Elbow curving upward to Vertical Intake Filter
    const intakeSideFlange = createFlange(0.18, 0.11, 0.032, 8, matIntakeSilencer.clone(), matHardwareBolt);
    intakeSideFlange.rotation.z = Math.PI / 2;
    intakeSideFlange.position.set(inPortX, blowerCenterY, 0);
    intakeSilencer.add(intakeSideFlange);

    const elbowInCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(inPortX, blowerCenterY, 0),
      new THREE.Vector3(inPortX - 0.17, blowerCenterY, 0),
      new THREE.Vector3(filterX + 0.03, blowerCenterY + 0.11, 0),
      new THREE.Vector3(filterX, intakeY0 + 0.02, 0),
    ]);
    const elbowInGeo = trackGeo(new THREE.TubeGeometry(elbowInCurve, 24, 0.108, 22, false));
    const elbowInMesh = new THREE.Mesh(elbowInGeo, matIntakeSilencer.clone());
    registerFea(elbowInMesh, 0.56);
    intakeSilencer.add(elbowInMesh);
  } else {
    // Top-mounted Mating Flange for 3-Lobe
    const intakeFlange = createFlange(0.18, 0.11, 0.032, 8, matIntakeSilencer.clone(), matHardwareBolt);
    intakeFlange.position.set(filterX, intakeY0, 0);
    intakeSilencer.add(intakeFlange);
  }

  const intakeSpoolGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 24));
  const intakeSpool = new THREE.Mesh(intakeSpoolGeo, matIntakeSilencer.clone());
  intakeSpool.position.set(filterX, intakeY0 + 0.07, 0);
  intakeSilencer.add(intakeSpool);

  // Main Cylindrical Filter-Silencer Drum (with Cutaway toggleable outer shell)
  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 32, 1, true));
  const drumMat = trackMat(matIntakeSilencer.clone());
  drumMat.side = THREE.DoubleSide;
  const drumMesh = new THREE.Mesh(drumGeo, drumMat);
  drumMesh.position.set(filterX, intakeY0 + 0.41, 0);
  registerFea(drumMesh, 0.44);
  silencerShellMeshes.push(drumMesh);
  intakeSilencer.add(drumMesh);

  // Bottom Drum Cap
  const drumCapGeo = trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.025, 32));
  const botDrumCap = new THREE.Mesh(drumCapGeo, matIntakeSilencer.clone());
  botDrumCap.position.set(filterX, intakeY0 + 0.135, 0);
  intakeSilencer.add(botDrumCap);

  // Internal Perforated Acoustic Core + Baffle Tube (Visible in Cutaway!)
  const coreGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.46, 24));
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.78,
      roughness: 0.35,
      wireframe: false,
    })
  );
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(filterX, intakeY0 + 0.38, 0);
  intakeSilencer.add(coreMesh);

  // Acoustic Filter Pleats Ring
  const filterGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 24));
  const filterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.08,
      roughness: 0.85,
    })
  );
  const filterMesh = new THREE.Mesh(filterGeo, filterMat);
  filterMesh.position.set(filterX, intakeY0 + 0.40, 0);
  intakeSilencer.add(filterMesh);

  // Conical Rain / Weather Hood
  const hoodGeo = trackGeo(new THREE.ConeGeometry(0.285, 0.13, 32));
  const hoodMesh = new THREE.Mesh(hoodGeo, matIntakeSilencer.clone());
  hoodMesh.position.set(filterX, intakeY0 + 0.78, 0);
  intakeSilencer.add(hoodMesh);

  // Hood support struts
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strutGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8));
    const strut = new THREE.Mesh(strutGeo, matHardwareBolt);
    strut.position.set(
      filterX + Math.cos(a) * 0.21,
      intakeY0 + 0.71,
      Math.sin(a) * 0.21
    );
    intakeSilencer.add(strut);
  }

  tagPart(intakeSilencer, 'intakeSilencer');
  root.add(intakeSilencer);

  // =========================================================================
  // 6. DISCHARGE SILENCER & RELIEF MANIFOLD (Right-Side +X Inline Outlet)
  // =========================================================================
  const dischargeSilencer = new THREE.Group();
  const disY = blowerCenterY;
  const disChamberCenterX = 1.72;
  const disChamberLen = 0.56;
  const disCapLeftX = disChamberCenterX - disChamberLen / 2 + 0.01;
  const disCapRightX = disChamberCenterX + disChamberLen / 2 + 0.01;

  // Direct Horizontal Right-Side (+X) Mating Flange, Spool & Bellows Joint
  const sidePortX = blowerCenterX + outerW + 0.142;
  const disSideFlange = createFlange(0.18, 0.11, 0.032, 8, matDischargeSilencer.clone(), matHardwareBolt);
  disSideFlange.rotation.z = -Math.PI / 2;
  disSideFlange.position.set(sidePortX, disY, 0);
  dischargeSilencer.add(disSideFlange);

  const spoolLen = Math.max(0.16, disCapLeftX - sidePortX + 0.02);
  const sideSpoolGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, spoolLen, 24));
  sideSpoolGeo.rotateZ(Math.PI / 2);
  const sideSpoolMesh = new THREE.Mesh(sideSpoolGeo, matDischargeSilencer.clone());
  sideSpoolMesh.position.set((sidePortX + disCapLeftX) / 2, disY, 0);
  registerFea(sideSpoolMesh, 0.78);
  dischargeSilencer.add(sideSpoolMesh);

  const bellowsRingGeo = trackGeo(new THREE.TorusGeometry(0.115, 0.022, 12, 24));
  bellowsRingGeo.rotateY(Math.PI / 2);
  [sidePortX + 0.07, sidePortX + 0.12].forEach((bx) => {
    const br = new THREE.Mesh(bellowsRingGeo, matRubberPad.clone());
    br.position.set(bx, disY, 0);
    dischargeSilencer.add(br);
  });

  // Reactive Chamber Discharge Silencer Shell
  const disChamberGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.185, disChamberLen, 32, 1, true));
  disChamberGeo.rotateZ(Math.PI / 2);
  const disChamberMat = trackMat(matDischargeSilencer.clone());
  disChamberMat.side = THREE.DoubleSide;
  const disChamberMesh = new THREE.Mesh(disChamberGeo, disChamberMat);
  disChamberMesh.position.set(disChamberCenterX, disY, 0);
  registerFea(disChamberMesh, 0.65);
  silencerShellMeshes.push(disChamberMesh);
  dischargeSilencer.add(disChamberMesh);

  // End Caps + Internal Reactive Baffles (visible in Cutaway)
  const disEndCapGeo = trackGeo(new THREE.CylinderGeometry(0.188, 0.188, 0.025, 28));
  disEndCapGeo.rotateZ(Math.PI / 2);
  [disCapLeftX, disCapRightX].forEach((cx) => {
    const cap = new THREE.Mesh(disEndCapGeo, matDischargeSilencer.clone());
    cap.position.set(cx, disY, 0);
    dischargeSilencer.add(cap);
  });

  const disBaffleGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, disChamberLen * 0.8, 20));
  disBaffleGeo.rotateZ(Math.PI / 2);
  const disBaffle = new THREE.Mesh(disBaffleGeo, coreMat);
  disBaffle.position.set(disChamberCenterX, disY, 0);
  dischargeSilencer.add(disBaffle);

  // Outlet Discharge Nozzle & Flange
  const outPipeX = disCapRightX + 0.08;
  const outPipeGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.16, 24));
  outPipeGeo.rotateZ(Math.PI / 2);
  const outPipe = new THREE.Mesh(outPipeGeo, matDischargeSilencer.clone());
  outPipe.position.set(outPipeX, disY, 0);
  dischargeSilencer.add(outPipe);

  const outFlange = createFlange(0.175, 0.105, 0.032, 8, matDischargeSilencer.clone(), matHardwareBolt);
  outFlange.rotation.z = -Math.PI / 2;
  outFlange.position.set(outPipeX + 0.08, disY, 0);
  dischargeSilencer.add(outFlange);

  // Spring-Loaded Pressure Relief Valve (PRV) atop Discharge Silencer
  const prvX = disChamberCenterX - 0.14;
  const prvStemGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.16, 16));
  const prvStem = new THREE.Mesh(prvStemGeo, matBrassValve);
  prvStem.position.set(prvX, disY + 0.24, 0);
  dischargeSilencer.add(prvStem);

  const prvCapGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.045, 0.08, 16));
  const prvCap = new THREE.Mesh(prvCapGeo, matBrassValve);
  prvCap.position.set(prvX, disY + 0.34, 0);
  dischargeSilencer.add(prvCap);

  // Analog Bourdon Pressure Gauge
  const gaugeX = disChamberCenterX + 0.14;
  const gaugeStemGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 10));
  const gaugeStem = new THREE.Mesh(gaugeStemGeo, matBrassValve);
  gaugeStem.position.set(gaugeX, disY + 0.21, 0.08);
  dischargeSilencer.add(gaugeStem);

  const gaugeDialGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 24));
  gaugeDialGeo.rotateX(Math.PI / 2);
  const gaugeDial = new THREE.Mesh(gaugeDialGeo, matMachinedSteel);
  gaugeDial.position.set(gaugeX, disY + 0.27, 0.08);
  dischargeSilencer.add(gaugeDial);

  tagPart(dischargeSilencer, 'dischargeSilencer');
  root.add(dischargeSilencer);

  // =========================================================================
  // 7. CFD FLOW STREAMLINES & INSTANCED TRACER PARTICLES
  // =========================================================================
  const cfdGroup = new THREE.Group();
  cfdGroup.visible = false;

  // Dual symmetric airflow paths sweeping through rotor pockets to right-side (+X) discharge
  const leftFlowCurve = isBiVertical
    ? new THREE.CatmullRomCurve3([
        new THREE.Vector3(filterX - 0.14, intakeY0 + 0.70, 0),
        new THREE.Vector3(filterX - 0.04, intakeY0 + 0.20, 0.04),
        new THREE.Vector3(filterX + 0.02, blowerCenterY + 0.10, 0.05),
        new THREE.Vector3(inPortX, blowerCenterY + 0.02, 0.04),
        new THREE.Vector3(blowerCenterX - 0.12, blowerCenterY + pitchR + 0.12, 0.05),
        new THREE.Vector3(blowerCenterX, blowerCenterY + pitchR + 0.18, 0),
        new THREE.Vector3(blowerCenterX + 0.16, blowerCenterY + pitchR + 0.08, -0.04),
        new THREE.Vector3(blowerCenterX + outerW + 0.08, disY + 0.02, 0),
        new THREE.Vector3(disChamberCenterX - 0.18, disY, 0.05),
        new THREE.Vector3(disChamberCenterX + 0.18, disY, 0.03),
        new THREE.Vector3(outPipeX + 0.22, disY, 0),
      ])
    : new THREE.CatmullRomCurve3([
        new THREE.Vector3(blowerCenterX - 0.16, intakeY0 + 0.72, 0),
        new THREE.Vector3(blowerCenterX - 0.09, intakeY0 + 0.28, 0.04),
        new THREE.Vector3(blowerCenterX - 0.06, blowerCenterY + 0.28, 0.06),
        new THREE.Vector3(blowerCenterX - pitchR - 0.17, blowerCenterY + 0.14, 0.06),
        new THREE.Vector3(blowerCenterX - pitchR - 0.21, blowerCenterY, 0),
        new THREE.Vector3(blowerCenterX - pitchR - 0.14, blowerCenterY - 0.18, -0.05),
        new THREE.Vector3(blowerCenterX + 0.06, blowerCenterY - 0.22, -0.04),
        new THREE.Vector3(blowerCenterX + outerW + 0.08, disY - 0.02, 0),
        new THREE.Vector3(disChamberCenterX - 0.18, disY, 0.05),
        new THREE.Vector3(disChamberCenterX + 0.18, disY, 0.03),
        new THREE.Vector3(outPipeX + 0.22, disY, 0),
      ]);

  const rightFlowCurve = isBiVertical
    ? new THREE.CatmullRomCurve3([
        new THREE.Vector3(filterX + 0.14, intakeY0 + 0.70, 0),
        new THREE.Vector3(filterX + 0.04, intakeY0 + 0.20, -0.04),
        new THREE.Vector3(filterX + 0.04, blowerCenterY + 0.08, -0.05),
        new THREE.Vector3(inPortX, blowerCenterY - 0.02, -0.04),
        new THREE.Vector3(blowerCenterX - 0.12, blowerCenterY - pitchR - 0.12, -0.05),
        new THREE.Vector3(blowerCenterX, blowerCenterY - pitchR - 0.18, 0),
        new THREE.Vector3(blowerCenterX + 0.16, blowerCenterY - pitchR - 0.08, 0.04),
        new THREE.Vector3(blowerCenterX + outerW + 0.08, disY - 0.02, 0),
        new THREE.Vector3(disChamberCenterX - 0.18, disY, -0.05),
        new THREE.Vector3(disChamberCenterX + 0.18, disY, -0.03),
        new THREE.Vector3(outPipeX + 0.22, disY, 0),
      ])
    : new THREE.CatmullRomCurve3([
        new THREE.Vector3(blowerCenterX + 0.16, intakeY0 + 0.72, 0),
        new THREE.Vector3(blowerCenterX + 0.09, intakeY0 + 0.28, -0.04),
        new THREE.Vector3(blowerCenterX + 0.06, blowerCenterY + 0.28, -0.06),
        new THREE.Vector3(blowerCenterX + pitchR + 0.17, blowerCenterY + 0.14, -0.06),
        new THREE.Vector3(blowerCenterX + pitchR + 0.21, blowerCenterY, 0),
        new THREE.Vector3(blowerCenterX + outerW + 0.08, disY + 0.02, 0.04),
        new THREE.Vector3(disChamberCenterX - 0.18, disY, -0.05),
        new THREE.Vector3(disChamberCenterX + 0.18, disY, -0.03),
        new THREE.Vector3(outPipeX + 0.22, disY, 0),
      ]);

  const cfdCurves = [leftFlowCurve, rightFlowCurve];

  // Translucent Streamline Guide Ribbons colored along flow pressure gradient
  cfdCurves.forEach((curve) => {
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 64, 0.014, 8, false));
    const posAttr = tubeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpColor = new THREE.Color();
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      const x = posAttr.getX(i);
      // Pressure rises from intake filter (0.0) through rotor sweep (0.5) to discharge silencer (1.0)
      const pNorm = isBiVertical
        ? x > blowerCenterX + outerW * 0.4
          ? Math.min(1, 0.58 + ((x - (blowerCenterX + outerW * 0.4)) / 1.1) * 0.42)
          : x > blowerCenterX - outerW * 0.4
          ? 0.32 + ((x - (blowerCenterX - outerW * 0.4)) / (outerW * 0.8)) * 0.26
          : Math.max(0, 0.28 * (1 - Math.max(0, y - blowerCenterY) / 1.1))
        : x > blowerCenterX + outerW * 0.4
        ? Math.min(1, 0.55 + ((x - (blowerCenterX + outerW * 0.4)) / 1.1) * 0.45)
        : Math.max(0, 0.38 * (1 - Math.max(0, y - blowerCenterY) / 1.1));
      sampleJetColormap(pNorm, tmpColor);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const tubeMat = trackMat(
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
      })
    );
    cfdGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
  });

  // 260 Instanced CFD Tracer Particles
  const particleCount = 260;
  const particleGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 10));
  const particleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );
  const cfdParticles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  cfdParticles.frustumCulled = false;

  const cfdParticleSeeds: BlowerAssemblyRefs['cfdParticleSeeds'] = [];
  for (let i = 0; i < particleCount; i++) {
    cfdParticleSeeds.push({
      curveIdx: i % 2,
      phase: (i / particleCount + (i % 7) * 0.03) % 1,
      speedScale: 0.85 + (i % 5) * 0.08,
    });
    cfdParticles.setColorAt(i, new THREE.Color(0x38bdf8));
  }
  if (cfdParticles.instanceColor) cfdParticles.instanceColor.needsUpdate = true;
  cfdGroup.add(cfdParticles);

  root.add(cfdGroup);

  // =========================================================================
  // 8. EXPLODED VIEW VECTORS & BASE POSITIONS
  // =========================================================================
  const groups = {
    baseFrame,
    bareShaftBlower,
    rotors,
    electricMotor,
    beltDrive,
    intakeSilencer,
    dischargeSilencer,
  };

  const basePositions = new Map<THREE.Object3D, THREE.Vector3>();
  const explodedVectors = new Map<THREE.Object3D, THREE.Vector3>();

  Object.values(groups).forEach((g) => basePositions.set(g, g.position.clone()));

  // Top-level sub-assemblies
  explodedVectors.set(baseFrame, new THREE.Vector3(0, -0.35, 0));
  explodedVectors.set(bareShaftBlower, new THREE.Vector3(0, 0.12, 0));
  explodedVectors.set(rotors, new THREE.Vector3(0, 0.12, 0));
  explodedVectors.set(electricMotor, new THREE.Vector3(-0.55, 0.10, 0));
  explodedVectors.set(beltDrive, new THREE.Vector3(-0.08, 0.12, 0.72));
  explodedVectors.set(
    intakeSilencer,
    isBiVertical ? new THREE.Vector3(-0.45, 0.38, 0) : new THREE.Vector3(0, 0.72, 0)
  );
  explodedVectors.set(dischargeSilencer, new THREE.Vector3(0.55, 0, 0));

  // Axial Z internal explosion of bare-shaft components (Parts 1-22)
  const internalExplodes: [THREE.Object3D, THREE.Vector3][] = [
    [frontEndPlate, new THREE.Vector3(0, 0, 0.36)],
    [deBearingHousings[0], new THREE.Vector3(0, 0, 0.52)],
    [deBearingHousings[1], new THREE.Vector3(0, 0, 0.52)],
    [inputShaft, new THREE.Vector3(0, 0, 0.58)],
    [rotorLeft, new THREE.Vector3(0, 0, 0.22)],
    [rotorRight, new THREE.Vector3(0, 0, 0.22)],
    [rearEndPlate, new THREE.Vector3(0, 0, -0.34)],
    [gearLeft, new THREE.Vector3(0, 0, -0.56)],
    [gearRight, new THREE.Vector3(0, 0, -0.56)],
    [gearCover, new THREE.Vector3(0, 0, -0.78)],
    [sightGlass, new THREE.Vector3(0, 0, -0.78)],
  ];
  internalExplodes.forEach(([obj, vec]) => {
    basePositions.set(obj, obj.position.clone());
    explodedVectors.set(obj, vec);
  });

  // =========================================================================
  // 9. 3D CAD EDGE LINES & CFD MESH OVERLAY
  // =========================================================================
  const edgeLines: THREE.LineSegments[] = [];
  const cfdWireOverlays: THREE.Mesh[] = [];
  const allMeshes: THREE.Mesh[] = [];
  const edgeMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.62,
    })
  );
  const cfdMeshOverlayMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      wireframe: true,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
    })
  );

  Object.values(groups).forEach((grp) => {
    grp.traverse((child) => {
      if (
        (child as THREE.Mesh).isMesh &&
        !(child as THREE.InstancedMesh).isInstancedMesh &&
        !child.userData?.isCfdOverlay
      ) {
        const mesh = child as THREE.Mesh;
        allMeshes.push(mesh);
        if (mesh !== beltGuardMesh) {
          const edgesGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, 28));
          const seg = new THREE.LineSegments(edgesGeo, edgeMat);
          seg.raycast = () => {}; // Keep click raycasting strictly on meshes
          mesh.add(seg);
          edgeLines.push(seg);
        }
        const cfdOverlay = new THREE.Mesh(mesh.geometry, cfdMeshOverlayMat);
        cfdOverlay.userData.isCfdOverlay = true;
        cfdOverlay.visible = false;
        cfdOverlay.raycast = () => {};
        cfdOverlay.renderOrder = 2;
        mesh.add(cfdOverlay);
        cfdWireOverlays.push(cfdOverlay);
      }
    });
  });

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    groups,
    rotorLeft,
    rotorRight,
    gearLeft,
    gearRight,
    pulleyMotor,
    pulleyBlower,
    casingShellMeshes,
    silencerShellMeshes,
    beltGuardMesh,
    edgeLines,
    edgeMat,
    cfdWireOverlays,
    allMeshes,
    cfdGroup,
    cfdParticles,
    cfdCurves,
    cfdParticleSeeds,
    basePositions,
    explodedVectors,
    feaColorMeshes,
    dispose,
  };
}

/**
 * Applies material visual appearance for CAD, CFD, FEA, Vibration, Acoustic, and Display Style modes.
 */
export function applyEngineeringModeVisuals(
  refs: BlowerAssemblyRefs,
  mode: EngineeringMode,
  cutaway: boolean,
  pressureKpa: number,
  lobeType: LobeType,
  displayStyle: DisplayStyle = 'shadedEdges',
  streamlinesVisible = true,
  cfdMeshVisible = false,
  hiddenParts: Record<string, boolean> = {}
) {
  const showCutaway = cutaway;

  // Per-part visibility from Assembly Component Tree
  (Object.entries(refs.groups) as [keyof BlowerAssemblyRefs['groups'], THREE.Group][]).forEach(
    ([partId, grp]) => {
      grp.visible = !hiddenParts[partId];
    }
  );

  // Shaded With Edges vs Shaded vs Wireframe (decoupled from CFD Mesh overlay)
  const isWireframe = displayStyle === 'wireframe';
  const showEdges = displayStyle === 'shadedEdges' || isWireframe;

  refs.edgeMat.opacity = isWireframe ? 0.52 : 0.62;
  refs.edgeMat.needsUpdate = true;

  refs.edgeLines.forEach((seg) => {
    seg.visible = showEdges;
  });

  // CFD Mesh overlay renders cleanly on top of solid shaded modes (no duplicate lines in wireframe)
  refs.cfdWireOverlays.forEach((ov) => {
    ov.visible = cfdMeshVisible && !isWireframe;
  });

  const visitedMats = new Set<THREE.Material>();
  refs.allMeshes.forEach((m) => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((raw) => {
      if (!raw || visitedMats.has(raw)) return;
      visitedMats.add(raw);
      const mat = raw as THREE.MeshStandardMaterial;
      if ('wireframe' in mat && mat.wireframe !== isWireframe) {
        mat.wireframe = isWireframe;
        mat.needsUpdate = true;
      }
    });
  });

  // Casing & Silencer transparency for cutaway / CFD flow visibility (keep readable in wireframe)
  refs.casingShellMeshes.forEach((m) => {
    const mat = m.material as THREE.MeshPhysicalMaterial;
    const useTranslucent = showCutaway && !isWireframe;
    mat.transparent = useTranslucent || isWireframe;
    mat.opacity = isWireframe ? 0.85 : useTranslucent ? 0.24 : 1.0;
    mat.depthWrite = !useTranslucent;
    mat.needsUpdate = true;
  });

  refs.silencerShellMeshes.forEach((m) => {
    const mat = m.material as THREE.MeshStandardMaterial;
    const useTranslucent = showCutaway && !isWireframe;
    mat.transparent = useTranslucent || isWireframe;
    mat.opacity = isWireframe ? 0.85 : useTranslucent ? 0.25 : 1.0;
    mat.depthWrite = !useTranslucent;
    mat.needsUpdate = true;
  });

  // Belt guard translucent when cutaway is active, solid when closed, legible in wireframe
  const guardMat = refs.beltGuardMesh.material as THREE.MeshStandardMaterial;
  const guardTranslucent = showCutaway && !isWireframe;
  guardMat.opacity = isWireframe ? 0.88 : guardTranslucent ? 0.20 : 0.94;
  guardMat.depthWrite = !guardTranslucent;
  guardMat.needsUpdate = true;

  // CFD streamlines visibility (shown when CFD mode active AND user toggles Streamlines ON)
  refs.cfdGroup.visible = mode === 'cfd' && streamlinesVisible;

  // FEA / Vibration / Acoustic colormap vs normal CAD PBR colors
  const loadScale = (pressureKpa / 80) * (lobeType === 'bilobes' ? 1.0 : 0.78);
  const tmpColor = new THREE.Color();

  refs.feaColorMeshes.forEach(({ mesh, baseColor, stressFactor }) => {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat || !mat.color) return;

    if (mode === 'fea') {
      const normalizedStress = Math.min(1, stressFactor * (0.45 + 0.55 * loadScale));
      sampleJetColormap(normalizedStress, tmpColor);
      mat.color.copy(tmpColor);
      mat.metalness = 0.25;
      mat.roughness = 0.55;
    } else if (mode === 'vibration') {
      sampleJetColormap(stressFactor * 0.6, tmpColor);
      mat.color.copy(tmpColor);
      mat.metalness = 0.2;
      mat.roughness = 0.6;
    } else if (mode === 'acoustic') {
      const partId = String(mesh.userData.partId || '');
      const baseNoiseMap: Record<string, number> = {
        rotors: 0.92,
        bareShaftBlower: 0.78,
        dischargeSilencer: 0.72,
        intakeSilencer: 0.62,
        electricMotor: 0.48,
        beltDrive: 0.36,
        baseFrame: 0.16,
      };
      const rawNoise = baseNoiseMap[partId] ?? 0.3;
      const lobeFactor = lobeType === 'bilobes' ? 1.0 : 0.82;
      const normDba = Math.min(1, rawNoise * lobeFactor * (0.65 + 0.35 * (pressureKpa / 80)));
      sampleJetColormap(normDba, tmpColor);
      mat.color.copy(tmpColor);
      mat.metalness = 0.2;
      mat.roughness = 0.62;
    } else {
      mat.color.copy(baseColor);
      mat.metalness = mesh.userData.partId === 'rotors' ? 0.88 : 0.62;
      mat.roughness = mesh.userData.partId === 'rotors' ? 0.22 : 0.38;
    }
  });
}


