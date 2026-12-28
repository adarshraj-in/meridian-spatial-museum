import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXHIBITS,
  computeComparativeScale,
  computeScaleReference,
  computeSingleScaleFactor,
  cycleExhibitId,
  formatPhysicalDimension,
  formatScaleRatio,
  getExhibitById,
  getExhibitsByWing,
  resolveComparePartner,
} from './scaleMath';

test('catalog contains 4 architecture and 4 planetary exhibits', () => {
  assert.equal(EXHIBITS.length, 8);
  assert.equal(getExhibitsByWing('architecture').length, 4);
  assert.equal(getExhibitsByWing('planets').length, 4);
});

test('single scale factor respects exact physical height/diameter ratio', () => {
  const eiffel = getExhibitById('eiffel');
  const factor = computeSingleScaleFactor(eiffel, 1);
  assert.ok(Math.abs(factor * eiffel.realPrimaryMeters - eiffel.defaultHeroMeters) < 1e-9);

  const doubled = computeSingleScaleFactor(eiffel, 2);
  assert.ok(Math.abs(doubled / factor - 2) < 1e-9);
});

test('comparative scale preserves exact true relative ratio between exhibits', () => {
  const burj = getExhibitById('burj');
  const eiffel = getExhibitById('eiffel');
  const cmp = computeComparativeScale(burj, eiffel, 1);

  assert.ok(cmp.primaryHeightM > cmp.secondaryHeightM);
  const ratio = cmp.primaryHeightM / cmp.secondaryHeightM;
  const realRatio = burj.realPrimaryMeters / eiffel.realPrimaryMeters;
  assert.ok(Math.abs(ratio - realRatio) < 1e-6);
  assert.ok(cmp.primaryOffsetX < 0);
  assert.ok(cmp.secondaryOffsetX > 0);
});

test('planetary comparison keeps Jupiter larger than Earth by 10.97x', () => {
  const jupiter = getExhibitById('jupiter');
  const earth = getExhibitById('earth');
  const cmp = computeComparativeScale(jupiter, earth, 1);
  const ratio = cmp.primaryHeightM / cmp.secondaryHeightM;
  assert.ok(Math.abs(ratio - 139_820 / 12_742) < 1e-3);
});

test('ratio and dimension formatting return readable labels', () => {
  assert.equal(formatScaleRatio(1 / 420), '1 : 420');
  assert.equal(formatScaleRatio(1 / 26_500_000), '1 : 26.5M');
  assert.equal(formatScaleRatio(1 / 277_000_000), '1 : 277M');
  assert.equal(formatPhysicalDimension(330), '330 m');
  assert.equal(formatPhysicalDimension(146.6), '146.6 m');
  assert.equal(formatPhysicalDimension(12_742_000), '12,742 km');
});

test('scale reference picks human for architecture and earth for planets', () => {
  const eiffel = getExhibitById('eiffel');
  const refArch = computeScaleReference(eiffel, computeSingleScaleFactor(eiffel, 1));
  assert.equal(refArch.kind, 'human');
  assert.equal(refArch.visible, true);

  const saturn = getExhibitById('saturn');
  const refPlanet = computeScaleReference(saturn, computeSingleScaleFactor(saturn, 1));
  assert.equal(refPlanet.kind, 'earth');
  assert.equal(refPlanet.visible, true);
});

test('cycling wraps cleanly inside a wing and comparison partner differs', () => {
  assert.equal(cycleExhibitId('eiffel', 'architecture', -1), 'burj');
  assert.equal(cycleExhibitId('burj', 'architecture', 1), 'eiffel');
  assert.equal(resolveComparePartner('saturn', 'saturn'), 'earth');
  assert.equal(resolveComparePartner('eiffel', 'mars'), 'pyramid');
});
