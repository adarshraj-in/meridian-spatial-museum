import * as THREE from 'three';
import * as xb from 'xrblocks';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  BackdropMode,
  ExhibitId,
  ExhibitWing,
  MuseumStateSnapshot,
} from '../types';
import {
  buildBurjKhalifa,
  buildColosseum,
  buildEiffelTower,
  buildGreatPyramid,
  type BuiltExhibitModel,
} from './models/architecture';
import {
  buildEarth,
  buildJupiter,
  buildMars,
  buildSaturn,
} from './models/planets';
import {
  buildEarthReferenceOrb,
  buildGalleryBackdrops,
  buildHumanScaleFigure,
  buildMuseumPedestal,
  type PedestalAssembly,
} from './models/pedestal';
import {
  clampScaleMultiplier,
  computeComparativeScale,
  computeScaleReference,
  computeSingleScaleFactor,
  cycleExhibitId,
  formatScaleRatio,
  getExhibitById,
  getExhibitsByWing,
  resolveComparePartner,
} from './scaleMath';
import { createMuseumTextures, type TextureBundle } from './textures';

type StateListener = (snapshot: MuseumStateSnapshot) => void;

const STAGE_Z = -1.18;
const PEDESTAL_HEIGHT = 0.86;
const PEDESTAL_RADIUS = 0.62;
const FLOAT_CLEARANCE_PLANET = 0.06;

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class MuseumApp extends xb.Script {
  private textures?: TextureBundle;
  private pedestal?: PedestalAssembly;
  private backdrops?: ReturnType<typeof buildGalleryBackdrops>;
  private humanRef?: THREE.Group;
  private earthRef?: ReturnType<typeof buildEarthReferenceOrb>;
  private stageGroup = new THREE.Group();
  private primarySlot = new THREE.Group();
  private secondarySlot = new THREE.Group();
  private modelCache = new Map<ExhibitId, BuiltExhibitModel>();
  private primaryModel?: BuiltExhibitModel;
  private secondaryModel?: BuiltExhibitModel;

  private placardCard?: xb.UICard;
  private placardTitle?: xb.UIText;
  private placardSubtitle?: xb.UIText;
  private placardMeta?: xb.UIText;
  private placardDesc?: xb.UIText;
  private placardRatio?: xb.UIText;
  private placardScaleNote?: xb.UIText;

  private keyLight?: THREE.DirectionalLight;
  private rimLight?: THREE.DirectionalLight;
  private envRenderTarget?: THREE.WebGLRenderTarget;
  private isSoftwareGl = false;

  // Domain state
  private wing: ExhibitWing = 'architecture';
  private activeId: ExhibitId = 'eiffel';
  private compareId: ExhibitId = 'pyramid';
  private compareMode = false;
  private scaleMultiplier = 1.0;
  private autoRotate = true;
  private showScaleRef = true;
  private showPlacard = true;
  private backdrop: BackdropMode = 'obsidian';
  private controlsCollapsed = false;
  private started = false;

  // Smooth animation targets (updated in update() with zero per-frame allocations)
  private targetPrimaryScale = 0.78;
  private currentPrimaryScale = 0.78;
  private targetPrimaryX = 0;
  private currentPrimaryX = 0;
  private targetSecondaryScale = 0.35;
  private currentSecondaryScale = 0.35;
  private targetSecondaryX = 0.38;
  private currentSecondaryX = 0.38;
  private primaryTurnY = 0.45;
  private secondaryTurnY = -0.35;
  private userManipulating = false;
  private elapsed = 0;
  private listeners = new Set<StateListener>();
  private onKeyDownBound?: (e: KeyboardEvent) => void;

  // Reusable math scratch values
  private readonly _savedPos = new THREE.Vector3();

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): MuseumStateSnapshot {
    const active = getExhibitById(this.activeId);
    const partner = getExhibitById(this.compareId);
    const scaleFactor = this.compareMode
      ? computeComparativeScale(active, partner, this.scaleMultiplier).scaleFactor
      : computeSingleScaleFactor(active, this.scaleMultiplier);
    const ref = computeScaleReference(active, scaleFactor);

    return {
      wing: this.wing,
      activeId: this.activeId,
      compareId: this.compareId,
      compareMode: this.compareMode,
      scaleMultiplier: this.scaleMultiplier,
      autoRotate: this.autoRotate,
      showScaleRef: this.showScaleRef,
      showPlacard: this.showPlacard,
      backdrop: this.backdrop,
      controlsCollapsed: this.controlsCollapsed,
      started: this.started,
      ratioLabel: formatScaleRatio(scaleFactor),
      compareRatioLabel: this.compareMode
        ? `${active.name} vs ${partner.name}`
        : active.name,
      activeDisplayHeightM: active.realPrimaryMeters * scaleFactor,
      referenceNote: ref.note,
    };
  }

  private emitState() {
    const snap = this.getSnapshot();
    document.body.dataset.museumWing = snap.wing;
    document.body.dataset.museumExhibit = snap.activeId;
    document.body.dataset.museumCompare = snap.compareMode ? 'on' : 'off';
    document.body.dataset.museumBackdrop = snap.backdrop;
    document.body.dataset.museumStarted = snap.started ? 'true' : 'false';
    for (const fn of this.listeners) fn(snap);
  }

  init() {
    const renderer = xb.core.renderer;
    let maxAnisotropy = 4;
    if (renderer && 'getContext' in renderer) {
      const gl = (renderer as THREE.WebGLRenderer).getContext();
      this.isSoftwareGl = detectSoftwareGl(gl);
      const threeRenderer = renderer as THREE.WebGLRenderer;
      threeRenderer.outputColorSpace = THREE.SRGBColorSpace;
      threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      threeRenderer.toneMappingExposure = 1.02;
      if (!this.isSoftwareGl) {
        threeRenderer.shadowMap.enabled = true;
        threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
        maxAnisotropy = threeRenderer.capabilities.getMaxAnisotropy();
      } else {
        threeRenderer.shadowMap.enabled = false;
        threeRenderer.setPixelRatio(1);
        maxAnisotropy = 1;
      }

      // Studio PBR Environment reflections via RoomEnvironment (zero external HDR assets!)
      try {
        const pmrem = new THREE.PMREMGenerator(threeRenderer);
        const roomEnv = new RoomEnvironment();
        this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
        xb.scene.environment = this.envRenderTarget.texture;
        roomEnv.dispose();
        pmrem.dispose();
      } catch {
        // Fallback gracefully if PMREM unsupported
      }
    }

    // Generate all procedural PBR textures
    this.textures = createMuseumTextures(maxAnisotropy);

    // Balanced warm/cool museum studio lighting rig
    const hemi = new THREE.HemisphereLight(0xb8d0ee, 0x3b3127, 1.45);
    hemi.position.set(0, 6, 0);
    this.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffeed0, 2.05);
    this.keyLight.position.set(2.8, 4.2, 2.4);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 0.5;
      this.keyLight.shadow.camera.far = 14;
      const d = 2.4;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.keyLight.target.position.set(0, 1.0, STAGE_Z);
    this.add(this.keyLight.target);
    this.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7caee6, 1.25);
    this.rimLight.position.set(-2.6, 2.2, -3.6);
    this.add(this.rimLight);

    // Optional architectural/cosmic gallery backdrops
    this.backdrops = buildGalleryBackdrops();
    this.add(this.backdrops.obsidianGroup);
    this.add(this.backdrops.cosmicGroup);

    // Museum pedestal & hero exhibit stage centered comfortably before viewer
    this.stageGroup.name = 'Gallery Stage';
    this.stageGroup.position.set(0, 0, STAGE_Z);
    this.add(this.stageGroup);

    this.pedestal = buildMuseumPedestal(
      this.textures,
      PEDESTAL_RADIUS,
      PEDESTAL_HEIGHT,
    );
    this.stageGroup.add(this.pedestal.group);

    // Enable automatic grab/rotate/scale manipulation on the exhibit slots!
    this.primarySlot.name = 'Primary Exhibit';
    this.primarySlot.xb = {
      manipulation: {
        actions: {
          translate: true,
          rotate: { axis: 'y' },
          scale: { minScale: 0.4, maxScale: 2.2 },
        },
      },
    };
    this.secondarySlot.name = 'Comparison Exhibit';
    this.secondarySlot.xb = {
      manipulation: {
        actions: {
          translate: true,
          rotate: { axis: 'y' },
          scale: { minScale: 0.4, maxScale: 2.2 },
        },
      },
    };
    this.stageGroup.add(this.primarySlot, this.secondarySlot);

    // Scale reference props (human silhouette + Earth reference sphere)
    this.humanRef = buildHumanScaleFigure();
    this.stageGroup.add(this.humanRef);
    this.earthRef = buildEarthReferenceOrb(this.textures);
    this.stageGroup.add(this.earthRef.group);

    // Build floating spatial museum placard (xb.UICard) beside the pedestal
    this.buildSpatialPlacard();

    // Load initial exhibit immediately so first paint is rich & complete
    this.applyExhibitModels(true);
    this.applyBackdropMode(this.backdrop);
    this.setupKeyboardShortcuts();
    this.emitState();
  }

  onSimulatorStarted() {
    this.started = true;
    this.emitState();
  }

  onXRSessionStarted() {
    this.started = true;
    // Automatically show real room passthrough when entering an AR headset session
    this.setBackdrop('room');
    this.emitState();
  }

  onObjectManipulate(event: { phase?: string; type?: string }) {
    const phase = event.phase ?? event.type;
    if (phase === 'start') {
      this.userManipulating = true;
    } else if (phase === 'end' || phase === 'cancel') {
      this.userManipulating = false;
    }
  }

  private getOrBuildModel(id: ExhibitId): BuiltExhibitModel {
    const cached = this.modelCache.get(id);
    if (cached) return cached;
    if (!this.textures) {
      throw new Error('Textures not initialized');
    }
    let built: BuiltExhibitModel;
    switch (id) {
      case 'eiffel':
        built = buildEiffelTower(this.textures);
        break;
      case 'pyramid':
        built = buildGreatPyramid(this.textures);
        break;
      case 'colosseum':
        built = buildColosseum(this.textures);
        break;
      case 'burj':
        built = buildBurjKhalifa(this.textures);
        break;
      case 'earth':
        built = buildEarth(this.textures);
        break;
      case 'saturn':
        built = buildSaturn(this.textures);
        break;
      case 'jupiter':
        built = buildJupiter(this.textures);
        break;
      case 'mars':
        built = buildMars(this.textures);
        break;
    }
    this.modelCache.set(id, built);
    return built;
  }

  private buildSpatialPlacard() {
    xb.ui.theme = 'grayGlass';

    this.placardTitle = new xb.UIText({
      text: 'Eiffel Tower',
      style: { fontSize: 28, fontWeight: 'bold', color: '#f5efe6' },
    });
    this.placardSubtitle = new xb.UIText({
      text: 'Wrought-Iron Lattice Spire · 1889',
      style: { fontSize: 15, color: '#d4b67e' },
    });
    this.placardRatio = new xb.UIText({
      text: 'Scale  1 : 423',
      style: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
    });
    this.placardMeta = new xb.UIText({
      text: 'Height: 330 m  |  Base: 125 × 125 m',
      style: { fontSize: 14, color: '#c8d0dc' },
    });
    this.placardDesc = new xb.UIText({
      text: '',
      style: {
        fontSize: 14,
        lineHeight: 1.38,
        color: '#dde2ea',
        width: '100%',
      },
    });
    this.placardScaleNote = new xb.UIText({
      text: '',
      style: { fontSize: 13, color: '#e6c88a' },
    });

    const btnStyle = {
      flexGrow: 1,
      backgroundColor: '#252c3a',
      color: '#f5f0e6',
      borderWidth: 1,
      borderColor: 'rgba(212, 182, 126, 0.45)',
      borderRadius: 10,
      fontSize: 15,
      ':hover': {
        backgroundColor: '#364054',
      },
    };

    const card = new xb.UICard({
      size: { width: 0.6, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 10,
        padding: 20,
        borderRadius: 18,
        backgroundColor: 'rgba(14, 17, 23, 0.94)',
        borderWidth: 1,
        borderColor: 'rgba(212, 182, 126, 0.35)',
      },
      children: [
        this.placardSubtitle,
        this.placardTitle,
        new xb.UIPanel({
          style: {
            width: '100%',
            padding: 10,
            borderRadius: 10,
            backgroundColor: 'rgba(212, 182, 126, 0.14)',
            flexDirection: 'column',
            gap: 4,
          },
          children: [this.placardRatio, this.placardMeta],
        }),
        this.placardDesc,
        this.placardScaleNote,
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 4 },
          children: [
            new xb.UIButton({
              label: 'Prev',
              style: btnStyle,
              onClick: () => this.stepExhibit(-1),
            }),
            new xb.UIButton({
              label: 'Next',
              style: btnStyle,
              onClick: () => this.stepExhibit(1),
            }),
          ],
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 8 },
          children: [
            new xb.UIButton({
              label: 'Compare',
              style: {
                ...btnStyle,
                backgroundColor: '#5e4621',
                borderColor: '#e6c88a',
                color: '#fff6e2',
                ':hover': { backgroundColor: '#755829' },
              },
              onClick: () => this.toggleCompareMode(),
            }),
            new xb.UIButton({
              label: 'Reset',
              style: btnStyle,
              onClick: () => this.resetPose(),
            }),
          ],
        }),
      ],
    });
    card.name = 'Museum Spatial Placard';
    card.position.set(0.92, 1.32, STAGE_Z + 0.08);
    card.rotation.y = -0.44;
    card.visible = this.showPlacard;
    this.placardCard = card;
    this.add(card);
  }

  private updateSpatialPlacardText() {
    const active = getExhibitById(this.activeId);
    const partner = getExhibitById(this.compareId);
    const snap = this.getSnapshot();
    if (this.placardTitle) {
      this.placardTitle.text = this.compareMode
        ? `${active.name}  vs.  ${partner.name}`
        : active.name;
    }
    if (this.placardSubtitle) {
      this.placardSubtitle.text = `${active.subtitle} · ${active.year} · ${active.location}`;
    }
    if (this.placardRatio) {
      this.placardRatio.text = this.compareMode
        ? `True Relative Scale  ${snap.ratioLabel}`
        : `Scale Ratio  ${snap.ratioLabel}`;
    }
    if (this.placardMeta) {
      const f = active.facts;
      this.placardMeta.text = f
        .slice(0, 2)
        .map((item) => `${item.label}: ${item.value}`)
        .join('   |   ');
    }
    if (this.placardDesc) {
      this.placardDesc.text = active.description;
    }
    if (this.placardScaleNote) {
      this.placardScaleNote.text = this.compareMode
        ? 'Side-by-side heights & diameters match exact physical ratios.'
        : snap.referenceNote;
    }
  }

  private applyExhibitModels(snapImmediate = false) {
    const active = getExhibitById(this.activeId);
    const partner = getExhibitById(this.compareId);

    // Swap primary slot mesh cleanly
    const nextPrimary = this.getOrBuildModel(this.activeId);
    if (this.primaryModel !== nextPrimary) {
      if (this.primaryModel) this.primarySlot.remove(this.primaryModel.group);
      this.primaryModel = nextPrimary;
      this.primarySlot.add(nextPrimary.group);
    }

    // Swap secondary comparison mesh
    const nextSecondary = this.getOrBuildModel(this.compareId);
    if (this.secondaryModel !== nextSecondary) {
      if (this.secondaryModel) {
        this.secondarySlot.remove(this.secondaryModel.group);
      }
      this.secondaryModel = nextSecondary;
      this.secondarySlot.add(nextSecondary.group);
    }

    this.secondarySlot.visible = this.compareMode;

    // Compute exact true-scale display heights/diameters
    if (this.compareMode) {
      const cmp = computeComparativeScale(
        active,
        partner,
        this.scaleMultiplier,
        0.78,
        1.04,
      );
      this.targetPrimaryScale = cmp.primaryHeightM;
      this.targetSecondaryScale = cmp.secondaryHeightM;
      this.targetPrimaryX = cmp.primaryOffsetX;
      this.targetSecondaryX = cmp.secondaryOffsetX;
      this.updateScaleReference(active, cmp.scaleFactor);
    } else {
      const factor = computeSingleScaleFactor(active, this.scaleMultiplier);
      this.targetPrimaryScale = active.realPrimaryMeters * factor;
      this.targetPrimaryX = 0;
      this.targetSecondaryX = 0.45;
      this.updateScaleReference(active, factor);
    }

    if (snapImmediate) {
      this.currentPrimaryScale = this.targetPrimaryScale;
      this.currentPrimaryX = this.targetPrimaryX;
      this.currentSecondaryScale = this.targetSecondaryScale;
      this.currentSecondaryX = this.targetSecondaryX;
      this.applySlotTransforms();
    }

    this.updateSpatialPlacardText();
  }

  private updateScaleReference(spec: ReturnType<typeof getExhibitById>, factor: number) {
    if (!this.pedestal || !this.humanRef || !this.earthRef) return;
    const deckY = this.pedestal.deckTopY;
    const ref = computeScaleReference(spec, factor);

    if (ref.kind === 'human') {
      this.humanRef.visible = this.showScaleRef && !this.compareMode;
      this.earthRef.group.visible = false;
      this.humanRef.scale.setScalar(ref.displaySizeM);
      const offsetX = Math.max(
        0.24,
        Math.min(0.58, (spec.realWidthMeters * factor) * 0.62 + 0.14),
      );
      this.humanRef.position.set(offsetX, deckY, 0.22);
    } else {
      this.humanRef.visible = false;
      this.earthRef.group.visible =
        this.showScaleRef && ref.visible && !this.compareMode;
      this.earthRef.orb.scale.setScalar(ref.displaySizeM);
      const orbY = Math.max(0.24, this.targetPrimaryScale * 0.45);
      this.earthRef.orb.position.y = orbY;
      this.earthRef.stem.scale.y = orbY / 0.28;
      this.earthRef.stem.position.y = orbY / 2 + 0.006;
      const offsetX = Math.max(
        0.38,
        Math.min(0.62, this.targetPrimaryScale * 0.85 + 0.16),
      );
      this.earthRef.group.position.set(offsetX, deckY, 0.18);
    }
  }

  private applySlotTransforms() {
    if (!this.pedestal) return;
    const deckY = this.pedestal.deckTopY;
    const active = getExhibitById(this.activeId);
    const partner = getExhibitById(this.compareId);

    this.primarySlot.scale.setScalar(this.currentPrimaryScale);
    const primaryY =
      active.pivot === 'bottom'
        ? deckY
        : deckY + this.currentPrimaryScale * 0.56 + FLOAT_CLEARANCE_PLANET;
    this.primarySlot.position.set(this.currentPrimaryX, primaryY, 0);
    this.primarySlot.rotation.y = this.primaryTurnY;

    this.secondarySlot.scale.setScalar(this.currentSecondaryScale);
    const secondaryY =
      partner.pivot === 'bottom'
        ? deckY
        : deckY + this.currentSecondaryScale * 0.56 + FLOAT_CLEARANCE_PLANET;
    this.secondarySlot.position.set(this.currentSecondaryX, secondaryY, 0);
    this.secondarySlot.rotation.y = this.secondaryTurnY;
  }

  private applyBackdropMode(mode: BackdropMode) {
    if (!this.backdrops) return;
    this.backdrops.obsidianGroup.visible = mode === 'obsidian';
    this.backdrops.cosmicGroup.visible = mode === 'cosmic';
    if (mode === 'obsidian') {
      xb.scene.fog = new THREE.FogExp2(0x0f1218, 0.048);
    } else if (mode === 'cosmic') {
      xb.scene.fog = new THREE.FogExp2(0x05070e, 0.025);
    } else {
      xb.scene.fog = null;
    }
  }

  // ---- Public actions called by HUD & Spatial UI ----

  setWing(wing: ExhibitWing) {
    if (this.wing === wing) return;
    this.wing = wing;
    const list = getExhibitsByWing(wing);
    this.activeId = list[0].id;
    this.compareId = resolveComparePartner(this.activeId);
    this.applyExhibitModels(false);
    this.emitState();
  }

  selectExhibit(id: ExhibitId) {
    const spec = getExhibitById(id);
    this.wing = spec.wing;
    this.activeId = id;
    this.compareId = resolveComparePartner(id, this.compareId);
    this.applyExhibitModels(false);
    this.emitState();
  }

  stepExhibit(delta: number) {
    this.activeId = cycleExhibitId(this.activeId, this.wing, delta);
    this.compareId = resolveComparePartner(this.activeId, this.compareId);
    this.applyExhibitModels(false);
    this.emitState();
  }

  setComparePartner(id: ExhibitId) {
    this.compareId = resolveComparePartner(this.activeId, id);
    this.compareMode = true;
    this.applyExhibitModels(false);
    this.emitState();
  }

  toggleCompareMode() {
    this.compareMode = !this.compareMode;
    this.compareId = resolveComparePartner(this.activeId, this.compareId);
    this.applyExhibitModels(false);
    this.emitState();
  }

  setScaleMultiplier(val: number) {
    this.scaleMultiplier = clampScaleMultiplier(val);
    this.applyExhibitModels(false);
    this.emitState();
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    this.emitState();
  }

  toggleScaleRef() {
    this.showScaleRef = !this.showScaleRef;
    this.applyExhibitModels(false);
    this.emitState();
  }

  togglePlacard() {
    this.showPlacard = !this.showPlacard;
    if (this.placardCard) this.placardCard.visible = this.showPlacard;
    this.emitState();
  }

  setBackdrop(mode: BackdropMode) {
    this.backdrop = mode;
    this.applyBackdropMode(mode);
    this.emitState();
  }

  toggleControlsCollapsed() {
    this.controlsCollapsed = !this.controlsCollapsed;
    this.emitState();
  }

  resetPose() {
    this.scaleMultiplier = 1.0;
    this.primaryTurnY = 0.45;
    this.secondaryTurnY = -0.35;
    this._savedPos.set(0.92, 1.32, STAGE_Z + 0.08);
    if (this.placardCard) {
      this.placardCard.position.copy(this._savedPos);
      this.placardCard.rotation.set(0, -0.44, 0);
      this.placardCard.scale.setScalar(1);
    }
    this.applyExhibitModels(false);
    this.emitState();
  }

  private setupKeyboardShortcuts() {
    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'arrowright') this.stepExhibit(1);
      else if (key === 'arrowleft') this.stepExhibit(-1);
      else if (key === 'c') this.toggleCompareMode();
      else if (key === 'w') {
        this.setWing(this.wing === 'architecture' ? 'planets' : 'architecture');
      } else if (key === 'r') this.resetPose();
      else if (key === ' ') {
        e.preventDefault();
        this.toggleAutoRotate();
      } else if (key === 's') this.toggleScaleRef();
      else if (key === 'h') this.toggleControlsCollapsed();
    };
    window.addEventListener('keydown', this.onKeyDownBound);
  }

  update() {
    const dt = Math.min(0.05, xb.getDeltaTime() || 0.016);
    this.elapsed += dt;

    // Gentle museum turntable rotation when not grabbed by the visitor
    if (this.autoRotate && !this.userManipulating) {
      const active = getExhibitById(this.activeId);
      const partner = getExhibitById(this.compareId);
      this.primaryTurnY += dt * active.turntableSpeed;
      this.secondaryTurnY += dt * partner.turntableSpeed;
    }

    // Smooth exponential damping for exhibit sizing & comparison split
    const lambda = 7.5;
    this.currentPrimaryScale = THREE.MathUtils.damp(
      this.currentPrimaryScale,
      this.targetPrimaryScale,
      lambda,
      dt,
    );
    this.currentPrimaryX = THREE.MathUtils.damp(
      this.currentPrimaryX,
      this.targetPrimaryX,
      lambda,
      dt,
    );
    this.currentSecondaryScale = THREE.MathUtils.damp(
      this.currentSecondaryScale,
      this.targetSecondaryScale,
      lambda,
      dt,
    );
    this.currentSecondaryX = THREE.MathUtils.damp(
      this.currentSecondaryX,
      this.targetSecondaryX,
      lambda,
      dt,
    );

    if (!this.userManipulating) {
      this.applySlotTransforms();
    }

    // Subtle per-model animations (beacon blink, drifting clouds, orbiting moons)
    this.primaryModel?.update?.(this.elapsed, dt);
    if (this.compareMode) {
      this.secondaryModel?.update?.(this.elapsed, dt);
    }

    // Slow brass reticle ring drift for refined gallery motion
    if (this.pedestal) {
      this.pedestal.widthRing.rotation.z = this.elapsed * 0.08;
    }
  }

  dispose() {
    if (this.onKeyDownBound) {
      window.removeEventListener('keydown', this.onKeyDownBound);
    }
    this.modelCache.forEach((m) => m.dispose());
    this.modelCache.clear();
    this.pedestal?.dispose();
    this.humanRef?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.earthRef?.dispose();
    this.backdrops?.dispose();
    this.textures?.dispose();
    this.envRenderTarget?.dispose();
    this.listeners.clear();
  }
}
