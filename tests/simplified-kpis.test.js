import { describe, it, expect } from 'vitest';
import { runSimulation } from '../src/simulation-engine.js';
import { SIMPLE_BASE } from '../src/reforms.js';
import { derivePerRetireePension } from '../src/pension.js';
import { extractSimplifiedKPIs } from '../src/simplified-kpis.js';
import { applyGreekCollapseOverlay } from '../src/pages/IntroLadderRungs.js';

const R0 = 18.0;
const runReform = id => runSimulation(SIMPLE_BASE(id, 'neutre'));
const baseline = () => {
  const rows = runReform('actuel');
  return derivePerRetireePension(rows.find(r => r.year === 2027), R0);
};

describe('extractSimplifiedKPIs', () => {
  it('returns the four prices with correct types', () => {
    const rows = runReform('chili_finance');
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(typeof k.pensionDelta2070).toBe('number');
    expect(typeof k.sacrificesReal).toBe('number');
    expect(typeof k.fondsNet2070).toBe('number');
    expect(k.collapseYear === null || typeof k.collapseYear === 'number').toBe(true);
  });
  it('equilibre2070 and suede report NO collapse (→ "Système sain")', () => {
    for (const id of ['equilibre2070', 'suede']) {
      const rows = runReform(id);
      const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
      expect(k.collapseYear, id).toBeNull();
    }
  });
  it('chili_finance clears its debt and reports NO collapse, with a thin margin: raw debt peaks at ≈ 156.7 % of GDP, ≈ 238.8 % once the overlay adds 4 %/yr above 150 % (trigger: 250 %)', () => {
    // Under unindexed transfers (pre-#70) total debt peaked at 158.4 %, the 4 %/yr
    // GE acceleration compounded past 250 % and the overlay fired in 2072.
    const rows = runReform('chili_finance');
    const last = rows[rows.length - 1];
    expect(last.D_t).toBe(0);
    const maxRatio = Math.max(...rows.map(r => r.debtRatio_t));
    expect(maxRatio).toBeCloseTo(156.7, 1);
    const adjusted = rows.map(r => ({
      debt: r.D_t, debtRatio: r.debtRatio_t, rDeff: r.r_d_t, pension: 0, solde: 0,
    }));
    applyGreekCollapseOverlay(adjusted, {
      debt: 'debt', debtRatio: 'debtRatio', rDeff: 'rDeff', pension: 'pension', solde: 'solde',
    });
    const maxAdjusted = Math.max(...adjusted.map(r => r.debtRatio));
    expect(maxAdjusted).toBeCloseTo(238.8, 0);
    expect(maxAdjusted).toBeLessThan(250);
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(k.collapseYear).toBeNull();
  });
  it('fondsNet2070 is the REAL (deflated) K_t − D_t at 2070', () => {
    const rows = runReform('chili_finance');
    const r70 = rows.find(r => r.year === 2070);
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(k.fondsNet2070).toBeCloseTo((r70.K_t - r70.D_t) / Math.pow(1.02, r70.t), 6);
  });
  it('fondsNet2070 uses row2070.pi rather than hardcoded 2% (pi = 0.04)', () => {
    const rows = runSimulation({ ...SIMPLE_BASE('chili_finance', 'neutre'), pi: 0.04 });
    const r70 = rows.find(r => r.year === 2070);
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(k.fondsNet2070).toBeCloseTo((r70.K_t - r70.D_t) / Math.pow(1.04, r70.t), 6);
  });
  it('sacrifices are zero when transfers are off (equilibre2070)', () => {
    const rows = runReform('equilibre2070');   // fiscalTransferMode: 'none'
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(k.sacrificesReal).toBeCloseTo(0, 3);
  });
});
