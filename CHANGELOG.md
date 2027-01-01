# Changelog

All notable changes to CapiModel are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to semantic versioning where appropriate.

## [Unreleased] — Debt above 300 % of GDP: wording and sources (1 Jan 2027)

The expert simulator said that no country has sustained debt above 300 % of GDP without a restructuring. It now
says: to our knowledge, none has without a restructuring **or high inflation**. France is the counterexample to
the old sentence: on a recent series (Institut Avant-garde, 2025) its debt passed 300 % of GDP in each world war,
and after 1945 inflation, not default, wiped it out. The claim that debt above 90 % "systematically" lowers growth
is gone: it was contested in 2013 (Herndon, Ash and Pollin). Text only: no calculation changes.

## [Unreleased] — Crisis years: pensions only, other deficits not counted (24 Dec 2026)

The crisis year (2077 without reform, 2067 in panic) now says next to it that the model follows
pensions only and holds the rest of public debt at 119 % of GDP. With the other deficits, the two
whole-budget simulators, which use the same crisis rule, give a year around 2050. Text only: no
calculation changes. The 119 % is now dated 2027 instead of « aujourd'hui », and the simplified view
keeps the note when its chart shows a crisis year for a reform that cannot be balanced.

## [Unreleased] — « Équinoxe » renamed « Équinoxe 2025 » (24 Dec 2026)

Every label, page text and document now names the package « Équinoxe 2025 » (Patrick, 24 Dec 2026).
The package is the one in Parti Équinoxe's *Contre-budget 2026*, prepared in 2025, not the one in its
later counter-budget for 2027. Names in the code (`useEquinoxe`, `equinoxeOnly`…) and past entries of this changelog are
unchanged. No calculation changes.

## [Unreleased] — Existing debt refinanced at the scenario's rate (24 Dec 2026)

The charts added 4 %/yr to debt above 150 % of GDP. That counted the risk premium twice,
hit credible reforms as well and never entered the deficit. It is replaced by a cost inside
the engine: the existing debt (119 % of GDP) takes on the scenario's risk premium as it is
refinanced, 1/8.5 of it a year (average maturity 8 years 184 days, Agence France Trésor,
end 2025). New parameter `existingDebtMaturityYears`; new outputs `existingDebtPremium_t`,
`refinancingCost_t`. The 250 % of GDP restructuring trigger is unchanged.

Year of forced restructuring, before → after (after, market panic):

| Scenario | Neutral | Low productivity | Prudent |
|---|---|---|---|
| Actuel | 2071 → 2077 (2067) | 2060 → 2066 (2058) | 2055 → 2059 (2052) |
| Équinoxe | none → none (none) | 2074 → 2080 (2071) | 2062 → 2067 (2060) |
| Équilibre 2070 | none → none (none) | none → none (none) | not feasible |
| Suède | none → none (none) | none → none (none) | none → none (none) |
| Chili financé | none → none (none) | 2065 → none (2068) | 2055 → 2060 (2054) |
| Capi pur | 2049 → 2051 (2047) | 2048 → 2049 (2045) | 2042 → 2046 (2042) |

- « Chili financé »: transition debt peaks at 4 739 Md€ in 2072 (was 3 474 in 2071), cleared
  2077 (was 2075); total debt 167 % of GDP. If markets do not credit the reform: 244 %, not
  repaid by 2096.
- « Transition financée »: peak 3 429 → 4 594 Md€, cleared 2075 → 2077.
- « Hypothèses de base »: engine debt peak 245 % → 295 % of GDP, over 250 % from 2058.
- The simplified view and the simulator show the crisis year under market panic (the
  "stress" premium) when it differs. That premium (+25 / +5 bp per point above 150 % of
  GDP) is now never below the central one; before, a panic cost less than the central case
  up to about 154 % of GDP and could postpone or remove a crisis.
- Sensitive to the refinancing pace if markets do not credit « Chili financé »: total debt
  peaks at 214 % of GDP with 17 years, 244 % with 8.5, forced restructuring in 2073 with 5.
- Intro: the 2050 debt is described as caused by pensions, interest included, and the 2050
  financing need shows its interest share.
- Intro texts: outdated dates for Équinoxe, no reform and Capi pur corrected.

## [Unreleased] — 10 % pension allowance counted once (24 Dec 2026)

Ending the 10 % income-tax allowance on pensions was counted twice in the Équinoxe
package: as a 5 Md€ cut in pensions (`S0_irDeduction`) and as 7 Md€ of revenue (`A0`).
It is now counted once, as 5 Md€ of tax revenue that follows the number of retirees and
pension indexation. `A0` is removed. Official cost of the allowance: 4.8 Md€ in 2024,
5.3 Md€ forecast for 2025 (PLF 2026, Voies et moyens II, item 120401).

- « Transition financée »: peak 2 496 → 3 429 Md€, debt-free 2074 → 2075.
- `equinoxeAndLabour`: debt-free 2086 → **never** (2 138 Md€ left in 2096).
- « Chili financé »: peak 2 507 → 3 474 Md€, debt-free 2074 → 2075, total debt 157 % of
  GDP (was 148 %). Under neutral conditions no scenario of the intro ladder changes
  collapse status, but the margin is thin: on the overlay's own measure (4 %/yr added
  above 150 %) « Chili financé » peaks at 239 % (was 148 %) against a 250 % trigger, and
  crosses it in 2072 if the measure yields about 3 Md€ or less.
- Other conditions, collapse year: « Chili financé » 2068 → 2065 (low productivity) and
  2056 → 2055 (prudent); Équinoxe 2077 → 2074 and 2065 → 2062.
- Labels: « Économies Équinoxe » becomes « Effet budgétaire Équinoxe » (10 of the
  27.7 Md€ is tax revenue); the simplified view says its pension figure is before tax.
- Not modelled: the 1 000 € cap on the allowance in the 2027 budget, which would shrink
  the remaining gain.

## [Unreleased] — Cross-repo calibration alignment and reform-dependent sovereign premium (4 Dec 2026)

Aligns the macro-financial base with budget_fr_sim_test and policyengine-fr
(cross-repo audit 2026-12-04 §3.1) and adopts a reform-dependent sovereign premium:

- **Pension expenditure** `E0` 413 → **423 Md€** (14.1 % of the 3 000 Md€ base, COR
  June 2026: 422.2 Md€ in 2025; gross spending of the whole system, including
  ≈ 21 Md€ of management, social action and minimum vieillesse — pensions paid
  ≈ 401 Md€) and `fiscalTransferBase` 40 → **50 Md€** so that
  resources = 13.9 % of GDP and the balance stays at COR's −0.2 % when the
  fiscal transfer is on (UI 'full' mode; the engine default 'none' excludes it).
- **Base sovereign rate** `r_d_base` 3.5 % → **4.0 %** (EC DSM / Ageing Report
  long-run anchor, 2 % real + 2 % inflation), documented as a long-run marginal
  rate on new long-term debt, not a spot rate. AFT references corrected: OAT
  medium/long-term issuance 3.14 % in 2025 (not 3.35 %), 3.61 % in Jan–Oct 2026 (nominal OATs, same basis as budget_fr_sim_test);
  all issuance incl. BTF 2.73 % in 2025.
- **Sovereign premium — two separate settings.**
  *How strongly markets price extra debt* (`premiumCalibration`, exported
  `PREMIUM_CALIBRATIONS`): **'central'** (default, literature) — nothing at the
  2027 starting ratio (119 %), then **+3 bp per point** of added debt/GDP when the
  reform is not credible and **+1 bp** when it is (Kirpson & Staehr 2025; Pamies,
  Carnot & Pătărău 2021; Laubach 2009 per point of debt; same slope as
  budget_fr_sim_test); **'stress'** (confidence crisis, Patrick's 4 Dec rule) —
  nothing up to 150 %, then +25 / +5 bp per point.
  *Whether markets credit the reform* (`premiumRegime`): credible = a funded reform
  or pension cuts that lower average
  debt/GDP by at least 10 points versus the no-reform counterfactual, judged on
  policy content alone (both runs without premium); not credible = status quo or
  unfunded reform. Values 'auto' (default) / 'noCredit' / 'credit'; unknown values
  of either setting throw. Also `rpSlopeReform`, `reformMaterialityPp`,
  `buildNoReformParams`, row fields `reformCredited` / `premiumCredited_t`. The credit is
  re-examined every year: it applies only if, over the previous year, debt grew
  by less than GDP or by fewer euros than the capitalisation fund, and — above
  `creditCeilingPct` = 200 % of GDP — only if transition debt is covered by the
  part of the fund not owed to retirees (K minus the retirees' pot, or the
  reserve for pensions in payment where the pot is not tracked; new row field
  `freeFund_t`). Without this ceiling the unfunded switch (« Capi pur ») kept the
  credit at 308 % of GDP and repaid, once wage growth moves to COR central. Chilean and
  Swedish modes are reforms (switched off in the counterfactual). Expert-simulator
  switches « Réaction des marchés à la dette » (Centrale / Stress) and « Les
  marchés reconnaissent une réforme crédible ». `r_d_cap` 20 % → 15 %;
  collapse-overlay trigger tied to `r_d_cap − 50 bp`.
- **Real wage growth** `w_r` 0.4 % → **0.7 %** (COR central scenario, June 2026;
  the same central path as budget_fr_sim_test). The COR low-productivity variant
  (0.4 %) is a named condition: « Productivité basse » in the expert simulator
  (`CONDITIONS.productivite_basse`, deep-linkable) and « Productivité basse (COR 0,4 %) » in
  the simplified view (`MACRO_CONDITIONS.productivite_basse`). Patrick reversed the same-day
  0.4 % choice: a below-central productivity default widens the gap between
  funded returns and the pay-as-you-go return, which flatters the case for
  capitalisation. The « Optimiste » condition and preset move from 0.8 % to
  **1.0 %**, the COR high-productivity variant, so the low and high conditions
  sit symmetrically around the central path (Patrick, 7 Dec 2026). Effect on
  `v1_optimiste` (central premium): peak 6 536 → 5 538 Md€, still not repaid.
  Effect (central premium): « Transition financée » / « Chili financé » peak
  ≈ 1 260 Md€ in 2048, debt-free 2071; Équinoxe alone reaches forced
  restructuring ~2090 instead of ~2069; no reform ~2064 instead of ~2057; the
  unfunded switch still ends far above no reform (thanks to the credit ceiling).

Effect (central calibration, at w_r 0.4 % — before the wage-growth change below): « Transition financée » peak 1 272 → 2 086 Md€,
debt-free 2074 → 2078 (stress calibration: 2 003 Md€, 2077 — it peaks at 146 %,
below the stress threshold, so the central slope from 119 % costs it slightly
more);
« Chili financé » still repaid; « Optimiste » and the Chilean balanced
transition stuck (no spiral); the overlapping cascade loses the credit in the
2040s (debt outgrows GDP and its fund) and spirals; no-reform, « Capi pur » and
Équinoxe alone spiral — the ladder's « financing is the point » holds.

## [Unreleased] — Review fixes: KPI defects + documentation truth-reconciliation

Fixes from the 2026-07 external review (weekend-review, CapiModel BUGS.md).

- **PR B recalibration finally written down** (B1). The June-2026 re-anchoring
  of the demographic tables on INSEE-2026 / COR-RA2026 vintages flipped the
  headline result: `v1_default` (minimal balanced cascade) went from
  "manageable transition deficit, peak ≈ 7 573 Md€ (2064), declining" to an
  unambiguous **debt spiral** (peak = final D_t ≈ 164 355 Md€ in 2096, r_d
  pinned at the 20 % cap, min spread −13.5 %); only `v1_finance`
  ("Transition financée") stays solvent (peak 1 272 Md€ in 2065, debt-free
  2074). Until now the only account of this flip was a docstring in
  `presets.js`. The results tables in `CapiModel_overview.md` are regenerated
  from the live engine, THEORY.md's demographic-kernel and invariant sections
  are updated, and the stale walkthrough table is flagged as pre-PR-B.
- **`extractKPIs` real-terms deflator fixed** (B7). Was a dead ternary that
  always deflated at 2 % regardless of configured π; rows now carry `pi` and
  all real KPIs deflate with it (latent bug — π is not UI-adjustable).
  Fixtures regenerated for the additive `pi` row field (values unchanged).
- **`debtFreeYear` means permanently debt-free** (B8). Previously reported
  the first year with D_t < 1 even if debt exploded afterwards
  (`equinoxeAndLabour` reported "debt-free 2034" while ending at
  13 326 Md€). Now: the year after the last indebted year; null if indebted
  at horizon end.
- **Broken root scripts repaired** (B10). `test_payg_baseline.mjs` and
  `scenario_cutoff_analysis.mjs` had rotted against the current module layout
  (PRESETS moved to `presets.js`) and row/param schema; both run again, with
  retired v0.x parameters defaulted and documented.
- **Doc drift cluster** (B9): THEORY.md indexed-retirement-age text now
  states the 0.92 life-expectancy indexation fraction (the ½-rule rationale
  was stale), the demographic "synthetic placeholders" paragraph replaced
  with the real primary-source data status, test counts corrected (now 359),
  `cdc_legacy_fund_model.md` marked partially superseded (stops at eq 33 of
  60), `INTRO_LADDER_MAPPING.md` updated for the dropped unfunded
  "Mode Chilien" rung, and CLAUDE.md rewritten against the actual repo state
  (60 equations, presets in `presets.js`, no Monte Carlo module, Supabase
  feedback backend, orphaned TransitionWalkthrough).
- **New tests**: `tests/kpi-fixes.test.js` (8 tests) locks the π deflator and
  the permanent-debt-free semantics.

## [v2.0] — Demographic kernel

Opt-in actuarial demographic kernel (`demoMode: 'actuarial'`), per
`DemographicKernel_plan.md`. Replaces the parametric smoothstep kernel
(eqs 7c/7d/7e) with table-driven equivalents sourced from COR June 2025
and INSEE T60 2023.

- **Actuarial kernel functions** — `activePopFactor_actuarial` (7d′),
  `retireeIdx_actuarial` (7c′), `cohIdx_actuarial` (7e′). All produce
  normalised indices (ratio to t=0), so downstream equations are
  structurally unchanged. Dispatched in the §5.2 loop block by `demoMode`.
- **§6.5 per-cohort population mask** — in actuarial mode, `legacyShareAvg_t`
  is now a true mortality-weighted mean across capi-cohort sub-populations,
  each aged with differential T60 survival. Replaces the v1.1 held-flat
  blend (which froze the average at the capi-retiree peak and carried a
  ~1.7 % conservative peak-debt bias). Parametric mode keeps the held-flat
  blend unchanged.
- **Démographie UI** — mode radio (paramétrique / actuariel), COR scenario
  dropdown (haute / centrale / basse), and a Tier-B female-mortality-mix
  slider.
- **Config** — `demoMode` (default `'parametric'` at v2.0, promoted to
  `'actuarial'` at v2.1), `demoScenario` (default `'cor_central'`),
  `mortalityFemaleFraction` (default `0.52`).
- **Tests & fixtures** — structural + per-cohort-mask coverage; new
  `tests/fixtures/v2.0-actuarial-cor-central-trace.json` locks the
  actuarial engine path. The `v1.1-default-trace.json` parametric fixture
  is unchanged — parametric output is bit-identical to v1.x.

**Out of scope:** Monte Carlo scenario alignment (spec §9.5) — the active
root build has no Monte Carlo module.

## [v2.1] — Real demographic data + actuarial default

Primary-source data transcription for `src/demographic-tables.js`; promotes
`demoMode` default from `'parametric'` to `'actuarial'`. No engine changes.

- **COR_*.P_act** — Real COR RA2025 active population (cotisants). Source:
  `hypo_cotisants_chomage_2025.xlsx`, "Emploi total" sheet. Scenarios:
  `cor_central` ← Chô_7%, `cor_high` ← Chô_5%, `cor_low` ← Chô_10%.
  Data 2024–2070; flat-extrapolated 2071–2096.
- **COR_*.P_ret** — Real COR RA2025 retiree counts. Source: `Données
  complémentaires RA2025`, sheet "Cotisants_Retraités", "tous retraités"
  rows. P_ret is driven by mortality/longevity (not unemployment): all
  three economic scenarios diverge by at most ~58k out of ~21M at 2070.
  Data 2024–2070; flat-extrapolated 2071–2096.
- **INSEE_T60_QX_MALE / _FEMALE** — Real INSEE population projections 2021–
  2070, central scenario, single-age qx table (`00_central_QX.xlsx`, 2027
  period column, ages 61–106 ÷ 100 000). Convention: engine index `i`
  holds `qx_insee(61+i)` (INSEE "âge atteint dans l'année" offset). Verified:
  engine survival curve reproduces INSEE published "Survie par âge" to <2e-6.
  LE(65) 2027: male 20.199 yr, female 23.868 yr (matches COR RA2025 Fig 1.3).
- **RETIREE_AGE_WEIGHTS_2027** — Calibrated from INSEE birth cohorts 1942–1963
  × period survival × COR RA2025 Fig 4.6 taux de retraités by age. Modal
  weight at age 68 (peak baby-boom cohort); WWII dip at age 83.
- **`demoMode` default → `'actuarial'`** — Now that all four arrays hold
  primary-source data, the actuarial kernel is the simulator default. The
  `v1.1-default-trace.json` parametric fixture test is explicitly pinned
  to `demoMode:'parametric'` as a permanent backward-compat guard.

## [v1.1]

Per-cohort PAYG accrual added to the v1.0a engine. Resolves the binary
cohort-routing understatement: v1.0a's eq 23/24 split treated every
capi-cohort retiree as having zero PAYG entitlement, ignoring the years
they had contributed before transitioning. v1.1's eq 25b adds back
`E^trans_t = R^capi_t × legacyShareAvg_t × E0_legacy_t × I_t` on top of
`legacyExp_t` (= E_t), restoring those accrued rights.

Default-preset deltas vs the v1.0a fixture (substantially larger than the
original 5–15% peak-debt estimate in the spec — at the spec stage we did
not have the additive E^trans channel in front of us, so the 5–15% guess
was a lower-bound projection on the headline KPI):

- peak `r_d(t)`: 4.45% (2057) → 5.50% (2065)  — +24% relative
- peak debt: 5 470 Md€ (2059) → 8 594 Md€ (2068) — +57% relative
- total interest paid: 5 948 Md€ → 15 473 Md€ — +160% relative
- debt-free year (default): 2082 → never reached within the 70-yr horizon

The v1.0a tag is preserved at `spec-v1.0a-final`; any v1.0a-anchored
published numbers must be restated under v1.1.

- **Per-cohort accrual share** (eq 15a) — closed-form piecewise-linear
  share `legacyShare(B)` by birth year `B`, parameter-free at the cohort
  level beyond `cutoffAge` / `retirementAgeBase` / `Y0`. Boundary
  discipline: cohort with age = `cutoffAge` in Y0 is transitional
  (28/42 ≈ 0.667 with defaults), NOT full-PAYG.
- **Population-weighted running average** (eq 15b) — `legacyShareAvg_t`
  maintained as a single state scalar, blended each year from new
  capi-cohort entrants. Held flat when `capiRetirees_t` declines
  (mortality > new entries — late-horizon plateau).
- **Aggregate transitional PAYG expenditure** (eq 25b) —
  `E^trans_t = R^capi_t × legacyShareAvg_t × E0_legacy_t × I_t`. Uses the
  same post-Équinoxe `E0_legacy_t` as full-legacy retirees per §5.6.1
  per-portion scoping.
- **Total PAYG outflow** (eq 25c) — `E^total_t = E_t + E^trans_t`, fed
  into the §5.9 waterfall via revised eq 39'
  (`deficit_t = E^total_t − nonEmplrNet_t`). `legacyExp_t` is preserved
  unchanged in semantics and value.
- **Panel realignment** — `IndividualPerspectivePanel` now reads engine
  output directly (`legacyShareOfCohort` + `E0_legacy_t × I_factor_t / R0`),
  so the per-individual sum across transitional cohorts coincides by
  construction with the engine's `transitionalPaygExp_t`. Resolves the
  PR #6/#7 dual-rights divergence.
- **Diagnostics** — three new row-level fields: `legacyShareAvg`,
  `transitionalPaygExp_t`, `totalLegacyOutflow_t`.
- **Mortality bias** (held-flat assumption) — measured 1.7% on peak debt
  under a linear-in-age mortality proxy, well below the 2% threshold.
  Held-flat retained for v1.1; v1.2 actuarial work flagged in §5.6.1.

Reference fixtures: `tests/fixtures/v1.0a-default-trace.json` is preserved
unchanged (archival); `tests/fixtures/v1.1-default-trace.json` is the new
regression target. See spec §5.6.1, §10.14 (status update), §12 (fixture note).

## [v1.0a]

Four model corrections versus v1.0:

- **Risk-free rate split** — `r_f_portfolio` (legacy fund return, Tier A) and
  `r_f_annuity` (annuity-hedging cost, Tier B) are now distinct parameters,
  resolving a carry-trade arbitrage in capi annuity pricing.
- **Uniform HLM unit decay** (eq 27) — `ΔU_t = U₀ × (1−ρ)^t × ρ` for all *t*,
  restoring mass conservation across the 20-year HLM transition.
- **Capi pensions paid by actuarial share** of fund assets
  (`capiAssetShare_t`, eq 53), not per capita. The v1.0 per-capita formula
  silently expropriated accumulating workers' savings to early retirees,
  masking the real actuarial gap.
- **Équinoxe split by perimeter** — benefit-side reduction applies to legacy
  retirees only (eqs 18b–18c); CSG/CRDS restoration applies to all retirees,
  legacy and capi (eqs 21a/21b/22).

See spec §5.5, §5.7, §5.13 for the full derivations.
