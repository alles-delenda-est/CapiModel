import { DEFAULT_CONFIG, PREMIUM_CALIBRATIONS, DEMOGRAPHIC_PROFILES, DREES_DECILES, equinoxeRate, runSimulation } from '../simulation-engine.js'
import { extractKPIs } from '../presets.js'
import { CALIBRATION } from '../calibration.js'
import './HypothesesPage.css'
import { OTHER_DEFICITS_NOTE } from '../other-deficits.js'

const C = PREMIUM_CALIBRATIONS.central
const S = PREMIUM_CALIBRATIONS.stress
/** Slope as a fraction per point of debt/GDP → basis points, one decimal. */
const bp = (x) => Math.round(x * 1e5) / 10

// Sample points illustrating the Équinoxe 2025 step function
const EQUINOXE_POINTS = [1500, 1900, 2250, 2750, 3500, 5000, 7000]

// Live KPI computation — matches the §11.3 fixture by construction.
// If display ever diverges from the fixture, that's an engine regression
// (see §11.3 regression test); escalate rather than patching the UI.
const liveDefaultRows = runSimulation()
const liveKPIs = extractKPIs(liveDefaultRows)

const fmtPct = v => `${(v * 100).toFixed(2)}%`
const fmtPct1 = v => `${(v * 100).toFixed(1)}%`
const fmtN = v => Math.round(v).toLocaleString('fr-FR').replace(/ /g, ' ')

// Kind tag display — S (sourced) / C (calibrated) / M (modelling assumption)
const Kind = ({ k }) => <span className={`kind-tag kind-${k.toLowerCase()}`}>{k}</span>

export default function HypothesesPage() {
  const d = DEFAULT_CONFIG

  return (
    <div className="hyp-page">

      {/* --- Preamble --- */}
      <section className="hyp-section hyp-preamble">
        <h2>Transparence des hypothèses</h2>
        <p>
          Un modèle économique ne vaut que par les hypothèses qu'il assume. Cette page
          les met toutes sur la table&nbsp;: <strong>chaque paramètre</strong> du
          simulateur y figure avec sa valeur par défaut, sa nature
          (<Kind k="S" /> sourcée, <Kind k="C" /> calibrée, <Kind k="M" /> hypothèse de
          modélisation), et la justification.
        </p>
        <p>
          Les valeurs ci-dessous correspondent au scénario <strong>« Hypothèses de
          base »</strong>. Tous ces paramètres se règlent au curseur dans le simulateur.
        </p>
        <p className="hyp-note">
          <strong>Mise à jour juin 2026 — démographie.</strong> Le moteur démographique
          est ré-ancré sur les <strong>Projections de population 2026 de l'INSEE</strong>
          (fécondité&nbsp;1,45, migration&nbsp;+150&nbsp;000/an, population active
          15-64&nbsp;ans) et le <strong>Rapport annuel 2026 du COR</strong> (dépenses de
          retraite&nbsp;15,3&nbsp;% du PIB, solde&nbsp;−2,4&nbsp;% en&nbsp;2070). Le
          constat central de cette révision&nbsp;: sous cette démographie plus dure, une
          réforme n'est solvable que si sa dette de transition est
          <strong>explicitement financée</strong> (prélèvement sur la croissance du fonds,
          transferts budgétaires, ou équilibrage automatique à la suédoise) — une bascule
          non financée dérive, et coûte plus cher que le statu quo. La viabilité dépend
          aussi du <strong>maintien de l'emploi</strong> face au recul de la population en
          âge de travailler.
        </p>
      </section>

      {/* --- §3.1 Macro --- */}
      <section className="hyp-section">
        <h2>1. Paramètres macroéconomiques (§3.1)</h2>
        <table className="hyp-table">
          <thead>
            <tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Inflation π</td><td>{fmtPct(d.pi)}</td><td><Kind k="S" /></td>
              <td>Cible BCE 2&nbsp;%.</td>
            </tr>
            <tr>
              <td>Croissance salariale w<sub>r</sub></td><td>{fmtPct(d.w_r)}</td><td><Kind k="S" /></td>
              <td>SMPT (salaire moyen par tête) — moyenne INSEE 2014–2024 ; le 2024–2026 a été plus haut (~0,5–0,7%) post-inflation, mais la BdF Avril 2026 voit ~0,2% réel attendu pour 2026. Valeur retenue : <strong>0,7 %/an, scénario central du COR</strong> (rapport annuel juin 2026), comme le simulateur budgétaire. La variante basse du COR (0,4 %/an) est proposée comme condition « Productivité basse » ; elle porte les dépenses de retraite à 16,1 % du PIB en 2070 au lieu de 15,3 %.</td>
            </tr>
            <tr>
              <td>r_f_portfolio</td><td>{fmtPct(d.r_f_portfolio)}</td><td><Kind k="S" /></td>
              <td>Rendement réel du portefeuille 60/40 institutionnel diversifié — médiane historique OCDE. Utilisé par eq 36 (rendement fonds) et eq 58 (écart de rendement, « spread »).</td>
            </tr>
            <tr>
              <td>r_f_annuity</td><td>{fmtPct(d.r_f_annuity)}</td><td><Kind k="S" /></td>
              <td>Rendement réel de la dette souveraine indexée (OATi). 0,5–1,5% en 2024–2026. Utilisé par eq 53 pour tarifer l'annuité indexée du pot capi. Distinct de r_f_portfolio&nbsp;: une annuité indexée doit être couverte au taux auquel l'État peut couvrir l'obligation, pas au rendement diversifié.</td>
            </tr>
            <tr>
              <td>r_c</td><td>{fmtPct(d.r_c)}</td><td><Kind k="S" /></td>
              <td>Norvège GPFG (NBIM) 1998–2025 : ~4,3 % réel/an (~6,6 % nominal) ; Ontario Teachers' ~7 % nominal cible long terme. La valeur du modèle (4,5 %) est légèrement au-dessus de ce repère — à exposer comme curseur.</td>
            </tr>
            <tr>
              <td>r_d_base</td><td>{fmtPct(d.r_d_base)}</td><td><Kind k="S" /></td>
              <td>Ancrage de long terme de la Commission européenne (Debt Sustainability Monitor, Ageing Report 2027)&nbsp;: 2&nbsp;% réel + 2&nbsp;% d’inflation = 4&nbsp;% nominal. C’est un <strong>taux marginal de long terme</strong> sur la dette nouvelle à long terme, et non un taux du jour&nbsp;: le modèle applique un seul taux à toute la dette de transition pendant des décennies. Repères (AFT)&nbsp;: taux moyen pondéré des émissions d’OAT à moyen et long terme 3,14&nbsp;% en 2025, 3,61&nbsp;% en 2026 (janvier–octobre, OAT nominales, même base que le simulateur budgétaire)&nbsp;; ensemble des émissions, BTF compris, 2,73&nbsp;% en 2025&nbsp;; taux apparent sur le stock ≈ 2,0&nbsp;% en 2025&nbsp;; OAT 10&nbsp;ans 4,89&nbsp;% en moyenne en octobre 2026 (pic). Avant la prime de risque endogène (§7).</td>
            </tr>
            <tr>
              <td>existingDebt</td><td>{fmtN(d.existingDebt)} Md€</td><td><Kind k="S" /></td>
              <td>INSEE 2024 = 3&nbsp;200 Md€&nbsp;; projeté à ~2,5%/an nominal jusqu'à Y0 = 2027.</td>
            </tr>
            <tr>
              <td>baseGDP</td><td>{fmtN(d.baseGDP)} Md€</td><td><Kind k="S" /></td>
              <td>INSEE 2024 = 2&nbsp;850 Md€ ; ~1,7%/an nominal jusqu'à Y0 = 2027.</td>
            </tr>
            <tr>
              <td>R0</td><td>{d.R0} M</td><td><Kind k="S" /></td>
              <td>Retraités droits directs — DREES Édition 2025, projeté à fin 2026. Le COR recense ~17,2 M retraités fin 2023 ; la croissance de ~150–200 k/an amène ~17,7–17,8 M fin 2026. La valeur de 18,0 M inclut les ayants-droit (pensions de réversion) dans le périmètre — à recalibrer si le périmètre est resserré aux droits propres uniquement.</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* --- §3.2 Workforce --- */}
      <section className="hyp-section">
        <h2>2. Cotisations &amp; emploi (§3.2)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>W₀ (masse salariale brute)</td><td>{fmtN(d.W0)} Md€</td><td><Kind k="S" /></td>
              <td>INSEE 2024 = 1&nbsp;250 Md€ ; ~1,85%/an jusqu'à Y0.</td></tr>
            <tr><td>τ_s (cotisation salarié)</td><td>{fmtPct(d.tau_s)}</td><td><Kind k="S" /></td>
              <td>CNAV + Agirc-Arrco.</td></tr>
            <tr><td>τ_e (cotisation employeur)</td><td>{fmtPct(d.tau_e)}</td><td><Kind k="S" /></td>
              <td>Équivalent total.</td></tr>
            <tr><td>employmentRate0</td><td>{fmtPct(d.employmentRate0)}</td><td><Kind k="S" /></td>
              <td>INSEE taux d'emploi 15–64, 2024.</td></tr>
            <tr><td>employmentRateTarget</td><td>{fmtPct(d.employmentRateTarget)}</td><td><Kind k="C" /></td>
              <td>Cible OCDE-médiane ; réglable pour scénarios de réforme du marché du travail.</td></tr>
            <tr><td>employmentTransitionYears</td><td>{d.employmentTransitionYears} ans</td><td><Kind k="M" /></td>
              <td>Durée smoothstep vers la cible.</td></tr>
            <tr><td>Plafond du taux d'emploi (solveur « Équilibre 2070 »)</td><td>82 %</td><td><Kind k="C" /></td>
              <td>Borne haute plausible pour la France ; voir la note ci-dessous.</td></tr>
          </tbody>
        </table>
        <p className="hyp-note">
          <strong>Plafond du taux d'emploi (solveur « Équilibre 2070 »).</strong> Le solveur relève le
          taux d'emploi des 15-64 ans jusqu'à ce que le régime par répartition s'équilibre, dans la
          limite d'un plafond fixé à <strong>82 %</strong>. Ce plafond représente la borne haute réaliste
          pour la France : en 2024, son taux d'emploi des 15-64 ans n'était que de <strong>68,8 %</strong>{' '}
          (INSEE), pour un taux d'activité record de 74,4 %. À titre de comparaison internationale
          (données harmonisées Eurostat/OCDE, 2024, tranche 15-64 ans), les meilleures performances sont
          l'Islande (≈ 85,6 %), les Pays-Bas (≈ 82,3 %), la Suisse (≈ 80 %), le Japon (≈ 79 %), la Suède
          et l'Allemagne (≈ 77 %) ; la moyenne OCDE s'établit à 70,2 %. Retenir 82 % revient à supposer
          que la France rejoigne le meilleur niveau des grandes économies avancées comparables (Pays-Bas),
          soit un gain d'environ 13 points par rapport à aujourd'hui. Même en atteignant le plein emploi
          (chômage ≈ 5 %, scénario central du COR de juin 2024), un tel taux d'emploi exige un taux
          d'activité de l'ordre de 86 %, proche du sommet mondial ; un plafond de 85 % supposerait
          d'égaler l'Islande, cas atypique (petite économie très homogène), et n'est donc pas retenu.
          À noter : le cadrage sur les 15-64 ans plafonne mécaniquement l'effet d'un recul de l'âge de
          départ au-delà de 64 ans, les 65 ans et plus sortant du dénominateur.
        </p>
        <p className="hyp-note">
          <em>Sources</em> : INSEE, <em>Une photographie du marché du travail en 2024</em> (Insee
          Première n° 2044, mars 2025) ; Eurostat / OCDE, taux d'emploi harmonisé 15-64 ans, 2024
          (OECD Labour Market Situation, Q4 2024) ; COR, <em>Rapport annuel — juin 2024</em>.
        </p>
      </section>

      {/* --- §3.3 Retirement age (NEW SECTION) --- */}
      <section className="hyp-section">
        <h2>3. Âge de retraite (§3.3)</h2>
        <p>
          Un noyau d'âge de retraite paramétrique. Voir spec §5.4 pour la mécanique,
          §6.7 pour les invariants, §10.7 pour les pièges.
        </p>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>retirementAgeBase</td><td>{d.retirementAgeBase} ans</td><td><Kind k="S" /></td>
              <td>Âge effectif post-réforme 2023 (France).</td></tr>
            <tr><td>retirementAgeMode</td><td><code>{d.retirementAgeMode}</code></td><td><Kind k="M" /></td>
              <td>« fixe » garde la base constante&nbsp;; « indexé » l'augmente de 90&nbsp;% du gain d'espérance de vie à 65&nbsp;ans, afin d'atteindre 67,6&nbsp;ans en 2070 (suivant le COR).</td></tr>
            <tr><td>retirementAgeFloor / Ceil</td><td>{d.retirementAgeFloor} / {d.retirementAgeCeil}</td><td><Kind k="M" /></td>
              <td>Bornes dures (clamp eq 12d).</td></tr>
            <tr><td>lifeExpAt65_Y0</td><td>{d.lifeExpAt65_Y0} ans</td><td><Kind k="S" /></td>
              <td>INSEE 2024 (19,7+23,4)/2 = 21,55 ; projeté +3 ans à Y0=2027 au taux COR. Non réglable utilisateur (à recalculer si Y0 change).</td></tr>
            <tr><td>lifeExpAt65_per_decade</td><td>{d.lifeExpAt65_per_decade} ans/décennie</td><td><Kind k="S" /></td>
              <td>COR juin 2025, scénario central ; gain ≈4,2 ans sur 4,6 décennies. Le rapport COR 2026 retient une légère décélération des gains d'espérance de vie — la valeur ici reste une approximation conservative à recalibrer lors de la publication des tables complètes 2026.</td></tr>
            <tr><td>LIFE_EXP_INDEXATION_FRACTION</td><td>0,5</td><td><Kind k="M" /></td>
              <td>Hardcodé spec §3.3 — moitié des gains LE va à l'âge, moitié à la durée. Candidat pour exposition utilisateur (§10.13).</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- §3.4 HLM --- */}
      <section className="hyp-section">
        <h2>4. HLM &amp; logement (§3.4)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>U₀ (parc HLM)</td><td>{d.U0} M unités</td><td><Kind k="S" /></td><td>USH 2024.</td></tr>
            <tr><td>P₀ (prix marché)</td><td>{d.P0} k€</td><td><Kind k="S" /></td><td>DGALN 2024.</td></tr>
            <tr><td>P_book</td><td>{d.Pbook} k€</td><td><Kind k="S" /></td><td>Caisse des Dépôts.</td></tr>
            <tr><td>ρ (taux liquidation)</td><td>{fmtPct1(d.rho)}/an</td><td><Kind k="M" /></td>
              <td>5%/an = ~265 000 logements/an ; politiquement faisable mais haut.</td></tr>
            <tr><td>g_h (croissance prix)</td><td>{fmtPct1(d.g_h)}</td><td><Kind k="S" /></td>
              <td>Indices Notaires INSEE 1995–2019.</td></tr>
            <tr><td>T_hlm (durée programme)</td><td>{d.T_hlm} ans</td><td><Kind k="M" /></td>
              <td>5 ans de taper en fin.</td></tr>
            <tr><td>δ (élasticité décote)</td><td>{d.delta}</td><td><Kind k="C" /></td>
              <td>Décote volume / unit-traded baseline.</td></tr>
            <tr><td>baselineTransactions</td><td>{fmtN(d.baselineTransactions)}/an</td><td><Kind k="S" /></td>
              <td>FNAIM 2024.</td></tr>
            <tr><td>constructionMultiplier</td><td>{d.constructionMultiplier}×</td><td><Kind k="M" /></td>
              <td>Levier libéralisation foncière&nbsp;; &gt;1 = libéralisation.</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- §3.5 Équinoxe 2025 --- */}
      <section className="hyp-section">
        <h2>5. Dépenses pension &amp; Équinoxe 2025 (§3.5)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>E₀ (dépenses brutes du système de retraite)</td><td>{d.E0} Md€/an</td><td><Kind k="S" /></td>
              <td>COR, rapport annuel de juin 2026&nbsp;: 422,2 Md€ en 2025, soit 14,1&nbsp;% du PIB, stable jusqu’en 2045 puis 15,3&nbsp;% en 2070 (16,1&nbsp;% à productivité 0,4&nbsp;%). E₀ = 14,1&nbsp;% × 3 000 Md€ = 423 Md€ en Y0=2027, aligné sur le simulateur budgétaire et policyengine-fr. Ressources du système 13,9&nbsp;% du PIB (transferts fiscaux 50 Md€ en plus des cotisations), solde −0,2&nbsp;%. Périmètre&nbsp;: dépenses <strong>brutes</strong> (avant CSG, CRDS et Casa) de tout le système, y compris ≈ 21&nbsp;Md€ qui ne sont pas des pensions versées (gestion, action sociale, minimum vieillesse)&nbsp;; les pensions elles-mêmes (base et complémentaires, droits directs et réversion) font ≈ 401&nbsp;Md€, ≈ 394&nbsp;Md€ nettes de prélèvements. 423 Md€ est une convention en part de PIB (14,1&nbsp;% × 3 000), pas une prévision en euros de 2027. Tous retraités (cf. note R₀/E₀ §10.14).</td></tr>
            <tr><td>useEquinoxe</td><td>{String(d.useEquinoxe)}</td><td><Kind k="M" /></td>
              <td>Master toggle réforme Équinoxe 2025.</td></tr>
            <tr><td>equinoxePhasing</td><td><code>{d.equinoxePhasing}</code></td><td><Kind k="M" /></td>
              <td>Phasage temporel&nbsp;: <code>immediate</code>, <code>phased-5y</code>, <code>phased-10y</code>, <code>partial-50</code>, <code>partial-75</code>. Caché en mode expert.</td></tr>
            <tr><td>S0_irDeduction</td><td>{d.S0_irDeduction} Md€</td><td><Kind k="S" /></td>
              <td>Suppression de l’abattement IR de 10&nbsp;% sur les pensions. Côté recette (tous retraités), eq 37. Coût de l’abattement&nbsp;: 4,8 Md€ en 2024, 5,3 Md€ prévus pour 2025 (annexe Voies et moyens, tome II, PLF 2026, dépense 120401). Le plafond de 1 000 € par foyer voté dans le budget 2027 réduirait le gain restant&nbsp;; il n’est pas pris en compte.</td></tr>
            <tr><td>S0_csg</td><td>{d.S0_csg} Md€</td><td><Kind k="S" /></td>
              <td>Restauration CSG/CRDS à taux plein (Contre-Budget 2026). Côté recette (tous retraités), eq 22.</td></tr>
          </tbody>
        </table>

        <h3 style={{ marginTop: '1.5rem' }}>Fonction de réduction r(p) — eq (18a)</h3>
        <table className="hyp-table">
          <thead><tr><th>Pension brute (€/mois)</th><th>r(p)</th></tr></thead>
          <tbody>
            {EQUINOXE_POINTS.map(p => (
              <tr key={p}>
                <td>{p.toLocaleString('fr-FR')}</td>
                <td>{fmtPct1(equinoxeRate(p))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={{ marginTop: '1.5rem' }}>Distribution DREES 2022 par décile</h3>
        <table className="hyp-table">
          <thead><tr><th>Décile</th><th>lo (€/mois)</th><th>hi (€/mois)</th></tr></thead>
          <tbody>
            {DREES_DECILES.map((dec, i) => (
              <tr key={i}>
                <td>D{i + 1}</td>
                <td>{dec.lo.toLocaleString('fr-FR')}</td>
                <td>{dec.hi.toLocaleString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* --- §3.6 Capi --- */}
      <section className="hyp-section">
        <h2>6. Capitalisation (§3.6)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>enableCapi</td><td>{String(d.enableCapi)}</td><td><Kind k="M" /></td><td>Master toggle capi.</td></tr>
            <tr><td>cutoffAge</td><td>{d.cutoffAge ?? 'null'} ans</td><td><Kind k="M" /></td>
              <td>Âge max en 2027 pour intégrer capi&nbsp;; null = universel.</td></tr>
            <tr><td>α (surplus → dette)</td><td>{d.alpha}</td><td><Kind k="M" /></td>
              <td>Fraction du surplus annuel dirigée vers remboursement.</td></tr>
            <tr><td>λ (prélèvement)</td><td>{fmtPct1(d.lambda)}</td><td><Kind k="M" /></td>
              <td>Prélèvement transition sur flux capi.</td></tr>
            <tr><td>T_λ</td><td>{d.Tlambda} ans</td><td><Kind k="M" /></td>
              <td>Année d'activation (smoothing ±1 an).</td></tr>
            <tr><td>capiAssetShareSteadyState</td><td>{d.capiAssetShareSteadyState}</td><td><Kind k="C" /></td>
              <td>Part actuarielle long terme du pot K détenue par retraités vs travailleurs en accumulation. Ramp 30y depuis T_capi_start (eq 53a). Ancrée sur Australie super (~30%), Chili AFP (~35–40%), UK DC (~30–35%) à maturité. Sans ce paramètre, le modèle exproprie l'épargne des travailleurs (défaut d'une version antérieure). Une version future pourrait remplacer par tracking explicite retraités-vs-travailleurs.</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- §3.7 Rate premium --- */}
      <section className="hyp-section">
        <h2>7. Prime de risque endogène (§3.7)</h2>
        <table className="hyp-table">
          <thead><tr><th>Calibrage</th><th>Seuil</th><th>Sans réforme crédible</th><th>Avec réforme crédible</th><th>Type</th></tr></thead>
          <tbody>
            <tr><td><strong>Centrale</strong> (défaut, littérature)</td><td>{C.rpThreshold1}&nbsp;% (niveau de départ)</td><td>{bp(C.rpSlope1)}&nbsp;pb/pt</td><td>{bp(C.rpSlopeReform)}&nbsp;pb/pt</td><td><Kind k="S" /></td></tr>
            <tr><td><strong>Stress</strong> (crise de confiance)</td><td>{S.rpThreshold1}&nbsp;%</td><td>{bp(S.rpSlope1)}&nbsp;pb/pt</td><td>{bp(S.rpSlopeReform)}&nbsp;pb/pt</td><td><Kind k="C" /></td></tr>
            <tr><td>Seuil de crédibilité</td><td colSpan={3}>dette moyenne inférieure d’au moins {d.reformMaterialityPp}&nbsp;points de PIB au statu quo</td><td><Kind k="C" /></td></tr>
            <tr><td>Plafond du crédit</td><td colSpan={3}>au-delà de {d.creditCeilingPct}&nbsp;% du PIB, seulement si la dette de transition est couverte par la part du fonds non engagée pour les pensions en cours</td><td><Kind k="C" /></td></tr>
            <tr><td>r_d_cap</td><td colSpan={3}>{fmtPct(d.r_d_cap)}</td><td><Kind k="M" /></td></tr>
            <tr><td>Durée de vie moyenne de la dette existante</td><td colSpan={3}>{d.existingDebtMaturityYears.toLocaleString('fr-FR')}&nbsp;ans (Agence France Trésor, fin 2025)</td><td><Kind k="S" /></td></tr>
          </tbody>
        </table>
        <p>
          Deux questions distinctes. <strong>Combien les marchés font-ils payer la dette supplémentaire&nbsp;?</strong>{' '}
          En calibrage central, rien au niveau de départ ({C.rpThreshold1}&nbsp;% du PIB en 2027), puis {bp(C.rpSlope1)}&nbsp;pb
          par point de dette que le scénario ajoute&nbsp;: c’est l’estimation centrale de la littérature pour la zone euro
          (Kirpson et Staehr 2025 ≈ 3&nbsp;pb/pt&nbsp;; Pamies, Carnot et Pătărău 2021&nbsp;: 2,9&nbsp;pb, 4 à 6&nbsp;pb au-delà
          de 100&nbsp;% du PIB&nbsp;; Laubach 2009&nbsp;: 3 à 4&nbsp;pb par point de dette), la même que le simulateur budgétaire.
          Le calibrage «&nbsp;stress&nbsp;» ({bp(S.rpSlope1)}&nbsp;pb/pt au-delà de {S.rpThreshold1}&nbsp;%) représente une crise de
          confiance (sa prime n’est jamais inférieure à la prime centrale)&nbsp;: environ huit fois la pente estimée par point de dette (25&nbsp;pb est l’ordre de grandeur de Laubach
          par point de <em>déficit</em>), plafond de taux atteint vers {Math.round(S.rpThreshold1 + (d.r_d_cap - d.r_d_base) / S.rpSlope1)}&nbsp;% du PIB.
        </p>
        <p>
          <strong>Les marchés reconnaissent-ils la réforme&nbsp;?</strong> Une réforme est <em>crédible</em> si elle est
          financée (dette de transition adossée à un fonds capitalisé qui grossit&nbsp;; modes chilien et suédois) ou si
          elle baisse les pensions (âge, Équinoxe 2025), et qu’elle abaisse la dette moyenne d’au moins {d.reformMaterialityPp}&nbsp;points
          de PIB par rapport au statu quo, comparaison faite à politique seule (sans prime de part et d’autre). Elle n’est
          <em> pas crédible</em> dans le statu quo, ou si, non financée, elle n’abaisse pas la dette (une bascule non
          financée qui l’abaisse, comme « Capi pur », est créditée jusqu’au plafond de dette brute). Le crédit est réexaminé chaque année&nbsp;: il
          ne s’applique que si, l’année précédente, la dette a progressé moins vite que le PIB ou de moins d’euros que le
          fonds (nouvel emprunt couvert par de nouveaux actifs) et, au-delà de {d.creditCeilingPct}&nbsp;% du PIB, si la dette de
          transition reste couverte par la part du fonds qui n’est pas déjà engagée pour payer les pensions en cours&nbsp;:
          l’épargne due aux retraités ne peut pas aussi rembourser les créanciers, et à ce niveau les marchés regardent le
          refinancement de la dette brute. <strong>Choix explicite&nbsp;:</strong> l’épargne accumulée des actifs (pots
          pas encore convertis en rente) compte comme actif libre. Ce sont des actifs financiers détenus dans un fonds
          public et exigibles seulement au départ en retraite, et c’est ainsi que les marchés lisent une dette nette.
          Conséquence&nbsp;: « Hypothèses de base » garde le crédit bien au-delà de {d.creditCeilingPct}&nbsp;% du PIB de dette
          brute. Une lecture plus stricte, où tous les pots sont engagés envers leurs futurs retraités, lui retirerait
          ce crédit. La pente réduite reflète le bas de la fourchette de la
          littérature&nbsp;: les marchés regardent largement à travers une dette adossée à des actifs liquides ou à des
          engagements de retraite réduits (dette nette&nbsp;: Hadzi-Vaskov et Ricci 2016&nbsp;; règles budgétaires crédibles&nbsp;:
          Iara et Wolff 2014).
          Au-delà de r_d_cap = {fmtPct(d.r_d_cap)}, le souverain est en sortie de marché (modèle non applicable).
        </p>
        <p>
          <strong>La dette existante paie aussi cette prime.</strong> La dette de transition la paie tout de suite&nbsp;;
          la dette que la France a déjà ({C.rpThreshold1}&nbsp;% du PIB) la paie peu à peu, à mesure qu’elle est
          refinancée (environ 1/{d.existingDebtMaturityYears.toLocaleString('fr-FR')} par an). Ce coût entre dans le
          déficit de chaque scénario. Il remplace une majoration de 4&nbsp;%/an ajoutée jusqu’ici aux graphiques
          au-delà de 150&nbsp;% du PIB, qui comptait la prime deux fois. La restructuration forcée reste déclenchée à
          250&nbsp;% du PIB&nbsp;: c’est un choix de modélisation, pas un seuil estimé pour la France.
        </p>
        <p>
          <strong>Les autres déficits ne sont pas comptés.</strong> {OTHER_DEFICITS_NOTE}
        </p>
      </section>

      {/* --- §3.8 GE penalty --- */}
      <section className="hyp-section">
        <h2>8. Pénalité GE (§3.8)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>geKneeRatio</td><td>{d.geKneeRatio}× PIB</td><td><Kind k="M" /></td>
              <td>Norvège GPFG sustained &gt;2× PIB sans compression évidente du rendement.</td></tr>
            <tr><td>geFloorRatio</td><td>{d.geFloorRatio}× PIB</td><td><Kind k="M" /></td>
              <td>Au-delà, r_c → 0 par taper linéaire.</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- §3.9 Other --- */}
      <section className="hyp-section">
        <h2>9. Autres (§3.9)</h2>
        <table className="hyp-table">
          <thead><tr><th>Paramètre</th><th>Valeur</th><th>Type</th><th>Source / rationale</th></tr></thead>
          <tbody>
            <tr><td>F₀ (fonds initial)</td><td>{d.F0} Md€</td><td><Kind k="C" /></td>
              <td>CDC (~170–220) + FRR (~20) + Agirc-Arrco (~85,6). L’allocation CDC exacte n’est pas indépendamment vérifiable ; voir le registre des constantes.</td></tr>
            <tr><td>demoProfile</td><td><code>{d.demoProfile}</code></td><td><Kind k="M" /></td>
              <td>Un de&nbsp;: <code>cor_central</code>, <code>realistic</code>, <code>reformed</code>.</td></tr>
            <tr><td>N (horizon)</td><td>{d.N} ans</td><td><Kind k="M" /></td>
              <td>Y0 + 70 = jusqu'à 2096. Suffit pour voir l'extinction de la cohorte legacy.</td></tr>
            <tr><td>Y₀ (année réforme)</td><td>{d.Y0}</td><td><Kind k="M" /></td>
              <td>Année de référence de la simulation.</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- Profils démo --- */}
      <section className="hyp-section">
        <h2>10. Profils démographiques (§4)</h2>
        <table className="hyp-table">
          <thead><tr><th>Profil</th><th>peakMult</th><th>longRunMult</th><th>peakT</th><th>Δ ratio dépendance 2027→2070</th></tr></thead>
          <tbody>
            <tr><td><code>cor_central</code></td>
              <td>{DEMOGRAPHIC_PROFILES.cor_central.peakMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.cor_central.longRunMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.cor_central.peakT}</td>
              <td>+42% (vs ancien COR central +48% — hypothèse fécondité 1,8). Le COR 2026 a abaissé la fécondité à 1,45 et doublé le solde migratoire (150 k/an), ce qui rapproche le scénario central COR de notre profil « realistic ». Une recalibration sur les tables 2026 est prévue.</td></tr>
            <tr><td><code>realistic</code></td>
              <td>{DEMOGRAPHIC_PROFILES.realistic.peakMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.realistic.longRunMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.realistic.peakT}</td>
              <td>+70%</td></tr>
            <tr><td><code>reformed</code></td>
              <td>{DEMOGRAPHIC_PROFILES.reformed.peakMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.reformed.longRunMult}</td>
              <td>{DEMOGRAPHIC_PROFILES.reformed.peakT}</td>
              <td>+21%</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- KPIs live --- */}
      <section className="hyp-section">
        <h2>11. KPI du préset par défaut</h2>
        <p>
          Calculés en direct par le moteur (pas de cache). Identiques par
          construction au fixture de référence
          (test §11.3 fait foi). Si l'affichage diverge du fixture, c'est une
          régression moteur — escalader plutôt que patcher l'UI.
        </p>
        <table className="hyp-table">
          <thead><tr><th>Indicateur</th><th>Valeur</th></tr></thead>
          <tbody>
            <tr><td>Dette pic</td><td>{fmtN(liveKPIs.peakDebt)} Md€ ({liveKPIs.peakDebtYear})</td></tr>
            <tr><td>Année sans dette</td><td>{liveKPIs.debtFreeYear ?? 'jamais'}</td></tr>
            <tr><td>Intérêts cumulés</td><td>{fmtN(liveKPIs.totalInterest)} Md€</td></tr>
            <tr><td>Pot capi (réel 2027€)</td><td>{fmtN(liveKPIs.finalCapiReal)} Md€</td></tr>
            <tr><td>Position nette finale (réel 2027€)</td><td>{fmtN(liveKPIs.netPositionReal)} Md€</td></tr>
            <tr><td>Insuffisance capi cumulée</td><td>{fmtN(liveKPIs.totalCapiShortfall)} Md€</td></tr>
            <tr><td>Effet budgétaire Équinoxe 2025 S₀ (t=0, pré-phasing)</td><td>{liveKPIs.S0.toFixed(2)} Md€/an</td></tr>
          </tbody>
        </table>
      </section>

      {/* --- Registre des constantes sourcées (S2) --- */}
      <section className="hyp-section">
        <h2>Registre des constantes sourcées</h2>
        <p>
          Chaque constante externe avec sa valeur, la clé du moteur qu'elle
          alimente, et sa source documentée. Rendu en direct depuis{' '}
          <code>src/calibration.js</code> (source de référence unique ; un test
          vérifie l'accord avec <code>DEFAULT_CONFIG</code> du moteur).
          <em> S</em> = sourcé, <em>C</em> = calibré, <em>M</em> = hypothèse de modélisation.
        </p>
        <table className="hyp-table">
          <thead><tr><th>Constante</th><th>Valeur</th><th>Clé</th><th>Type</th><th>Source &amp; note</th></tr></thead>
          <tbody>
            {CALIBRATION.map((c, i) => (
              <tr key={i}>
                <td>{c.label}</td>
                <td>{c.value}{c.unit ? ` ${c.unit}` : ''}</td>
                <td><code>{c.key}</code></td>
                <td><Kind k={c.kind} /></td>
                <td><strong>{c.source}</strong>{c.note ? ` — ${c.note}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* --- Retours & confidentialité (S6) --- */}
      <section className="hyp-section">
        <h2>Retours &amp; confidentialité</h2>
        <p>
          Une erreur, une source à corriger, une hypothèse à discuter ? Ouvrez un
          ticket sur le dépôt GitHub (gabarit « erreur de modèle » fourni) ou
          utilisez le formulaire de retour du site.
        </p>
        <p className="hyp-footnote">
          <strong>Confidentialité du formulaire de retour.</strong> Le formulaire
          enregistre le message et, si vous les fournissez, un nom et un e-mail,
          dans une base Supabase gérée par le projet, à seule fin de répondre et
          de suivre les corrections. La politique d'accès est en insertion seule
          (aucune lecture publique). Les données ne sont ni revendues ni
          utilisées à d'autres fins ; demande de suppression possible via le
          dépôt. Aucune donnée n'est requise pour utiliser le simulateur.
        </p>
      </section>

      {/* --- Glossaire des sigles --- */}
      <section className="hyp-section">
        <h2>Glossaire des sigles</h2>
        <table className="hyp-table">
          <tbody>
            <tr><td><strong>COR</strong></td><td>Conseil d'orientation des retraites</td></tr>
            <tr><td><strong>CSG / CRDS</strong></td><td>Contribution sociale généralisée / Contribution au remboursement de la dette sociale — prélèvements sociaux sur les revenus, y compris les retraites</td></tr>
            <tr><td><strong>DREES</strong></td><td>Direction de la recherche, des études, de l'évaluation et des statistiques (ministère des Solidarités)</td></tr>
            <tr><td><strong>INSEE</strong></td><td>Institut national de la statistique et des études économiques</td></tr>
            <tr><td><strong>OAT</strong></td><td>Obligation assimilable du Trésor — la dette souveraine française</td></tr>
            <tr><td><strong>OATi</strong></td><td>OAT indexée sur l'inflation</td></tr>
            <tr><td><strong>OCDE</strong></td><td>Organisation de coopération et de développement économiques</td></tr>
          </tbody>
        </table>
      </section>

    </div>
  )
}
