import { REFORMS } from '../reforms.js'
import { DEFAULT_CONFIG } from '../simulation-engine.js'

// Five-rung pedagogical ladder for the redesigned Intro page.
// Each rung is a paramOverrides object layered on top of UI_CONFIG from
// src/presets.js. See INTRO_LADDER_MAPPING.md for rationale.
//
// `greekCollapse: true` activates the pedagogical post-processing overlay
// (applyGreekCollapseOverlay, below). Used by IntroPage and SimulatorPage
// (only for rung 1 / no-reform scenario in the simulator).

// Threshold constants — Greek-style fiscal collapse pedagogical overlay.
// Reinhart & Rogoff (This Time Is Different) find no country has sustained debt
// > 300 % of GDP without restructuring. We trigger EARLIER, at 250 %: EU fiscal
// rules (the Stability & Growth Pact) make a 300 % threshold unrealistically high
// for a member state, so a restructuring would bite well before R&R's historical
// ceiling. The GE-penalty phase in from 150 % models the refinancing-risk snowball.
export const GREEK_GE_THRESHOLD_PCT_GDP    = 150
export const GREEK_COLLAPSE_TRIGGER_PCT    = 250
export const GREEK_GE_ACCEL_PER_YEAR       = 0.04
// 50 bp below the engine's market-exclusion ceiling r_d_cap (0.15 since 4 Dec 2026;
// was 0.195 under the old 0.20 cap).
export const GREEK_R_D_RESTRUCTURE_TRIGGER = DEFAULT_CONFIG.r_d_cap - 0.005

// applyGreekCollapseOverlay — applies the pedagogical Greek-collapse
// overlay to a chart series IN PLACE. Returns { collapseIdx, collapseYear,
// debtRatioAtCollapse } when a restructuring is triggered, or null.
//
// `fieldMap` lets callers pass series with different field names:
//   { debt, debtRatio, rDeff, pension, solde, year }
// Each value names the property on each series element holding that
// quantity. `debtRatio` must be a percentage (e.g., 240 for 240 % GDP).
//
// The overlay does TWO things:
//   1. Above GE threshold (150 % GDP): adds a 4 %/yr compound multiplier
//      to debt fields each subsequent year — models the spiral that the
//      engine's endogenous rate only partially captures.
//   2. Above collapse trigger (250 % GDP) or r_d ≥ r_d_cap − 50 bp (14.5 %): caps debt at
//      that level (forced restructuring), phases in a 30 % real pension
//      cut (10 %/yr over 3 years), and forces the solde toward ~0 (austerity
//      equilibrium).
export function applyGreekCollapseOverlay(series, fieldMap) {
  const { debt, debtRatio, rDeff, pension, solde } = fieldMap

  // Step 1: GE acceleration above the threshold.
  let accel = 1
  for (let i = 0; i < series.length; i++) {
    if (series[i][debtRatio] > GREEK_GE_THRESHOLD_PCT_GDP) {
      accel *= 1 + GREEK_GE_ACCEL_PER_YEAR
    }
    if (accel !== 1) {
      series[i][debt]      = series[i][debt]      * accel
      series[i][debtRatio] = series[i][debtRatio] * accel
    }
  }

  // Step 2: restructuring once trigger crossed.
  const collapseIdx = series.findIndex(
    s => s[debtRatio] > GREEK_COLLAPSE_TRIGGER_PCT
      || (rDeff && s[rDeff] >= GREEK_R_D_RESTRUCTURE_TRIGGER),
  )
  if (collapseIdx <= 0) return null

  const capDebt      = series[collapseIdx][debt]
  const capDebtRatio = series[collapseIdx][debtRatio]
  for (let i = collapseIdx; i < series.length; i++) {
    const tSinceCollapse = i - collapseIdx
    const cutPhase = Math.min(1, tSinceCollapse / 3)
    series[i][pension]    = series[i][pension] * (1 - 0.3 * cutPhase)
    series[i][debt]       = capDebt      * (1 - 0.1 * cutPhase)
    series[i][debtRatio]  = capDebtRatio * (1 - 0.1 * cutPhase)
    series[i][solde]      = series[i][solde] + Math.abs(series[i][solde]) * cutPhase
  }
  return {
    collapseIdx,
    collapseYear: series[collapseIdx].year,
    debtRatioAtCollapse: capDebtRatio,
  }
}

// Footnotes referenced in rung summaries via { fn: 'fn_1' } markers.
// Rendered by IntroPage as hover tooltips with optional URL.
export const FOOTNOTES = {
  fn_1: {
    num: 1,
    text: "La CDC est un établissement public financier créé en 1816, placé sous le contrôle direct du Parlement. Elle gère environ 170 Md€ d'actifs nets pour le compte de l'État. L'affectation de ses actifs au fonds de capitalisation fait du sens étant donné que la CDC est en réalité le gestionnaire de facto de l'épargne long-terme des Français — elle fait déjà ce qu'un fonds de capitalisation ferait, mais de manière opaque et sans lien direct avec les droits retraite individuels. Avec un fonds de départ pareil, le fonds de capitalisation pourrait assurer des rendements beaucoup plus importants pour les futurs retraités.",
    url: "https://fr.wikipedia.org/wiki/Caisse_des_d%C3%A9p%C3%B4ts_et_consignations",
  },
  fn_2: {
    num: 2,
    text: "Le modèle inclut une cession progressive du parc HLM sur ~10 ans comme levier de financement de la transition : le produit des ventes alimente le fonds, et l'aide au logement correspondante est versée directement aux ménages modestes sous forme de subvention plutôt qu'en logement en nature. Paramètres du moteur : rho = 5 %/an du parc cédé, décote de prix plafonnée à 30 %. L'ampleur et le rythme de cette cession sont un choix de politique publique, ajustable dans le simulateur ; ils ne sont pas nécessaires à la bascule et peuvent être mis à zéro.",
  },
  fn_tauk: {
    num: 3,
    text: "« Prélèvement sur la croissance du fonds » correspond au paramètre tauK du moteur (2,5 %/an au-delà du plancher de solvabilité).",
  },
}

export const LADDER_RUNGS = [
  {
    id: 'actuel',
    num: 1,
    label: 'Système actuel',
    short: 'Sans réforme',
    headline: 'Aujourd\u2019hui : un système par répartition sous perfusion',
    summary: "Avec la démographie actuelle, notre système par répartition suppose des transferts permanents du budget général (donc des autres taxes — CSG, FSV, TVA ≈ 40 Md€/an) pour boucler ses fins de mois, et cela ne suffit même pas car le budget de l’État est déficitaire pour cette raison. Sans réforme, la dépendance s’aggrave avec le vieillissement, et la dette avec. Le COR lui-même le chiffre dans son rapport de juin 2026 : avec le seul levier de l’âge, il faudrait partir à la retraite à 67,6 ans en 2070 pour équilibrer le système. La trajectoire mènerait, à terme, à la même situation que les Grecs, qui ont dû couper les dépenses de l’État à l’os.",
    closestPreset: 'derived (counterfactual + transferts BG actuels)',
    color: '#e05c4e',
    greekCollapse: REFORMS.actuel.greekCollapse,
    paramOverrides: REFORMS.actuel.paramOverrides,
  },
  {
    id: 'equinoxe',
    num: 2,
    label: 'Rééquilibrage Équinoxe',
    short: 'Équinoxe',
    headline: 'On rééquilibre : moins de pression sur le budget général',
    summary: "Le rééquilibrage proposé par Équinoxe réduit progressivement les retraites élevées, supprime l'abattement de 10 %, et restaure la CSG/CRDS à taux plein, sans toucher aux petites retraites. Cela réduit le trou annuel et repousse nettement l'échéance — mais ne l'annule pas : les retraites restent structurellement dépendantes des transferts du budget général et de la démographie, et la dette (héritée + nouvelle) continue de s'accumuler jusqu'au mur : dans le modèle, la restructuration forcée intervient vers 2090, contre ~2064 sans réforme. Plus d'un quart de siècle gagné — précieux — mais pas un retour à l'équilibre.",
    closestPreset: 'equinoxeOnly',
    color: '#e9c53d',
    greekCollapse: REFORMS.equinoxe.greekCollapse,
    paramOverrides: REFORMS.equinoxe.paramOverrides,
  },
  {
    id: 'suede',
    num: 3,
    label: 'Modèle suédois (NDC + capitalisation obligatoire)',
    short: 'Suède',
    headline: 'Suède : équilibrage automatique + petit pilier capi',
    summary: [
      "Cette proposition de réforme est inspirée du système suédois Inkomstpension (pension par revenu) + Premiepension (pension de prime), dernières « grandes réformes » dans un pays européen (1999). Dans ce modèle, nous restons dans un système par répartition, mais avec un compte notionnel par cotisant, complété par un petit pilier de capitalisation (contribution de 4 % des salaires, que les individus peuvent supplémenter). Le mécanisme d'équilibrage automatique (ABM) coupe l'indexation des retraites lorsque les ressources du système passent en-dessous des décaissements, gardant le système solvable sans recourir à la dette. Cette solution élimine le conflit intergénérationnel parce que les retraités et les actifs partagent les fruits de la croissance économique. ",
      "En option dans le simulateur, vous pouvez doper le fonds de capitalisation en y affectant les actifs nets de la Caisse des Dépôts et des Consignations ",
      { fn: 'fn_1' },
      " (CDC) et en liquidant le parc social sur 10 ans ",
      { fn: 'fn_2' },
      ".",
    ],
    closestPreset: 'v1_default + swedenMode (canonical toggle)',
    color: '#05c1ad',
    greekCollapse: REFORMS.suede.greekCollapse,
    paramOverrides: REFORMS.suede.paramOverrides,
  },
  {
    id: 'chili_finance',
    num: 4,
    label: 'Chili + transition financée',
    short: 'Chili financé',
    headline: 'Chili financé : la dette de transition est visible, mais elle dépasse le seuil de crise avant d’être remboursée',
    summary: [
      "La bascule « à la chilienne » : les actifs de moins de 50 ans passent en capitalisation, leurs droits déjà acquis dans l'ancien système sont reconnus explicitement (obligations de reconnaissance), et leurs cotisations alimentent désormais leur propre fonds. Le déficit de transition qui en résulte est affiché honnêtement comme dette publique (pic ~3 700 Md€ vers 2072, soit ~38 % du PIB de l'époque, en plus de la dette existante). Les transferts du budget général déjà existants (CSG, FSV, TVA ≈ 40 Md€/an) continuent de couvrir une partie du solde. La dette restante est remboursée par un prélèvement de 2,5 %/an sur le fonds capitalisé",
      { fn: 'fn_tauk' },
      ", prélevé sur la croissance du fonds de capitalisation ainsi créé et jamais sur la santé, l'éducation, et la justice, au-delà du plancher de solvabilité. Ce prélèvement arrive tard : la dette publique totale dépasse 150 % du PIB de 2061 à 2073 et franchit le seuil de restructuration vers 2072, avant que la dette de transition ne soit soldée (vers 2076 hors crise).",
    ],
    closestPreset: 'v1_default + chileMode + fiscalTransferMode:full',
    color: '#b8c1d1',
    greekCollapse: REFORMS.chili_finance.greekCollapse,
    paramOverrides: REFORMS.chili_finance.paramOverrides,
  },
  {
    id: 'capi_pur',
    num: 5,
    label: 'Capitalisation pure',
    short: 'Capi pur',
    headline: 'Capitalisation pure : bascule totale, dette explicite, pari sur le rendement',
    summary: "La version la plus radicale : tous les actifs (moins de 65 ans) basculent immédiatement en capitalisation. Leurs droits acquis sont convertis en obligations de reconnaissance — une dette explicite et lisible. Leurs cotisations vont intégralement dans le fonds dès le premier jour. L'État ne transfère rien, le fonds n'est pas prélevé. La dette de transition grandit librement pendant des décennies puis se rembourse organiquement lorsque les sorties du fonds dépassent les dépenses résiduelles PAYG. Le pari central : le rendement réel du fonds doit dépasser le taux d'intérêt de la dette sur 50+ ans. Si ce n'est pas le cas, la dette spirale sans issue — et sous les hypothèses démographiques, de marché du travail et budgétaires actuelles du modèle, c'est précisément ce qui se produit : sans financement dédié, la dette de cette bascule totale file au mur et la restructuration forcée intervient dès ~2052 dans le modèle — plus tôt encore que le statu quo. Le pari n'est tenable que financé (étape 4).",
    closestPreset: 'pureCapi',
    color: '#22d3ee',
    greekCollapse: REFORMS.capi_pur.greekCollapse,
    paramOverrides: REFORMS.capi_pur.paramOverrides,
  },
];

// ------------------------------------------------------------------
// MECHANISMS — individual-level "how does this actually work for me?"
// explainers, keyed by rung id. Shown on demand in a modal / bottom-sheet
// (the ⓘ "Comment ça marche ?" button next to each rung headline), so the
// macro ladder stays uncluttered while curious readers can pull the detail.
//
// Each entry: { tagline, points: [{ k, v }], example?: { label, text } }.
// `points` answer the recurring questions a cotisant has — vehicle,
// contribution, yield, what happens to rights already earned, what they
// receive at retirement, and where the risk sits. `example` is an
// illustrative (non-binding) walk-through for one person.
// ------------------------------------------------------------------
export const MECHANISMS = {
  actuel: {
    tagline: 'Comment ça marche, concrètement, pour vous',
    points: [
      { k: 'Le véhicule', v: "Aucun compte à votre nom. Vos cotisations financent immédiatement les pensions des retraités d'aujourd'hui — c'est la répartition." },
      { k: 'Votre cotisation', v: "Environ 28 % de votre salaire brut (parts salariale et patronale) part dans les caisses et est reversé le mois même aux retraités actuels." },
      { k: 'Vos droits', v: "Vous accumulez des trimestres et des points : une promesse de l'État de vous verser plus tard une pension, qui sera financée par les cotisations des actifs de demain." },
      { k: 'Le rendement', v: "Il ne dépend pas des marchés mais de la démographie et de la masse salariale futures. Aujourd'hui il est négatif au sens où il faut des transferts du budget général pour boucler." },
      { k: 'Le risque', v: "Si la population active diminue — ce qui est en cours — la promesse devient impayable sans hausse d'impôts, baisse des pensions, ou dette supplémentaire." },
    ],
    example: {
      label: 'En une phrase',
      text: "Vous cotisez toute votre vie ; votre pension future est une créance sur les générations suivantes, pas une épargne que vous possédez.",
    },
  },
  equinoxe: {
    tagline: 'Comment ça marche, concrètement, pour vous',
    points: [
      { k: 'Le véhicule', v: "Toujours de la répartition pure : aucun compte individuel, aucune capitalisation. On garde le système actuel mais on en resserre les règles." },
      { k: 'Ce qui change', v: "Les retraites élevées sont progressivement rabotées, l'abattement fiscal de 10 % est supprimé, et la CSG/CRDS revient à taux plein sur les pensions." },
      { k: 'Pour les petites retraites', v: "Rien ne change : le rééquilibrage épargne les pensions modestes et ne touche pas à votre cotisation." },
      { k: 'Le rendement', v: "Inchangé dans son principe — c'est toujours la démographie qui commande. La réforme stabilise les comptes mais ne crée pas d'épargne à votre nom." },
      { k: 'La limite', v: "La France reste solvable pour un temps, mais les pensions restent dépendantes des transferts du budget général et du vieillissement." },
    ],
  },
  suede: {
    tagline: 'Comment ça marche, concrètement, pour vous',
    points: [
      { k: 'Le véhicule', v: "Deux poches. (1) Un compte notionnel à votre nom (Inkomstpension) : c'est toujours de la répartition, mais vos cotisations y sont inscrites et revalorisées selon la croissance des salaires. (2) Un petit pilier réellement capitalisé (Premiepension), investi sur les marchés." },
      { k: 'Votre cotisation', v: "Environ 16 % de votre salaire alimente le compte notionnel ; 4 % de plus sont réellement investis à votre nom, sur des fonds que vous choisissez (plus ou moins en actions)." },
      { k: 'Le rendement', v: "Le compte notionnel suit la croissance de la masse salariale ; le pilier capitalisé suit les marchés financiers. Vos cotisations « travaillent » au lieu d'être seulement une promesse." },
      { k: "L'équilibrage automatique", v: "Si les ressources du système passent sous ses engagements, l'indexation des pensions est automatiquement ralentie. La variable d'ajustement est l'indexation — jamais une nouvelle dette, jamais une hausse de cotisation surprise." },
      { k: 'À la retraite', v: "Votre capital notionnel et votre capital réel sont convertis en rente viagère calculée sur votre espérance de vie à la liquidation." },
    ],
    example: {
      label: 'À titre d’illustration — salaire médian',
      text: "Sur une carrière complète, le pilier capitalisé à 4 % constitue un complément qui peut représenter une part non négligeable de la pension finale, en plus du compte notionnel. Le partage des fruits de la croissance entre actifs et retraités éteint le conflit intergénérationnel.",
    },
  },
  chili_finance: {
    tagline: 'Comment ça marche, concrètement, pour vous',
    points: [
      { k: 'Le véhicule', v: "Identique au Mode Chilien pour vous : un compte de capitalisation individuel, cotisations intégralement investies à votre nom, droits acquis convertis en obligations de reconnaissance indexées sur l'inflation." },
      { k: 'Ce qui change', v: "La différence est au niveau de l'État, pas du vôtre. La dette de transition est affichée honnêtement comme dette publique (pic ~3 700 Md€ vers 2072) plutôt que cachée." },
      { k: 'Comment la dette est remboursée', v: "Par un prélèvement de 2,5 %/an sur le fonds capitalisé, pris sur la croissance du fonds de capitalisation ainsi créé et jamais sur la santé, l'éducation, et la justice, au-delà du plancher de solvabilité. Concrètement : on ne ponctionne que le surplus de performance, jamais le capital nécessaire à votre pension." },
      { k: 'Votre pension', v: "Votre capital vous appartient. Mais la dette de transition pousse la dette publique au-delà du seuil de crise vers 2072 : dans ce scénario de restructuration, les pensions servies par l'État sont réduites. Hors crise, la dette serait soldée vers 2076." },
    ],
  },
  capi_pur: {
    tagline: 'Comment ça marche, concrètement, pour vous',
    points: [
      { k: 'Le véhicule', v: "Un compte de capitalisation individuel, comme le Chili — mais la bascule est totale et immédiate pour tous les actifs de moins de 65 ans, sans transition douce." },
      { k: 'Vos droits déjà acquis', v: "Tous convertis en obligations de reconnaissance dès le premier jour : une dette explicite et lisible de l'État envers vous, pour tout ce que vous avez déjà cotisé." },
      { k: 'Votre cotisation', v: "100 % de vos cotisations partent dans votre fonds dès le jour 1. Aucune ne finance plus les retraités actuels par la répartition." },
      { k: 'Le rôle de l’État', v: "L'État ne transfère rien au système et ne prélève jamais le fonds. La dette de transition grandit librement pendant des décennies, puis se rembourse organiquement quand les sorties du fonds dépassent les dépenses résiduelles." },
      { k: 'Le pari central', v: "Le rendement réel du fonds doit dépasser le taux d'intérêt de la dette sur 50 ans et plus. Si oui, la dette se résorbe seule ; si non, elle peut spiraler. C'est la version la plus rémunératrice mais la plus risquée." },
    ],
    example: {
      label: 'À titre d’illustration',
      text: "Dès la bascule, un actif de 30 ans capitalise l'intégralité de ses cotisations pendant 35 ans : c'est lui qui profite le plus de l'effet rendement composé — au prix d'une dette de transition supportée collectivement pendant la montée en charge.",
    },
  },
};
