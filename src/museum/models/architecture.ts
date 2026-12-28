import * as THREE from 'three';
import type { TextureBundle } from '../textures';

export interface BuiltExhibitModel {
  group: THREE.Group;
  update?: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function trackResources(root: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => materials.add(m));
      } else {
        materials.add(obj.material);
      }
    }
  });
  return () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };
}

/**
 * Eiffel Tower normalized so total height = 1.0 (330 m) and base span = 0.3788 (125 m).
 */
export function buildEiffelTower(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Eiffel Tower';

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0xa07e5b,
    metalness: 0.72,
    roughness: 0.36,
    bumpMap: textures.ironGrainBump,
    bumpScale: 0.008,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x5c4632,
    metalness: 0.78,
    roughness: 0.44,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xc8aa78,
    metalness: 0.65,
    roughness: 0.28,
  });
  const stonePierMat = new THREE.MeshStandardMaterial({
    color: 0xc4b6a0,
    roughness: 0.85,
    metalness: 0.04,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cc,
    emissive: 0xffb84d,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x3b352f,
    roughness: 0.78,
    metalness: 0.14,
  });
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.41, 0.014, 0.41),
    padMat,
  );
  pad.position.y = 0.007;
  pad.receiveShadow = true;
  group.add(pad);

  // 4 masonry piers & curved parabolic corner legs sweeping upward
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const baseHalf = 0.165;
  for (const [cx, cz] of corners) {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.028, 0.068),
      stonePierMat,
    );
    pier.position.set(cx * baseHalf, 0.022, cz * baseHalf);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    // Outer sweeping leg curve
    const outerCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(cx * 0.175, 0.032, cz * 0.175),
      new THREE.Vector3(cx * 0.115, 0.24, cz * 0.115),
      new THREE.Vector3(cx * 0.044, 0.56, cz * 0.044),
      new THREE.Vector3(cx * 0.021, 0.84, cz * 0.021),
    );
    const legGeo = new THREE.TubeGeometry(outerCurve, 26, 0.0135, 8, false);
    const leg = new THREE.Mesh(legGeo, ironMat);
    leg.castShadow = true;
    group.add(leg);

    // Inner chord strut giving iconic Eiffel triangular truss volume
    const innerCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(cx * 0.132, 0.032, cz * 0.132),
      new THREE.Vector3(cx * 0.088, 0.24, cz * 0.088),
      new THREE.Vector3(cx * 0.032, 0.55, cz * 0.032),
      new THREE.Vector3(cx * 0.014, 0.84, cz * 0.014),
    );
    const innerLeg = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, 22, 0.0085, 6, false),
      darkIronMat,
    );
    innerLeg.castShadow = true;
    group.add(innerLeg);

    // Diagonal cross-braces connecting inner & outer chords
    for (let i = 0; i < 10; i++) {
      const t0 = i / 10;
      const t1 = (i + 1) / 10;
      const pA = outerCurve.getPoint(t0);
      const pB = innerCurve.getPoint(t1);
      const len = pA.distanceTo(pB);
      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0032, 0.0032, len, 5),
        darkIronMat,
      );
      brace.position.copy(pA).add(pB).multiplyScalar(0.5);
      brace.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        pB.clone().sub(pA).normalize(),
      );
      group.add(brace);
    }
  }

  // 4 signature semicircular decorative lower arches
  for (let side = 0; side < 4; side++) {
    const archGroup = new THREE.Group();
    const archCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.125, 0.03, 0.145),
      new THREE.Vector3(0, 0.22, 0.122),
      new THREE.Vector3(0.125, 0.03, 0.145),
    );
    const archMesh = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 20, 0.0068, 6, false),
      ironMat,
    );
    archGroup.add(archMesh);
    archGroup.rotation.y = (side * Math.PI) / 2;
    group.add(archGroup);
  }

  // Horizontal lattice ring trusses between legs
  const trussLevels = [
    { y: 0.115, half: 0.132, thick: 0.0045 },
    { y: 0.265, half: 0.095, thick: 0.004 },
    { y: 0.44, half: 0.068, thick: 0.0038 },
    { y: 0.56, half: 0.052, thick: 0.0035 },
    { y: 0.675, half: 0.038, thick: 0.0032 },
    { y: 0.765, half: 0.028, thick: 0.003 },
  ];
  for (const lvl of trussLevels) {
    for (let s = 0; s < 4; s++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(lvl.half * 2, lvl.thick * 1.4, lvl.thick),
        darkIronMat,
      );
      const ang = (s * Math.PI) / 2;
      bar.position.set(
        Math.sin(ang) * lvl.half,
        lvl.y,
        Math.cos(ang) * lvl.half,
      );
      bar.rotation.y = ang;
      group.add(bar);
    }
  }

  // Three viewing decks (1st at 57m -> 0.175, 2nd at 115m -> 0.355, 3rd at 276m -> 0.84)
  const decks = [
    { y: 0.178, w: 0.215, h: 0.024 },
    { y: 0.355, w: 0.135, h: 0.021 },
    { y: 0.842, w: 0.054, h: 0.036 },
  ];
  for (const d of decks) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.w), ironMat);
    slab.position.y = d.y;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(d.w + 0.012, d.h * 0.32, d.w + 0.012),
      deckMat,
    );
    rail.position.y = d.y + d.h * 0.56;
    group.add(rail);
  }

  // Central elevator core
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.024, 0.68, 8),
    darkIronMat,
  );
  core.position.y = 0.51;
  group.add(core);

  // Upper cupola & broadcast spire reaching exact height = 1.0
  const cupola = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.023, 0.048, 12),
    deckMat,
  );
  cupola.position.y = 0.882;
  group.add(cupola);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.01, 0.094, 8),
    ironMat,
  );
  spire.position.y = 0.953;
  spire.castShadow = true;
  group.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 10), beaconMat);
  beacon.position.y = 0.996;
  group.add(beacon);

  return {
    group,
    update: (elapsed) => {
      beaconMat.emissiveIntensity = 1.6 + 0.9 * Math.sin(elapsed * 2.4);
    },
    dispose: trackResources(group),
  };
}

/**
 * Great Pyramid of Giza normalized to height = 1.0 (146.6 m), base = 1.5716 (230.4 m).
 */
export function buildGreatPyramid(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Great Pyramid';

  const baseW = 230.4 / 146.6; // ~1.5716
  const baseRadius = baseW / Math.SQRT2;

  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.limestoneMap,
    bumpMap: textures.limestoneBump,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
  });

  const goldCapstoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf68,
    metalness: 0.92,
    roughness: 0.18,
  });

  const courtStoneMat = new THREE.MeshStandardMaterial({
    color: 0xb69c74,
    roughness: 0.9,
    metalness: 0.02,
  });

  const entranceDarkMat = new THREE.MeshStandardMaterial({
    color: 0x18130e,
    roughness: 0.95,
    metalness: 0.0,
  });

  // Raised Giza temenos paving slab (bottom flush at y = 0)
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(baseW * 1.16, 0.032, baseW * 1.16),
    courtStoneMat,
  );
  court.position.y = 0.016;
  court.receiveShadow = true;
  group.add(court);

  // Main stepped pyramid body (4-sided cone rotated 45 deg so faces align cleanly to axes)
  const mainGeo = new THREE.ConeGeometry(baseRadius * 0.985, 0.88, 4);
  mainGeo.rotateY(Math.PI / 4);
  const mainBody = new THREE.Mesh(mainGeo, limestoneMat);
  mainBody.position.y = 0.032 + 0.44;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Subtle stepped terrace courses echoing actual masonry ledges
  const stepTiers = 5;
  for (let i = 0; i < stepTiers; i++) {
    const t = i / stepTiers;
    const tierW = baseW * (1 - t * 0.78);
    const tierH = 0.04;
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(tierW, tierH, tierW),
      limestoneMat,
    );
    tier.position.y = 0.052 + t * 0.7;
    tier.receiveShadow = true;
    group.add(tier);
  }

  // Polished electrum (gold-silver) pyramidion capstone reaching height = 1.0
  const capGeo = new THREE.ConeGeometry(baseRadius * 0.145, 0.135, 4);
  capGeo.rotateY(Math.PI / 4);
  const capstone = new THREE.Mesh(capGeo, goldCapstoneMat);
  capstone.position.y = 1.0 - 0.135 / 2;
  capstone.castShadow = true;
  group.add(capstone);

  // Recessed North Entrance chevron portal
  const portalFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.095, 0.06),
    courtStoneMat,
  );
  portalFrame.position.set(0, 0.145, baseW * 0.435);
  portalFrame.rotation.x = -0.66;
  group.add(portalFrame);

  const portalVoid = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.055, 0.07),
    entranceDarkMat,
  );
  portalVoid.position.set(0, 0.14, baseW * 0.442);
  portalVoid.rotation.x = -0.66;
  group.add(portalVoid);

  // Subtle Queen's subsidiary satellite pyramid beside eastern edge
  const satGeo = new THREE.ConeGeometry(0.13, 0.15, 4);
  satGeo.rotateY(Math.PI / 4);
  const sat = new THREE.Mesh(satGeo, limestoneMat);
  sat.position.set(baseW * 0.56, 0.032 + 0.075, -baseW * 0.25);
  sat.scale.setScalar(0.7);
  sat.castShadow = true;
  group.add(sat);

  return {
    group,
    dispose: trackResources(group),
  };
}

/**
 * Colosseum normalized to height = 1.0 (48.5 m), plan ellipse 3.897 x 3.216 (189 x 156 m).
 */
export function buildColosseum(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Colosseum';

  const rx = 189 / 48.5 / 2; // ~1.948
  const rz = 156 / 48.5 / 2; // ~1.608
  const wallH = 0.92;

  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.travertineFacadeMap,
    bumpMap: textures.travertineFacadeBump,
    bumpScale: 0.04,
    roughness: 0.78,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const travertineSolid = new THREE.MeshStandardMaterial({
    color: 0xcab28e,
    roughness: 0.84,
    metalness: 0.02,
  });

  const arenaSandMat = new THREE.MeshStandardMaterial({
    color: 0xb89668,
    roughness: 0.92,
    metalness: 0.0,
  });

  const woodHypogeumMat = new THREE.MeshStandardMaterial({
    color: 0x5c4630,
    roughness: 0.88,
    metalness: 0.02,
  });

  const mastMat = new THREE.MeshStandardMaterial({
    color: 0x8b6e4e,
    roughness: 0.72,
    metalness: 0.15,
  });

  // Ground oval plaza pad
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.06, 48),
    travertineSolid,
  );
  plaza.scale.set(rx * 1.07, 1, rz * 1.07);
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Outer intact 4-tier facade (open cylinder scaled elliptically)
  const intactArc = Math.PI * 1.48;
  const outerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, wallH, 48, 1, true, 0.18, intactArc),
    facadeMat,
  );
  outerShell.scale.set(rx, 1, rz);
  outerShell.position.y = 0.06 + wallH / 2;
  outerShell.castShadow = true;
  outerShell.receiveShadow = true;
  group.add(outerShell);

  // Lower intact 3-tier weathered section on the cutaway side (iconic Roman silhouette!)
  const ruinedShell = new THREE.Mesh(
    new THREE.CylinderGeometry(
      1,
      1,
      wallH * 0.62,
      24,
      1,
      true,
      intactArc + 0.18,
      Math.PI * 2 - intactArc,
    ),
    facadeMat,
  );
  ruinedShell.scale.set(rx * 0.96, 1, rz * 0.96);
  ruinedShell.position.y = 0.06 + (wallH * 0.62) / 2;
  ruinedShell.castShadow = true;
  group.add(ruinedShell);

  // Inner concentric tiered seating cavea rings
  const tierSteps = [
    { scale: 0.94, h: 0.74 },
    { scale: 0.85, h: 0.56 },
    { scale: 0.74, h: 0.39 },
    { scale: 0.62, h: 0.23 },
  ];
  for (const step of tierSteps) {
    const ringGeo = new THREE.CylinderGeometry(1, 1, step.h, 48, 1, true);
    const ring = new THREE.Mesh(ringGeo, travertineSolid);
    ring.scale.set(rx * step.scale, 1, rz * step.scale);
    ring.position.y = 0.06 + step.h / 2;
    ring.receiveShadow = true;
    group.add(ring);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.055, 8, 48),
      travertineSolid,
    );
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(rx * step.scale * 0.97, rz * step.scale * 0.97, 0.55);
    rim.position.y = 0.06 + step.h;
    group.add(rim);
  }

  // Arena floor (half sand deck, half exposed hypogeum underground chambers!)
  const arenaFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.08, 40),
    arenaSandMat,
  );
  arenaFloor.scale.set(rx * 0.59, 1, rz * 0.59);
  arenaFloor.position.y = 0.1;
  arenaFloor.receiveShadow = true;
  group.add(arenaFloor);

  for (let i = -3; i <= 3; i++) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(rx * 0.82, 0.055, 0.032),
      woodHypogeumMat,
    );
    wall.position.set(0, 0.145, i * 0.11);
    group.add(wall);
  }

  // Upper cornice ring + velarium timber masts around intact crown
  const mastCount = 20;
  for (let i = 0; i < mastCount; i++) {
    const t = 0.24 + (i / (mastCount - 1)) * (intactArc - 0.12);
    const mx = Math.sin(t) * rx * 1.005;
    const mz = Math.cos(t) * rz * 1.005;
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.016, 0.14, 6),
      mastMat,
    );
    mast.position.set(mx, 0.06 + wallH + 0.01, mz);
    group.add(mast);
  }

  return {
    group,
    dispose: trackResources(group),
  };
}

/**
 * Burj Khalifa normalized to height = 1.0 (828 m), base footprint ~0.20 (165 m).
 */
export function buildBurjKhalifa(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Burj Khalifa';

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.curtainWallMap,
    roughnessMap: textures.curtainWallRough,
    roughness: 0.28,
    metalness: 0.58,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xd0dce5,
    metalness: 0.88,
    roughness: 0.24,
  });

  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x3b444e,
    roughness: 0.72,
    metalness: 0.18,
  });

  const tipBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x99d6ff,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  // Base podium reflecting pool plaza
  const podium = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.128, 0.016, 6),
    plazaMat,
  );
  podium.position.y = 0.008;
  podium.receiveShadow = true;
  group.add(podium);

  // Central hexagonal reinforced core rising continuously to 0.74
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.028, 0.74, 6),
    glassMat,
  );
  core.position.y = 0.386;
  core.castShadow = true;
  group.add(core);

  // Iconic 3-wing spiraling setback lobes rotated 120 deg apart!
  const lobeHeights = [
    [0.14, 0.21, 0.29],
    [0.37, 0.45, 0.52],
    [0.58, 0.65, 0.71],
  ];
  for (let arm = 0; arm < 3; arm++) {
    const angle = (arm * Math.PI * 2) / 3;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = angle;

    // Stepped wing profile along +Z
    const heights = [
      lobeHeights[0][arm],
      lobeHeights[1][arm],
      lobeHeights[2][arm],
    ];
    const radialSpecs = [
      { h: heights[0], depth: 0.095, width: 0.036, offset: 0.048 },
      { h: heights[1], depth: 0.068, width: 0.028, offset: 0.034 },
      { h: heights[2], depth: 0.042, width: 0.021, offset: 0.021 },
    ];
    for (const s of radialSpecs) {
      // Rounded-tip wing extrusion using cylinder + box blend
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(s.width, s.h, s.depth),
        glassMat,
      );
      wing.position.set(0, 0.016 + s.h / 2, s.offset);
      wing.castShadow = true;
      wing.receiveShadow = true;
      armGroup.add(wing);

      const bullnose = new THREE.Mesh(
        new THREE.CylinderGeometry(s.width / 2, s.width / 2, s.h, 12),
        glassMat,
      );
      bullnose.position.set(0, 0.016 + s.h / 2, s.offset + s.depth / 2);
      bullnose.castShadow = true;
      armGroup.add(bullnose);

      // Brushed aluminum horizontal sky-lobby cap collar
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(s.width + 0.004, 0.009, s.depth + 0.008),
        aluminumMat,
      );
      cap.position.set(0, 0.016 + s.h + 0.004, s.offset);
      armGroup.add(cap);
    }

    group.add(armGroup);
  }

  // Telescopic multi-stage spire (top 244m ~ 0.295 of total 828m height)
  const spireStages = [
    { y0: 0.72, y1: 0.82, rBot: 0.016, rTop: 0.011 },
    { y0: 0.82, y1: 0.91, rBot: 0.01, rTop: 0.0065 },
    { y0: 0.91, y1: 0.996, rBot: 0.0055, rTop: 0.0018 },
  ];
  for (const st of spireStages) {
    const h = st.y1 - st.y0;
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(st.rTop, st.rBot, h, 10),
      aluminumMat,
    );
    cone.position.y = st.y0 + h / 2;
    cone.castShadow = true;
    group.add(cone);
  }

  const tipBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.005, 8, 8),
    tipBeaconMat,
  );
  tipBeacon.position.y = 0.997;
  group.add(tipBeacon);

  return {
    group,
    update: (elapsed) => {
      tipBeaconMat.emissiveIntensity = 1.4 + 1.1 * Math.sin(elapsed * 2.8);
    },
    dispose: trackResources(group),
  };
}
