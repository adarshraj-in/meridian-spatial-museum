import type { BackdropMode, MuseumStateSnapshot } from '../types';
import { getExhibitById, getExhibitsByWing } from '../museum/scaleMath';
import type { MuseumApp } from '../museum/MuseumApp';

/**
 * Minimal, collapsible museum bottom dock + refined top-left wordmark.
 * Uses pure semantic CSS classes with zero backdrop-filter over WebGL
 * so software rendering stays responsive and the center 3D viewport stays open.
 */
export class MuseumHud {
  private readonly root: HTMLElement;
  private unsubscribe?: () => void;
  private lastSignature = '';

  constructor(private readonly app: MuseumApp) {
    this.root = document.createElement('div');
    this.root.id = 'museum-hud';
    this.root.setAttribute('data-testid', 'museum-hud');
    this.root.className = 'museum-hud';
    document.body.appendChild(this.root);

    this.unsubscribe = this.app.subscribe((snap) => this.render(snap));
  }

  private render(snap: MuseumStateSnapshot) {
    if (!snap.started) {
      this.root.style.display = 'none';
      return;
    }
    this.root.style.display = 'flex';

    const sig = [
      snap.wing,
      snap.activeId,
      snap.compareId,
      snap.compareMode,
      snap.scaleMultiplier.toFixed(2),
      snap.autoRotate,
      snap.showScaleRef,
      snap.showPlacard,
      snap.backdrop,
      snap.controlsCollapsed,
    ].join('|');
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;

    const wingExhibits = getExhibitsByWing(snap.wing);
    const activeSpec = getExhibitById(snap.activeId);
    const partnerSpec = getExhibitById(snap.compareId);

    this.root.innerHTML = '';

    // --- Minimal Top-Left Museum Wordmark & Active Scale Badge ---
    const topBar = document.createElement('header');
    topBar.className = 'museum-top';

    const badge = document.createElement('div');
    badge.className = 'museum-badge';

    const brand = document.createElement('div');
    brand.className = 'museum-eyebrow';
    brand.textContent = 'Meridian · Spatial Museum';

    const title = document.createElement('h2');
    title.className = 'museum-title';
    title.textContent = snap.compareMode
      ? `${activeSpec.name} vs ${partnerSpec.name}`
      : activeSpec.name;

    const sub = document.createElement('div');
    sub.className = 'museum-scale-line';
    sub.setAttribute('data-testid', 'scale-readout');
    sub.textContent = `${activeSpec.primaryDimensionLabel}: ${activeSpec.facts[0]?.value ?? ''}  ·  Scale ${snap.ratioLabel}`;

    badge.append(brand, title, sub);
    topBar.appendChild(badge);
    this.root.appendChild(topBar);

    // --- Collapsible Bottom Control Dock (Zero Center Occlusion) ---
    const bottomWrap = document.createElement('div');
    bottomWrap.className = 'museum-bottom-wrap';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'museum-collapse-btn';
    collapseBtn.textContent = snap.controlsCollapsed
      ? '▴ Show Controls'
      : '▾ Hide Controls';
    collapseBtn.setAttribute('aria-expanded', String(!snap.controlsCollapsed));
    collapseBtn.addEventListener('click', () => this.app.toggleControlsCollapsed());
    bottomWrap.appendChild(collapseBtn);

    if (!snap.controlsCollapsed) {
      const dock = document.createElement('nav');
      dock.setAttribute('aria-label', 'Museum exhibit controls');
      dock.className = 'museum-dock';

      // Row 1: Wings + Exhibits selector
      const row1 = document.createElement('div');
      row1.className = 'museum-dock-row';

      const wingGroup = document.createElement('div');
      wingGroup.className = 'museum-segmented';
      for (const w of ['architecture', 'planets'] as const) {
        const b = document.createElement('button');
        b.type = 'button';
        const active = snap.wing === w;
        b.className = active ? 'museum-wing-btn is-active' : 'museum-wing-btn';
        b.textContent = w === 'architecture' ? 'Architecture' : 'Planets';
        b.setAttribute('aria-pressed', String(active));
        b.addEventListener('click', () => this.app.setWing(w));
        wingGroup.appendChild(b);
      }

      const exhibitGroup = document.createElement('div');
      exhibitGroup.className = 'museum-btn-group';
      for (const ex of wingExhibits) {
        const b = document.createElement('button');
        b.type = 'button';
        const active = snap.activeId === ex.id;
        b.className = active ? 'museum-chip is-active' : 'museum-chip';
        b.textContent = ex.name;
        b.setAttribute('aria-pressed', String(active));
        b.addEventListener('click', () => this.app.selectExhibit(ex.id));
        exhibitGroup.appendChild(b);
      }

      row1.append(wingGroup, exhibitGroup);

      // Row 2: Scale slider + Compare / Spin / Scale Ref / Placard / Backdrop / Reset
      const row2 = document.createElement('div');
      row2.className = 'museum-dock-row museum-dock-row--secondary';

      const scaleWrap = document.createElement('label');
      scaleWrap.className = 'museum-slider-label';
      const scaleLbl = document.createElement('span');
      scaleLbl.textContent = `Scale ${snap.scaleMultiplier.toFixed(1)}×`;
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0.5';
      slider.max = '2.0';
      slider.step = '0.1';
      slider.value = String(snap.scaleMultiplier);
      slider.setAttribute('aria-label', 'Exhibit scale multiplier');
      slider.className = 'museum-slider';
      slider.addEventListener('input', () => {
        this.app.setScaleMultiplier(parseFloat(slider.value));
      });
      scaleWrap.append(scaleLbl, slider);

      const actionGroup = document.createElement('div');
      actionGroup.className = 'museum-btn-group';

      const addToggle = (
        label: string,
        pressed: boolean,
        onClick: () => void,
        aria: string,
      ) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = pressed
          ? 'museum-chip museum-chip--sm is-active'
          : 'museum-chip museum-chip--sm';
        b.textContent = label;
        b.setAttribute('aria-pressed', String(pressed));
        b.setAttribute('aria-label', aria);
        b.addEventListener('click', onClick);
        actionGroup.appendChild(b);
      };

      addToggle('Compare', snap.compareMode, () => this.app.toggleCompareMode(), 'Toggle side-by-side scale comparison');
      addToggle(snap.autoRotate ? 'Spin On' : 'Spin Off', snap.autoRotate, () => this.app.toggleAutoRotate(), 'Toggle turntable rotation');
      addToggle(
        snap.wing === 'architecture' ? 'Human Ref' : 'Earth Ref',
        snap.showScaleRef,
        () => this.app.toggleScaleRef(),
        'Toggle true-scale reference prop',
      );
      addToggle('Placard', snap.showPlacard, () => this.app.togglePlacard(), 'Toggle spatial placard');

      const bgSelect = document.createElement('select');
      bgSelect.setAttribute('aria-label', 'Gallery backdrop');
      bgSelect.className = 'museum-select';
      const modes: { value: BackdropMode; label: string }[] = [
        { value: 'obsidian', label: 'Obsidian Gallery' },
        { value: 'cosmic', label: 'Cosmic Dome' },
        { value: 'room', label: 'AR Room' },
      ];
      for (const m of modes) {
        const opt = document.createElement('option');
        opt.value = m.value;
        opt.textContent = m.label;
        opt.selected = snap.backdrop === m.value;
        bgSelect.appendChild(opt);
      }
      bgSelect.addEventListener('change', () => {
        this.app.setBackdrop(bgSelect.value as BackdropMode);
      });
      actionGroup.appendChild(bgSelect);

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'museum-chip museum-chip--sm';
      resetBtn.textContent = 'Reset';
      resetBtn.addEventListener('click', () => this.app.resetPose());
      actionGroup.appendChild(resetBtn);

      row2.append(scaleWrap, actionGroup);
      dock.append(row1, row2);
      bottomWrap.appendChild(dock);
    }

    this.root.appendChild(bottomWrap);
  }

  dispose() {
    this.unsubscribe?.();
    this.root.remove();
  }
}
