// Calibration-constants register — the single sourced-of-record for every
// externally-anchored constant in the model.
//
// WHY THIS EXISTS. Externally-sourced constants were previously scattered
// through the engine and the pages with thin provenance ("INSEE", not a
// table/number/date), and several displayed values had drifted from their
// sources. This module gives each constant one home with: value, unit, the
// engine key it feeds, and a document-grade source (publication, vintage,
// note/url). The Hypothèses page renders this table live, and a test
// (tests/calibration.test.js) asserts the register agrees with the engine
// DEFAULT_CONFIG for every overlapping key — so the two cannot silently
// diverge again.
//
// This module is DOCUMENTATION OF RECORD, not a behaviour change: it mirrors
// the values the engine already uses. Changing an engine number is a separate,
// fixture-regenerating change — do that in the engine and update the value
// here in the same commit.
//
// `note` is written to be honest about certainty. Where a component is not
// independently verifiable (e.g. the exact CDC allocation), it says so rather
// than implying a precision the source does not support.

/**
 * @typedef {Object} CalibConstant
 * @property {string} key      engine config key it feeds (or '—' if display-only)
 * @property {number|string} value
 * @property {string} unit
 * @property {string} label
 * @property {'S'|'C'|'M'} kind  S=sourced, C=calibrated, M=modelling assumption
 * @property {string} source   publication + vintage
 * @property {string} note     provenance detail, certainty, and any caveat
 */

/** @type {CalibConstant[]} */
export const CALIBRATION = [
  // --- macro / returns ---
  {
    key: 'pi', value: 0.02, unit: '/an', label: 'Inflation (π)', kind: 'M',
    source: 'Cible BCE',
    note: 'Convention de long terme; constante sur l’horizon (spec §5.1).',
  },
  {
    key: 'w_r', value: 0.007, unit: '/an', label: 'Croissance réelle du salaire (w_r)', kind: 'S',
    source: 'COR, rapport annuel de juin 2026 : scénario central (productivité 0,7 %/an)',
    note: 'Même trajectoire centrale que le simulateur budgétaire (dépenses de retraites 15,3 % du PIB en 2070). La variante basse du COR (0,4 %/an, 16,1 % en 2070 ; proche de la moyenne INSEE SMPT 2014–2024) est la condition « Productivité basse ». Décision de Patrick du 4 déc. 2026.',
  },
  {
    key: 'r_c', value: 0.045, unit: '/an réel', label: 'Rendement réel attendu de la capitalisation (r_c)', kind: 'S',
    source: 'Norvège GPFG (NBIM) 1998–2025',
    note: 'Le GPFG affiche ~4,3 %/an RÉEL sur 1998–2025 (~6,6 % nominal). La valeur du modèle (4,5 %) est légèrement au-dessus de ce repère; à exposer comme curseur [2,5 %–6 %] (spec 0002). Une pénalité d’effet de taille (GE) réduit r_c au-delà de ~3× le PIB.',
  },
  {
    key: 'r_f_portfolio', value: 0.045, unit: '/an réel', label: 'Rendement réel du fonds legacy (r_f)', kind: 'S',
    source: 'Médiane historique OCDE, portefeuille 60/40',
    note: 'Utilisé par eq 36 (rendement fonds) et eq 58 (spread).',
  },
  {
    key: 'r_f_annuity', value: 0.015, unit: '/an réel', label: 'Taux de l’annuité indexée (OATi)', kind: 'S',
    source: 'OATi 2024–2026 (0,5–1,5 % réel)',
    note: 'Tarife l’annuité indexée du pot capi (eq 53). Distinct de r_f_portfolio: couverture au taux souverain indexé, pas au rendement diversifié.',
  },
  {
    key: 'r_d_base', value: 0.04, unit: '/an', label: 'Taux d’emprunt de base (r_d_base)', kind: 'S',
    source: 'Commission européenne, Debt Sustainability Monitor et Ageing Report : ancre de long terme 2 % réel + 2 % d’inflation',
    note: 'Taux marginal de long terme sur la dette de transition, hors prime de risque endogène (le moteur applique un seul taux à toute la dette de transition, sans structure par échéance ; la dette existante ne paie que la hausse de prime, voir existingDebtMaturityYears). Repères AFT : 3,14 % (2025) et 3,61 % (janv.–oct. 2026) sur les OAT nominales à moyen et long terme ; le i* ≈ 4,39 % du simulateur budgétaire est une photographie d’octobre 2026 du mix d’émission. Était 3,5 % (audit inter-dépôts du 4 déc. 2026, §3.1).',
  },
  // --- sovereign risk premium (central calibration; stress values in PREMIUM_CALIBRATIONS) ---
  {
    key: 'rpThreshold1', value: 119, unit: '% du PIB', label: 'Seuil de la prime de risque', kind: 'M',
    source: 'Ratio de départ 2027 (existingDebt / baseGDP)',
    note: 'Aucune prime sur le ratio de 2027 ; la prime porte sur les points de dette que le scénario ajoute. Repère de marché fixe : il ne bouge pas si l’utilisateur modifie existingDebt ou baseGDP. Calibration « stress » : 150 %.',
  },
  {
    key: 'rpSlope1', value: 0.0003, unit: 'par pt de PIB', label: 'Pente de la prime sans réforme crédible', kind: 'S',
    source: 'Kirpson et Staehr 2025 (≈ 3 pb/pt, zone euro) ; Pamies, Carnot et Pătărău 2021 (2,9 pb) ; Laubach 2009 (3–4 pb par point de dette)',
    note: '+3 pb par point de dette/PIB au-dessus du seuil, comme le simulateur budgétaire. Calibration « stress » (crise de confiance) : 25 pb/pt au-delà de 150 %, jamais moins que la prime centrale.',
  },
  {
    key: 'rpSlopeReform', value: 0.0001, unit: 'par pt de PIB', label: 'Pente de la prime avec réforme crédible', kind: 'M',
    source: 'Bas de la fourchette de la littérature ; dette nette : Hadzi-Vaskov et Ricci 2016 ; règles crédibles : Iara et Wolff 2014',
    note: '+1 pb/pt quand les marchés créditent la réforme, réexaminé chaque année (dette en hausse moins vite que le PIB ou de moins d’euros que le fonds). Calibration « stress » : 5 pb/pt.',
  },
  {
    key: 'reformMaterialityPp', value: 10, unit: 'pts de PIB', label: 'Seuil de matérialité de la réforme', kind: 'M',
    source: 'Choix de modélisation (décision de Patrick, 4 déc. 2026)',
    note: 'Une réforme n’est créditée que si elle abaisse la dette/PIB moyenne d’au moins 10 points par rapport au statu quo, comparaison faite à politique seule (sans prime de part et d’autre).',
  },
  {
    key: 'creditCeilingPct', value: 200, unit: '% du PIB', label: 'Plafond de dette brute pour le crédit', kind: 'M',
    source: 'Choix de modélisation (décision de Patrick, 4 déc. 2026) ; dette nette : Hadzi-Vaskov et Ricci 2016',
    note: 'Au-delà, le crédit ne continue que si la dette de transition est couverte par la part du fonds non engagée pour les pensions en cours. Choix explicite (7 déc. 2026) : l’épargne accumulée des actifs (pots non encore liquidés) compte comme actif libre — lecture « dette nette » ; une lecture plus stricte (tous les pots engagés) retirerait le crédit à « Hypothèses de base ».',
  },
  {
    key: 'r_d_cap', value: 0.15, unit: '/an', label: 'Plafond du taux d’emprunt', kind: 'M',
    source: 'Choix de modélisation : seuil d’exclusion des marchés (était 20 %)',
    note: 'Au-delà, le modèle n’est plus applicable (restructuration) ; le scénario est signalé comme effondrement.',
  },
  {
    key: 'existingDebtMaturityYears', value: 8.5, unit: 'ans', label: 'Durée de vie moyenne de la dette existante', kind: 'S',
    source: 'Agence France Trésor, rapport annuel 2025 : 8 ans et 184 jours fin 2025 (dette négociable de l’État)',
    note: 'Quand un scénario fait monter la prime de risque, la dette existante la paie aussi, peu à peu : 1/8,5 (11,8 %) est refinancé chaque année, part constante cohérente avec cette durée moyenne. Ordre de grandeur recoupé : en 2026, 175,8 Md€ de titres à moyen et long terme arrivent à échéance (Sénat) et 170 à 220 Md€ de titres courts sont à renouveler (AFT), soit environ 13 à 14 % de la dette négociable. Hypothèse sensible si les marchés ne croient pas à la réforme (« Chili financé ») : pic de dette de 214 % du PIB avec 17 ans, 244 % avec 8,5 ans, restructuration forcée en 2073 avec 5 ans. Appliqué à toute la dette publique. Remplace, depuis le 24 déc. 2026, une majoration de 4 %/an ajoutée à l’affichage au-delà de 150 % du PIB, qui comptait la prime deux fois.',
  },
  // --- sovereign stocks (2027 basis; only the ratio enters the model) ---
  {
    key: 'existingDebt', value: 3570, unit: 'Md€', label: 'Dette souveraine préexistante (base 2027)', kind: 'S',
    source: 'INSEE comptes nationaux (dette fin 2024 ≈ 3 305 Md€) projetée à 2027',
    note: 'Seul le ratio existingDebt/baseGDP entre dans le modèle (eq 32) = ~119 % en 2027. Ancré sur la dette fin-2024 (~3 305 Md€) + progression ~2 pp/an.',
  },
  {
    key: 'baseGDP', value: 3000, unit: 'Md€', label: 'PIB nominal (base 2027)', kind: 'S',
    source: 'INSEE (PIB 2024 ≈ 2 920 Md€) projeté à 2027',
    note: 'Base du ratio de dette; ~3 000 Md€ en 2027 sous inflation 2 % + croissance réelle.',
  },
  // --- pension system perimeter ---
  {
    key: 'R0', value: 18.0, unit: 'M', label: 'Nombre de retraités (base 2027, R0)', kind: 'C',
    source: 'DREES Édition 2025; COR RA2026',
    note: 'Le COR recense ~17,2 M retraités FIN 2023; +150–200 k/an → ~17,7–17,8 M fin 2026. La valeur 18,0 M inclut les ayants-droit (réversion). À scinder en droits directs vs survivants si le périmètre est resserré (PENDING #9).',
  },
  {
    key: 'E0', value: 423, unit: 'Md€/an', label: 'Dépense retraite totale (base 2027, E0)', kind: 'S',
    source: 'COR, rapport annuel de juin 2026 : dépenses de retraites 14,1 % du PIB',
    note: '= 14,1 % × 3 000 Md€ ; cohérent avec le simulateur budgétaire (421,7) et policyengine-fr (422,0). Était 413 (13,8 %) (audit inter-dépôts du 4 déc. 2026, §3.1).',
  },
  {
    key: 'W0', value: 1320, unit: 'Md€', label: 'Masse salariale (base 2027, W0)', kind: 'S',
    source: 'INSEE comptes nationaux',
    note: 'Assiette des cotisations (tau_s, tau_e).',
  },
  {
    key: 'tau_s', value: 0.113, unit: '', label: 'Taux de cotisation salarié (tau_s)', kind: 'S',
    source: 'Barème URSSAF retraite',
  },
  {
    key: 'tau_e', value: 0.165, unit: '', label: 'Taux de cotisation employeur (tau_e)', kind: 'S',
    source: 'Barème URSSAF retraite',
  },
  // --- demography ---
  {
    key: 'lifeExpAt65_Y0', value: 21.82, unit: 'ans', label: 'Espérance de vie à 65 ans (2027)', kind: 'S',
    source: 'INSEE tables de mortalité',
  },
  {
    key: 'lifeExpAt65_per_decade', value: 0.91, unit: 'ans/décennie', label: 'Gain d’espérance de vie à 65 ans par décennie', kind: 'C',
    source: 'INSEE projections; COR RA2026',
    note: 'Pilote l’âge indexé (eq 12a). Une légère décélération apparaît dans les tables 2026 — à recalibrer au prochain millésime de données.',
  },
  // --- legacy fund starting value (F0) — component-level, honestly caveated ---
  {
    key: '—', value: '≈ 170–340', unit: 'Md€', label: 'Fonds de départ (F0) — composition indicative', kind: 'C',
    source: 'CDC (bilan public); FRR (rapport annuel); Agirc-Arrco (réserves)',
    note: 'Composantes: Agirc-Arrco ~85,6 Md€ de réserves (confirmé); FRR ~20 Md€ (et NON ~36); CDC actifs mobilisables ~170 Md€ (fn_1) — l’allocation exacte affectable à un fonds de transition n’est pas indépendamment vérifiable. F0 est fixé par preset; le total exact est une hypothèse de politique publique, pas une donnée.',
  },
  // --- policy package reference ---
  {
    key: '—', value: '≈ 10', unit: 'Md€/an', label: '« Contre-Budget 2026 » (paquet Équinoxe 2025)', kind: 'M',
    source: 'Contre-Budget 2026 (référence à documenter)',
    note: 'Source de ~10 Md€/an du paquet Équinoxe 2025 (suppression abattement 10 % IR et restauration CSG/CRDS taux plein, toutes deux côté recette). Référence à définir une fois et à rendre liable (actuellement non sourcée de façon vérifiable).',
  },
]
