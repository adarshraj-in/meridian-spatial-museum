import type { ExhibitId, ExhibitSpec, ExhibitWing } from '../types';

export const HUMAN_HEIGHT_METERS = 1.75;
export const EARTH_DIAMETER_METERS = 12_742_000;

/**
 * Curated catalog of 8 scale-accurate museum exhibits across Architecture and Planetary wings.
 * All physical dimensions are grounded in authoritative real-world meters.
 */
export const EXHIBITS: readonly ExhibitSpec[] = [
  {
    id: 'eiffel',
    wing: 'architecture',
    name: 'Eiffel Tower',
    subtitle: 'Wrought-Iron Lattice Spire',
    year: '1889',
    location: 'Champ de Mars, Paris',
    accentHex: '#d4a76a',
    realPrimaryMeters: 330,
    realWidthMeters: 125,
    primaryDimensionLabel: 'Height',
    axialTiltDeg: 0,
    defaultHeroMeters: 0.78,
    turntableSpeed: 0.22,
    pivot: 'bottom',
    description:
      'Engineered by Gustave Eiffel’s studio from 18,038 riveted iron parts, its curved parabolic legs channel wind shear directly into four masonry piers.',
    facts: [
      { label: 'Height', value: '330 m' },
      { label: 'Base Span', value: '125 × 125 m' },
      { label: 'Mass', value: '10,100 t' },
      { label: 'Levels', value: '3 Decks' },
    ],
    defaultCompareId: 'pyramid',
  },
  {
    id: 'pyramid',
    wing: 'architecture',
    name: 'Great Pyramid',
    subtitle: 'Pyramid of Khufu',
    year: 'c. 2560 BCE',
    location: 'Giza Plateau, Egypt',
    accentHex: '#e2c07d',
    realPrimaryMeters: 146.6,
    realWidthMeters: 230.4,
    primaryDimensionLabel: 'Height',
    axialTiltDeg: 0,
    defaultHeroMeters: 0.48,
    turntableSpeed: 0.16,
    pivot: 'bottom',
    description:
      'Built from roughly 2.3 million limestone and granite blocks aligned to true north within 0.05 degrees; originally topped by a gleaming electrum capstone.',
    facts: [
      { label: 'Orig. Height', value: '146.6 m' },
      { label: 'Base Width', value: '230.4 m' },
      { label: 'Slope Angle', value: '51.8°' },
      { label: 'Blocks', value: '~2.3M' },
    ],
    defaultCompareId: 'colosseum',
  },
  {
    id: 'colosseum',
    wing: 'architecture',
    name: 'Colosseum',
    subtitle: 'Flavian Amphitheatre',
    year: '80 CE',
    location: 'Rome, Italy',
    accentHex: '#d9bfa0',
    realPrimaryMeters: 48.5,
    realWidthMeters: 189,
    primaryDimensionLabel: 'Height',
    axialTiltDeg: 0,
    defaultHeroMeters: 0.24,
    turntableSpeed: 0.18,
    pivot: 'bottom',
    description:
      'An elliptical travertine and concrete arena engineered for 50,000 spectators, stacked with three vaulted arcade tiers supporting a retractable velarium awning.',
    facts: [
      { label: 'Height', value: '48.5 m' },
      { label: 'Plan Axes', value: '189 × 156 m' },
      { label: 'Capacity', value: '~50,000' },
      { label: 'Arches', value: '240 outer' },
    ],
    defaultCompareId: 'pyramid',
  },
  {
    id: 'burj',
    wing: 'architecture',
    name: 'Burj Khalifa',
    subtitle: 'Supertall Y-Plan Tower',
    year: '2010',
    location: 'Dubai, UAE',
    accentHex: '#8ecae6',
    realPrimaryMeters: 828,
    realWidthMeters: 165,
    primaryDimensionLabel: 'Height',
    axialTiltDeg: 0,
    defaultHeroMeters: 0.88,
    turntableSpeed: 0.2,
    pivot: 'bottom',
    description:
      'Its bundled-tube Y-shaped footprint spirals upward through 27 setbacks to confuse wind vortices, carrying a 244-meter telescopic steel spire into the clouds.',
    facts: [
      { label: 'Height', value: '828 m' },
      { label: 'Floors', value: '163' },
      { label: 'Plan Form', value: 'Trilobe Y' },
      { label: 'Spire', value: '244 m' },
    ],
    defaultCompareId: 'eiffel',
  },
  {
    id: 'earth',
    wing: 'planets',
    name: 'Earth',
    subtitle: 'Terrestrial Ocean World',
    year: '4.54 Ga',
    location: '1.00 AU from Sun',
    accentHex: '#5ca9e6',
    realPrimaryMeters: 12_742_000,
    realWidthMeters: 12_742_000,
    primaryDimensionLabel: 'Diameter',
    axialTiltDeg: 23.44,
    defaultHeroMeters: 0.48,
    turntableSpeed: 0.24,
    pivot: 'center',
    description:
      'A dense silicate-iron world covered 71% by liquid water, shielded by a nitrogen-oxygen atmosphere and accompanied by a stabilizing Moon at 27.3% its width.',
    facts: [
      { label: 'Diameter', value: '12,742 km' },
      { label: 'Axial Tilt', value: '23.4°' },
      { label: 'Day Length', value: '23h 56m' },
      { label: 'Moon Ratio', value: '1 : 3.67' },
    ],
    defaultCompareId: 'mars',
  },
  {
    id: 'saturn',
    wing: 'planets',
    name: 'Saturn',
    subtitle: 'Ringed Gas Giant',
    year: '4.50 Ga',
    location: '9.58 AU from Sun',
    accentHex: '#e6cb91',
    realPrimaryMeters: 116_460_000,
    realWidthMeters: 273_600_000,
    primaryDimensionLabel: 'Diameter',
    axialTiltDeg: 26.73,
    defaultHeroMeters: 0.42,
    turntableSpeed: 0.28,
    pivot: 'center',
    description:
      'Nine times wider than Earth with 10% polar flattening, Saturn is framed by an icy ring system spanning 273,600 km yet averaging only 10 meters thick.',
    facts: [
      { label: 'Diameter', value: '116,460 km' },
      { label: 'Ring Span', value: '273,600 km' },
      { label: 'Axial Tilt', value: '26.7°' },
      { label: 'Day Length', value: '10h 33m' },
    ],
    defaultCompareId: 'earth',
  },
  {
    id: 'jupiter',
    wing: 'planets',
    name: 'Jupiter',
    subtitle: 'Largest Solar Planet',
    year: '4.60 Ga',
    location: '5.20 AU from Sun',
    accentHex: '#d99a6c',
    realPrimaryMeters: 139_820_000,
    realWidthMeters: 139_820_000,
    primaryDimensionLabel: 'Diameter',
    axialTiltDeg: 3.13,
    defaultHeroMeters: 0.56,
    turntableSpeed: 0.34,
    pivot: 'center',
    description:
      'Rapid 9.9-hour rotation shears Jupiter’s ammonia clouds into alternating counter-flowing bands, punctuated by the Great Red Spot anticyclone wider than Earth.',
    facts: [
      { label: 'Diameter', value: '139,820 km' },
      { label: 'vs. Earth', value: '10.97× wide' },
      { label: 'Axial Tilt', value: '3.1°' },
      { label: 'Day Length', value: '9h 55m' },
    ],
    defaultCompareId: 'saturn',
  },
  {
    id: 'mars',
    wing: 'planets',
    name: 'Mars',
    subtitle: 'Arid Iron-Oxide World',
    year: '4.60 Ga',
    location: '1.52 AU from Sun',
    accentHex: '#d4704a',
    realPrimaryMeters: 6_779_000,
    realWidthMeters: 6_779_000,
    primaryDimensionLabel: 'Diameter',
    axialTiltDeg: 25.19,
    defaultHeroMeters: 0.42,
    turntableSpeed: 0.22,
    pivot: 'center',
    description:
      'Half Earth’s diameter yet bearing the Solar System’s tallest volcano (Olympus Mons) and deepest canyon rift (Valles Marineris) beneath a thin CO₂ veil.',
    facts: [
      { label: 'Diameter', value: '6,779 km' },
      { label: 'vs. Earth', value: '0.53× wide' },
      { label: 'Axial Tilt', value: '25.2°' },
      { label: 'Day Length', value: '24h 37m' },
    ],
    defaultCompareId: 'earth',
  },
];

export function getExhibitById(id: ExhibitId): ExhibitSpec {
  const found = EXHIBITS.find((exhibit) => exhibit.id === id);
  if (!found) {
    throw new Error(`Unknown exhibit id: ${id}`);
  }
  return found;
}

export function getExhibitsByWing(wing: ExhibitWing): ExhibitSpec[] {
  return EXHIBITS.filter((exhibit) => exhibit.wing === wing);
}

/**
 * Clamp user scale slider multiplier safely.
 */
export function clampScaleMultiplier(multiplier: number): number {
  if (!Number.isFinite(multiplier)) return 1;
  return Math.max(0.5, Math.min(2.0, multiplier));
}

/**
 * Compute real-world-to-gallery scale factor (displayMeters / realMeters)
 * for a single exhibit at the given UI scale multiplier.
 */
export function computeSingleScaleFactor(
  spec: ExhibitSpec,
  scaleMultiplier = 1,
): number {
  const clamped = clampScaleMultiplier(scaleMultiplier);
  return (spec.defaultHeroMeters * clamped) / spec.realPrimaryMeters;
}

/**
 * Compute a shared exact true-scale factor so two exhibits sit side-by-side
 * on the gallery plinth without exceeding the allotted maximum visual height
 * or horizontal span (for example, Saturn's wide rings or Great Pyramid's broad base).
 */
export function computeComparativeScale(
  primary: ExhibitSpec,
  secondary: ExhibitSpec,
  scaleMultiplier = 1,
  maxDisplayHeight = 0.84,
  maxCombinedSpan = 1.28,
): {
  scaleFactor: number;
  primaryHeightM: number;
  secondaryHeightM: number;
  primaryOffsetX: number;
  secondaryOffsetX: number;
} {
  const clamped = clampScaleMultiplier(scaleMultiplier);
  const tallestReal = Math.max(
    primary.realPrimaryMeters,
    secondary.realPrimaryMeters,
  );
  const combinedRealWidth =
    primary.realWidthMeters + secondary.realWidthMeters;
  const gapMeters = 0.14;

  const heightBoundFactor = (maxDisplayHeight * 0.92) / tallestReal;
  const usableWidth = Math.max(0.4, maxCombinedSpan - gapMeters);
  const widthBoundFactor = usableWidth / combinedRealWidth;

  const baseFactor = Math.min(heightBoundFactor, widthBoundFactor);
  const scaleFactor = baseFactor * clamped;

  const primaryWidthM = primary.realWidthMeters * scaleFactor;
  const secondaryWidthM = secondary.realWidthMeters * scaleFactor;
  const totalWidth = primaryWidthM + gapMeters + secondaryWidthM;

  return {
    scaleFactor,
    primaryHeightM: primary.realPrimaryMeters * scaleFactor,
    secondaryHeightM: secondary.realPrimaryMeters * scaleFactor,
    primaryOffsetX: -totalWidth / 2 + primaryWidthM / 2,
    secondaryOffsetX: totalWidth / 2 - secondaryWidthM / 2,
  };
}

/**
 * Format a physical-to-model ratio nicely (e.g. "1 : 420", "1 : 26.5M", "1 : 277M").
 */
export function formatScaleRatio(scaleFactor: number): string {
  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) return '1 : —';
  const denom = 1 / scaleFactor;
  if (denom >= 1_000_000_000) {
    return `1 : ${(denom / 1_000_000_000).toFixed(2)}B`;
  }
  if (denom >= 1_000_000) {
    const millions = denom / 1_000_000;
    return `1 : ${millions >= 100 ? Math.round(millions) : millions.toFixed(1)}M`;
  }
  if (denom >= 10_000) {
    return `1 : ${Math.round(denom / 1000)}k`;
  }
  if (denom >= 100) {
    return `1 : ${Math.round(denom).toLocaleString('en-US')}`;
  }
  return `1 : ${denom.toFixed(1)}`;
}

/**
 * Format real-world dimensions cleanly for museum calipers and placards.
 */
export function formatPhysicalDimension(meters: number): string {
  if (meters >= 1000) {
    const km = meters / 1000;
    return km >= 100
      ? `${Math.round(km).toLocaleString('en-US')} km`
      : `${km.toFixed(1)} km`;
  }
  if (meters >= 10) {
    return `${meters % 1 === 0 ? meters.toFixed(0) : meters.toFixed(1)} m`;
  }
  return `${meters.toFixed(2)} m`;
}

/**
 * Compute readable scale-reference metadata (human silhouette or Earth orb).
 */
export function computeScaleReference(
  spec: ExhibitSpec,
  scaleFactor: number,
): {
  kind: 'human' | 'earth';
  displaySizeM: number;
  visible: boolean;
  note: string;
} {
  if (spec.wing === 'architecture') {
    const rawHeight = HUMAN_HEIGHT_METERS * scaleFactor;
    // Keep the figure visible at a subtle museum-indicator minimum while disclosing exaggeration if tiny
    const visible = true;
    const isExact = rawHeight >= 0.004;
    const heightMm = rawHeight * 1000;
    return {
      kind: 'human',
      displaySizeM: isExact ? rawHeight : 0.022,
      visible,
      note: isExact
        ? `1.75 m figure = ${heightMm.toFixed(1)} mm at scale`
        : `Burj/tower scale marker (${heightMm.toFixed(2)} mm real)`,
    };
  }

  const rawEarthDiam = EARTH_DIAMETER_METERS * scaleFactor;
  const earthMultiple = spec.realPrimaryMeters / EARTH_DIAMETER_METERS;
  return {
    kind: 'earth',
    displaySizeM: Math.max(0.018, rawEarthDiam),
    visible: spec.id !== 'earth',
    note:
      spec.id === 'earth'
        ? 'Moon shown at true 1 : 3.67 diameter ratio'
        : `${spec.name} is ${earthMultiple.toFixed(2)}× Earth’s diameter`,
  };
}

/**
 * Cycle exhibit IDs inside the active wing cleanly with wrap-around.
 */
export function cycleExhibitId(
  currentId: ExhibitId,
  wing: ExhibitWing,
  delta: number,
): ExhibitId {
  const list = getExhibitsByWing(wing);
  const idx = list.findIndex((item) => item.id === currentId);
  const start = idx === -1 ? 0 : idx;
  const next = (start + delta + list.length) % list.length;
  return list[next].id;
}

/**
 * Return the preferred comparison partner guaranteed to differ from `activeId`
 * and reside in the same wing so comparison shares physical intuition.
 */
export function resolveComparePartner(
  activeId: ExhibitId,
  requestedCompareId?: ExhibitId,
): ExhibitId {
  const active = getExhibitById(activeId);
  if (requestedCompareId && requestedCompareId !== activeId) {
    const req = getExhibitById(requestedCompareId);
    if (req.wing === active.wing) return requestedCompareId;
  }
  return active.defaultCompareId;
}
