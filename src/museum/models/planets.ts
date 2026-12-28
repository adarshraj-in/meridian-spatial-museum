import * as THREE from 'three';
import type { TextureBundle } from '../textures';
import type { BuiltExhibitModel } from './architecture';

/**
 * Creates a smooth Fresnel atmospheric rim glow shader shell for planets.
 */
function createAtmosphereMaterial(
  colorHex: number,
  intensity = 0.85,
  power = 3.6,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float rim = 1.0 - max(0.0, dot(viewDir, normalize(vNormal)));
        float glow = pow(rim, uPower) * uIntensity;
        gl_FragColor = vec4(uColor * glow, clamp(glow, 0.0, 0.9));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

function createAxisCaliper(radius: number, accentHex: number): THREE.Group {
  const caliper = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.88,
    roughness: 0.28,
  });
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, radius * 2.38, 10),
    brassMat,
  );
  caliper.add(rod);

  // Pole finial beads
  const nCap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), brassMat);
  nCap.position.y = radius * 1.19;
  const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), brassMat);
  sCap.position.y = -radius * 1.19;
  caliper.add(nCap, sCap);

  // Delicate meridian brass ring echoing museum orrery craftsmanship
  const meridian = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.16, 0.0055, 8, 64),
    brassMat,
  );
  caliper.add(meridian);

  return caliper;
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
 * Earth normalized to diameter = 1.0 (radius = 0.5) with 23.4° axial tilt,
 * glossy oceans vs matte land, drifting clouds, blue Fresnel rim, and true-ratio Moon (0.2727×).
 */
export function buildEarth(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Earth';

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(23.44);
  group.add(tiltGroup);

  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.earthAlbedo,
    roughnessMap: textures.earthRough,
    bumpMap: textures.earthBump,
    bumpScale: 0.014,
    roughness: 0.85,
    metalness: 0.04,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 36), globeMat);
  globe.castShadow = true;
  globe.receiveShadow = true;
  tiltGroup.add(globe);

  // Cloud layer slightly above surface
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.earthClouds,
    transparent: true,
    opacity: 0.82,
    roughness: 0.9,
    metalness: 0.0,
    depthWrite: false,
  });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(0.512, 40, 28), cloudMat);
  clouds.renderOrder = 1;
  tiltGroup.add(clouds);

  // Atmospheric Rayleigh Fresnel rim halo
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(0.528, 36, 28),
    createAtmosphereMaterial(0x5ab0ff, 0.95, 3.2),
  );
  atmo.renderOrder = 2;
  tiltGroup.add(atmo);

  tiltGroup.add(createAxisCaliper(0.5, 0xcab07e));

  // Orbiting Moon (exact true diameter ratio 3474 / 12742 = 0.2727)
  const moonPivot = new THREE.Group();
  moonPivot.rotation.x = THREE.MathUtils.degToRad(5.1);
  group.add(moonPivot);

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.0035, 6, 72),
    new THREE.MeshBasicMaterial({
      color: 0x99b8d9,
      transparent: true,
      opacity: 0.32,
    }),
  );
  orbitRing.rotation.x = Math.PI / 2;
  moonPivot.add(orbitRing);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.5 * 0.2727, 28, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.moonAlbedo,
      bumpMap: textures.moonBump,
      bumpScale: 0.015,
      roughness: 0.95,
      metalness: 0.02,
    }),
  );
  moon.position.set(0.92, 0, 0);
  moon.castShadow = true;
  moonPivot.add(moon);

  return {
    group,
    update: (elapsed, dt) => {
      clouds.rotation.y += dt * 0.06;
      moonPivot.rotation.y = elapsed * 0.32 + 0.6;
    },
    dispose: trackResources(group),
  };
}

/**
 * Saturn normalized to equatorial diameter = 1.0 (radius = 0.5), true polar flattening 0.902,
 * axial tilt 26.73°, radial Cassini Division rings (outer span 2.349× planet diameter), and Titan.
 */
export function buildSaturn(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Saturn';

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(26.73);
  group.add(tiltGroup);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 48, 36),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.saturnAlbedo,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  globe.scale.set(1, 0.902, 1); // authentic Saturn oblateness
  globe.castShadow = true;
  globe.receiveShadow = true;
  tiltGroup.add(globe);

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(0.518, 36, 28),
    createAtmosphereMaterial(0xf5dc9d, 0.62, 3.8),
  );
  atmo.scale.set(1, 0.902, 1);
  atmo.renderOrder = 2;
  tiltGroup.add(atmo);

  // RingGeometry with true polar radial UVs so Cassini Division renders crisply!
  const innerR = 0.62;
  const outerR = 1.175;
  const ringGeo = new THREE.RingGeometry(innerR, outerR, 96, 2);
  const pos = ringGeo.attributes.position as THREE.BufferAttribute;
  const uv = ringGeo.attributes.uv as THREE.BufferAttribute;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = Math.sqrt(v3.x * v3.x + v3.y * v3.y);
    const u = (radius - innerR) / (outerR - innerR);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.saturnRingMap,
    transparent: true,
    opacity: 0.96,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rings = new THREE.Mesh(ringGeo, ringMat);
  rings.rotation.x = Math.PI / 2;
  rings.renderOrder = 1;
  tiltGroup.add(rings);

  tiltGroup.add(createAxisCaliper(0.451, 0xd4ba82));

  // Orbiting hazy amber moon Titan
  const titanPivot = new THREE.Group();
  tiltGroup.add(titanPivot);
  const titan = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xdca862,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  titan.position.set(1.26, 0.04, 0);
  titanPivot.add(titan);

  return {
    group,
    update: (elapsed) => {
      titanPivot.rotation.y = elapsed * 0.25 + 1.2;
    },
    dispose: trackResources(group),
  };
}

/**
 * Jupiter normalized to equatorial diameter = 1.0 (radius = 0.5), polar flattening 0.935,
 * Great Red Spot equatorial map, gossamer ring, and Galilean moons (Io, Europa, Ganymede).
 */
export function buildJupiter(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Jupiter';

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(3.13);
  group.add(tiltGroup);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 48, 36),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.jupiterAlbedo,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  globe.scale.set(1, 0.935, 1);
  globe.castShadow = true;
  globe.receiveShadow = true;
  tiltGroup.add(globe);

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(0.518, 36, 28),
    createAtmosphereMaterial(0xe6a873, 0.58, 3.9),
  );
  atmo.scale.set(1, 0.935, 1);
  atmo.renderOrder = 2;
  tiltGroup.add(atmo);

  // Subtle gossamer dust ring
  const gossamer = new THREE.Mesh(
    new THREE.RingGeometry(0.64, 0.76, 64),
    new THREE.MeshBasicMaterial({
      color: 0xbda68a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  gossamer.rotation.x = Math.PI / 2;
  tiltGroup.add(gossamer);

  tiltGroup.add(createAxisCaliper(0.4675, 0xcfa47a));

  // Three Galilean moons at relative aesthetic museum spacing
  const moons: { pivot: THREE.Group; speed: number; phase: number }[] = [];
  const moonSpecs = [
    { r: 0.019, dist: 0.68, color: 0xe6c86e, speed: 0.65, phase: 0.4 }, // Io
    { r: 0.016, dist: 0.8, color: 0xd8dfe6, speed: 0.44, phase: 2.1 }, // Europa
    { r: 0.026, dist: 0.95, color: 0xa69b8e, speed: 0.28, phase: 4.0 }, // Ganymede
  ];
  for (const ms of moonSpecs) {
    const pivot = new THREE.Group();
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(ms.dist, 0.0028, 6, 64),
      new THREE.MeshBasicMaterial({
        color: 0xc9ab88,
        transparent: true,
        opacity: 0.24,
      }),
    );
    orbit.rotation.x = Math.PI / 2;
    pivot.add(orbit);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(ms.r, 14, 12),
      new THREE.MeshStandardMaterial({
        color: ms.color,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    mesh.position.set(ms.dist, 0, 0);
    pivot.add(mesh);
    tiltGroup.add(pivot);
    moons.push({ pivot, speed: ms.speed, phase: ms.phase });
  }

  return {
    group,
    update: (elapsed) => {
      for (const m of moons) {
        m.pivot.rotation.y = elapsed * m.speed + m.phase;
      }
    },
    dispose: trackResources(group),
  };
}

/**
 * Mars normalized to diameter = 1.0 (radius = 0.5), 25.19° axial tilt,
 * polar ice caps, Valles Marineris bump relief, thin amber dust rim, and Phobos moonlet.
 */
export function buildMars(textures: TextureBundle): BuiltExhibitModel {
  const group = new THREE.Group();
  group.name = 'Mars';

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(25.19);
  group.add(tiltGroup);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 48, 36),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.marsAlbedo,
      bumpMap: textures.marsBump,
      bumpScale: 0.022,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  globe.scale.set(1, 0.994, 1);
  globe.castShadow = true;
  globe.receiveShadow = true;
  tiltGroup.add(globe);

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(0.517, 36, 28),
    createAtmosphereMaterial(0xd97b52, 0.56, 3.6),
  );
  atmo.renderOrder = 2;
  tiltGroup.add(atmo);

  tiltGroup.add(createAxisCaliper(0.497, 0xd48e66));

  // Irregular tiny potato-shaped moon Phobos
  const phobosPivot = new THREE.Group();
  tiltGroup.add(phobosPivot);
  const phobosGeo = new THREE.DodecahedronGeometry(0.022, 1);
  phobosGeo.scale(1.28, 0.9, 0.85);
  const phobos = new THREE.Mesh(
    phobosGeo,
    new THREE.MeshStandardMaterial({
      color: 0x8b7668,
      roughness: 0.95,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  phobos.position.set(0.72, 0.02, 0);
  phobosPivot.add(phobos);

  return {
    group,
    update: (elapsed) => {
      phobosPivot.rotation.y = elapsed * 0.55 + 0.8;
    },
    dispose: trackResources(group),
  };
}
