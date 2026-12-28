import * as THREE from 'three';
import type { TextureBundle } from '../textures';

export interface PedestalAssembly {
  group: THREE.Group;
  deckTopY: number;
  widthRing: THREE.Mesh;
  dispose: () => void;
}

/**
 * Sculpted museum gallery pedestal using LatheGeometry profile, fluted obsidian stone waist,
 * brushed champagne-brass collar trims, recessed slate display deck, and soft contact shadow disc.
 */
export function buildMuseumPedestal(
  textures: TextureBundle,
  topRadius = 0.68,
  height = 0.72,
): PedestalAssembly {
  const group = new THREE.Group();
  group.name = 'Museum Pedestal';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.pedestalStoneMap,
    bumpMap: textures.pedestalStoneBump,
    bumpScale: 0.015,
    roughness: 0.62,
    metalness: 0.14,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xcfb17b,
    metalness: 0.88,
    roughness: 0.24,
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.55,
    metalness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Stepped classical-modern architectural plinth profile
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(topRadius * 0.74, 0.0),
    new THREE.Vector2(topRadius * 0.74, height * 0.08),
    new THREE.Vector2(topRadius * 0.62, height * 0.12),
    new THREE.Vector2(topRadius * 0.52, height * 0.18),
    new THREE.Vector2(topRadius * 0.48, height * 0.78),
    new THREE.Vector2(topRadius * 0.64, height * 0.88),
    new THREE.Vector2(topRadius * 1.02, height * 0.92),
    new THREE.Vector2(topRadius * 1.02, height * 0.985),
    new THREE.Vector2(topRadius * 0.98, height),
    new THREE.Vector2(0.0, height),
  ];

  const baseGeo = new THREE.LatheGeometry(profile, 48);
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Brushed brass waist collar & upper crown bezel ring
  const lowerRing = new THREE.Mesh(
    new THREE.TorusGeometry(topRadius * 0.56, 0.011, 10, 64),
    brassMat,
  );
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = height * 0.16;
  group.add(lowerRing);

  const upperRing = new THREE.Mesh(
    new THREE.TorusGeometry(topRadius * 1.01, 0.013, 12, 72),
    brassMat,
  );
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = height * 0.978;
  group.add(upperRing);

  // Recessed matte slate specimen deck slightly above crown for zero Z-fighting
  const deckDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius * 0.94, topRadius * 0.94, 0.008, 64),
    deckMat,
  );
  const deckTopY = height + 0.006;
  deckDisk.position.y = height + 0.002;
  deckDisk.receiveShadow = true;
  group.add(deckDisk);

  // Subtle concentric engraved brass scale reticle on deck
  const widthRing = new THREE.Mesh(
    new THREE.RingGeometry(topRadius * 0.86, topRadius * 0.875, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd4b67e,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  widthRing.rotation.x = -Math.PI / 2;
  widthRing.position.y = deckTopY + 0.002;
  group.add(widthRing);

  // Warm museum gallery under-rim accent glow ring
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(topRadius * 0.9, topRadius * 1.03, 64),
    new THREE.MeshBasicMaterial({
      color: 0xf5dfb0,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = height * 0.92;
  group.add(glowRing);

  // Soft floor contact shadow disc beneath pedestal
  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(topRadius * 2.4, topRadius * 2.4),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = 0.005;
  group.add(floorShadow);

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, deckTopY, widthRing, dispose };
}

/**
 * Refined architectural human silhouette figure normalized to height = 1.0 (1.75 m real).
 */
export function buildHumanScaleFigure(): THREE.Group {
  const fig = new THREE.Group();
  fig.name = 'Human Scale Reference (1.75 m)';

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6c88a,
    emissive: 0x3a2a12,
    emissiveIntensity: 0.35,
    metalness: 0.85,
    roughness: 0.25,
  });

  // Base disc marker so even at tiny architectural scales the visitor spots the figure easily
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.06, 16),
    brassMat,
  );
  baseDisc.position.y = 0.03;
  fig.add(baseDisc);

  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.48, 10),
    brassMat,
  );
  legs.position.y = 0.27;
  fig.add(legs);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.105, 0.34, 10),
    brassMat,
  );
  torso.position.y = 0.66;
  fig.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), brassMat);
  head.position.y = 0.905;
  fig.add(head);

  return fig;
}

/**
 * Miniature Earth true-scale comparison orb mounted on a slender brass pin.
 */
export function buildEarthReferenceOrb(textures: TextureBundle): {
  group: THREE.Group;
  orb: THREE.Mesh;
  stem: THREE.Mesh;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Earth Scale Reference (12,742 km)';

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4b67e,
    metalness: 0.86,
    roughness: 0.28,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.042, 0.012, 20),
    brassMat,
  );
  base.position.y = 0.006;
  group.add(base);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.28, 8),
    brassMat,
  );
  stem.position.y = 0.145;
  group.add(stem);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 28, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.earthAlbedo,
      roughnessMap: textures.earthRough,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  orb.position.y = 0.28;
  group.add(orb);

  return {
    group,
    orb,
    stem,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    },
  };
}

/**
 * Optional gallery backdrops toggled by the visitor:
 *  - 'room': open passthrough / XR Blocks simulated room (default AR experience!)
 *  - 'obsidian': sculptural architectural dark rotunda with curved gallery ribs & overhead oculus
 *  - 'cosmic': deep planetarium starfield dome with instanced stars
 */
export function buildGalleryBackdrops(): {
  obsidianGroup: THREE.Group;
  cosmicGroup: THREE.Group;
  dispose: () => void;
} {
  // 1. Obsidian Architectural Rotunda (drawn behind all exhibits with depthWrite=false on outer shell)
  const obsidianGroup = new THREE.Group();
  obsidianGroup.name = 'Obsidian Gallery Rotunda';
  obsidianGroup.renderOrder = -20;

  const wallMat = new THREE.MeshBasicMaterial({
    color: 0x0e1118,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const wallBandMat = new THREE.MeshStandardMaterial({
    color: 0x161b25,
    roughness: 0.85,
    metalness: 0.12,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x12161f,
    roughness: 0.58,
    metalness: 0.16,
    depthWrite: false,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x222836,
    roughness: 0.55,
    metalness: 0.32,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a96e,
    metalness: 0.85,
    roughness: 0.28,
  });

  // Seamless upper sky dome behind the gallery rotunda
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(18, 32, 16),
    wallMat,
  );
  dome.renderOrder = -25;
  obsidianGroup.add(dome);

  // Subtle curved architectural gallery wall cylinder encircling the exhibit hall
  const wallCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.5, 5.4, 48, 1, true),
    wallBandMat,
  );
  wallCyl.position.y = 2.6;
  wallCyl.renderOrder = -22;
  obsidianGroup.add(wallCyl);

  // Warm brass dado rail & top cornice rings on the gallery wall
  for (const ry of [0.85, 5.15]) {
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(8.42, 0.032, 8, 64),
      brassMat,
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.y = ry;
    rail.renderOrder = -18;
    obsidianGroup.add(rail);
  }

  // Smooth matte grid floor (PlaneGeometry avoids radial center-fan triangles under camera!)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24, 1, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.renderOrder = -21;
  obsidianGroup.add(floor);

  // Brass gallery compass inlay rings on floor
  for (const r of [1.45, 2.8, 5.2]) {
    const inlay = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.024, 72),
      new THREE.MeshBasicMaterial({
        color: 0xd4b67e,
        transparent: true,
        opacity: r === 1.45 ? 0.36 : 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(0, -0.012, -1.18);
    inlay.renderOrder = -19;
    obsidianGroup.add(inlay);
  }

  // Graceful rotunda pilasters spaced cleanly around perimeter wall
  const ribCount = 12;
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.4, 0.18), ribMat);
    rib.position.set(Math.cos(a) * 8.32, 2.65, Math.sin(a) * 8.32);
    rib.rotation.y = -a + Math.PI / 2;
    rib.renderOrder = -18;
    obsidianGroup.add(rib);
  }

  // Overhead oculus warm sky ring framing the exhibit
  const oculus = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.075, 10, 64),
    brassMat,
  );
  oculus.rotation.x = Math.PI / 2;
  oculus.position.set(0, 5.6, -1.18);
  oculus.renderOrder = -18;
  obsidianGroup.add(oculus);

  const oculusGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.05, 2.58, 48),
    new THREE.MeshBasicMaterial({
      color: 0x26354d,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  oculusGlow.rotation.x = Math.PI / 2;
  oculusGlow.position.set(0, 5.62, -1.18);
  oculusGlow.renderOrder = -19;
  obsidianGroup.add(oculusGlow);

  // 2. Cosmic Starfield Planetarium (outer sky sphere + instanced stars, depthWrite=false)
  const cosmicGroup = new THREE.Group();
  cosmicGroup.name = 'Cosmic Planetarium Dome';
  cosmicGroup.renderOrder = -20;

  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x050811,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 20), skyMat);
  skyDome.renderOrder = -25;
  cosmicGroup.add(skyDome);

  const starGeo = new THREE.OctahedronGeometry(0.055, 0);
  const starMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    depthWrite: false,
  });
  const starCount = 420;
  const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
  stars.renderOrder = -24;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = 14 + rng() * 6;
    dummy.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    );
    const s = 0.4 + rng() * 1.4;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);

    const tint = rng();
    if (tint < 0.25) color.setHex(0xb8d4ff);
    else if (tint > 0.8) color.setHex(0xffdfba);
    else color.setHex(0xffffff);
    stars.setColorAt(i, color);
  }
  stars.instanceMatrix.needsUpdate = true;
  if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
  stars.computeBoundingSphere();
  cosmicGroup.add(stars);

  // Delicate brass celestial floor ring under the pedestal in cosmic mode
  for (const r of [1.15, 2.25]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.018, 72),
      new THREE.MeshBasicMaterial({
        color: 0x99b8e6,
        transparent: true,
        opacity: r === 1.15 ? 0.34 : 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -0.01, -1.18);
    ring.renderOrder = -19;
    cosmicGroup.add(ring);
  }

  const dispose = () => {
    for (const grp of [obsidianGroup, cosmicGroup]) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
  };

  return { obsidianGroup, cosmicGroup, dispose };
}
