import * as THREE from 'three';
import {
  createFigure8BorePoints,
  createRootsLobeShape,
} from './rootsProfiles';
import type { LobeType } from '../data/blowerPhysics';

export interface BuiltPartDetail {
  group: THREE.Group;
  edgeLines: THREE.LineSegments[];
  allMeshes: THREE.Mesh[];
  radius: number;
  dispose: () => void;
}

function makeRingShape(outerR: number, innerR: number, segs = 48): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  if (innerR > 0.001) {
    const h = new THREE.Path();
    h.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  void segs;
  return s;
}

function makeStadiumShape(halfSpan: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(-halfSpan, 0, radius, Math.PI / 2, (Math.PI * 3) / 2, false);
  s.absarc(halfSpan, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  s.closePath();
  return s;
}

function makeFigure8Shape(pitch: number, radius: number): THREE.Shape {
  const pts = createFigure8BorePoints('3lobes', pitch, 40);
  const scale = radius / (pitch * 1.38);
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    const x = p.x * scale * 0.92;
    const y = p.y * scale * 0.92;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  });
  s.closePath();
  return s;
}

function makeGearShape(pitchR: number, teeth: number, boreR: number): THREE.Shape {
  const outerR = pitchR * 1.075;
  const rootR = pitchR * 0.915;
  const step = (Math.PI * 2) / teeth;
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const p0x = Math.cos(a) * rootR;
    const p0y = Math.sin(a) * rootR;
    if (i === 0) s.moveTo(p0x, p0y);
    else s.lineTo(p0x, p0y);
    s.lineTo(Math.cos(a + step * 0.16) * rootR, Math.sin(a + step * 0.16) * rootR);
    s.lineTo(Math.cos(a + step * 0.28) * outerR, Math.sin(a + step * 0.28) * outerR);
    s.lineTo(Math.cos(a + step * 0.52) * outerR, Math.sin(a + step * 0.52) * outerR);
    s.lineTo(Math.cos(a + step * 0.64) * rootR, Math.sin(a + step * 0.64) * rootR);
  }
  s.closePath();

  if (boreR > 0.01) {
    const h = new THREE.Path();
    h.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}

function makeSlottedNutShape(outerR: number, innerR: number, slots = 4): THREE.Shape {
  const s = new THREE.Shape();
  const segs = 64;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    let r = outerR;
    for (let k = 0; k < slots; k++) {
      const ca = (k / slots) * Math.PI * 2;
      let diff = Math.abs(a - ca);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 0.14) {
        r = outerR * 0.87;
      }
    }
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

function makeHexShape(radius: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function buildPartDetailMesh(
  partNo: number,
  lobeType: LobeType
): BuiltPartDetail {
  const group = new THREE.Group();
  const edgeLines: THREE.LineSegments[] = [];
  const allMeshes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Curated Industrial PBR Materials (distinct roughness & metalness contrast)
  const castIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.42,
      roughness: 0.56,
    })
  );
  const castIronDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.48,
      roughness: 0.52,
    })
  );
  const machinedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.88,
      roughness: 0.24,
    })
  );
  const chromeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.94,
      roughness: 0.14,
    })
  );
  const hardenedGearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.82,
      roughness: 0.28,
    })
  );
  const rotorIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.72,
      roughness: 0.34,
    })
  );
  const vitonRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.05,
      roughness: 0.82,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4a34b',
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b47c45',
      metalness: 0.82,
      roughness: 0.32,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      metalness: 0.05,
      roughness: 0.08,
      transparent: true,
      opacity: 0.45,
    })
  );
  const oilAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      metalness: 0.08,
      roughness: 0.18,
    })
  );
  const blueEnamelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e4e79',
      metalness: 0.32,
      roughness: 0.44,
    })
  );
  const boltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3f3f46',
      metalness: 0.78,
      roughness: 0.38,
    })
  );
  const edgeMat = trackMat(
    new THREE.LineBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.58,
    })
  );
  const safetyYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      metalness: 0.2,
      roughness: 0.42,
    })
  );
  const safetyYellowDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ca8a04',
      metalness: 0.24,
      roughness: 0.48,
    })
  );
  const motorBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1d4f7c',
      metalness: 0.36,
      roughness: 0.4,
    })
  );
  const filterPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e6b87a',
      metalness: 0.02,
      roughness: 0.9,
    })
  );
  const skidSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3b4a5e',
      metalness: 0.56,
      roughness: 0.48,
    })
  );
  const galvSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.78,
      roughness: 0.36,
    })
  );
  const silencerGreyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#526277',
      metalness: 0.42,
      roughness: 0.5,
    })
  );

  // Procedural CanvasTexture generators (zero external 404s)
  const makeVentMeshTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#475569';
    for (let y = 12; y < 256; y += 22) {
      for (let x = 12; x < 256; x += 22) {
        const ox = ((y / 22) % 2) * 11;
        ctx.beginPath();
        ctx.arc((x + ox) % 256, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    return trackTex(tex);
  };

  const makeGaugeDialTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Red high-pressure zone arc
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 96, -0.35, 0.72);
    ctx.stroke();

    // Scale ticks (0 to 160 kPa)
    for (let i = 0; i <= 16; i++) {
      const ang = (Math.PI * 0.75) + (i / 16) * (Math.PI * 1.5);
      const isMajor = i % 2 === 0;
      const r1 = isMajor ? 80 : 88;
      const r2 = 102;
      ctx.strokeStyle = i >= 12 ? '#dc2626' : '#0f172a';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
      ctx.lineTo(128 + Math.cos(ang) * r2, 128 + Math.sin(ang) * r2);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i * 10), 128 + Math.cos(ang) * 62, 128 + Math.sin(ang) * 62);
      }
    }
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('kPa', 128, 168);

    // Needle at 50 kPa
    const nAng = Math.PI * 0.75 + (5 / 16) * Math.PI * 1.5;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(nAng) * 86, 128 + Math.sin(nAng) * 86);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(128, 128, 9, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return trackTex(tex);
  };

  const makeNameplateTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('IEC 60034 TEFC', 18, 34);
    ctx.font = '16px monospace';
    ctx.fillText('3~ 380V 50Hz IP55', 18, 62);
    ctx.fillText('1450 RPM · INS. F', 18, 86);
    ctx.fillText('4-POLE · B3 MOUNT', 18, 110);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return trackTex(tex);
  };

  const makeGroovedPulleyProfile = (
    outerR: number,
    boreR: number,
    grooves: number,
    pitchW: number,
    grooveDepth: number
  ): THREE.Vector2[] => {
    const halfW = ((grooves - 1) * pitchW + pitchW * 1.15) / 2;
    const pts: THREE.Vector2[] = [];
    // Inner bore -> bottom face -> outer flange -> V-grooves -> top face -> bore
    pts.push(new THREE.Vector2(boreR, -halfW));
    pts.push(new THREE.Vector2(outerR, -halfW));
    let y = -halfW + pitchW * 0.25;
    for (let i = 0; i < grooves; i++) {
      pts.push(new THREE.Vector2(outerR, y));
      pts.push(new THREE.Vector2(outerR - grooveDepth, y + pitchW * 0.28));
      pts.push(new THREE.Vector2(outerR - grooveDepth, y + pitchW * 0.37));
      pts.push(new THREE.Vector2(outerR, y + pitchW * 0.65));
      y += pitchW;
    }
    pts.push(new THREE.Vector2(outerR, halfW));
    pts.push(new THREE.Vector2(boreR, halfW));
    pts.push(new THREE.Vector2(boreR, -halfW));
    return pts;
  };

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    edgeThreshold = 26
  ): THREE.Mesh => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    allMeshes.push(mesh);
    if (edgeThreshold > 0) {
      const eGeo = trackGeo(new THREE.EdgesGeometry(geo, edgeThreshold));
      const lines = new THREE.LineSegments(eGeo, edgeMat);
      mesh.add(lines);
      edgeLines.push(lines);
    }
    return mesh;
  };

  const extrude = (
    shape: THREE.Shape,
    depth: number,
    bevel = 0.015,
    curveSegs = 32
  ) => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: curveSegs,
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  };

  switch (partNo) {
    case 1: {
      // DE Oil Tank Cover: stadium cast housing + flange rim + twin seal bosses + cooling ribs
      const outer = makeStadiumShape(0.42, 0.56);
      const inner = new THREE.Path();
      const cav = makeStadiumShape(0.4, 0.42);
      inner.setFromPoints(cav.getPoints(32).reverse());
      outer.holes.push(inner);
      const rim = addMesh(extrude(outer, 0.14, 0.018), blueEnamelMat);
      rim.position.z = 0.12;
      group.add(rim);

      const shell = addMesh(extrude(makeStadiumShape(0.42, 0.5), 0.24, 0.03), blueEnamelMat);
      shell.position.z = -0.06;
      group.add(shell);

      // Twin seal bore bosses
      [-0.36, 0.36].forEach((x) => {
        const boss = addMesh(
          new THREE.CylinderGeometry(0.22, 0.24, 0.14, 32),
          machinedSteelMat
        );
        boss.rotation.x = Math.PI / 2;
        boss.position.set(x, 0, -0.2);
        group.add(boss);

        const hole = addMesh(
          extrude(makeRingShape(0.15, 0.11), 0.04, 0.005),
          castIronDarkMat
        );
        hole.position.set(x, 0, -0.27);
        group.add(hole);
      });

      // Peripheral bolt bosses
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const bx = Math.cos(a) * 0.72;
        const by = Math.sin(a) * 0.48;
        const b = addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.09, 6), boltMat);
        b.rotation.x = Math.PI / 2;
        b.position.set(bx, by, 0.21);
        group.add(b);
      }
      break;
    }

    case 2: {
      // Input Shaft Lip Oil Seal (FKM Viton + Steel Case + Garter Spring)
      const steelCase = addMesh(
        extrude(makeRingShape(0.74, 0.58, 48), 0.22, 0.015),
        machinedSteelMat
      );
      group.add(steelCase);

      const rubberLip = addMesh(
        extrude(makeRingShape(0.61, 0.42, 48), 0.17, 0.012),
        vitonRubberMat
      );
      group.add(rubberLip);

      const innerLip = addMesh(
        new THREE.TorusGeometry(0.45, 0.032, 16, 48),
        vitonRubberMat,
        0
      );
      innerLip.position.z = 0.06;
      group.add(innerLip);

      const garterSpring = addMesh(
        new THREE.TorusGeometry(0.49, 0.022, 12, 48),
        chromeSteelMat,
        0
      );
      garterSpring.position.z = -0.04;
      group.add(garterSpring);
      break;
    }

    case 3:
    case 19: {
      // Slotted Lock Nut (KM) & Tab Washer (MB)
      const nut = addMesh(
        extrude(makeSlottedNutShape(0.68, 0.42, 6), 0.24, 0.016, 48),
        machinedSteelMat
      );
      nut.position.z = 0.16;
      group.add(nut);

      const threadInner = addMesh(
        new THREE.CylinderGeometry(0.415, 0.415, 0.23, 32, 1, true),
        castIronDarkMat,
        0
      );
      threadInner.rotation.x = Math.PI / 2;
      threadInner.position.z = 0.16;
      group.add(threadInner);

      const washer = addMesh(
        extrude(makeRingShape(0.72, 0.41, 48), 0.055, 0.008),
        chromeSteelMat
      );
      washer.position.z = -0.18;
      group.add(washer);

      // Bent locking tabs around washer
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tab = addMesh(new THREE.BoxGeometry(0.11, 0.14, 0.045), chromeSteelMat);
        tab.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, -0.16);
        tab.rotation.z = a + Math.PI / 2;
        if (i === 0) {
          tab.position.z = -0.08;
          tab.rotation.x = 0.35;
        }
        group.add(tab);
      }
      break;
    }

    case 4:
    case 18: {
      // Oil Slinger Disc with radial notch and collar hub
      const s = makeRingShape(0.84, 0.26, 64);
      const disc = addMesh(extrude(s, 0.045, 0.006, 64), machinedSteelMat);
      group.add(disc);

      const hub = addMesh(
        extrude(makeRingShape(0.36, 0.26, 36), 0.18, 0.012),
        chromeSteelMat
      );
      group.add(hub);

      // Radial oil throw fin tabs
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const fin = addMesh(new THREE.BoxGeometry(0.08, 0.28, 0.14), hardenedGearMat);
        fin.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.06);
        fin.rotation.z = a;
        group.add(fin);
      }
      break;
    }

    case 5: {
      // Bearing Spacer Sleeve with central lubrication groove
      const sleeve = addMesh(
        extrude(makeRingShape(0.56, 0.38, 48), 0.62, 0.02),
        machinedSteelMat
      );
      group.add(sleeve);

      const grooveRing = addMesh(
        new THREE.TorusGeometry(0.562, 0.022, 12, 48),
        castIronDarkMat,
        0
      );
      group.add(grooveRing);

      // Oil radial hole marker
      const hole = addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 16), boltMat);
      hole.position.set(0, 0.48, 0);
      group.add(hole);
      break;
    }

    case 6: {
      // Bearing Retainer Plate with bevel & twin bolt holes
      const s = new THREE.Shape();
      s.moveTo(-0.34, -0.68);
      s.lineTo(0.34, -0.68);
      s.lineTo(0.34, 0.68);
      s.lineTo(-0.34, 0.68);
      s.closePath();
      [-0.42, 0.42].forEach((y) => {
        const h = new THREE.Path();
        h.absarc(0, y, 0.11, 0, Math.PI * 2, true);
        s.holes.push(h);
      });
      const plate = addMesh(extrude(s, 0.16, 0.02), castIronMat);
      group.add(plate);

      [-0.42, 0.42].forEach((y) => {
        const bolt = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 6), boltMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(0, y, 0.12);
        group.add(bolt);
      });
      break;
    }

    case 7: {
      // Precision Ball Bearing (Outer race, Inner race, 12 chrome balls, bronze cage)
      const outer = addMesh(
        extrude(makeRingShape(0.84, 0.68, 56), 0.34, 0.02),
        machinedSteelMat
      );
      group.add(outer);

      const inner = addMesh(
        extrude(makeRingShape(0.46, 0.3, 48), 0.34, 0.02),
        machinedSteelMat
      );
      group.add(inner);

      const ballR = 0.118;
      const pitchR = 0.57;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const ball = addMesh(
          new THREE.SphereGeometry(ballR, 20, 16),
          chromeSteelMat,
          0
        );
        ball.position.set(Math.cos(a) * pitchR, Math.sin(a) * pitchR, 0);
        group.add(ball);
      }

      const cage = addMesh(
        new THREE.TorusGeometry(pitchR, 0.032, 12, 48),
        bronzeMat,
        0
      );
      cage.position.z = 0.095;
      group.add(cage);
      const cage2 = addMesh(
        new THREE.TorusGeometry(pitchR, 0.032, 12, 48),
        bronzeMat,
        0
      );
      cage2.position.z = -0.095;
      group.add(cage2);
      break;
    }

    case 8: {
      // Drive-End Side Plate (Figure-8 precision machined plate with twin bearing pockets)
      const plateShape = makeStadiumShape(0.38, 0.6);
      [-0.36, 0.36].forEach((x) => {
        const h = new THREE.Path();
        h.absarc(x, 0, 0.19, 0, Math.PI * 2, true);
        plateShape.holes.push(h);
      });
      const plate = addMesh(extrude(plateShape, 0.22, 0.02), castIronMat);
      group.add(plate);

      // Machined bearing housing collars
      [-0.36, 0.36].forEach((x) => {
        const collar = addMesh(
          extrude(makeRingShape(0.28, 0.19, 36), 0.14, 0.012),
          machinedSteelMat
        );
        collar.position.set(x, 0, 0.15);
        group.add(collar);
      });

      // Alignment bolt holes visually represented with bosses
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const bx = Math.cos(a) * 0.82;
        const by = Math.sin(a) * 0.48;
        const ring = addMesh(
          extrude(makeRingShape(0.055, 0.028, 16), 0.04, 0.004),
          castIronDarkMat
        );
        ring.position.set(bx, by, 0.12);
        group.add(ring);
      }
      break;
    }

    case 9:
    case 15: {
      // Labyrinth Seal & FKM O-Ring
      const sleeve = addMesh(
        extrude(makeRingShape(0.56, 0.38, 48), 0.48, 0.015),
        bronzeMat
      );
      group.add(sleeve);

      [-0.14, 0, 0.14].forEach((z) => {
        const rib = addMesh(
          new THREE.TorusGeometry(0.565, 0.028, 12, 48),
          machinedSteelMat,
          0
        );
        rib.position.z = z;
        group.add(rib);
      });

      const oRing = addMesh(
        new THREE.TorusGeometry(0.68, 0.048, 16, 48),
        vitonRubberMat,
        0
      );
      oRing.position.z = -0.34;
      group.add(oRing);
      break;
    }

    case 10: {
      // Precision Hardened Alignment Dowel Pin
      const body = addMesh(
        new THREE.CylinderGeometry(0.24, 0.24, 1.35, 36),
        chromeSteelMat
      );
      body.rotation.z = Math.PI / 2;
      group.add(body);

      [-0.71, 0.71].forEach((x) => {
        const tip = addMesh(
          new THREE.CylinderGeometry(
            x < 0 ? 0.16 : 0.24,
            x < 0 ? 0.24 : 0.16,
            0.09,
            36
          ),
          machinedSteelMat
        );
        tip.rotation.z = Math.PI / 2;
        tip.position.x = x;
        group.add(tip);
      });

      const groove = addMesh(
        new THREE.TorusGeometry(0.238, 0.016, 10, 32),
        castIronDarkMat,
        0
      );
      groove.rotation.y = Math.PI / 2;
      groove.position.x = -0.25;
      group.add(groove);
      break;
    }

    case 11: {
      // Ribbed Rotor Casing Housing (figure-8 hollow bore + cooling ribs + flanges + flush feet)
      const outerCasing = makeStadiumShape(0.32, 0.54);
      const borePts = createFigure8BorePoints(lobeType, 0.34, 36);
      const innerHole = new THREE.Path();
      borePts.forEach((p, i) => {
        const bx = p.x * 0.88;
        const by = p.y * 0.88;
        if (i === 0) innerHole.moveTo(bx, by);
        else innerHole.lineTo(bx, by);
      });
      innerHole.closePath();
      outerCasing.holes.push(innerHole);

      const core = addMesh(extrude(outerCasing, 0.82, 0.02), blueEnamelMat);
      group.add(core);

      // External radial cooling ribs
      [-0.3, -0.15, 0, 0.15, 0.3].forEach((z) => {
        const ribShape = makeStadiumShape(0.32, 0.59);
        ribShape.holes.push(innerHole);
        const rib = addMesh(extrude(ribShape, 0.036, 0.008), blueEnamelMat);
        rib.position.z = z;
        group.add(rib);
      });

      // Left & Right side flanges (horizontal inlet/outlet style)
      [-0.74, 0.74].forEach((x) => {
        const neck = addMesh(
          new THREE.CylinderGeometry(0.2, 0.22, 0.2, 24),
          blueEnamelMat
        );
        neck.rotation.z = Math.PI / 2;
        neck.position.set(x, 0, 0);
        group.add(neck);

        const flange = addMesh(
          extrude(makeRingShape(0.32, 0.17, 32), 0.055, 0.008),
          machinedSteelMat
        );
        flange.rotation.y = Math.PI / 2;
        flange.position.set(x > 0 ? x + 0.11 : x - 0.11, 0, 0);
        group.add(flange);
      });

      // Flush mounting feet
      [-0.36, 0.36].forEach((x) => {
        const foot = addMesh(new THREE.BoxGeometry(0.24, 0.14, 0.86), castIronMat);
        foot.position.set(x, -0.58, 0);
        group.add(foot);
      });
      break;
    }

    case 12: {
      // Exact Conjugate Synchronized Rotor Pair (3-Lobe or Bi-Lobe!)
      const pitch = 0.38;
      const lobeShape = createRootsLobeShape(lobeType, pitch, 24);
      const lobeGeo = trackGeo(extrude(lobeShape, 1.05, 0.025, 48));

      const leftRotor = addMesh(lobeGeo.clone(), rotorIronMat);
      leftRotor.position.x = -pitch;
      leftRotor.rotation.z = 0.22;
      group.add(leftRotor);

      const rightRotor = addMesh(lobeGeo.clone(), machinedSteelMat);
      rightRotor.position.x = pitch;
      rightRotor.rotation.z = lobeType === 'bilobes' ? Math.PI / 2 - 0.22 : -0.22;
      group.add(rightRotor);

      // Stub shaft hubs & end faces
      [-pitch, pitch].forEach((x) => {
        const shaft = addMesh(
          new THREE.CylinderGeometry(0.095, 0.095, 1.38, 24),
          chromeSteelMat
        );
        shaft.rotation.x = Math.PI / 2;
        shaft.position.x = x;
        group.add(shaft);
      });
      break;
    }

    case 13:
    case 14: {
      // Main Input Drive Shaft (13) or Driven Shaft (14)
      const isDrive = partNo === 13;
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, -0.82),
        new THREE.Vector2(0.11, -0.82),
        new THREE.Vector2(0.11, -0.62), // gear locknut thread
        new THREE.Vector2(0.15, -0.62),
        new THREE.Vector2(0.15, -0.4), // gear seat
        new THREE.Vector2(0.18, -0.4),
        new THREE.Vector2(0.18, 0.4), // rotor core journal
        new THREE.Vector2(0.15, 0.4),
        new THREE.Vector2(0.15, 0.62), // DE bearing seat
        new THREE.Vector2(isDrive ? 0.125 : 0.11, 0.62),
        new THREE.Vector2(isDrive ? 0.125 : 0.11, isDrive ? 0.96 : 0.76), // Input keyway overhang
        new THREE.Vector2(0.01, isDrive ? 0.96 : 0.76),
      ];
      const shaft = addMesh(new THREE.LatheGeometry(pts, 36), chromeSteelMat);
      shaft.rotation.z = Math.PI / 2;
      group.add(shaft);

      if (isDrive) {
        // Machined key bar on drive overhang
        const keyBar = addMesh(new THREE.BoxGeometry(0.28, 0.055, 0.055), brassMat);
        keyBar.position.set(-0.81, 0.125, 0);
        group.add(keyBar);
      }

      // Oil seal shoulder collars
      [-0.4, 0.4].forEach((x) => {
        const ring = addMesh(
          new THREE.TorusGeometry(0.18, 0.014, 10, 32),
          castIronDarkMat,
          0
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.x = x;
        group.add(ring);
      });
      break;
    }

    case 16: {
      // Precision Timing Gear Pair (24 teeth intermeshing)
      const pitchR = 0.42;
      const gShape = makeGearShape(pitchR, 22, 0.12);
      const gearA = addMesh(extrude(gShape, 0.24, 0.015, 16), hardenedGearMat);
      gearA.position.x = -pitchR;
      group.add(gearA);

      const gearB = addMesh(extrude(gShape, 0.24, 0.015, 16), machinedSteelMat);
      gearB.position.x = pitchR;
      gearB.rotation.z = Math.PI / 22;
      group.add(gearB);

      // Machined hub bosses
      [-pitchR, pitchR].forEach((x) => {
        const hub = addMesh(
          extrude(makeRingShape(0.2, 0.12, 32), 0.31, 0.012),
          chromeSteelMat
        );
        hub.position.x = x;
        group.add(hub);
      });
      break;
    }

    case 17: {
      // Timing Gear Thrust Washer
      const w = addMesh(
        extrude(makeRingShape(0.76, 0.36, 48), 0.14, 0.018),
        machinedSteelMat
      );
      group.add(w);
      const gr = addMesh(
        new THREE.TorusGeometry(0.56, 0.022, 12, 48),
        castIronDarkMat,
        0
      );
      gr.position.z = 0.08;
      group.add(gr);
      break;
    }

    case 20: {
      // Finned Domed Timing Gear Cover
      const flange = addMesh(
        extrude(makeStadiumShape(0.42, 0.56), 0.09, 0.015),
        blueEnamelMat
      );
      flange.position.z = -0.24;
      group.add(flange);

      const dome = addMesh(
        extrude(makeStadiumShape(0.39, 0.49), 0.42, 0.04),
        blueEnamelMat
      );
      dome.position.z = 0.02;
      group.add(dome);

      // Sculpted vertical cooling fins
      [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].forEach((x) => {
        const h = 0.68 - Math.abs(x) * 0.42;
        const fin = addMesh(new THREE.BoxGeometry(0.036, h, 0.075), blueEnamelMat);
        fin.position.set(x, 0.04, 0.27);
        group.add(fin);
      });

      // Sight glass boss
      const boss = addMesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.1, 24),
        brassMat
      );
      boss.rotation.x = Math.PI / 2;
      boss.position.set(0.36, -0.2, 0.26);
      group.add(boss);
      break;
    }

    case 21: {
      // Oil Level Sight Glass (Brass hex bezel + glass + amber oil meniscus)
      const hex = addMesh(extrude(makeHexShape(0.76), 0.28, 0.025, 6), brassMat);
      group.add(hex);

      const thread = addMesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.38, 32),
        bronzeMat
      );
      thread.rotation.x = Math.PI / 2;
      thread.position.z = -0.22;
      group.add(thread);

      const backing = addMesh(
        new THREE.CircleGeometry(0.46, 36),
        trackMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 })),
        0
      );
      backing.position.z = 0.08;
      group.add(backing);

      const oilHalf = addMesh(
        new THREE.CircleGeometry(0.44, 32, Math.PI, Math.PI),
        oilAmberMat,
        0
      );
      oilHalf.position.z = 0.1;
      group.add(oilHalf);

      const glass = addMesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.04, 36),
        glassMat,
        0
      );
      glass.rotation.x = Math.PI / 2;
      glass.position.z = 0.15;
      group.add(glass);
      break;
    }

    case 22: {
      // Magnetic Oil Drain Plug
      const hexHead = addMesh(extrude(makeHexShape(0.52), 0.34, 0.025, 6), brassMat);
      hexHead.position.z = 0.4;
      group.add(hexHead);

      const flange = addMesh(
        new THREE.CylinderGeometry(0.58, 0.58, 0.09, 32),
        machinedSteelMat
      );
      flange.rotation.x = Math.PI / 2;
      flange.position.z = 0.2;
      group.add(flange);

      const thread = addMesh(
        new THREE.CylinderGeometry(0.36, 0.32, 0.55, 24),
        brassMat
      );
      thread.rotation.x = Math.PI / 2;
      thread.position.z = -0.1;
      group.add(thread);

      const magnet = addMesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.34, 24),
        vitonRubberMat
      );
      magnet.rotation.x = Math.PI / 2;
      magnet.position.z = -0.5;
      group.add(magnet);
      break;
    }

    case 23: {
      // Pulley Motor (Driver 3-Groove V-Belt Sheave + Taper Lock Bushing)
      const rimPts = makeGroovedPulleyProfile(0.68, 0.44, 3, 0.16, 0.12);
      const rim = addMesh(new THREE.LatheGeometry(rimPts, 56), castIronDarkMat, 22);
      rim.rotation.x = Math.PI / 2;
      group.add(rim);

      // Machined shiny groove land rings
      [-0.16, 0, 0.16].forEach((z) => {
        const ring = addMesh(
          new THREE.TorusGeometry(0.62, 0.012, 8, 48),
          machinedSteelMat,
          0
        );
        ring.position.z = z;
        group.add(ring);
      });

      // Recessed solid web with 6 lightening holes
      const webShape = makeRingShape(0.46, 0.22, 48);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const h = new THREE.Path();
        h.absarc(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.068, 0, Math.PI * 2, true);
        webShape.holes.push(h);
      }
      const web = addMesh(extrude(webShape, 0.16, 0.012, 40), castIronMat);
      group.add(web);

      // Taper-Lock Bushing Hub (C45 steel with split line & keyway)
      const bushShape = makeRingShape(0.24, 0.12, 36);
      const bush = addMesh(extrude(bushShape, 0.56, 0.014, 36), machinedSteelMat);
      group.add(bush);

      // Keyway dark slot bar marker
      const keySlot = addMesh(new THREE.BoxGeometry(0.055, 0.04, 0.58), vitonRubberMat);
      keySlot.position.set(0, 0.125, 0);
      group.add(keySlot);

      // 3 Socket-head locking screws around taper lock
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.35;
        const screw = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 6), boltMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.29);
        group.add(screw);
      }
      break;
    }

    case 24: {
      // Pulley Blower (Larger Driven 3-Groove Spoked V-Belt Sheave + Taper Lock)
      const rimPts = makeGroovedPulleyProfile(0.92, 0.78, 3, 0.165, 0.125);
      const rim = addMesh(new THREE.LatheGeometry(rimPts, 64), castIronDarkMat, 22);
      rim.rotation.x = Math.PI / 2;
      group.add(rim);

      // 6 sculpted cast-iron spokes
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spoke = addMesh(new THREE.BoxGeometry(0.56, 0.115, 0.16), castIronMat);
        spoke.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0);
        spoke.rotation.z = a;
        group.add(spoke);

        const rib = addMesh(new THREE.BoxGeometry(0.54, 0.045, 0.24), castIronDarkMat);
        rib.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0);
        rib.rotation.z = a;
        group.add(rib);
      }

      // Central cast hub + C45 taper bush
      const hub = addMesh(extrude(makeRingShape(0.3, 0.22, 40), 0.5, 0.015), castIronMat);
      group.add(hub);
      const bush = addMesh(extrude(makeRingShape(0.225, 0.12, 36), 0.58, 0.012), machinedSteelMat);
      group.add(bush);
      const keySlot = addMesh(new THREE.BoxGeometry(0.058, 0.042, 0.6), vitonRubberMat);
      keySlot.position.set(0, 0.128, 0);
      group.add(keySlot);

      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const screw = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 6), boltMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0.31);
        group.add(screw);
      }
      break;
    }

    case 25: {
      // Electric Motor IEC 60034 TEFC Cast Iron (B3 Foot-Mounted)
      const stator = addMesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.88, 36),
        motorBlueMat
      );
      stator.rotation.z = Math.PI / 2;
      group.add(stator);

      // 20 radial cooling fins around barrel (skip bottom foot zone)
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        if (Math.sin(a) < -0.78) continue;
        const fin = addMesh(new THREE.BoxGeometry(0.76, 0.022, 0.085), motorBlueMat, 0);
        fin.position.set(0, Math.sin(a) * 0.495, Math.cos(a) * 0.495);
        fin.rotation.x = -a;
        group.add(fin);
      }

      // Drive-End & Non-Drive-End cast bells
      const deBell = addMesh(new THREE.CylinderGeometry(0.44, 0.49, 0.18, 32), motorBlueMat);
      deBell.rotation.z = Math.PI / 2;
      deBell.position.x = 0.5;
      group.add(deBell);

      const deHub = addMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.12, 28), castIronDarkMat);
      deHub.rotation.z = Math.PI / 2;
      deHub.position.x = 0.62;
      group.add(deHub);

      // Output shaft with parallel key bar
      const shaft = addMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.44, 28), chromeSteelMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = 0.86;
      group.add(shaft);
      const keyBar = addMesh(new THREE.BoxGeometry(0.28, 0.045, 0.045), brassMat);
      keyBar.position.set(0.9, 0.088, 0);
      group.add(keyBar);

      // Rear fan cowl hood with concentric intake grille
      const cowl = addMesh(new THREE.CylinderGeometry(0.47, 0.47, 0.36, 32), castIronDarkMat);
      cowl.rotation.z = Math.PI / 2;
      cowl.position.x = -0.6;
      group.add(cowl);
      const cowlCap = addMesh(new THREE.CylinderGeometry(0.38, 0.47, 0.08, 32), castIronDarkMat);
      cowlCap.rotation.z = Math.PI / 2;
      cowlCap.position.x = -0.82;
      group.add(cowlCap);
      [0.14, 0.24, 0.33].forEach((r) => {
        const grille = addMesh(new THREE.TorusGeometry(r, 0.012, 8, 32), machinedSteelMat, 0);
        grille.rotation.y = Math.PI / 2;
        grille.position.x = -0.865;
        group.add(grille);
      });

      // Top Terminal Junction Box + Cable Gland
      const jBox = addMesh(new THREE.BoxGeometry(0.32, 0.2, 0.32), motorBlueMat);
      jBox.position.set(0.14, 0.56, 0);
      group.add(jBox);
      const jLid = addMesh(new THREE.BoxGeometry(0.35, 0.04, 0.35), castIronDarkMat);
      jLid.position.set(0.14, 0.67, 0);
      group.add(jLid);
      const gland = addMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 16), brassMat);
      gland.rotation.x = Math.PI / 2;
      gland.position.set(0.14, 0.55, 0.22);
      group.add(gland);

      // Lifting Eyebolt
      const eye = addMesh(new THREE.TorusGeometry(0.075, 0.022, 12, 24), boltMat, 0);
      eye.position.set(-0.24, 0.58, 0);
      group.add(eye);

      // B3 Mounting Feet
      [-0.36, 0.36].forEach((z) => {
        const foot = addMesh(new THREE.BoxGeometry(0.76, 0.11, 0.2), motorBlueMat);
        foot.position.set(0.04, -0.49, z);
        group.add(foot);
        const leg = addMesh(new THREE.BoxGeometry(0.68, 0.16, 0.08), castIronDarkMat);
        leg.position.set(0.04, -0.39, z * 0.85);
        group.add(leg);
      });

      // Nameplate plaque (CanvasTexture)
      const npMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: makeNameplateTexture(),
          metalness: 0.55,
          roughness: 0.32,
        })
      );
      const nameplate = addMesh(new THREE.PlaneGeometry(0.38, 0.19), npMat, 0);
      nameplate.position.set(-0.02, 0.05, 0.53);
      group.add(nameplate);
      break;
    }

    case 26: {
      // Safety Ventilated Belt Guard (Yellow Powder-Coated Stadium Enclosure)
      const outer = makeStadiumShape(0.62, 0.42);
      const innerCut = makeStadiumShape(0.58, 0.35);
      const holePath = new THREE.Path();
      holePath.setFromPoints(innerCut.getPoints(36).reverse());
      outer.holes.push(holePath);

      const shellRim = addMesh(extrude(outer, 0.34, 0.018, 36), safetyYellowMat);
      group.add(shellRim);

      // Back solid steel wall
      const backPlate = addMesh(extrude(makeStadiumShape(0.62, 0.4), 0.035, 0.01, 36), safetyYellowDarkMat);
      backPlate.position.z = -0.175;
      group.add(backPlate);

      // Front flange bezel rim
      const frontFrameShape = makeStadiumShape(0.63, 0.44);
      const winCut = new THREE.Path();
      const winPts = makeStadiumShape(0.54, 0.25).getPoints(32).reverse();
      winCut.setFromPoints(winPts);
      frontFrameShape.holes.push(winCut);
      const frontBezel = addMesh(extrude(frontFrameShape, 0.04, 0.01, 32), safetyYellowMat);
      frontBezel.position.z = 0.17;
      group.add(frontBezel);

      // Perforated ventilation mesh window (CanvasTexture)
      const ventMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: makeVentMeshTexture(),
          metalness: 0.45,
          roughness: 0.55,
        })
      );
      const ventPanel = addMesh(extrude(makeStadiumShape(0.54, 0.25), 0.02, 0, 32), ventMat, 0);
      ventPanel.position.z = 0.155;
      group.add(ventPanel);

      // Perimeter inspection bolts
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const bx = Math.cos(a) * 0.78 + (Math.cos(a) >= 0 ? 0.12 : -0.12);
        const by = Math.sin(a) * 0.36;
        const b = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6), boltMat);
        b.rotation.x = Math.PI / 2;
        b.position.set(bx, by, 0.2);
        group.add(b);
      }

      // Lower steel mounting L-brackets
      [-0.45, 0.45].forEach((x) => {
        const leg = addMesh(new THREE.BoxGeometry(0.11, 0.24, 0.06), skidSteelMat);
        leg.position.set(x, -0.49, -0.12);
        group.add(leg);
        const foot = addMesh(new THREE.BoxGeometry(0.11, 0.04, 0.18), skidSteelMat);
        foot.position.set(x, -0.59, -0.06);
        group.add(foot);
      });
      break;
    }

    case 27: {
      // Intake Silencer & Pleated Air Filter Assembly
      const baseFlange = addMesh(
        extrude(makeRingShape(0.32, 0.16, 32), 0.055, 0.008),
        machinedSteelMat
      );
      baseFlange.rotation.x = Math.PI / 2;
      baseFlange.position.y = -0.82;
      group.add(baseFlange);

      const neck = addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 28), silencerGreyMat);
      neck.position.y = -0.64;
      group.add(neck);

      // Lower acoustic silencer drum
      const drum = addMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.72, 36), silencerGreyMat);
      drum.position.y = -0.14;
      group.add(drum);
      [-0.48, 0.22].forEach((y) => {
        const band = addMesh(new THREE.TorusGeometry(0.425, 0.022, 10, 36), castIronDarkMat, 0);
        band.rotation.x = Math.PI / 2;
        band.position.y = y;
        group.add(band);
      });

      // Internal pleated paper filter visible between silencer & rain cap
      const filterCore = addMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.38, 28), filterPaperMat);
      filterCore.position.y = 0.42;
      group.add(filterCore);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const pleat = addMesh(new THREE.BoxGeometry(0.024, 0.37, 0.08), filterPaperMat, 0);
        pleat.position.set(Math.cos(a) * 0.33, 0.42, Math.sin(a) * 0.33);
        pleat.rotation.y = -a + Math.PI / 2;
        group.add(pleat);
      }

      // 4 protective cage rods around filter
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const rod = addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 12), chromeSteelMat, 0);
        rod.position.set(Math.cos(a) * 0.41, 0.42, Math.sin(a) * 0.41);
        group.add(rod);
      }

      // Mushroom louvered rain hood cap
      const cap = addMesh(new THREE.CylinderGeometry(0.38, 0.54, 0.19, 36), silencerGreyMat);
      cap.position.y = 0.72;
      group.add(cap);
      const capLip = addMesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 36), castIronDarkMat);
      capLip.position.y = 0.61;
      group.add(capLip);
      break;
    }

    case 28: {
      // Horizontal Chamber-Type Discharge Silencer with Saddles & Flanges
      const body = addMesh(new THREE.CylinderGeometry(0.38, 0.38, 1.38, 36), silencerGreyMat);
      body.rotation.z = Math.PI / 2;
      group.add(body);

      // Dished hemispherical end caps
      [-0.69, 0.69].forEach((x) => {
        const dome = addMesh(
          new THREE.SphereGeometry(0.38, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          silencerGreyMat,
          0
        );
        dome.rotation.z = x > 0 ? -Math.PI / 2 : Math.PI / 2;
        dome.scale.set(1, 0.42, 1);
        dome.position.x = x;
        group.add(dome);
      });

      // Reinforcement hoop ribs
      [-0.45, 0, 0.45].forEach((x) => {
        const hoop = addMesh(new THREE.TorusGeometry(0.39, 0.022, 10, 36), castIronDarkMat, 0);
        hoop.rotation.y = Math.PI / 2;
        hoop.position.x = x;
        group.add(hoop);
      });

      // Inlet & Outlet JIS 10K flanges
      [-0.95, 0.95].forEach((x) => {
        const neck = addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 24), silencerGreyMat);
        neck.rotation.z = Math.PI / 2;
        neck.position.x = x > 0 ? 0.88 : -0.88;
        group.add(neck);

        const flg = addMesh(extrude(makeRingShape(0.26, 0.13, 28), 0.045, 0.008), machinedSteelMat);
        flg.rotation.y = Math.PI / 2;
        flg.position.x = x > 0 ? 1.03 : -1.03;
        group.add(flg);

        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const bolt = addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.075, 6), boltMat);
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(x > 0 ? 1.03 : -1.03, Math.cos(a) * 0.21, Math.sin(a) * 0.21);
          group.add(bolt);
        }
      });

      // Welded saddle support brackets
      [-0.38, 0.38].forEach((x) => {
        const web = addMesh(new THREE.BoxGeometry(0.14, 0.36, 0.56), castIronDarkMat);
        web.position.set(x, -0.34, 0);
        group.add(web);
        const foot = addMesh(new THREE.BoxGeometry(0.22, 0.045, 0.64), skidSteelMat);
        foot.position.set(x, -0.52, 0);
        group.add(foot);
      });

      // Bottom drain plug
      const drain = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 6), brassMat);
      drain.position.set(0, -0.42, 0);
      group.add(drain);
      break;
    }

    case 29: {
      // EPDM Single-Arch Flexible Rubber Expansion Joint with Tie Rods
      const archPts: THREE.Vector2[] = [
        new THREE.Vector2(0.32, -0.42),
        new THREE.Vector2(0.46, -0.42),
        new THREE.Vector2(0.46, -0.26),
        new THREE.Vector2(0.62, -0.14),
        new THREE.Vector2(0.68, 0),
        new THREE.Vector2(0.62, 0.14),
        new THREE.Vector2(0.46, 0.26),
        new THREE.Vector2(0.46, 0.42),
        new THREE.Vector2(0.32, 0.42),
        new THREE.Vector2(0.32, 0.2),
        new THREE.Vector2(0.46, 0),
        new THREE.Vector2(0.32, -0.2),
        new THREE.Vector2(0.32, -0.42),
      ];
      const bellows = addMesh(new THREE.LatheGeometry(archPts, 48), vitonRubberMat, 22);
      bellows.rotation.z = Math.PI / 2;
      group.add(bellows);

      // Twin galvanized steel rotating flanges
      [-0.44, 0.44].forEach((x) => {
        const flg = addMesh(extrude(makeRingShape(0.74, 0.4, 40), 0.09, 0.012), galvSteelMat);
        flg.rotation.y = Math.PI / 2;
        flg.position.x = x;
        group.add(flg);

        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const bolt = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 6), boltMat);
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(x, Math.cos(a) * 0.61, Math.sin(a) * 0.61);
          group.add(bolt);
        }
      });

      // 2 Control tie-rod limiters
      [Math.PI / 4, (Math.PI * 5) / 4].forEach((a) => {
        const ry = Math.cos(a) * 0.84;
        const rz = Math.sin(a) * 0.84;
        const rod = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 1.24, 16), chromeSteelMat, 0);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, ry, rz);
        group.add(rod);
        [-0.5, 0.5].forEach((ex) => {
          const lug = addMesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), galvSteelMat);
          lug.position.set(ex * 0.88, ry * 0.88, rz * 0.88);
          group.add(lug);
          const nut = addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 6), boltMat);
          nut.rotation.z = Math.PI / 2;
          nut.position.set(ex > 0 ? 0.56 : -0.56, ry, rz);
          group.add(nut);
        });
      });
      break;
    }

    case 30: {
      // Protective Accessories Set: Wafer Check Valve + Safety Relief Valve + Pressure Gauge
      const baseRail = addMesh(new THREE.BoxGeometry(1.9, 0.08, 0.44), skidSteelMat);
      baseRail.position.y = -0.46;
      group.add(baseRail);

      // 1) Wafer Dual-Plate Check Valve (Left)
      const cvBody = addMesh(extrude(makeRingShape(0.4, 0.26, 36), 0.18, 0.015), castIronDarkMat);
      cvBody.position.set(-0.62, -0.02, 0);
      group.add(cvBody);
      const pin = addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 12), chromeSteelMat, 0);
      pin.position.set(-0.62, -0.02, 0);
      group.add(pin);
      [-0.08, 0.08].forEach((dx) => {
        const plate = addMesh(new THREE.BoxGeometry(0.14, 0.44, 0.03), machinedSteelMat);
        plate.position.set(-0.62 + dx, -0.02, 0.02);
        plate.rotation.y = dx < 0 ? 0.28 : -0.28;
        group.add(plate);
      });
      const cvEye = addMesh(new THREE.TorusGeometry(0.065, 0.02, 10, 20), boltMat, 0);
      cvEye.position.set(-0.62, 0.45, 0);
      group.add(cvEye);

      // 2) Spring-Loaded Brass Safety Relief Valve (Center)
      const rvBase = addMesh(extrude(makeHexShape(0.18), 0.22, 0.015, 6), brassMat);
      rvBase.rotation.x = Math.PI / 2;
      rvBase.position.set(0.05, -0.31, 0);
      group.add(rvBase);
      const rvChamber = addMesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 24), bronzeMat);
      rvChamber.position.set(0.05, -0.04, 0);
      group.add(rvChamber);
      const rvBonnet = addMesh(new THREE.CylinderGeometry(0.11, 0.15, 0.38, 24), brassMat);
      rvBonnet.position.set(0.05, 0.32, 0);
      group.add(rvBonnet);
      const rvCap = addMesh(new THREE.CylinderGeometry(0.085, 0.11, 0.12, 16), chromeSteelMat);
      rvCap.position.set(0.05, 0.56, 0);
      group.add(rvCap);
      const rvHorn = addMesh(new THREE.CylinderGeometry(0.11, 0.095, 0.26, 20), bronzeMat);
      rvHorn.rotation.z = Math.PI / 2;
      rvHorn.position.set(0.24, -0.02, 0);
      group.add(rvHorn);

      // 3) Glycerine Pressure Gauge Ø100 mm (Right)
      const stem = addMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 16), brassMat);
      stem.position.set(0.68, -0.21, 0);
      group.add(stem);
      const gaugeHex = addMesh(extrude(makeHexShape(0.08), 0.08, 0.008, 6), brassMat);
      gaugeHex.rotation.x = Math.PI / 2;
      gaugeHex.position.set(0.68, -0.1, 0);
      group.add(gaugeHex);
      const gaugeCase = addMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 36), chromeSteelMat);
      gaugeCase.rotation.x = Math.PI / 2;
      gaugeCase.position.set(0.68, 0.22, 0);
      group.add(gaugeCase);
      const dialMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: makeGaugeDialTexture(),
          roughness: 0.35,
          metalness: 0.08,
        })
      );
      const dial = addMesh(new THREE.CircleGeometry(0.245, 36), dialMat, 0);
      dial.position.set(0.68, 0.22, 0.065);
      group.add(dial);
      const lens = addMesh(new THREE.CircleGeometry(0.25, 36), glassMat, 0);
      lens.position.set(0.68, 0.22, 0.072);
      group.add(lens);
      break;
    }

    case 31: {
      // Fabricated UNP Channel Base Frame / Skid with Motor Slide Rails & Isolators
      const L = 1.86;
      const W = 1.18;
      const chH = 0.2;
      const flgW = 0.095;
      const webT = 0.022;

      const addUnpBeamX = (z: number, flip = 1) => {
        const web = addMesh(new THREE.BoxGeometry(L, chH, webT), skidSteelMat);
        web.position.set(0, 0, z);
        group.add(web);
        [chH / 2 - webT / 2, -chH / 2 + webT / 2].forEach((dy) => {
          const flg = addMesh(new THREE.BoxGeometry(L, webT, flgW), skidSteelMat);
          flg.position.set(0, dy, z + (flip * (flgW - webT)) / 2);
          group.add(flg);
        });
      };
      const addUnpBeamZ = (x: number, len = W - 0.04) => {
        const web = addMesh(new THREE.BoxGeometry(webT, chH, len), skidSteelMat);
        web.position.set(x, 0, 0);
        group.add(web);
        [chH / 2 - webT / 2, -chH / 2 + webT / 2].forEach((dy) => {
          const flg = addMesh(new THREE.BoxGeometry(flgW, webT, len), skidSteelMat);
          flg.position.set(x, dy, 0);
          group.add(flg);
        });
      };

      // Outer UNP perimeter
      addUnpBeamX(-W / 2, 1);
      addUnpBeamX(W / 2, -1);
      [-L / 2 + 0.02, -0.36, 0.22, L / 2 - 0.02].forEach((x) => addUnpBeamZ(x));

      // Top steel deck plate sections (blower mount + motor rail bed)
      const blowerPad = addMesh(new THREE.BoxGeometry(0.62, 0.032, W - 0.06), castIronDarkMat);
      blowerPad.position.set(-0.62, chH / 2 + 0.016, 0);
      group.add(blowerPad);

      // Slotted motor slide-base rails + jack tension screws
      [-0.3, 0.3].forEach((z) => {
        const rail = addMesh(new THREE.BoxGeometry(0.76, 0.055, 0.11), machinedSteelMat);
        rail.position.set(0.56, chH / 2 + 0.028, z);
        group.add(rail);
        const screw = addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 12), chromeSteelMat, 0);
        screw.rotation.z = Math.PI / 2;
        screw.position.set(0.95, chH / 2 + 0.028, z);
        group.add(screw);
      });

      // Corner lifting lugs (4x)
      [
        [-L / 2 + 0.12, -W / 2 - 0.02],
        [L / 2 - 0.12, -W / 2 - 0.02],
        [-L / 2 + 0.12, W / 2 + 0.02],
        [L / 2 - 0.12, W / 2 + 0.02],
      ].forEach(([lx, lz]) => {
        const lug = addMesh(extrude(makeRingShape(0.08, 0.032, 20), 0.028, 0.005), safetyYellowMat);
        lug.position.set(lx, chH / 2 + 0.05, lz);
        group.add(lug);
      });

      // 4 Elastomer anti-vibration isolator pads under corners
      [
        [-L / 2 + 0.18, -W / 2 + 0.14],
        [L / 2 - 0.18, -W / 2 + 0.14],
        [-L / 2 + 0.18, W / 2 - 0.14],
        [L / 2 - 0.18, W / 2 - 0.14],
      ].forEach(([px, pz]) => {
        const rubber = addMesh(new THREE.CylinderGeometry(0.09, 0.105, 0.075, 24), vitonRubberMat);
        rubber.position.set(px, -chH / 2 - 0.038, pz);
        group.add(rubber);
        const cap = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.022, 24), boltMat);
        cap.position.set(px, -chH / 2 - 0.082, pz);
        group.add(cap);
      });
      break;
    }

    default: {
      const fallback = addMesh(
        extrude(makeRingShape(0.65, 0.3, 40), 0.25, 0.02),
        machinedSteelMat
      );
      group.add(fallback);
    }
  }

  // Normalize scale cleanly to fit consistent viewer radius (~1.05 units)
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.1);
  const normScale = 1.65 / maxDim;
  group.position.sub(center.multiplyScalar(normScale));
  group.scale.setScalar(normScale);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group,
    edgeLines,
    allMeshes,
    radius: 1.05,
    dispose,
  };
}

// Keep unused import check clean
export { makeFigure8Shape };
