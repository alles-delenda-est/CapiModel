// Bisection across a discontinuity (market-credit jump, PR #65 gate finding):
// the solver must not report "infeasible" when a point a hair higher is known
// to clear the debt. The engine is mocked so netFund is a pure step function.
import { describe, it, expect, vi } from 'vitest';

const JUMP = 0.82 - 1e-9; // every bisection midpoint lands below the jump

vi.mock('../src/simulation-engine.js', () => ({
  runSimulation: (cfg) => {
    const ok = cfg.employmentRateTarget >= JUMP;
    return [{ year: 2070, K_t: 0, D_t: ok ? -1000 : 1000 }];
  },
}));

const { solveEquilibreEmployment, EMPLOYMENT_CEILING } = await import('../src/equilibre-solver.js');

describe('solveEquilibreEmployment across a netFund jump', () => {
  it('returns the known-feasible upper bracket instead of a spurious infeasible', () => {
    const res = solveEquilibreEmployment({});
    expect(res.feasible).toBe(true);
    expect(res.netFund).toBeGreaterThanOrEqual(0);
    expect(res.employmentRate).toBe(EMPLOYMENT_CEILING);
    expect(res.config.employmentRateTarget).toBe(EMPLOYMENT_CEILING);
  });
});
