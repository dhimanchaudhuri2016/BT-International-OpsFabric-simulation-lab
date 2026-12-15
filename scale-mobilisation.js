import { decisionRules } from './model.js'

const gates = [
  {
    title: 'Has the pilot been approved?',
    work: 'Take the case to Dragon’s Den. Agree the pilot owner, funding, test group, baseline and success measures with the sponsor and SLT.',
    yes: 'Run the pilot', no: 'Prepare the funding decision',
    remedy: 'Record the decision and its rationale. Address the outstanding questions before committing spend.',
    stage: 2, link: 'Review the verdict',
  },
  {
    title: 'Has the pilot earned approval to scale?',
    work: 'Compare actual costs, adoption and customer outcomes with the baseline. Ask Finance and the sponsor to confirm the benefits and secure approval for rollout.',
    yes: 'Plan the first wave', no: 'Refine the pilot',
    remedy: 'Isolate the gap in cost, take-up or service performance. Test a revised scenario before requesting more funding.',
    stage: 4, link: 'Test the assumptions',
  },
  {
    title: 'Are teams ready to release?',
    work: 'The product owner adds the work to the backlog. At planning, agree team capacity, dependencies, training, communications and rollback criteria.',
    yes: 'Release to the first group', no: 'Resolve delivery risks',
    remedy: 'Assign each open dependency to an owner. Test the fallback and agree a new readiness review with Operations.',
    stage: 3, link: 'Record the next actions',
  },
  {
    title: 'Did the first wave meet its targets?',
    work: 'Review active use, user feedback, customer experience and measured benefits against the agreed pilot targets.',
    yes: 'Expand in waves', no: 'Pause expansion',
    remedy: 'Investigate the shortfall with the users affected. Fix the process, agree support and repeat the review before expanding.',
    stage: 5, link: 'Review adoption',
  },
]

function nextLink(stage, label) {
  const attr = stage === 3 ? 'data-delivery-note' : `data-stage="${stage}"`
  return `<button type="button" class="route-link" ${attr}>${label} →</button>`
}

export function renderScaleMobilisation(result, path = []) {
  const good = result.verdict.tone === 'positive'
  const reasons = result.verdict.reasons
  const gaps = [
    !result.withinCapexBudget && reasons[0],
    !result.meetsPaybackHurdle && reasons[1],
    result.annualEbitdaAtMaturity <= 0.000001 && reasons[2],
  ].filter(Boolean)
  let available = good
  let next = -1
  const branches = gates.map((g, i) => {
    const enabled = available
    const answer = enabled && ['yes','no'].includes(path[i]) ? path[i] : ''
    if (enabled && !answer) next = i
    available = answer === 'yes'
    const choice = (code, title) => `
      <button type="button" class="path-choice path-${code}" data-gate="${i}" data-choice="${code}"
        aria-pressed="${answer === code}" ${enabled ? '' : 'disabled'}>
        <span>${code === 'yes' ? 'Yes' : 'No'}</span> ${title}
      </button>`
    return `<li class="gate ${!enabled ? 'future' : answer === 'no' ? 'stopped' : answer ? 'passed' : 'pending'}"
                role="group" aria-labelledby="gate-${i}">
      <div class="gate-question">
        <div class="step-number" aria-hidden="true">${i + 2}</div>
        <div><h3 id="gate-${i}">${g.title}</h3><p>${g.work}</p></div>
      </div>
      <div class="gate-no">${choice('no',g.no)}<p>${g.remedy}</p>${answer === 'no' ? nextLink(g.stage,g.link) : ''}</div>
      <div class="gate-yes">${choice('yes',g.yes)}</div>
    </li>`
  }).join('')
  const outcome = !good ? 'Revisit the investment case' : available ? 'Ready to plan wider adoption' :
    next >= 0 ? `Next decision · Step ${next+2}` : 'Resolve the selected issue before continuing'
  return `<section class="card detail-card flow-tree" aria-labelledby="act-heading">
    <div class="section-title">
      <div><h2 id="act-heading">Mobilisation plan</h2>
        <p class="section-copy">Follow the branches to plan delivery. These choices simulate decisions. Only the sponsor and SLT can approve funding.</p></div>
      <span role="status" class="tree-status">${outcome}</span>
    </div>
    <ol class="gate-list" aria-label="Mobilisation decision tree">
      <li class="gate ${good ? 'passed' : 'stopped'}">
        <div class="gate-question">
          <div class="step-number">1</div><div><h3>Does the case meet the investment criteria?</h3>
          <p><strong>${result.verdict.label}.</strong> ${good ? `The forecast fits the budget, shows positive annual EBITDA at full ramp and meets the ${decisionRules.proceedPaybackMonths}-month payback hurdle.` : gaps.join(' ')}</p></div>
        </div>
        <div class="gate-no">
          <div class="path-choice path-no" data-selected="${!good}"><span>No</span> Review the numbers</div>
          <p>Check costs, adoption and benefit estimates with Finance. Rerun the case after revising the assumptions.</p>
          ${good ? '' : nextLink(1,'Edit investment and return')}
        </div>
        <div class="gate-yes"><div class="path-choice path-yes" data-selected="${good}"><span>Yes</span> Seek pilot approval</div></div>
      </li>
      ${branches}
    </ol>
    <div class="tree-end ${available ? 'ready' : ''}">
      <strong>${available ? 'Hand over to Operations' : 'Ongoing review'}</strong>
      <p>Confirm who owns the change. Check adoption, customer outcomes and realised value after each wave.</p>
      ${nextLink(5,'Open Transform')}
    </div>
    <p class="section-copy">The highlighted route follows the selected forecast. Revisit each decision after changing the idea, financial inputs or scenario. Your delivery notes stay with the idea.</p>
  </section>`
}
