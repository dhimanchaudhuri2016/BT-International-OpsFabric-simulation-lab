import { decisionRules } from './model.js'

const { proceedPaybackMonths } = decisionRules

const steps = [
  ['Validate the PoV and seek scale approval', `The sponsor and Finance review measured customer outcomes, adoption, EBITDA and cash against the baseline. Update the forecast, check the ${proceedPaybackMonths}-month payback hurdle, and agree funding and the criteria for proceeding.`],
  ['Put the rollout on the backlog', 'Product Management and the service owner identify the Agile Release Train (ART) or delivery teams, define features and acceptance criteria, and prioritise them using Weighted Shortest Job First (WSJF) where appropriate.'],
  ['Agree a delivery plan at PI Planning', 'The Release Train Engineer and teams agree Planning Interval (PI) objectives, capacity, dependencies and risk owners. Define the first rollout wave, customer communications, service handover and rollback criteria.'],
  ['Release in waves and measure the outcome', 'Delivery and Operations demonstrate the integrated solution at the System Demo. Review service measures, adoption and realised financial benefits at each wave, then use Inspect and Adapt to agree what to improve before expanding.'],
]

export function renderScaleMobilisation(_idea, { verdict }) {
  if (verdict.tone !== 'positive') {
    const nextAction = verdict.tone === 'caution'
      ? `Validate adoption, benefits and rollout costs, then rerun the forecast against the ${proceedPaybackMonths}-month payback hurdle.`
      : 'Resolve the issues in the verdict and agree a revised investment case with the sponsor and Finance before planning the rollout.'
    return `<section class="card detail-card scenario-card" aria-labelledby="scale-heading">
      <h2 id="scale-heading">Hold scale planning</h2>
      <p class="section-copy">${nextAction}</p>
    </section>`
  }

  return `<details class="card finance-fold scenario-card" open>
    <summary class="finance-fold-summary">
      <span class="icon-tile" data-icon="layers"></span>
      <span><strong>Mobilise for scale with SAFe</strong><span class="finance-fold-hint">Start with PoV evidence and an explicit scale decision.</span></span>
      <span class="finance-fold-chevron" data-icon="chevron"></span>
    </summary>
    <div class="finance-fold-body">
      <ol class="finance-formulas">${steps.map(([title, description]) => `<li><strong>${title}</strong><p>${description}</p></li>`).join('')}</ol>
      <p class="section-copy">Scaled Agile Framework guidance · <a href="https://framework.scaledagile.com/agile-release-train/">Agile Release Train</a> · <a href="https://framework.scaledagile.com/wsjf/">WSJF</a> · <a href="https://framework.scaledagile.com/pi-planning/">PI Planning</a> · <a href="https://framework.scaledagile.com/system-demo/">System Demo</a> · <a href="https://framework.scaledagile.com/inspect-and-adapt">Inspect and Adapt</a></p>
    </div>
  </details>`
}
