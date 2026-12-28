import * as THREE from 'three';

/**
 * Seeded pseudo-random generator for reproducible museum textures.
 */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Smooth 2D value noise helper using seeded lattice. */
function makeNoise2D(seed: number, gridW: number, gridH: number) {
  const rng = createRng(seed);
  const grid = new Float32Array(gridW * gridH);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const sample = (x: number, y: number): number => {
    const xi = ((Math.floor(x) % gridW) + gridW) % gridW;
    const yi = ((Math.floor(y) % gridH) + gridH) % gridH;
    const x1 = (xi + 1) % gridW;
    const y1 = (yi + 1) % gridH;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = grid[yi * gridW + xi];
    const b = grid[yi * gridW + x1];
    const c = grid[y1 * gridW + xi];
    const d = grid[y1 * gridW + x1];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  return (u: number, v: number, octaves = 4): number => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * sample(u * gridW * freq, v * gridH * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  limestoneMap: THREE.CanvasTexture;
  limestoneBump: THREE.CanvasTexture;
  travertineFacadeMap: THREE.CanvasTexture;
  travertineFacadeBump: THREE.CanvasTexture;
  curtainWallMap: THREE.CanvasTexture;
  curtainWallRough: THREE.CanvasTexture;
  ironGrainBump: THREE.CanvasTexture;
  pedestalStoneMap: THREE.CanvasTexture;
  pedestalStoneBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  earthAlbedo: THREE.CanvasTexture;
  earthRough: THREE.CanvasTexture;
  earthBump: THREE.CanvasTexture;
  earthClouds: THREE.CanvasTexture;
  moonAlbedo: THREE.CanvasTexture;
  moonBump: THREE.CanvasTexture;
  saturnAlbedo: THREE.CanvasTexture;
  saturnRingMap: THREE.CanvasTexture;
  jupiterAlbedo: THREE.CanvasTexture;
  marsAlbedo: THREE.CanvasTexture;
  marsBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create 2D canvas context');
  return [canvas, ctx];
}

/**
 * Generates all museum procedural PBR textures cleanly in code (zero external 404 assets).
 */
export function createMuseumTextures(anisotropy = 4): TextureBundle {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Egyptian weathered limestone blocks (Great Pyramid)
  const [limeC, limeCtx] = makeCanvas(512, 512);
  const [limeBC, limeBCtx] = makeCanvas(512, 512);
  limeCtx.fillStyle = '#c8aa7a';
  limeCtx.fillRect(0, 0, 512, 512);
  limeBCtx.fillStyle = '#909090';
  limeBCtx.fillRect(0, 0, 512, 512);
  const limeRng = createRng(101);
  const rows = 20;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 10 + (r % 3);
    const offset = (r % 2) * (512 / cols / 2);
    for (let c = -1; c <= cols; c++) {
      const w = 512 / cols;
      const x = c * w + offset;
      const shade = 186 + Math.floor((limeRng() - 0.5) * 34);
      const rCol = Math.min(255, shade + 24);
      const gCol = Math.min(255, shade - 2);
      const bCol = Math.max(0, shade - 48);
      limeCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      limeCtx.fillRect(x + 1.5, y + 1.5, w - 3, rowH - 3);
      // subtle course horizontal erosion shadow
      limeCtx.fillStyle = 'rgba(72, 52, 28, 0.24)';
      limeCtx.fillRect(x, y + rowH - 2, w, 2);

      const bumpV = 128 + Math.floor((limeRng() - 0.5) * 70);
      limeBCtx.fillStyle = `rgb(${bumpV},${bumpV},${bumpV})`;
      limeBCtx.fillRect(x + 2, y + 2, w - 4, rowH - 4);
      limeBCtx.strokeStyle = '#383838';
      limeBCtx.lineWidth = 2;
      limeBCtx.strokeRect(x + 1, y + 1, w - 2, rowH - 2);
    }
  }
  const limestoneMap = track(finalizeTexture(limeC, THREE.SRGBColorSpace, anisotropy, 2, 2));
  const limestoneBump = track(finalizeTexture(limeBC, THREE.NoColorSpace, anisotropy, 2, 2));

  // 2. Roman travertine Colosseum arcade texture (with dark recessed arches)
  const [travC, travCtx] = makeCanvas(512, 256);
  const [travBC, travBCtx] = makeCanvas(512, 256);
  travCtx.fillStyle = '#cbb392';
  travCtx.fillRect(0, 0, 512, 256);
  travBCtx.fillStyle = '#d0d0d0';
  travBCtx.fillRect(0, 0, 512, 256);
  const travRng = createRng(202);
  // 4 horizontal travertine stories (top attic solid pilasters, bottom 3 open arcades)
  const archCols = 16;
  const bayW = 512 / archCols;
  for (let tier = 0; tier < 4; tier++) {
    const ty = tier * 64;
    // cornice band
    travCtx.fillStyle = '#dfd0b8';
    travCtx.fillRect(0, ty, 512, 8);
    travCtx.fillStyle = 'rgba(72, 54, 34, 0.35)';
    travCtx.fillRect(0, ty + 8, 512, 4);
    travBCtx.fillStyle = '#f5f5f5';
    travBCtx.fillRect(0, ty, 512, 8);

    if (tier === 0) {
      // Attic tier: pilasters + small rectangular windows
      for (let i = 0; i < archCols; i++) {
        const bx = i * bayW;
        travCtx.fillStyle = '#c4ab89';
        travCtx.fillRect(bx + 2, ty + 14, 5, 48);
        if (i % 2 === 0) {
          travCtx.fillStyle = '#2d241c';
          travCtx.fillRect(bx + bayW * 0.36, ty + 24, bayW * 0.3, 18);
          travBCtx.fillStyle = '#303030';
          travBCtx.fillRect(bx + bayW * 0.36, ty + 24, bayW * 0.3, 18);
        }
      }
    } else {
      for (let i = 0; i < archCols; i++) {
        const bx = i * bayW;
        // weathering variation
        const tint = (travRng() - 0.5) * 18;
        travCtx.fillStyle = `rgb(${205 + tint},${180 + tint},${145 + tint})`;
        travCtx.fillRect(bx, ty + 12, bayW, 52);
        // engaged half-column pier
        travCtx.fillStyle = '#dbc8ad';
        travCtx.fillRect(bx + 1, ty + 12, 4, 52);
        // deep shadowed Roman arch opening
        const ax = bx + bayW * 0.5;
        const ar = bayW * 0.31;
        travCtx.fillStyle = '#221a14';
        travCtx.beginPath();
        travCtx.arc(ax, ty + 34, ar, Math.PI, 0, false);
        travCtx.lineTo(ax + ar, ty + 62);
        travCtx.lineTo(ax - ar, ty + 62);
        travCtx.closePath();
        travCtx.fill();
        // arch rim shadow
        travCtx.strokeStyle = 'rgba(240, 224, 198, 0.65)';
        travCtx.lineWidth = 1.5;
        travCtx.beginPath();
        travCtx.arc(ax, ty + 34, ar + 1, Math.PI, 0, false);
        travCtx.stroke();

        travBCtx.fillStyle = '#181818';
        travBCtx.beginPath();
        travBCtx.arc(ax, ty + 34, ar, Math.PI, 0, false);
        travBCtx.lineTo(ax + ar, ty + 62);
        travBCtx.lineTo(ax - ar, ty + 62);
        travBCtx.closePath();
        travBCtx.fill();
      }
    }
  }
  const travertineFacadeMap = track(finalizeTexture(travC, THREE.SRGBColorSpace, anisotropy, 2, 1));
  const travertineFacadeBump = track(finalizeTexture(travBC, THREE.NoColorSpace, anisotropy, 2, 1));

  // 3. Burj Khalifa architectural glass & brushed aluminum curtain wall
  const [cwC, cwCtx] = makeCanvas(256, 512);
  const [cwRC, cwRCtx] = makeCanvas(256, 512);
  const grad = cwCtx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#5a819e');
  grad.addColorStop(0.5, '#78a4c2');
  grad.addColorStop(1, '#3f637d');
  cwCtx.fillStyle = grad;
  cwCtx.fillRect(0, 0, 256, 512);
  cwRCtx.fillStyle = '#282828';
  cwRCtx.fillRect(0, 0, 256, 512);
  const cwRng = createRng(303);
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 256; x += 16) {
      const bright = cwRng();
      cwCtx.fillStyle =
        bright > 0.85
          ? 'rgba(218, 240, 255, 0.35)'
          : bright < 0.2
            ? 'rgba(24, 42, 60, 0.35)'
            : 'rgba(130, 178, 206, 0.14)';
      cwCtx.fillRect(x + 1, y + 1, 14, 6);
    }
    // horizontal spandrel mullion
    cwCtx.fillStyle = '#cbd6df';
    cwCtx.fillRect(0, y, 256, 1.5);
    cwRCtx.fillStyle = '#888888';
    cwRCtx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 16) {
    cwCtx.fillStyle = 'rgba(220, 232, 242, 0.72)';
    cwCtx.fillRect(x, 0, 1.5, 512);
    cwRCtx.fillStyle = '#909090';
    cwRCtx.fillRect(x, 0, 1.5, 512);
  }
  const curtainWallMap = track(finalizeTexture(cwC, THREE.SRGBColorSpace, anisotropy, 1, 3));
  const curtainWallRough = track(finalizeTexture(cwRC, THREE.NoColorSpace, anisotropy, 1, 3));

  // 4. Riveted iron lattice grain bump (Eiffel Tower)
  const [irC, irCtx] = makeCanvas(256, 256);
  irCtx.fillStyle = '#808080';
  irCtx.fillRect(0, 0, 256, 256);
  irCtx.strokeStyle = '#c8c8c8';
  irCtx.lineWidth = 5;
  for (let i = -256; i < 512; i += 32) {
    irCtx.beginPath();
    irCtx.moveTo(i, 0);
    irCtx.lineTo(i + 256, 256);
    irCtx.stroke();
    irCtx.beginPath();
    irCtx.moveTo(i + 256, 0);
    irCtx.lineTo(i, 256);
    irCtx.stroke();
  }
  irCtx.strokeStyle = '#404040';
  irCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) {
    irCtx.beginPath();
    irCtx.moveTo(0, y);
    irCtx.lineTo(256, y);
    irCtx.stroke();
  }
  const ironGrainBump = track(finalizeTexture(irC, THREE.NoColorSpace, anisotropy, 2, 4));

  // 5. Museum pedestal fluted dark obsidian / slate stone
  const [psC, psCtx] = makeCanvas(512, 256);
  const [psBC, psBCtx] = makeCanvas(512, 256);
  psCtx.fillStyle = '#252830';
  psCtx.fillRect(0, 0, 512, 256);
  psBCtx.fillStyle = '#808080';
  psBCtx.fillRect(0, 0, 512, 256);
  const psRng = createRng(505);
  for (let i = 0; i < 64; i++) {
    const x = i * 8;
    const g = psCtx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0, '#181a20');
    g.addColorStop(0.5, '#30343e');
    g.addColorStop(1, '#181a20');
    psCtx.fillStyle = g;
    psCtx.fillRect(x, 0, 8, 256);

    const gb = psBCtx.createLinearGradient(x, 0, x + 8, 0);
    gb.addColorStop(0, '#3a3a3a');
    gb.addColorStop(0.5, '#d8d8d8');
    gb.addColorStop(1, '#3a3a3a');
    psBCtx.fillStyle = gb;
    psBCtx.fillRect(x, 0, 8, 256);
  }
  for (let s = 0; s < 180; s++) {
    psCtx.fillStyle = `rgba(255,255,255,${psRng() * 0.03})`;
    psCtx.fillRect(psRng() * 512, psRng() * 256, 2 + psRng() * 14, 1);
  }
  const pedestalStoneMap = track(finalizeTexture(psC, THREE.SRGBColorSpace, anisotropy, 2, 1));
  const pedestalStoneBump = track(finalizeTexture(psBC, THREE.NoColorSpace, anisotropy, 2, 1));

  // 6. Soft radial contact shadow disc
  const [csC, csCtx] = makeCanvas(256, 256);
  const csGrad = csCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  csGrad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  csGrad.addColorStop(0.8, 'rgba(0,0,0,0.08)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = track(finalizeTexture(csC, THREE.SRGBColorSpace, 1));

  // 7. Earth equirectangular albedo, ocean/land roughness, relief bump, clouds
  const eW = 512;
  const eH = 256;
  const [eaC, eaCtx] = makeCanvas(eW, eH);
  const [erC, erCtx] = makeCanvas(eW, eH);
  const [ebC, ebCtx] = makeCanvas(eW, eH);
  const [ecC, ecCtx] = makeCanvas(eW, eH);
  const eaImg = eaCtx.createImageData(eW, eH);
  const erImg = erCtx.createImageData(eW, eH);
  const ebImg = ebCtx.createImageData(eW, eH);
  const ecImg = ecCtx.createImageData(eW, eH);
  const earthNoise = makeNoise2D(707, 16, 8);
  const earthDetail = makeNoise2D(719, 32, 16);
  const cloudNoise = makeNoise2D(733, 18, 9);

  for (let y = 0; y < eH; y++) {
    const v = y / eH;
    const lat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 pole
    for (let x = 0; x < eW; x++) {
      const u = x / eW;
      const idx = (y * eW + x) * 4;
      const n = earthNoise(u, v, 5) * 0.72 + earthDetail(u, v, 3) * 0.28;
      // Shape recognizable macro continental mass distribution
      const continentBias =
        0.16 * Math.sin((u - 0.14) * Math.PI * 2) * Math.cos((v - 0.35) * Math.PI * 1.4) +
        0.14 * Math.cos((u - 0.62) * Math.PI * 2.2) * (1 - lat * 0.4) +
        (lat > 0.84 ? 0.35 : 0);
      const elev = n + continentBias;

      let rr = 0, gg = 0, bb = 0, rough = 52, bump = 80;
      if (lat > 0.87 + (n - 0.5) * 0.1) {
        // polar ice cap
        rr = 236; gg = 242; bb = 248; rough = 185; bump = 175;
      } else if (elev < 0.57) {
        // deep to shallow bathymetry ocean
        const depth = Math.max(0, Math.min(1, (0.57 - elev) / 0.28));
        rr = Math.round(28 - depth * 18);
        gg = Math.round(108 - depth * 56);
        bb = Math.round(168 - depth * 42);
        rough = 48; // glossy water specular highlight!
        bump = 60;
      } else {
        // land biomes (forest -> savanna -> arid desert -> alpine peak)
        const h = Math.min(1, (elev - 0.57) / 0.32);
        const aridity = earthDetail(u + 0.31, v + 0.17, 3) * (1 - Math.abs(lat - 0.32) * 2.0);
        if (h > 0.74) {
          rr = 198; gg = 192; bb = 186;
        } else if (aridity > 0.42 && lat < 0.58) {
          rr = 188; gg = 160; bb = 108;
        } else {
          rr = Math.round(48 + h * 76 + lat * 28);
          gg = Math.round(108 + h * 34 - lat * 12);
          bb = Math.round(44 + h * 26);
        }
        rough = 212; // matte land contrast
        bump = Math.round(125 + h * 125);
      }

      eaImg.data[idx] = rr;
      eaImg.data[idx + 1] = gg;
      eaImg.data[idx + 2] = bb;
      eaImg.data[idx + 3] = 255;

      erImg.data[idx] = erImg.data[idx + 1] = erImg.data[idx + 2] = rough;
      erImg.data[idx + 3] = 255;

      ebImg.data[idx] = ebImg.data[idx + 1] = ebImg.data[idx + 2] = bump;
      ebImg.data[idx + 3] = 255;

      const cn = cloudNoise(u + 0.08 * Math.sin(v * Math.PI * 5), v, 4);
      const ca = Math.max(0, Math.min(1, (cn - 0.53) / 0.24));
      ecImg.data[idx] = 248;
      ecImg.data[idx + 1] = 251;
      ecImg.data[idx + 2] = 255;
      ecImg.data[idx + 3] = Math.round(ca * 205);
    }
  }
  eaCtx.putImageData(eaImg, 0, 0);
  erCtx.putImageData(erImg, 0, 0);
  ebCtx.putImageData(ebImg, 0, 0);
  ecCtx.putImageData(ecImg, 0, 0);
  const earthAlbedo = track(finalizeTexture(eaC, THREE.SRGBColorSpace, anisotropy));
  const earthRough = track(finalizeTexture(erC, THREE.NoColorSpace, anisotropy));
  const earthBump = track(finalizeTexture(ebC, THREE.NoColorSpace, anisotropy));
  const earthClouds = track(finalizeTexture(ecC, THREE.SRGBColorSpace, anisotropy));

  // 8. Cratered Moon map & bump
  const [mC, mCtx] = makeCanvas(256, 128);
  const [mBC, mBCtx] = makeCanvas(256, 128);
  const moonNoise = makeNoise2D(808, 12, 6);
  const mImg = mCtx.createImageData(256, 128);
  const mBImg = mBCtx.createImageData(256, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 256; x++) {
      const idx = (y * 256 + x) * 4;
      const n = moonNoise(x / 256, y / 128, 4);
      const v = Math.round(115 + n * 85);
      mImg.data[idx] = v;
      mImg.data[idx + 1] = Math.round(v * 0.99);
      mImg.data[idx + 2] = Math.round(v * 0.96);
      mImg.data[idx + 3] = 255;
      mBImg.data[idx] = mBImg.data[idx + 1] = mBImg.data[idx + 2] = Math.round(n * 220);
      mBImg.data[idx + 3] = 255;
    }
  }
  mCtx.putImageData(mImg, 0, 0);
  mBCtx.putImageData(mBImg, 0, 0);
  const moonRng = createRng(821);
  for (let c = 0; c < 45; c++) {
    const cx = moonRng() * 256;
    const cy = 12 + moonRng() * 104;
    const cr = 2 + moonRng() * 9;
    mCtx.fillStyle = 'rgba(78, 76, 74, 0.45)';
    mCtx.beginPath();
    mCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.strokeStyle = 'rgba(220, 218, 212, 0.4)';
    mCtx.lineWidth = 1;
    mCtx.stroke();
    mBCtx.fillStyle = '#303030';
    mBCtx.beginPath();
    mBCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    mBCtx.fill();
    mBCtx.strokeStyle = '#ececec';
    mBCtx.lineWidth = 1.5;
    mBCtx.stroke();
  }
  const moonAlbedo = track(finalizeTexture(mC, THREE.SRGBColorSpace, anisotropy));
  const moonBump = track(finalizeTexture(mBC, THREE.NoColorSpace, anisotropy));

  // 9. Saturn pale gold atmospheric bands + radial Cassini ring texture
  const [saC, saCtx] = makeCanvas(512, 256);
  const saturnNoise = makeNoise2D(909, 10, 14);
  for (let y = 0; y < 256; y++) {
    const v = y / 256;
    const band =
      Math.sin(v * Math.PI * 14) * 0.4 +
      Math.sin(v * Math.PI * 30 + 1.2) * 0.22 +
      Math.cos(v * Math.PI * 6) * 0.28;
    const polar = Math.abs(v - 0.5) * 2;
    const rCol = Math.round(218 + band * 18 - polar * 42);
    const gCol = Math.round(196 + band * 16 - polar * 32);
    const bCol = Math.round(146 + band * 14 - polar * 12);
    saCtx.fillStyle = `rgb(${Math.min(255, Math.max(0, rCol))},${Math.min(255, Math.max(0, gCol))},${Math.min(255, Math.max(0, bCol))})`;
    saCtx.fillRect(0, y, 512, 1);
  }
  for (let s = 0; s < 140; s++) {
    const y = (s / 140) * 256;
    saCtx.fillStyle = `rgba(255,244,218,${saturnNoise(s * 0.05, y / 256, 2) * 0.1})`;
    saCtx.fillRect(0, y, 512, 2);
  }
  const saturnAlbedo = track(finalizeTexture(saC, THREE.SRGBColorSpace, anisotropy));

  // Radial ring texture (X = normalized radius inner -> outer)
  const [srC, srCtx] = makeCanvas(512, 8);
  const srRng = createRng(947);
  for (let x = 0; x < 512; x++) {
    const t = x / 511; // 0 inner C ring -> 1 outer F ring
    let alpha = 0;
    let rr = 216, gg = 198, bb = 160;
    if (t < 0.06) {
      alpha = 0;
    } else if (t < 0.24) {
      // C ring (crepe, faint dusky gold)
      alpha = 0.22 + (t - 0.06) * 0.7;
      rr = 164; gg = 152; bb = 132;
    } else if (t < 0.61) {
      // B ring (bright dense icy bands)
      const ripple = 0.85 + 0.15 * Math.sin(t * 210) + (srRng() - 0.5) * 0.1;
      alpha = Math.min(0.95, (0.72 + Math.sin((t - 0.24) * 14) * 0.16) * ripple);
      rr = 236; gg = 220; bb = 182;
    } else if (t < 0.675) {
      // Cassini Division (iconic dark gap!)
      alpha = 0.06;
      rr = 90; gg = 84; bb = 72;
    } else if (t < 0.94) {
      // A ring + Encke gap around 0.88
      const encke = t > 0.87 && t < 0.89 ? 0.12 : 1;
      alpha = (0.58 + 0.12 * Math.sin(t * 170)) * encke;
      rr = 214; gg = 198; bb = 168;
    } else if (t > 0.96 && t < 0.985) {
      // narrow F ring
      alpha = 0.34;
      rr = 225; gg = 210; bb = 182;
    }
    srCtx.fillStyle = `rgba(${rr},${gg},${bb},${alpha.toFixed(3)})`;
    srCtx.fillRect(x, 0, 1, 8);
  }
  const saturnRingMap = track(finalizeTexture(srC, THREE.SRGBColorSpace, anisotropy));
  saturnRingMap.wrapS = THREE.ClampToEdgeWrapping;
  saturnRingMap.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Jupiter turbulent equatorial bands + Great Red Spot
  const [juC, juCtx] = makeCanvas(512, 256);
  const jupNoise = makeNoise2D(1013, 18, 12);
  const juImg = juCtx.createImageData(512, 256);
  for (let y = 0; y < 256; y++) {
    const v = y / 256;
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const swirl = (jupNoise(u * 1.5, v, 3) - 0.5) * 0.055;
      const b = v + swirl;
      const zone = Math.sin(b * Math.PI * 12) * 0.5 + 0.5;
      const sub = Math.sin(b * Math.PI * 26 + u * 6.28318) * 0.18;
      const t = Math.max(0, Math.min(1, zone + sub));
      // Blend cream zones & ochre-terracotta belts
      let rr = Math.round(168 + t * 66);
      let gg = Math.round(112 + t * 94);
      let bb = Math.round(74 + t * 98);
      // Great Red Spot at south tropical belt (v ~ 0.62, u ~ 0.36)
      const dx = (u - 0.36) / 0.072;
      const dy = (v - 0.62) / 0.048;
      const dist = dx * dx + dy * dy;
      if (dist < 1) {
        const spot = Math.pow(1 - dist, 0.7);
        const vortex = 0.5 + 0.5 * Math.sin(Math.sqrt(dist) * 14);
        rr = Math.round(rr * (1 - spot) + (196 + vortex * 28) * spot);
        gg = Math.round(gg * (1 - spot) + (82 + vortex * 20) * spot);
        bb = Math.round(bb * (1 - spot) + (56 + vortex * 14) * spot);
      }
      const polar = Math.pow(Math.abs(v - 0.5) * 2, 2.2);
      rr = Math.round(rr * (1 - polar * 0.35) + 112 * polar * 0.35);
      gg = Math.round(gg * (1 - polar * 0.35) + 104 * polar * 0.35);
      bb = Math.round(bb * (1 - polar * 0.35) + 96 * polar * 0.35);
      const idx = (y * 512 + x) * 4;
      juImg.data[idx] = rr;
      juImg.data[idx + 1] = gg;
      juImg.data[idx + 2] = bb;
      juImg.data[idx + 3] = 255;
    }
  }
  juCtx.putImageData(juImg, 0, 0);
  const jupiterAlbedo = track(finalizeTexture(juC, THREE.SRGBColorSpace, anisotropy));

  // 11. Mars iron-oxide regolith + polar caps + Valles Marineris canyon
  const [maC, maCtx] = makeCanvas(512, 256);
  const [maBC, maBCtx] = makeCanvas(512, 256);
  const marsNoise = makeNoise2D(1103, 18, 9);
  const marsDetail = makeNoise2D(1117, 32, 16);
  const maImg = maCtx.createImageData(512, 256);
  const maBImg = maBCtx.createImageData(512, 256);
  for (let y = 0; y < 256; y++) {
    const v = y / 256;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const n = marsNoise(u, v, 5) * 0.7 + marsDetail(u, v, 3) * 0.3;
      const idx = (y * 512 + x) * 4;
      let rr = 0, gg = 0, bb = 0, bump = Math.round(n * 220);

      // Valles Marineris equatorial scar
      const vx = Math.abs(u - 0.45);
      const vy = Math.abs(v - 0.54 + Math.sin(u * 14) * 0.012);
      const canyon = vx < 0.14 && vy < 0.022 ? 1 - vy / 0.022 : 0;

      if (lat > 0.89 + (n - 0.5) * 0.08) {
        rr = 232; gg = 224; bb = 216; bump = 195;
      } else {
        const basalt = n < 0.44 ? (0.44 - n) * 2.2 : 0;
        rr = Math.round(196 - basalt * 82 - canyon * 65 + (n - 0.5) * 34);
        gg = Math.round(104 - basalt * 52 - canyon * 44 + (n - 0.5) * 24);
        bb = Math.round(68 - basalt * 34 - canyon * 28 + (n - 0.5) * 18);
        bump = Math.max(0, Math.round(bump - canyon * 110));
      }
      maImg.data[idx] = Math.min(255, Math.max(0, rr));
      maImg.data[idx + 1] = Math.min(255, Math.max(0, gg));
      maImg.data[idx + 2] = Math.min(255, Math.max(0, bb));
      maImg.data[idx + 3] = 255;

      maBImg.data[idx] = maBImg.data[idx + 1] = maBImg.data[idx + 2] = bump;
      maBImg.data[idx + 3] = 255;
    }
  }
  maCtx.putImageData(maImg, 0, 0);
  maBCtx.putImageData(maBImg, 0, 0);
  const marsAlbedo = track(finalizeTexture(maC, THREE.SRGBColorSpace, anisotropy));
  const marsBump = track(finalizeTexture(maBC, THREE.NoColorSpace, anisotropy));

  return {
    limestoneMap,
    limestoneBump,
    travertineFacadeMap,
    travertineFacadeBump,
    curtainWallMap,
    curtainWallRough,
    ironGrainBump,
    pedestalStoneMap,
    pedestalStoneBump,
    contactShadowMap,
    earthAlbedo,
    earthRough,
    earthBump,
    earthClouds,
    moonAlbedo,
    moonBump,
    saturnAlbedo,
    saturnRingMap,
    jupiterAlbedo,
    marsAlbedo,
    marsBump,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}
