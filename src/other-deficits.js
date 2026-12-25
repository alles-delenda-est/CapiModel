// CapiModel only follows pensions. The rest of the public accounts is assumed to hold the
// existing debt at 119 % of GDP (rpThreshold1), so every crisis year shown here is later than
// in the two whole-budget simulators, which use the same crisis rule (Patrick, 24 Dec 2026).
// 2050 is their rounded no-reform result (budget_fr_sim_test: 2049; france-2040-sim: 2049
// once its PR #48 is merged). If their no-reform path changes, update the year in the text below.
export const OTHER_DEFICITS_SHORT = 'retraites seules, autres déficits non comptés'

export const OTHER_DEFICITS_NOTE =
  "Ce calcul ne suit que les retraites : il suppose que le reste des comptes publics ne fait pas grossir la dette (119\u00a0% du PIB en 2027). " +
  "En comptant aussi les autres déficits, et sans réforme, la crise viendrait vers 2050 d'après les simulateurs Budget France et France 2040."
