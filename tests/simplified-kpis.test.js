import { describe, it, expect } from 'vitest';
import { runSimulation } from '../src/simulation-engine.js';
import { REFORMS, SIMPLE_BASE, MACRO_CONDITIONS } from '../src/reforms.js';
import { UI_CONFIG } from '../src/presets.js';
import { derivePerRetireePension } from '../src/pension.js';
import { extractSimplifiedKPIs, findCollapseYear } from '../src/simplified-kpis.js';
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
  it('chili_finance clears its debt and reports NO collapse: total debt peaks at ≈ 167 % of GDP (trigger: 250 %)', () => {
    const rows = runReform('chili_finance');
    expect(rows[rows.length - 1].D_t).toBe(0);
    expect(Math.max(...rows.map(r => r.debtRatio_t))).toBeCloseTo(167.2, 1);
    const k = extractSimplifiedKPIs(rows, { R0, baselinePerRetiree2027: baseline() });
    expect(k.collapseYear).toBeNull();
  });
  it('the display leaves debt untouched below the trigger (no surcharge above 150 %)', () => {
    const rows = runReform('chili_finance');
    const series = rows.map(r => ({ debt: r.D_t, debtRatio: r.debtRatio_t, rDeff: r.r_d_t, pension: 1, solde: 1 }));
    expect(applyGreekCollapseOverlay(series, {
      debt: 'debt', debtRatio: 'debtRatio', rDeff: 'rDeff', pension: 'pension', solde: 'solde',
    })).toBeNull();
    expect(series.map(s => s.debtRatio)).toEqual(rows.map(r => r.debtRatio_t));
  });
  // Years printed in the intro texts and in the simplified view (neutral conditions).
  it.each([
    ['actuel', 2077, 2067], ['equinoxe', null, null], ['suede', null, null],
    ['chili_finance', null, null], ['capi_pur', 2051, 2047],
  ])('%s: forced restructuring %s (central), %s (market panic)', (id, central, panic) => {
    const cfg = { ...UI_CONFIG, ...REFORMS[id].paramOverrides };
    expect(findCollapseYear(runSimulation(cfg))).toBe(central);
    expect(findCollapseYear(runSimulation({ ...cfg, premiumCalibration: 'stress' }))).toBe(panic);
  });
  it('market panic never postpones or removes a crisis (simplified-view controls)', () => {
    for (const id of ['actuel', 'equinoxe', 'chili_finance']) {
      for (const emp of [0.72, 0.82]) for (const age of [62, 64]) for (const mode of ['fixed', 'indexed']) {
        const cfg = { ...SIMPLE_BASE(id, 'neutre'), employmentRateTarget: emp, retirementAgeBase: age, retirementAgeMode: mode, fiscalTransferMode: 'none' };
        const central = findCollapseYear(runSimulation(cfg));
        const panic = findCollapseYear(runSimulation({ ...cfg, premiumCalibration: 'stress' }));
        if (central) expect(panic ?? Infinity, `${id} ${emp} ${age} ${mode}`).toBeLessThanOrEqual(central);
      }
    }
  });
  it('other figures quoted in the intro texts', () => {
    const lowProductivity = { ...UI_CONFIG, ...REFORMS.equinoxe.paramOverrides, ...MACRO_CONDITIONS.productivite_basse.params };
    expect(findCollapseYear(runSimulation(lowProductivity))).toBe(2080);
    const notBelieved = runSimulation({ ...UI_CONFIG, ...REFORMS.chili_finance.paramOverrides, premiumRegime: 'noCredit' });
    expect(Math.max(...notBelieved.map(r => r.debtRatio_t))).toBeCloseTo(244, 0);
    expect(notBelieved.at(-1).D_t).toBeGreaterThan(0);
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
