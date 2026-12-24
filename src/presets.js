// v1.0a presets and KPI extractor.
// Lives outside the engine (src/simulation-engine.js, immutable Task 1
// deliverable post-Task-4 rename — was simulation-engine-v1.js before v0.11
// retirement). Adding a new file rather than touching the engine.

import { DEFAULT_CONFIG } from './simulation-engine.js';

// UI-facing base config: inherits engine defaults but uses the v2.0 overlapping
// waterfall. The engine DEFAULT_CONFIG keeps 'legacy' so existing tests stay
// bit-identical; all user-facing presets override here.
// PR #18: user-facing default is the BALANCED cascade (§5.13 v2.0). Strict
// separation of concerns — capi never cross-subsidises PAYG, K is preserved
// as a pension reserve, and only capped surplus return repays transition debt.
// The legacy and overlapping modes remain available for comparison.
//
// GE recalibration (PR #19 fix): DEFAULT_CONFIG's geKneeRatio=2.0 / geFloorRatio=4.0
// are too aggressive — a fund at K/GDP=4 earning 0% real return is inconsistent with
// empirical evidence (Norway's SWF earns ~6 %/yr at 340 % GDP). More realistic:
//   knee=3.0  → GE effects begin at 3× GDP (domestic investment partially saturated)
//   floor=8.0 → full penalty only at 8× GDP (implausibly large; provides an upper bound)
// This keeps r_cn_eff above annuityRate_t throughout the simulation horizon, preventing
// the retirees' pot from depleting and keeping total capi payout monotonically growing.
export const UI_CONFIG = {
  ...DEFAULT_CONFIG,
  cashFlowMode: 'balanced',
  geKneeRatio: 3.0,
  geFloorRatio: 8.0,
  // fiscalTransferMode stays 'none' (inherited from DEFAULT_CONFIG): État/FSV
  // transfers are treated as net of debt — removing them from the revenue stream
  // lets the true PAYG deficit show up directly in D_t.
};

/**
 * v1_default — all §3 defaults exactly as the spec specifies them.
 */
const v1_default = {
  label: 'Hypothèses de base',
  description: 'Tous les paramètres aux valeurs par défaut du spec §3.',
  params: { ...UI_CONFIG },
};

/**
 * v1_finance — financed funded transition (PR B). A Chilean-style switch whose
 * transition debt is honestly financed: a tauK 2.5 %/yr sweep on fund growth
 * above the solvency floor + existing budget-general transfers. Under the
 * INSEE-2026 / COR-RA2026 demographics this stays SOLVENT (~3 643 Md€ in 2071,
 * debt cleared 2076 under unindexed transfers; ~3 429 Md€ in 2070 and cleared
 * 2075 once nominal transfers and S0 CSG are CPI-indexed and the 10 % pension
 * allowance is counted once), fund autonomous
 * thereafter — whereas the minimal balanced cascade (v1_default) is never
 * repaid within the horizon (combined debt peaks near 245 % of GDP in 2064). This
 * is the "reform that works" base case the pedagogy now leans on.
 */
const v1_finance = {
  label: 'Transition financée',
  description: 'Bascule capitalisée dont la dette de transition est financée (prélèvement sur la croissance du fonds + transferts budgétaires). Reste solvable sous la démographie INSEE/COR 2026.',
  params: {
    ...UI_CONFIG,
    useEquinoxe: true,
    equinoxePhasing: 'phased-10y',
    enableCapi: true,
    chileMode: true,
    cutoffAge: 50,
    hlmDiscount: true,
    delta: 0.3,
    rho: 0.05,
    T_hlm: 20,
    lambda: 0.30,
    tauK: 0.025,
    thetaBuffer: 0.01,
    employmentRateTarget: 0.76,
    employmentTransitionYears: 8,
    fiscalTransferMode: 'full',
    demoProfile: 'cor_central',
  },
};

/**
 * v1_optimiste — favourable macro / demographic regime.
 *
 * Joint move of r_c and r_f_portfolio: under v1.0a these are correlated in
 * practice (a global equity-and-bond bull regime affects both the Legacy Fund's
 * 60/40 mandate and the capi pot's similar mandate). r_f_annuity is NOT
 * overridden: OATi yield is a separate market and not directly correlated
 * with diversified-portfolio return.
 *
 * w_r 1.0 % = the COR high-productivity variant (rapport annuel juin 2026:
 * 0.4 / 0.7 / 1.0 %), symmetric with « Productivité basse » (0.4 %) around the
 * 0.7 % central path (Patrick, 7 Dec 2026; was 0.8 %).
 */
const v1_optimiste = {
  label: 'Optimiste',
  description: 'Marchés porteurs, démographie réformée, plein-emploi.',
  params: {
    ...UI_CONFIG,
    r_c: 0.05,
    r_f_portfolio: 0.05,
    w_r: 0.010,
    employmentRateTarget: 0.80,
    demoProfile: 'reformed',
  },
};

/**
 * v1_stress — adverse macro / demographic regime.
 *
 * Same correlated-regime rationale as optimiste: r_c and r_f_portfolio move
 * together. r_f_annuity is held at default (separate market). Adds a half-
 * strength Équinoxe phasing to model partial political implementation.
 */
const v1_stress = {
  label: 'Stress',
  description: 'Marchés baissiers, démographie pessimiste, Équinoxe partielle.',
  params: {
    ...UI_CONFIG,
    r_c: 0.025,
    r_f_portfolio: 0.025,
    w_r: 0.001,
    r_d_base: 0.045,
    extraSpread: 0.005,
    demoProfile: 'realistic',
    equinoxePhasing: 'partial-50',
  },
};

// =====================================================================
// Paquet partiel presets (Task 4) — pedagogical scenarios showing that
// partial reform is insufficient under v1.0a's active-pop dynamics.
// =====================================================================

/**
 * equinoxeOnly — DESIGNED CATASTROPHIC (under realistic demographics).
 * Pedagogical: shows that benefit-side reductions alone (Équinoxe) cannot
 * close the gap when demographic pressure is the binding constraint.
 */
const equinoxeOnly = {
  label: 'Équinoxe seul',
  description: 'Réforme Équinoxe sans capi/HLM/travail. Démographie réaliste. Pédagogique : montre l\'insuffisance d\'une réforme côté prestations seule.',
  params: {
    ...UI_CONFIG,
    demoProfile: 'realistic',
    enableCapi: false,
    hlmDiscount: false,
    delta: 0,
    rho: 0,
    lambda: 0,
    employmentRate0: 0.69,
    employmentRateTarget: 0.69,
  },
};

/**
 * labourHousingOnly — DESIGNED CATASTROPHIC (under realistic demographics).
 * Pedagogical: shows that fiscal/labour packages alone (capi + HLM + labour
 * reform) cannot close the gap without Équinoxe AND demographic relief.
 */
const labourHousingOnly = {
  label: 'Travail + Logement seul',
  description: 'Capi + HLM + réforme du travail sans Équinoxe. Démographie réaliste. Pédagogique : montre que la combinaison fiscale ne suffit pas seule.',
  params: {
    ...UI_CONFIG,
    demoProfile: 'realistic',
    useEquinoxe: false,
    employmentRateTarget: 0.759,
    employmentTransitionYears: 8,
    cutoffAge: 50,
    hlmDiscount: true,
    delta: 0.3,
    rho: 0.05,
    T_hlm: 20,
    lambda: 0.30,
  },
};

/**
 * equinoxeAndLabour — Pedagogical: Équinoxe + labour reform contains the debt
 * under the COR central scenario (peak 2 944 Md€ in 2087, then falling) but does
 * not clear it by 2096. It appeared to clear it in 2086 while the 10 % pension
 * allowance was counted twice.
 */
const equinoxeAndLabour = {
  label: 'Équinoxe + Travail',
  description: 'Équinoxe + réforme du travail (sans capi/HLM). Démographie COR central (recalibrée). Montre que cette combinaison contient la dette sans la rembourser d’ici 2096, si les projections COR centrales se réalisent.',
  params: {
    ...UI_CONFIG,
    demoProfile: 'cor_central',
    enableCapi: false,
    hlmDiscount: false,
    delta: 0,
    rho: 0,
    lambda: 0,
    employmentRateTarget: 0.759,
    employmentTransitionYears: 8,
  },
};

/**
 * pureCapi — Immediate full capitalisation for all active workers (cutoffAge 65).
 * Accrued PAYG rights → recognition bonds. All cotisations → capi fund from t=0.
 * No fiscal transfers, no tauK levy. Transition debt grows freely until capi
 * payout organically displaces it. The central bet: r_capi > r_dette for 50+ yrs.
 */
const pureCapi = {
  label: 'Capitalisation pure',
  description: 'Bascule totale immédiate (cutoffAge 65). Droits acquis → obligations de reconnaissance. Cotisations intégralement vers le fonds. Aucun transfert fiscal, aucun prélèvement. La dette se rembourse organiquement quand le rendement du fonds dépasse le taux de la dette.',
  params: {
    ...UI_CONFIG,
    useEquinoxe: true,
    equinoxePhasing: 'phased-10y',
    enableCapi: true,
    chileMode: true,
    swedenMode: false,
    cutoffAge: 65,
    hlmDiscount: true,
    delta: 0.3,
    rho: 0.05,
    T_hlm: 20,
    tauK: 0,
    lambda: 0,
    thetaBuffer: 0.01,
    employmentRateTarget: 0.69,
    fiscalTransferMode: 'none',
    demoProfile: 'realistic',
  },
};

export const PRESETS = {
  v1_default,
  v1_finance,
  v1_optimiste,
  v1_stress,
  equinoxeOnly,
  labourHousingOnly,
  equinoxeAndLabour,
  pureCapi,
  // chileMode is a canonical toggle in the simulator UI, not a preset.
};

/**
 * Extract headline KPIs from a v1.0a engine result array. Field names match
 * the v0.11 extractKPIs shape so the existing UI KPI cards can consume this
 * with minimal change.
 */
export function extractKPIs(rows) {
  const peakDebt = Math.max(...rows.map(r => r.D_t));
  const peakDebtYear = rows.find(r => r.D_t === peakDebt)?.year;
  // "debt-free" = PERMANENTLY cleared: the year after the last index where
  // D_t ≥ 1 Md€ (float-noise threshold); null if still indebted at horizon
  // end. A transient dip to zero followed by renewed debt does not count
  // (equinoxeAndLabour is debt-free 2033-2040 then spirals — that is not
  // "debt-free 2034").
  let lastIndebted = -1;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].D_t >= 1) { lastIndebted = i; break; }
  }
  const debtFreeYear = lastIndebted === rows.length - 1
    ? null
    : rows[lastIndebted + 1].year;
  const last = rows[rows.length - 1];
  const totalInterest = last.CI_t;
  const finalCapi = last.K_t;
  // Real terms: deflate by cumulative inflation. PI is constant per spec §5.1;
  // each row carries the configured π (fallback 2 % for pre-π row shapes).
  const realDeflator = Math.pow(1 + (rows[0].pi ?? 0.02), last.t);
  const finalCapiReal = finalCapi / realDeflator;
  const finalDebt = last.D_t;
  const netPosition = finalCapi - finalDebt;
  const finalDebtReal = finalDebt / realDeflator;
  const netPositionReal = finalCapiReal - finalDebtReal;
  const minSpread = Math.min(...rows.map(r => r.spread_t));
  const totalCapiShortfall = last.CK_t;
  const peakCapiShortfall = Math.max(...rows.map(r => r.shortfall_t));
  const firstShortfallYear = rows.find(r => r.shortfall_t > 0.1)?.year ?? null;
  // S0 at t=0: aggregate Équinoxe effect (benefit-side reduction + tax-side
  // revenue), pre-phasing. Useful for KPI display continuity with v0.11.
  const S0 = (rows[0]?.S0_total ?? 0);
  // v1.3 employer tax-cut KPIs.
  // Initial cut: annual employer savings from the fixed year-2 rate reduction.
  // Eventual cut: freed employer legacy obligation at end of horizon (t=69) —
  //   the annual amount that could be returned as structural ongoing tax relief.
  const employerCutInitialRow = rows.find(r => (r.employerCutInitial_t ?? 0) > 0);
  const employerTaxCutInitial = employerCutInitialRow?.employerCutInitial_t ?? 0;
  const employerTaxCutEventual = last.employerCutEventual_t ?? 0;
  // Recognition bond KPIs (zero when chileMode=false).
  // New model: one-off issuance at t=0 (chileB0), zero-coupon, redeems at each cohort retirement.
  const totalBondsIssued = rows[0]?.bondIssuance_t ?? 0;  // one-off at t=0 = chileB0
  const totalRepayFund = last.cumRepayFund_t ?? 0;
  // PR #26: bondNetObligation = remaining BR_t stock at end of horizon (bonds not yet redeemed).
  // The old BR_t − cumRepayFund formula was incorrect (repayFund inflows were never spent from it).
  const bondNetObligation = last.BR_t ?? 0;
  const totalBondRedemptions = rows.reduce((s, r) => s + (r.bondRedemption_t ?? 0), 0);
  // PR #26: split of how redemptions were funded.
  const totalDebtFinancedRedemptions = rows.reduce((s, r) => s + (r.debtFinancedRedemption_t ?? 0), 0);
  const totalDrawnFromRepayFund = rows.reduce((s, r) => s + (r.drawnFromRepayFund_t ?? 0), 0);
  const finalRepayFundBalance = last.repayFundBalance_t ?? 0;
  // PAYG counterfactual: sum of what transitional PAYG flow would have been.
  const totalPaygCounterfactual = rows.reduce((s, r) => s + (r.transitionalPaygExpGross_t ?? 0), 0);
  // §5.16 Sweden ABM KPIs (zero when swedenMode=false or ABM disabled).
  const totalABMCut = rows.reduce((s, r) => s + (r.abmCut_t ?? 0), 0);
  const peakABMCut = Math.max(0, ...rows.map(r => r.abmCut_t ?? 0));
  const peakABMCutRow = rows.find(r => (r.abmCut_t ?? 0) === peakABMCut);
  const peakABMCutYear = peakABMCutRow?.year ?? null;
  // Minimum balancing ratio = worst pension haircut (1.0 = no cut, 0.5 = floor).
  const minABMFactor = Math.min(1, ...rows.map(r => r.abmFactor_t ?? 1));
  const abmYearsActive = rows.filter(r => (r.abmFactor_t ?? 1) < 0.999).length;
  // Cumulative budget-général transfers into the pension system — the "budget
  // sacrifice": resources diverted from education / justice / solidarity to
  // pensions. Nominal cumul + deflated to constant-2027 € at the configured π.
  const totalFiscalTransfer = rows.reduce((s, r) => s + (r.fiscalTransfer_t ?? 0), 0);
  const totalFiscalTransferReal = rows.reduce(
    (s, r) => s + (r.fiscalTransfer_t ?? 0) / Math.pow(1 + (r.pi ?? 0.02), r.t), 0);
  return {
    peakDebt, peakDebtYear, debtFreeYear, totalInterest,
    finalCapi, finalCapiReal, finalDebt, finalDebtReal, netPosition, netPositionReal, minSpread, S0,
    pvLegacyTotal: last.pvLegacyCum_t,
    pvCapiPayoutTotal: last.pvCapiPayoutCum_t,
    totalFiscalTransfer, totalFiscalTransferReal,
    totalCapiShortfall, peakCapiShortfall, firstShortfallYear,
    employerTaxCutInitial, employerTaxCutEventual,
    totalBondsIssued, totalRepayFund, bondNetObligation, totalBondRedemptions,
    totalDebtFinancedRedemptions, totalDrawnFromRepayFund, finalRepayFundBalance,
    totalPaygCounterfactual,
    totalABMCut, peakABMCut, peakABMCutYear, minABMFactor, abmYearsActive,
  };
}
