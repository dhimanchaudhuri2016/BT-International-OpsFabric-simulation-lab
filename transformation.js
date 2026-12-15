import { compileMission } from './mission-content.js'
import { formatGBP } from './model.js'

const examples = {
  network: [
    'Engineers piece together alarms from several tools.',
    'Start with a prioritised service alert and verify which customer is affected.',
    'Minutes from first signal to diagnosis',
    'Customers may have to report degradation before support can act.',
    'Give the customer an earlier update and confirm recovery with them.',
    'Incidents detected before a customer report (%)'
  ],
  capacity: [
    'Teams investigate congestion after a performance complaint.',
    'Spot the constrained link earlier and validate the improvement after a capacity change.',
    'Time to identify a bottleneck',
    'Users experience slow applications during busy periods.',
    'Check service performance at peak times with the affected users.',
    'Peak periods within the service target (%)'
  ],
  identity: [
    'Staff handle individual sign-in exceptions and repeat checks.',
    'Use a consistent verification path and refer exceptions to a specialist.',
    'Time spent resolving each sign-in issue',
    'Legitimate users wait for access or repeat the sign-in process.',
    'Help users complete verification and resume work with fewer support calls.',
    'Successful sign-ins without a helpdesk call (%)'
  ],
  security: [
    'Specialists coordinate separate reports and actions.',
    'Give one owner a clear response plan and a way to verify service recovery.',
    'Time to confirm the service is usable',
    'Customers wait for confirmation that they can return to work.',
    'Provide consistent updates and a clear confirmation when service is restored.',
    'Customer time without access'
  ],
  handoffs: [
    'Teams re-enter case details and chase the next owner.',
    'Pass the case history and next action to the responsible team.',
    'Handoffs per case',
    'Customers repeat information and chase updates.',
    'Keep one account of the issue and provide an agreed time for the next update.',
    'Repeat contacts per case'
  ],
  activation: [
    'Delivery teams check prerequisites across multiple handoffs.',
    'Confirm readiness before scheduling and flag exceptions to a named owner.',
    'Orders completed without rework (%)',
    'Customers discover delays close to the promised start date.',
    'Give a clearer activation date and explain any action needed before handover.',
    'Activations delivered on the promised date (%)'
  ],
  continuity: [
    'Staff coordinate recovery actions and verification separately.',
    'Use an agreed recovery sequence and confirm service at each handover.',
    'Minutes to restore service',
    'Customers wait for clarity about interrupted work.',
    'Share a recovery plan and verify that the customer can resume work.',
    'Time until the customer confirms recovery'
  ],
  commercial: [
    'Analysts reconcile charges by hand and chase missing evidence.',
    'Focus review on exceptions and retain the evidence for each resolution.',
    'Minutes per reconciliation',
    'Customers wait for an explanation or correction to a charge.',
    'Resolve discrepancies earlier and explain the final charge clearly.',
    'Billing queries resolved on first contact (%)'
  ],
  custom: [
    'Identify the step that creates extra work or delay.',
    'Trial the proposed change with a small team and check which steps it removes.',
    'Time or effort per completed task',
    'Find out where customers wait, repeat information or need help.',
    'Test whether customers complete the task sooner and need fewer follow-ups.',
    'Time to complete the customer journey'
  ]
}

function exampleFor(idea) {
  const profile = compileMission(idea).id
  if (['endpoint','availability','data-exposure'].includes(profile)) return examples.security
  return examples[profile] || examples.custom
}

function adoptionOutcome(result, evidence) {
  const eligible = Number(evidence.eligible)
  const active = Number(evidence.active)
  const target = result.assumptions.adoption
  if (evidence.eligible == null || evidence.active == null || evidence.eligible === '' || evidence.active === '') {
    return {message:'Enter both counts to compare adoption with the forecast.'}
  }
  if (!Number.isSafeInteger(eligible) || !Number.isSafeInteger(active) || eligible <= 0 || active < 0 || active > eligible) {
    return {message:'Use whole numbers. Eligible users must exceed zero and active users cannot exceed eligible users.'}
  }
  const rate = active / eligible * 100
  const gap = rate - target
  const annual = result.assumptions.annualBenefit * active / eligible - result.assumptions.annualOpex
  const message = Math.abs(gap) < 0.000001
    ? 'At target. Check that people continue using the new process.'
    : `${Math.abs(gap).toLocaleString('en-GB',{maximumFractionDigits:2})} percentage points ${gap < 0
      ? 'below target. Ask non-users what got in their way and test a change.'
      : 'above target. Verify sustained use and service quality before expanding.'}`
  return {rate, annual, message}
}

export function updateAdoption(root, result, evidence) {
  const {rate, annual, message} = adoptionOutcome(result, evidence)
  root.querySelector('[data-uptake]').textContent = rate == null ? 'Awaiting data' : `${rate.toLocaleString('en-GB',{maximumFractionDigits:2})}%`
  root.querySelector('[data-at-uptake]').textContent = annual == null ? '—' : formatGBP(annual)
  root.querySelector('[data-uptake-bar]').style.width = `${rate ?? 0}%`
  root.querySelector('[data-gap]').textContent = message
}

export function renderTransform(idea, result, evidence, esc) {
  const ex = exampleFor(idea)
  const target = Number(result.assumptions.adoption.toFixed(2))
  const input = (key, title, suggested) => `<label>${title}<input type="text" data-evidence="${key}" maxlength="220" value="${esc(evidence[key] ?? suggested)}"></label>`
  const lens = (key, title, from, pictogram) => `
    <article class="card detail-card lens">
      <h3><span class="icon-tile" data-icon="${pictogram}"></span>${title}</h3>
      <div class="fields">
        <label>Today<textarea rows="2" data-evidence="${key}Current" maxlength="1200">${esc(evidence[key+'Current'] ?? ex[from])}</textarea></label>
        <label>With the change<textarea rows="2" data-evidence="${key}Future" maxlength="1200">${esc(evidence[key+'Future'] ?? ex[from+1])}</textarea></label>
        ${input(key+'Metric','Measure of success',ex[from+2])}
      </div>
    </article>`
  return `<div class="transform-body">
    <section class="card detail-card process-change">
      <div class="section-title"><h2>How the process changes</h2>
        <button class="button button--outlined" type="button" data-mission><span data-icon="gamepad"></span> Play simulation</button>
      </div>
      <div class="process-pair">
        <div><h3>Current problem</h3><p>${esc(idea.problem)}</p></div>
        <span aria-hidden="true">→</span>
        <div><h3>Proposed way of working</h3><p>${esc(idea.solution)}</p></div>
      </div>
    </section>
    <div><h2>Who benefits?</h2><p class="section-copy">Edit these suggestions with users and customers. Confirm the change with pilot evidence.</p></div>
    <div class="report-columns">${lens('user','User experience',0,'headset')}${lens('customer','Customer experience',3,'person')}</div>
    <section class="card detail-card uptake">
      <h2>Adoption and value</h2>
      <p class="section-copy">Use counts from the same group and review period. Count people who used the new process during that period.</p>
      <div class="fields">
        <label>Eligible users<input type="number" min="1" step="1" data-evidence="eligible" placeholder="Total in scope" value="${esc(evidence.eligible ?? '')}"></label>
        <label>Active users<input type="number" min="0" step="1" data-evidence="active" placeholder="Using the change" value="${esc(evidence.active ?? '')}"></label>
        ${input('period','Review period','')}
        ${input('owner','Adoption owner','')}
      </div>
      <div class="uptake-result">
        <div><div class="uptake-summary"><strong data-uptake>Awaiting data</strong><span>Target ${target}%</span></div>
          <div aria-hidden="true" class="uptake-line"><i data-uptake-bar></i><b style="left:${target}%"></b></div>
          <p class="section-copy" role="status" data-gap></p>
        </div>
        <div><span>Modelled annual EBITDA at this uptake</span><strong data-at-uptake>—</strong>
          <p class="section-copy">${formatGBP(result.annualEbitdaAtMaturity)} at target. This estimate scales annual benefits with use and holds recurring costs constant. Record actuals separately below.</p>
        </div>
      </div>
      <label class="evidence-field">Support and follow-up
        <textarea data-evidence="support" maxlength="2000" placeholder="Which group needs help? Agree training, a feedback route and a date to check sustained use.">${esc(evidence.support ?? '')}</textarea>
      </label>
    </section>
  </div>`
}
