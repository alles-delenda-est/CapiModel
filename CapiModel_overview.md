# CapiModel v2.1 — Pension-Transition Simulator

**Live demo:** https://capi-model.vercel.app

---

## Unit and accounting conventions

All stock and flow values are **nominal** (current euros) unless explicitly stated otherwise. Real values are noted as "real (2027 €)" and are obtained by deflating by cumulative CPI at π = 2 %/yr. No nominal and real flows are ever added directly within the engine.

| Convention | Treatment |
|---|---|
| Stocks (`D_t`, `K_t`, `F_t`) | Nominal Md€ |
| GDP, wages, contributions | Nominal Md€ / Md€/yr |
| Interest rates (`r_d_t`) | Nominal |
| Portfolio return (`r_f_portfolio`) | Real; converted to nominal by Fisher: `(1+r)(1+π)−1` |
| Annuity discount rate (`r_f_annuity`) | Real; converted to nominal for annuity pricing |
| Capi return (`r_c`) | Real; Fisher-converted before K_t update |
| Pension benefits | Price-indexed (implicit via `I_factor_t = (1+π)^t`) |
| Displayed real values | 2027 euros, deflated by `(1+π)^t` |

---

## What it models

An interactive browser-based simulator modelling France's transition from pay-as-you-go (PAYG / répartition) pensions to full capitalisation. The model implements **60 numbered equations** over a 70-year horizon (Y0 = 2027, runs to 2096) tracking three coupled stocks:

- **`F_t`** — legacy pension fund (CDC-managed reserve)
- **`D_t`** — sovereign transition debt accumulated during the PAYG wind-down
- **`K_t`** — capitalisation pot (individual capi accounts, modelled in aggregate)

plus a background tracker **`D^{ext}_t`** (pre-reform sovereign debt, grown proportionally with nominal GDP as a stylised accounting convention — not a fiscal projection).

The model boundary is the **pension-system cash balance**: it covers pension expenditure, contribution revenue, investment income, and sovereign borrowing. CSG/CRDS restoration is treated as pension-system revenue. General-government primary balance, tax base, and consumption effects are outside the scope of v2.0.

---

## Financing levers and political-feasibility context

| Lever | Default value | Technical feasibility | Legal / political friction |
|---|---|---|---|
| CDC balance-sheet transfer (~220 Md€) | F0 ≈ 340 Md€ (combined) | Uncertain — CDC assets are encumbered by regulated-savings guarantees and long-term mission obligations. Only *net transferable surplus* should be counted. | Very high |
| FRR transfer (~21 Md€ at end-2024) | Included in F0 | High — FRR was already earmarked for PAYG relief until 2020 | Medium |
| Agirc-Arrco reserves (~86 Md€ at end-2024) | Included in F0 | Medium — these are assets of a private *paritaire* scheme, not state property | Very high — requires political decision to nationalise |
| HLM cessions | ρ = 5 %/yr of remaining stock | Medium — stock exists; logistics are feasible | Very high — 5 %/yr is ~50× recent observed annual sales |
| Employee contribution diversion to capi | τ_s = 11.3 % redirected for under-50s | High mechanically | High — social-contract impact |
| Employer contribution waterfall | τ_e = 16.5 %, legacy-first | High | Medium |

**Note on F0:** The 340 Md€ Day-1 transfer aggregates gross book values of CDC assets, FRR, and Agirc-Arrco reserves. A conservative reading — netting CDC liabilities, regulated-savings obligations, and legal encumbrances, and treating Agirc-Arrco as a political scenario rather than a neutral transfer — would substantially reduce this figure. The model is transparent about this; users should regard F0 as an upper-bound political scenario.

---

## Reform mechanism

- **Initial reserves** (`F0` = 340 Md€) — Day-1 transfer to the legacy fund (see table above).
- **Employee contributions** (`τ_s` = 11.3 % of gross wages) flow to individual capitalisation for workers below `cutoffAge` in 2027 (default: 50). Workers above the cutoff keep 100 % PAYG rights; those below retain a proportional legacy share (per-cohort accrual, §5.6.1).
- **Employer contributions** (`τ_e` = 16.5 %) cover legacy pension deficits first; any surplus flows to the capi pot. The balanced cascade (v2.1 UI default) enforces `phiF = 0`: all employer contributions flow to legacy first, and the seven-step waterfall handles capi-side distribution.
- **HLM cessions** — `ρ` = 5 %/yr applied to the *remaining* stock each year (geometric decay: `ΔU_t = U₀ × (1−ρ)^t × ρ`). This implies cumulative disposals of approximately **64 %** of the original 5.3 M units over 20 years — far above the ~10,900 units sold in 2024. This is a deliberately aggressive political scenario. 95 % of capital gains (net of book value, with optional volume-discount haircut) remit to the legacy fund.
- **Équinoxe pension reform** — three components (§5.5):
  1. *Brackets reduction* — progressive cut on pensions above 1 800 €/mo, capped at 20 % above 4 000 €/mo. ~17.7 Md€/yr at t = 0. Applied to legacy-cohort retirees only.
  2. *IR-deduction abolition* — 5 Md€/yr at t = 0, decays with cohort size.
  3. *CSG/CRDS restoration* — 5 Md€/yr at t = 0, grows with retiree index (all retirees including capi).
- **Retirement age** — two modes: `fixed` (default: 64) or `indexed` (rises by half the gain in life expectancy at 65, mirroring Swedish NDC). Hard floor 60, ceiling 70.
- **Residual deficits** are covered by sovereign borrowing at the endogenous rate `r_d(t)`, with a linear premium on combined debt/GDP (central: +3 bp per point above the 2027 starting ratio of 119 %, +1 bp with a credible reform; stress: +25 / +5 bp above 150 %), capped at 15 %. This function is a **reduced-form heuristic** for fiscal-stress pricing, not a sovereign-debt model. Sovereign crises are nonlinear; the smooth cap is a conservative bound.

---

## v2.1 balanced cascade (current user-facing default)

The current UI default is the **§5.13 balanced cascade** (`cashFlowMode: 'balanced'`), which replaced the v2.0 overlapping cascade as the standard user-facing waterfall. Legacy mode and overlapping mode remain available for backward-compatibility and comparison.

### How the balanced cascade works

The cascade tracks a separate **retirees' pot** (`K_retirees_bal`) alongside the main fund (`K_t`). Each year the system distributes through seven ordered steps:

| Step | Action | Cap / constraint |
|---|---|---|
| 1 | K_retirees_bal grows by nominal floor return | `K_retirees_bal × annuityFloorRate` (preserves pension reserve) |
| 2 | New retiree transfer: incoming cohort funded from K_t | `K_t × σ_capi × retirementRate × capiAssetShare_t` |
| 3 | Floor payment: guaranteed annuity floor paid from K_retirees_bal | `K_retirees_bal × annuityFloorRate` |
| 4 | Solvency buffer: maintain K_retirees_bal ≥ floor × T_solvency | Top-up from K_t if needed |
| 5 | Debt sweep: excess surplus repays D_t | min(75 % of surplus, returnSweepCap, kSweepCap, gdpSweepCap, D_t) |
| 6 | Bonus: upside distributed to capi retirees | Bounded by actuarial surplus on K_retirees_bal |
| 7 | K_close: remaining surplus reinvested into K_t | — |

**K_retirees_bal separation:** Only retirees' accumulated pot serves pension payouts; worker savings accumulate separately. This prevents cross-subsidisation and preserves K_t as a long-term pension reserve.

**Actuarial bonus cap:** the capi bonus is bounded by `K_retirees_bal × (annuityRate_t − annuityFloorRate) − capiDebtRepaid_t × retireeFrac_t`. This cap allows principal drawdown as a properly funded pension (paying above floor from capital), while preventing over-distribution that would deplete the retirees' pot.

**75 % surplus sweep cap:** the debt repayment step (step 5) is limited to 75 % of surplus above floor (`debtSweepSurplusFrac: 0.75`). This preserves 25 % of surplus for capi bonus even when transition debt is outstanding, preventing the bonus from collapsing to zero.

**capiAssetShare_t:** accounting identity — `min(1, cumulative net capi contributions / K_t)` — not a free parameter. Starts at 0 (Y0), rises toward 1 in early accumulation years, then gradually declines as compounded reinvested returns grow faster than new contributions.

### Parameters removed from the UI

Six parameters that were redundant with the cascade are no longer exposed as user controls (they remain active in legacy mode for backward compatibility):

| Parameter | Role | Replacement in cascade |
|---|---|---|
| `alpha` | PAYG-surplus fraction → debt | Cascade step 5 |
| `lambda` | Transition levy on contributions | Cascade step 5 contribution top-up |
| `Tlambda` | Lambda activation year | — |
| `phiF` | Employer floor to capi | Hardcoded 0; cascade floor handles capi payout |
| `thetaBuffer` | Surplus-growth levy buffer | Cascade step 7 (K_close reinvest) |
| `tauK` | Annual stock levy on K_t | Cascade step 5 |

---

## Fiscal transfers (diversification des moyens de financement)

The current French pension system is partly sustained by earmarked fiscal transfers: CSG contributions, FSV (Fonds de Solidarité Vieillesse) transfers, and État contributions totalling ~40 Md€/yr at reform start. The model treats these as a tapering `fiscalTransfer_t` that supports the transition through the double-payment period and phases out as the capi system becomes self-sustaining.

**Transfer formula:** `fiscalTransfer_t = fiscalTransferBase × legacyFrac_t`, where `legacyFrac_t = min(1, legacyRetirees_t / retireeIdx_t)`. As the legacy transitional cohort dies off, `legacyFrac_t → 0` and transfers taper to zero. `fiscalTransferBase` defaults to 40 Md€/yr (approximate DREES combined CSG/FSV/État pension-system transfers, COR 2024).

**Three transfer modes** (`fiscalTransferMode`):
- `'none'` *(UI default and engine `DEFAULT_CONFIG`)*: no transfers — État/FSV inflows are netted from the revenue stream so the true PAYG deficit shows up directly in `D_t`. Also preserves bit-identical test-fixture backward-compatibility.
- `'full'`: transfers included; residual deficits still covered by `D_t` borrowing.
- `'no-debt'`: transfers included, but no new `D_t` borrowing; residual fiscal gap tracked as `fiscalGap_t` (off-balance-sheet).

All six app-facing presets (`v1_default`, `v1_optimiste`, `v1_stress`, `equinoxeOnly`, `labourHousingOnly`, `equinoxeAndLabour`) spread `UI_CONFIG`, which inherits `fiscalTransferMode: 'none'` from `DEFAULT_CONFIG`. The user can flip the canonical Diversification toggle in the Simulateur to compare against `'full'` or `'no-debt'`.

---

## Canonical mode switches

The Simulateur UI includes a **Modes canoniques** panel with three toggle groups:

| Toggle | Parameter | Options |
|---|---|---|
| Diversification | `fiscalTransferMode` | Avec dette (full) / Sans dette (no-debt) / Désactivée (none) |
| Mode Chilien | `chileMode` | On / Off |
| Mode Suédois | `swedenMode` | On / Off |

**Mode Chilien** (engine logic: PR21b/c) implements recognition bonds: accrued PAYG rights of transitional workers are converted to state-issued bonds credited directly to K_t at retirement, replacing the PAYG outflow with a funded mechanism. Bonds are indexed to French inflation (iota) with zero redemption value; each year the outstanding bond stock pays a coupon = BR_t × iota (new expense, debt-financed). Tracks `BR_t` (cumulative issuance), `bondIssuance_t` (annual issuance), and `bondCouponService_t` (annual coupon expense).

**Mode Suédois** (engine logic: planned) implements a Swedish-style notional defined-contribution overlay: contribution credits accrue at a shadow rate linked to GDP growth; payouts are from the notional account balance, not a real funded pot.

---

## Return and rate assumptions

| Rate | Symbol | Default | Description |
|---|---|---|---|
| Legacy Fund portfolio return | `r_f_portfolio` | 4.5 % **real** | Diversified 60/40 expected return (OECD historical median). This is a **risky expected return**, not a guaranteed rate. It should be stress-tested heavily; see presets. |
| Capi pot return | `r_c` | 4.5 % real | Capi fund return (similar 60/40 mandate). Subject to GE penalty above `geKneeRatio`. |
| Annuity discount rate | `r_f_annuity` | 1.5 % real | French OATi-equivalent inflation-linked sovereign rate, used to price the guaranteed annuity floor. This is a **liability discount rate**, not an expected return. |
| Sovereign borrowing rate | `r_d(t)` | 4.0 % base (nominal) | Long-run marginal rate on new long-term debt (EC long-run anchor); endogenous premium on combined debt/GDP. |
| Inflation | `π` | 2 % | Used for Fisher conversions and benefit indexation. |
| Wage growth | `w_r` | 0.7 % **real** | Real wage growth = productivity; COR central scenario (June 2026). COR low variant 0.4 % available as the « Productivité basse » condition. Converted to nominal for contributions. |

A 4.5 % real expected return on a long-horizon public fund is defensible as a diversified-equity-heavy projection but is sensitive to return sequencing. Two scenarios with the same 70-year average return can have very different solvency outcomes if poor returns occur early in the transition (sequence risk). Stochastic return analysis is a v2.1 priority (see roadmap).

---

## Key features

- **Tier A simulator UI** — 18 user-facing sliders / selectors covering macroeconomic, workforce, retirement-age, capi-routing, HLM, and Équinoxe parameters.
- **Tier B expert menu** — annuity floor rate, endogenous-rate premium tuning, GE-penalty boundaries, employer contribution cut (v1.3).
- **Two distinct return/discount rates** — `r_f_portfolio` (risky expected return) vs `r_f_annuity` (liability discount rate). Setting them equal reproduces a carry-trade mispricing from v1.0.
- **Per-cohort accrued PAYG rights** (v1.1) — workers transitioning to capi retain proportional legacy entitlements via `legacyShareOfCohort(B)` (eq 15a), aggregated as `transitionalPaygExp_t` (eq 25b). The v1.0 binary-cohort split that understated state-funded outflow by 50–150 Md€/yr at peak no longer applies.
- **Endogenous borrowing rate** — sovereign risk premium rises with combined `D^{ext}_t + D_t` debt/GDP: central calibration from the literature (3 bp per point not credible, 1 bp credible, from 119 %), stress calibration 25 / 5 bp above 150 %; capped at 15 %. Credible = a funded reform or pension cuts that materially lower the debt path.
- **General-equilibrium return penalty** — capi return scales linearly to zero between `geKneeRatio` and `geFloorRatio`. UI_CONFIG uses recalibrated values (3× GDP knee, 8× GDP floor) to reflect empirical evidence (Norway's SWF earns ~6 %/yr at 340 % of GDP). DEFAULT_CONFIG keeps the original 2×/4× for test-fixture backward-compatibility. Only the return channel is modelled; GE effects on wages, employment, housing prices, savings displacement, and tax base are outside v2.1 scope.
- **State guarantee on capi pensions** — when K_avail cannot cover the guaranteed floor, the state borrows the shortfall, tracked in `CK_t`. In overlapping mode, this is structurally near zero because the floor (≈ 1.5 % × share × K_t ≈ 0.5–1.3 % of K_t) is always covered by nominal K_avail.
- **Active-population factor** — drives both the wage bill and GDP. Without this, the model overstates labour-force capacity in pessimistic demographic scenarios.
- **6 presets** — 3 baseline + 3 pedagogical partial-package scenarios (see below).
- **Fiscal transfers** (`fiscalTransfer_t`) — ~40 Md€/yr CSG/FSV/État transfers, tapering to zero as `legacyFrac_t → 0`; three modes: full, no-debt, none.
- **K_retirees_bal tracking** — separate retirees' accumulated pot inside the balanced cascade; prevents cross-subsidisation between worker savings and pension payouts.
- **Canonical mode switches** — Diversification / Mode Chilien / Mode Suédois toggles in the Modes canoniques UI panel.
- **Introduction page** (`#/intro`) — Direction-D landing aimed at general-public readers: hero, read-only sidebar of central-scenario parameters, debt-trajectory chart with peak-debt marker, 4-cell KPI strip (peak debt, cumulative interest, final capi pot in real €, minimum spread), `Approfondir` row linking to the deeper pages, four cardinal virtues and four major risks. All KPI and chart values are computed live from `runSimulation(PRESETS.v1_default.params)` and `extractKPIs` — the page does not embed pre-computed numbers, so engine drift surfaces immediately. See `tests/introPage-data.test.js` for the contract.
- **Simplified view** (`#/simple`) — 3 scenarios, 5 sliders, narrative cards for lay audiences.
- **Hypotheses page** (`#/hypotheses`) — every §3 parameter with default, kind, and rationale.
- **374 tests** — unit invariants, fiscal-transfer invariants, recognition bond invariants (coupon service + issuance), reference-trace regression against `tests/fixtures/v1.1-default-trace.json`, and 1000-config property-based suite (all passing).

---

## Default scenario results (`v1_default` preset, v2.1 balanced cascade, `fiscalTransferMode: 'none'`)

> **December-2026 recalibration — read this first.** Two calibration PRs
> changed this model's headline again: #65 (base rate 4.0 %; sovereign premium
> calibrated on the literature — +3 bp per point of debt/GDP above 119 % when
> the reform is not credible, +1 bp when it is — capped at 15 %; credit
> ceiling above 200 % of GDP) and #67 (real wage growth 0.7 %, the COR central
> scenario). Under the June-2026 demographics ("PR B") with the old premium
> rule, the minimal balanced cascade (`v1_default`) was a debt spiral (peak =
> final `D_t` ≈ 164 000 Md€, rate pinned at a 20 % cap). Under the central
> calibration it is a **bounded but uncleared deficit**: transition debt peaks
> at 9 545 Md€ in 2068 (combined public debt 234 % of GDP in 2063), then
> declines, and is never repaid within the horizon.
>
> **That result rests on markets crediting the reform.** `v1_default` is
> classed as credible because it lowers average debt/GDP by more than 10
> points against the no-reform counterfactual (`reformMaterialityPp`). The
> credit then applies year by year while debt grows more slowly than GDP or
> by fewer euros than the fund. Above the 200 % ceiling (2051–2077 here) it is
> kept only because the transition debt is covered by the fund's free
> assets, which are mostly workers' accumulating pots (whether those should
> count is an open question, see PR #65). Without the credit, or under the stress calibration, the same preset
> spirals again (sensitivity table below). Only the financed variant
> (`v1_finance`, "Transition financée") clears its debt under every calibration
> tested, but after the December 2026 double-count fix it peaks at ~158 % of GDP
> and crosses the ladder's crisis overlay; whether the pedagogy should stay based
> on it is an open question.

All values come from the live engine at the #65/#67 calibration (current `HEAD`). Reproduce them with `node scripts/intropage-snapshot.mjs`.

| KPI | Value | Notes |
|---|---|---|
| Peak sovereign transition debt | **9 545 Md€** (2068) | 109 % of that year's GDP; declines thereafter |
| Peak combined debt `D_ext + D` | **234 % of GDP** (2063) | Above the 200 % ceiling; the credit is kept because the fund (workers' pots included) covers the transition debt |
| Debt-free year (transition) | **never** | Debt falls but is not repaid by 2096 |
| Final transition debt `D_t[69]` | **6 897 Md€** | ≈ 38 % of 2096 GDP |
| Cumulative interest cost (70 yr) | **20 211 Md€** | |
| Capitalisation pot, nominal, Y69 | **135 656 Md€** | `K_t[69]` |
| Capitalisation pot, real (2027 €), Y69 | **34 596 Md€** | `K_t[69] / (1+π)^69` |
| Final legacy fund balance | **1 360 Md€** | `F_t[69]` |
| Cumulative capi state guarantee calls | **0 Md€** | `CK_t[69]`: floor structurally covered |
| Sovereign rate range | **4.00 % → 5.15 %** | Base rate plus the credited (+1 bp/pt) premium; the 15 % cap is never reached |
| Équinoxe aggregate effect at t=0 | **27.68 Md€/yr** | `S0_total` pre-phasing |
| `capiAssetShare_t` at Y69 | **0.316** | Accounting identity (contributions/K_t) |
| Minimum spread `σ_t` | **+1.35 %** | Carry stays positive: the portfolio return exceeds the borrowing cost throughout |

*Note for users comparing prior versions of this document:* the June-2026 (PR B) revision reported peak `D_t` = 164 355 Md€ (2096), a 20 % rate cap and min spread −13.50 % for this preset. Earlier revisions reported peak `D_t` = 7 573 Md€ (2064) and, earlier still, with `fiscalTransferMode: 'full'`, peak `D_t = 0`. None of these describes the engine at the head of PR #67.

---

## Preset summary (v2.1 balanced cascade, `fiscalTransferMode: 'none'`)

All values come from the live engine at the #65/#67 calibration (current `HEAD`), via `node scripts/intropage-snapshot.mjs`. Debt figures are nominal Md€. `Peak debt/GDP` is the peak of combined public debt (`D_ext + D`) as a share of GDP. `Debt-free` means the debt is *permanently* cleared: a transient zero-debt window does not count (see `extractKPIs`).

| Preset | Peak D_t (yr) | Peak debt/GDP (yr) | Debt-free | CI total | K_t Y69 nominal | Min spread | Disposition |
|---|---|---|---|---|---|---|---|
| `v1_default` | 9 545 (2068) | 234 % (2063) | never | 20 211 | 135 656 | +1.35 % | Bounded deficit, not cleared; rests on the reform credit |
| `v1_finance` | 3 643 (2071) | 158 % (2068) | 2076 | 3 681 | 97 547 | +2.11 % | Solvent on the engine's own debt path, but above 150 % of GDP for 13 years, 2061–2073 (see note) |
| `v1_optimiste` | 5 538 (2059) | 181 % (2056) | never | 10 528 | 214 302 | +2.38 % | Bounded deficit, tail not cleared |
| `v1_stress` | 6 079 764 (2096) | ≫ 1 000 % | never | 6 092 940 | 63 808 | −10.50 % | Catastrophic (beyond model validity) |
| `equinoxeOnly` | 127 045 (2096) | 784 % (2096) | never | 122 767 | 0 | −8.50 % | Catastrophic (pedagogical) |
| `labourHousingOnly` | 32 363 (2096) | 319 % (2079) | never | 56 214 | 123 912 | +0.50 % | Insolvent at horizon: transition debt still rising (`D_t` alone = 177 % of GDP in 2096) |
| `equinoxeAndLabour` | 901 (2079) | 127 % (2077) | 2090 | 768 | 0 | +2.26 % | Solvent, late: small deficit cleared in 2090 |
| `pureCapi` | 1 313 391 (2096) | ≫ 1 000 % | never | 1 351 417 | 49 093 | −8.50 % | Catastrophic |

The disposition labels refer to cash-flow and debt-stock solvency only, not the five-dimension assessment in `THEORY.md`. A negative `minSpread` means the endogenous (nominal) borrowing rate exceeded the portfolio's nominal return (real return + 2 % inflation) at some point, i.e. carry inverted; in every row, max rate + min spread = that nominal return (6.50 %, or 7.00 % for `v1_optimiste`). Values beyond a few hundred percent of GDP have no economic meaning: they mark *insolvency*, not a forecast (a uniform validity rule is an open item).

### Sensitivity of the three headline presets

The same engine, changing one assumption at a time. "No credit" sets `premiumRegime: 'noCredit'`, so markets never credit the reform (+3 bp per point). "Stress" sets `premiumCalibration: 'stress'` (25 / 5 bp per point above 150 %). "Productivité basse" sets `w_r` = 0.4 %, the COR low variant.

| Preset | Assumption | Peak D_t (yr) | Peak debt/GDP | Debt-free | Max rate | Min spread |
|---|---|---|---|---|---|---|
| `v1_default` | Central (default) | 9 545 (2068) | 234 % | never | 5.15 % | +1.35 % |
| `v1_default` | No credit | 854 608 (2096) | ≫ 1 000 % | never | 15.00 % | −8.50 % |
| `v1_default` | Stress | 1 365 998 (2096) | ≫ 1 000 % | never | 15.00 % | −8.50 % |
| `v1_default` | Productivité basse | 17 329 (2086) | 286 % | never | 5.67 % | +0.83 % |
| `v1_finance` | Central (default) | 3 643 (2071) | 158 % | 2076 | 4.39 % | +2.11 % |
| `v1_finance` | No credit | 4 979 (2072) | 169 % | 2078 | 5.51 % | +0.99 % |
| `v1_finance` | Stress | 3 537 (2071) | 157 % | 2076 | 4.37 % | +2.13 % |
| `v1_finance` | Productivité basse | 7 140 (2077) | 193 % | 2085 | 4.74 % | +1.76 % |
| `v1_optimiste` | Central (default) | 5 538 (2059) | 181 % | never | 4.62 % | +2.38 % |
| `v1_optimiste` | No credit | 7 289 (2062) | 193 % | never | 6.23 % | +0.77 % |
| `v1_optimiste` | Stress | 6 220 (2060) | 185 % | never | 5.77 % | +1.23 % |
| `v1_optimiste` | Productivité basse | 9 434 (2067) | 227 % | never | 5.08 % | +1.92 % |

`v1_finance` looks slightly better under Stress than Central: it spends only a few years above the stress threshold (150 %), so the stress slope bites briefly, whereas the central slope starts at 119 %.

Reading: on the engine's own debt path, `v1_finance` clears its debt in every variant, between 2076 and 2085. But it peaks at 157–193 % of GDP, so the intro ladder's crisis overlay (acceleration above 150 %, restructuring at 250 %) puts the financed Chile rung into restructuring around 2072. These figures follow the December 2026 fix of the repayment-fund double count: before it, earmarked resources (CDC returns, HLM, Équinoxe) both cut borrowing and paid bond redemptions. `v1_default` stays bounded only with the central calibration *and* the reform credit; take either away and it spirals.

---

## Walkthrough — 5-stage transition narrative (`#/walkthrough`)

Each stage builds on the previous against `realistic` demographics. **Stale (pre-PR-B):** the figures below predate the June-2026 INSEE-2026/COR-RA2026 recalibration and do not match the engine at HEAD (the walkthrough page itself is currently orphaned); they are retained for the narrative structure only, pending regeneration.

| # | Stage | Peak transition D_t | Peak total debt¹ | Transition debt-free | K_t Y69 | Disposition |
|---|---|---|---|---|---|---|
| 1 | Status quo (no reform) | 4 499 301 Md€ (2096) | 4 512 706 Md€ | never | 0 | Catastrophic |
| 2 | + Équinoxe (3 components) | 1 199 210 Md€ (2096) | 1 212 615 Md€ | 2033² | 275 Md€ | Catastrophic |
| 3 | + Capi + HLM cessions | 1 576 Md€ (2056) | 13 405 Md€ | 2033 | 30 186 Md€ | Borderline |
| 4 | + Labour reform (+7 pp employment over 8 yr) | 196 Md€ (2051) | 14 745 Md€ | 2033 | 38 141 Md€ | Borderline |
| 5 | + Demographic reform (`reformed` profile) | **0 Md€** | **20 399 Md€** | **2033** | **61 959 Md€** | **Clean** |

¹ Peak total debt = max(`D_ext_t + D_t`). Cumulative interest `CI_t` is reported separately and is **not** added to the debt stock (to avoid double-counting: `D_t` already compounds with interest via the endogenous rate). The pre-v2.0 overview's "peak total debt = `D_ext + D + CI`" formulation was misleading.

² Transition debt clears in 2033 because Équinoxe rapidly closes the PAYG cash gap. Total debt remains catastrophic because `D^{ext}_t` continues to grow with GDP and early-years CI_t accumulates.

**On demographic dominance:** Under the current preset family, demographic assumptions dominate the solvency result — Stages 1–4 all remain far from clean. However, this conclusion is model-dependent. Other potential binding constraints under alternative calibrations include return assumptions, interest rates, accrued-rights treatment, and HLM proceeds. This should be retested after the actuarial v2.1 kernel and stochastic return module are complete.

---

## Key assumptions and limitations

**Model-boundary assumptions:**
- The model is a **pension-system cash-balance model**, not a general-government model. Tax-base feedback, consumption effects, and housing-price impacts from HLM sales are not modelled.
- CSG/CRDS restoration is treated as pension-system revenue. In national-accounts terms it is general-government revenue — the distinction matters for how the COR frames sustainability.

**Demographic kernel (v2.0):**
- Default uses a parametric smoothstep envelope (eqs 7a–e, `T_extinct = 45`). Three profiles (`realistic`, `cor_central`, `reformed`) capture COR June 2025 scenario families.
- An opt-in actuarial kernel (`demoMode: 'actuarial'`) replaces eqs 7c/7d/7e with table-driven equivalents from COR June 2025 + INSEE T60, adds the §6.5 per-cohort population mask, and is exposed in the Démographie panel (mode radio + COR scenario dropdown + female-mortality-mix slider). The demographic tables are currently synthetic placeholders pending primary-source transcription — a data-only change — before actuarial mode becomes the default.

**Return assumptions:**
- 4.5 % real expected return on a public 60/40 fund is a central projection, not a guaranteed outcome. Stochastic return analysis — sequence risk, early equity crash, Japan-style 30-year low-return scenario, stagflation — is a v2.1 priority.
- The GE return penalty models equity-premium compression at macroeconomic scale (one channel only). Wage, employment, savings-displacement, and housing-price GE effects are absent.

**Accrued rights:**
- Per-cohort PAYG accrual is implemented (v1.1, eq 15a). In parametric mode `legacyShareAvg_t` is held flat once the capi-retiree pool plateaus — a small conservative bias (~1.7 % of peak debt under default preset) because older high-legacy-share cohorts die first. In actuarial mode the §6.5 per-cohort population mask corrects this: sub-cohorts age with differential T60 mortality and `legacyShareAvg_t` is a true mortality-weighted mean.

**Asset-liability matching:**
- The model does not perform duration matching or mark-to-market guarantee valuation. The state guarantee creates a contingent liability (visible as `CK_t`); its fair value — expected present value of guarantee calls — is not computed. This is a priority for v3.0.

**Political/legal feasibility:**
- Agirc-Arrco nationalisation, CDC balance-sheet transfer, and HLM cessions at the modelled scale are political-economy shocks, not ordinary fiscal levers. The model is transparent that these are assumed; it does not price the social or legal costs of those decisions.

**No behavioural responses:**
- Labour-supply elasticity, retirement-timing optimisation, precautionary savings crowding-out, and employer hiring responses are all outside scope.

---

## Versioning — live engine vs archived results

| Version | Status | Key addition | Reference fixture |
|---|---|---|---|
| v1.0 | Archived | Initial 34-equation model | — |
| v1.0a | Archived | Two-rate r_f split, retirement-age modes, asset-share capi payout, 60 equations | `v1.0a-default-trace.json` (archived) |
| v1.1 | Archived | Per-cohort accrued PAYG rights; fixed 50–150 Md€/yr understatement | — |
| v1.2 | Archived | τ_K stock levy, GE penalty, endogenous spread | — |
| v1.3 | Archived | Δτ_e employer cut, surplus-growth buffer θ | — |
| v2.0 | Archived | Overlapping cascade, accounting-identity capiAssetShare_t, 6 dead levers removed | `v1.1-default-trace.json` (legacy-mode backward compat) |
| **v2.1** | **Live** | Balanced cascade (K_retirees_bal, actuarial bonus cap, 75 % sweep cap), GE recalibration (geKneeRatio 3×/8×), fiscal transfers (CSG/FSV/État ~40 Md€/yr), canonical mode switches, recognition bonds with inflation-indexed coupon service (PR21b/c) | `v1.1-default-trace.json` (legacy-mode backward compat unchanged) |

The `v1.1-default-trace.json` fixture governs the legacy-mode regression contract. The v2.1 balanced-cascade contract is validated by the 232-test invariant suite.

---

## Technical stack

React 19 + Vite 7 + Recharts. Single-page application, no backend. Auto-deployed to Vercel on push to `main`. Tests: Vitest, 232/232 passing (unit invariants, 70-year × 113-field reference-trace regression, 1000-config property-based suite).

---

## Roadmap

### v2.1 (live) — Balanced cascade + fiscal transfers

- **Balanced cascade** (`cashFlowMode: 'balanced'`) with seven ordered steps, K_retirees_bal state variable, actuarial bonus cap, and 75 % surplus sweep cap.
- **GE recalibration** — UI_CONFIG uses geKneeRatio = 3.0 / geFloorRatio = 8.0 (empirically calibrated to Norway SWF precedent); DEFAULT_CONFIG unchanged for test-fixture backward-compat.
- **Fiscal transfers** — `fiscalTransfer_t` tapers from ~40 Md€/yr as `legacyFrac_t → 0`; three modes (full / no-debt / none).
- **Canonical mode switches** — Diversification / Mode Chilien / Mode Suédois toggles in the Simulateur UI.
- **Recognition bonds** (`chileMode: true`, PR21b/c) — accrued PAYG rights of transitional workers converted to state-issued bonds indexed to French inflation (zero redemption). Bond sizing: `bondIssuance_t = transitionalPaygExpGross_t / annuityRate_t`; credited to K_t; annual coupon service = `BR_t × iota` (debt-financed). UI table, CSV, and debt chart show `bondCouponService_t` when chileMode is active.
- **232 tests**, all passing.

### v2.2 — Swedish canonical mode + mode-specific UI (next)

- **Swedish NDC variant** (`swedenMode: true`) — notional defined-contribution overlay: contribution credits accrue at a shadow rate linked to GDP growth; payouts from notional account balance.
- **Mode-specific UI pages** — full chart and KPI restructuring for each canonical mode (Chilean and Swedish).

### v3.0 — Actuarial + stochastic

- **Actuarial demographic kernel** — replace parametric smoothstep with COR June 2025 + INSEE T60 table-driven `retireeIdx`, `activePopFactor`, `cohIdx`. Per-cohort survival mask fixes `legacyShareAvg_t` held-flat bias.
- **Stochastic return module** — Monte Carlo over correlated `(r_c, r_f_portfolio)` shocks with sequence-risk analysis. Headline KPIs become P50 / P90 / P95 distributions.
- **Guarantee fair-value KPI** — expected present value of guarantee calls, P95 annual maximum.

### v4.0 — Policy realism

- **Asset-liability management** — duration matching, mark-to-market guarantee, contingent-liability balance sheet.
- **Legal-feasibility toggles** — Agirc-Arrco included/partial/excluded; CDC transfer gross/equity/surplus/none; HLM sale speed.
- **Labour-market behavioural responses** — retirement-age employment elasticities, employer-contribution-cut hiring response.
- **GE completeness** — wages, savings displacement, housing prices from HLM sales, tax-base feedback.

---

## Source documents

- `cdc_legacy_fund_model.md` — Full model specification (60 equations, invariants, calibration sources)
- `THEORY.md` — Operating theory and engineering philosophy
- `DemographicKernel_plan.md` — v2.1 actuarial kernel specification
- `tests/fixtures/v1.1-default-trace.json` — 70-year × 113-field legacy-mode reference trace (§11.3 regression contract)
- `critique.md` — Structured critique
- `CHANGELOG.md` — Version history
