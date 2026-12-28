export type ExhibitWing = 'architecture' | 'planets';

export type BackdropMode = 'room' | 'obsidian' | 'cosmic';

export type ExhibitId =
  | 'eiffel'
  | 'pyramid'
  | 'colosseum'
  | 'burj'
  | 'earth'
  | 'saturn'
  | 'jupiter'
  | 'mars';

export interface ExhibitFact {
  label: string;
  value: string;
}

export interface ExhibitSpec {
  id: ExhibitId;
  wing: ExhibitWing;
  name: string;
  subtitle: string;
  year: string;
  location: string;
  accentHex: string;
  /** Primary physical dimension in real-world meters (height for architecture, mean diameter for planets). */
  realPrimaryMeters: number;
  /** Footprint width (architecture) or equatorial outer extent including rings (planets) in real meters. */
  realWidthMeters: number;
  /** Unit axis label shown on scale calipers. */
  primaryDimensionLabel: 'Height' | 'Diameter';
  /** Axial tilt in degrees (0 for architecture). */
  axialTiltDeg: number;
  /** Default gallery display height or diameter multiplier in meters on the pedestal (range ~0.48 - 0.88 m). */
  defaultHeroMeters: number;
  /** Relative rotation speed in radians/second during auto-turntable. */
  turntableSpeed: number;
  /** Whether the model uses a vertical bottom-pivot (architecture) or centered sphere + ring pivot (planets). */
  pivot: 'bottom' | 'center';
  /** Curated museum placard description (concise 1-2 sentences). */
  description: string;
  /** Structured museum metadata rows. */
  facts: ExhibitFact[];
  /** Suggested comparison partner in the same wing for dramatic true-scale juxtaposition. */
  defaultCompareId: ExhibitId;
}

export interface MuseumStateSnapshot {
  wing: ExhibitWing;
  activeId: ExhibitId;
  compareId: ExhibitId;
  compareMode: boolean;
  scaleMultiplier: number;
  autoRotate: boolean;
  showScaleRef: boolean;
  showPlacard: boolean;
  backdrop: BackdropMode;
  controlsCollapsed: boolean;
  started: boolean;
  ratioLabel: string;
  compareRatioLabel: string;
  activeDisplayHeightM: number;
  referenceNote: string;
}
