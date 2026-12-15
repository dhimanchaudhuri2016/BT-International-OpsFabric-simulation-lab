import { categories, sampleIdea, scenarioPresets, decisionRules, simulate, formatGBP, financeScheduleTypes, normalizeFinanceSchedule } from './model.js'
import { createCashChart, chartCss } from './chart.js'
import { mountIdeaMission } from './idea-mission.js'
import { renderFinancialAudit, downloadFinancialAudit } from './financial-audit.js?v=impact-1'
import { mountCompetitorBenchmark } from './benchmark-view.js'
import { renderScaleMobilisation } from './scale-mobilisation.js?v=journey-2'
import { renderTransform, updateAdoption } from './transformation.js?v=journey-2'

const icons = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.1"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.1-3 4m.1 2.6h.01"/>',
  sparkles: '<path d="M12 2c.8 5.4 2.6 7.2 8 8-5.4.8-7.2 2.6-8 8-.8-5.4-2.6-7.2-8-8 5.4-.8 7.2-2.6 8-8ZM19 15v6m-3-3h6M5 3v4M3 5h4"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-.6.6-1 1.1-1 2H9c0-.9-.4-1.4-1-2Z"/>',
  flask: '<path d="M9 3h6m-5 0v6l-5.4 8.6A2.2 2.2 0 0 0 6.5 21h11a2.2 2.2 0 0 0 1.9-3.4L14 9V3M7.8 14h8.4"/>',
  wallet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-5a2.5 2.5 0 0 0 0 5h5m-4.7-2.5h.01"/>',
  chart: '<path d="M4 4v16h16M7 15l4-4 3 2 5-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5 5-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  sliders: '<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="5.5" y="10" width="13" height="10" rx="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
  play: '<path d="M8 5v14l11-7-11-7Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="M12 20h8M4 16l.6-4L15 3.6a2.1 2.1 0 0 1 3 3L7.6 17l-4 .6.4-1.6ZM13.5 5l3 3"/>',
  print: '<path d="M7 8V4h10v4m0 8h3v-6H4v6h3m0-3h10v7H7zM17 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="m10.4 4.6-7 12a1.7 1.7 0 0 0 1.5 2.6h14.2a1.7 1.7 0 0 0 1.5-2.6l-7-12a1.8 1.8 0 0 0-3.2 0ZM12 9v4m0 3h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="m12 6-6 6 6 6m-6-6h12"/>',
  gamepad: '<path d="M7.7 6h8.6a4 4 0 0 1 3.9 3.2l1 5.1a3 3 0 0 1-4.8 2.9L14 15h-4l-2.4 2.2a3 3 0 0 1-4.8-2.9l1-5.1A4 4 0 0 1 7.7 6Z"/><path d="M7 10h4m-2-2v4m6.5-1.5h.01M18 9h.01"/>',
  person: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  headset: '<path d="M4 13v-1a8 8 0 0 1 16 0v1m-2 4v1a2 2 0 0 1-2 2h-4"/><rect x="3" y="12" width="5" height="5" rx="1.5"/><rect x="16" y="12" width="5" height="5" rx="1.5"/>',
}

const pages = {
  home: document.querySelector('#home-page'),
  report: document.querySelector('#report-page'),
  ideas: document.querySelector('#ideas-page'),
}
const form = document.querySelector('#idea-form')
const scheduleRows = form.querySelector('[data-schedule-rows]')
const scheduleTemplate = form.querySelector('#finance-schedule-row')
const storageKey = 'ops-fabric-simulations-v1'
const orderedScenarios = ['downside', 'base', 'upside']

const stageNames = ['Identify', 'Measure', 'Prioritise', 'Act', 'Capture', 'Transform']
const sectionNames = {financials:'Financials', scenarios:'Scenario lab', benchmarks:'Competitors'}
const journey = document.querySelector('#journey')
const hero = document.querySelector('#lab-hero')
let stage = 0
let mission = false
let activeResult = null
let mostRecentSave = true

const wholeNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
let current = null
let editingId = null
let activeView = 'home'
let destroyChart = null
let destroyGame = null
let toastTimeout = null

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
}

function icon(name) {
  return '<span data-icon="' + name + '" aria-hidden="true"></span>'
}

function paintIcons(root) {
  for (const slot of root.querySelectorAll('[data-icon]:empty')) {
    slot.setAttribute('aria-hidden', 'true')
    const svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    slot.innerHTML = svg + (icons[slot.dataset.icon] ?? '') + '</svg>'
  }
}

function getSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => item && typeof item.id === 'string' &&
      item.idea && typeof item.idea.title === 'string' && categories.includes(item.idea.category))
  } catch {
    return []
  }
}

function saveCurrent() {
  try {
    const saved = getSaved().filter(item => item.id !== current.id)
    localStorage.setItem(storageKey, JSON.stringify([current, ...saved]))
    mostRecentSave = true
    return true
  } catch {
    mostRecentSave = false
    notify('This browser could not save the changes. Keep this tab open.')
    return false
  }
}

function notify(message) {
  const toast = document.querySelector('#toast')
  window.clearTimeout(toastTimeout)
  toast.hidden = false
  toast.textContent = message
  toastTimeout = window.setTimeout(() => { toast.hidden = true }, 3500)
}


function stopVisuals() {
  destroyGame?.()
  destroyGame = null
  destroyChart?.()
  destroyChart = null
}

function showPage(view, focus = true) {
  activeView = view
  stopVisuals()
  for (const [name, page] of Object.entries(pages)) page.hidden = name !== view
  journey.hidden = view === 'ideas'
  hero.hidden = stage !== 0
  for (const nav of document.querySelectorAll('.nav-button')) {
    if (nav.dataset.view === (view === 'report' ? 'home' : view)) nav.setAttribute('aria-current', 'page')
    else nav.removeAttribute('aria-current')
  }
  if (view !== 'report') pages.report.replaceChildren()
  if (view === 'ideas') {
    renderIdeas()
  } else {
    for (const button of journey.querySelectorAll('[data-stage]')) {
      const selected = Number(button.dataset.stage) === stage
      button.setAttribute('aria-pressed', String(selected))
      if (selected) button.setAttribute('aria-current','step')
      else button.removeAttribute('aria-current')
    }
    document.querySelector('#flow-progress').textContent = `Step ${stage + 1} of 6 · ${stageNames[stage]}`
    if (view === 'report') renderReport()
    else updateFormTitle()
  }
  if (focus) {
    const heading = view === 'ideas' ? '#ideas-title' : view === 'home' ? '#intake-title' : '#report-title'
    document.querySelector(heading).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
}

function updateFormTitle() {
  const identify = stage === 0
  document.querySelector('#idea-fields').hidden = !identify
  document.querySelector('#money-fields').hidden = identify
  document.querySelector('.example-actions').hidden = !identify
  document.querySelector('#start-another').hidden = !editingId
  document.querySelector('#back-identify').hidden = identify
  document.querySelector('#intake-title').textContent = identify ? (editingId ? 'Edit your idea' : 'Identify your idea') : 'Investment and return'
  document.querySelector('#intake-hint').textContent = identify ? 'Who is affected, and what would you change?' :
    (form.elements.title.value.trim() ? form.elements.title.value.trim() + ' · ' : '') + 'Use GBP. Leave any costs or benefits that do not apply blank.'
  const intakeIcon = document.querySelector('#intake-icon')
  intakeIcon.dataset.icon = identify ? 'bulb' : 'wallet'
  intakeIcon.replaceChildren()
  document.querySelector('#step-action').innerHTML = identify ? 'Continue to Measure →' : icon('play') + ' Run simulation'
  paintIcons(pages.home)
}

function goStage(index, focus = true) {
  if (!Number.isInteger(index) || !stageNames[index]) return
  mission = false
  if (index < 2) {
    stage = index
    showPage('home',focus)
  } else if (activeView === 'report' && current) {
    stage = index
    showPage('report',focus)
  } else {
    runSimulation(index)
  }
}

function newIdea() {
  current = null
  editingId = null
  setForm(null)
  goStage(0)
}

function openSaved(entry, focus = true) {
  current = entry
  editingId = entry.id
  setForm(entry.idea)
  mission = false
  stage = 2
  showPage('report',focus)
}

function setForm(idea) {
  form.reset()
  scheduleRows.replaceChildren()
  for (const disclosure of form.querySelectorAll('details')) disclosure.open = false
  for (const name of ['title', 'problem', 'solution']) form.elements[name].setCustomValidity('')
  if (idea) {
    for (const [key, value] of Object.entries(idea)) {
      const field = form.elements.namedItem(key)
      if (field) field.value = value ?? ''
    }
    for (const entry of normalizeFinanceSchedule(idea.financeSchedule)) appendScheduleRow(entry)
  }
  updateAdvancedLabel()
  updateScheduleCount()
}

function updateAdvancedLabel() {
  const { adoption, rampMonths, povMonths } = form.elements
  document.querySelector('#advanced-values').textContent = `${povMonths.value || '0'}-month PoV · ${adoption.value || '0'}% adoption · ${rampMonths.value || '0'}-month ramp`
}

function updateScheduleEntryType(row) {
  const type = row.querySelector('[data-schedule-type]').value
  const amount = row.querySelector('[data-schedule-amount]')
  amount.min = type === 'workingCapital' || type === 'otherCashImpact' ? '-1000000000000' : '0'
}

function updateScheduleCount() {
  const count = scheduleRows.childElementCount
  form.querySelector('[data-schedule-count]').textContent = count ? count + (count === 1 ? ' entry' : ' entries') : ''
}

function appendScheduleRow(entry) {
  const row = scheduleTemplate.content.firstElementChild.cloneNode(true)
  const type = row.querySelector('[data-schedule-type]')
  for (const [value, label] of Object.entries(financeScheduleTypes)) type.add(new Option(label, value))
  if (entry) {
    type.value = entry.type
    row.querySelector('[data-schedule-month]').value = entry.month
    row.querySelector('[data-schedule-amount]').value = entry.amount
  }
  updateScheduleEntryType(row)
  scheduleRows.append(row)
  paintIcons(row)
  return type
}

const numericFields = [
  'budget', 'povCapex', 'scaleCapex', 'annualBenefit', 'annualRevenue', 'annualOpex',
  'povMonths', 'adoption', 'rampMonths', 'discountRate', 'povOpex', 'implementationOpex',
  'povSpendMonth', 'scaleSpendMonth', 'rolloutStartMonth', 'recurringOpexStartMonth', 'revenueCashLag', 'opexCashLag',
  'workingCapital', 'workingCapitalMonth', 'otherCashImpact', 'otherCashMonth',
]
const textFields = ['title', 'category', 'problem', 'solution']
for (const group of categories) form.elements.category.add(new Option(group, group))
for (const input of ['title', 'problem', 'solution'].map(key => form.elements[key])) {
  input.addEventListener('input', () => input.setCustomValidity(''))
}
form.addEventListener('input', updateAdvancedLabel)
const addSchedule = form.querySelector('[data-schedule-add]')
addSchedule.addEventListener('click', () => {
  appendScheduleRow().focus()
  updateScheduleCount()
})
scheduleRows.addEventListener('change', event => {
  if (event.target.matches('[data-schedule-type]')) updateScheduleEntryType(event.target.closest('.schedule-row'))
})
scheduleRows.addEventListener('click', event => {
  const remove = event.target.closest('[data-schedule-remove]')
  if (!remove) return
  const row = remove.closest('.schedule-row')
  const nextRow = row.nextElementSibling ?? row.previousElementSibling
  const nextControl = nextRow?.querySelector('[data-schedule-type]') ?? addSchedule
  row.remove()
  updateScheduleCount()
  nextControl.focus()
})
form.addEventListener('invalid', event => {
  let disclosure = event.target.closest('details')
  while (disclosure) {
    disclosure.open = true
    disclosure = disclosure.parentElement.closest('details')
  }
}, true)

function loadExample(idea) {
  editingId = null
  current = null
  updateFormTitle()
  setForm(idea)
  notify('Example loaded. Check Measure or choose Prioritise to run it.')
}

document.querySelector('#load-example').addEventListener('click', () => loadExample(sampleIdea))
document.querySelector('#load-security-example').addEventListener('click', () => loadExample({
  ...sampleIdea,
  title: 'Protect corporate sign-ins',
  category: 'Cybersecurity',
  problem: 'Suspicious sign-ins and an account takeover alert threaten access to the customer portal and corporate applications.',
  solution: 'Introduce phishing-resistant MFA and conditional access for high-risk sign-ins while preserving verified employee access.',
  budget: 180000,
  povCapex: 35000,
  scaleCapex: 115000,
  annualBenefit: 220000,
  annualOpex: 40000,
}))



form.addEventListener('submit', event => {
  event.preventDefault()
  if (stage === 0) goStage(1)
  else runSimulation(2)
})

function runSimulation(destination) {
  // Always reveal the first invalid field before asking the browser to focus it.
  for (const name of textFields) {
    const field = form.elements.namedItem(name)
    field.setCustomValidity(field.value && !field.value.trim() ? 'Enter a value for this field.' : '')
  }
  const invalid = Array.from(form.elements).find(item => item.willValidate && !item.validity.valid)
  if (invalid) {
    goStage(invalid.closest('#idea-fields') ? 0 : 1, false)
    for (let parent = invalid.parentElement; parent && parent !== form; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true
    }
    invalid.focus()
    invalid.reportValidity()
    return
  }
  const idea = Object.fromEntries(textFields.map(key => [key, form.elements.namedItem(key).value.trim()]))
  for (const key of numericFields) {
    const value = form.elements[key].valueAsNumber
    if (Number.isFinite(value)) idea[key] = value
  }
  const schedule = normalizeFinanceSchedule(Array.from(scheduleRows.children, row => ({
    type: row.querySelector('[data-schedule-type]').value,
    month: row.querySelector('[data-schedule-month]').valueAsNumber,
    amount: row.querySelector('[data-schedule-amount]').valueAsNumber,
  })))
  if (schedule.length) idea.financeSchedule = schedule

  const revising = editingId !== null && current?.id === editingId
  const id = editingId ?? (globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2))
  const impact = revising && current.impact ? current.impact : {stage:2}
  if (revising) {
    const changed = [...textFields,...numericFields,'financeSchedule'].some(key =>
      JSON.stringify(current.idea[key]) !== JSON.stringify(idea[key]))
    if (changed) impact.path = []
  }
  current = { id, idea, impact, updated: new Date().toISOString(), scenario: revising ? current.scenario : 'base' }
  editingId = id
  document.querySelector('#toast').hidden = true
  saveCurrent()
  mission = false
  stage = destination
  showPage('report')
}

function payback(result) {
  return result.paybackMonth === null ? 'Beyond model horizon' : result.paybackMonth + (result.paybackMonth === 1 ? ' month' : ' months')
}

function roi(result) {
  return result.roi === null ? '—' : wholeNumber.format(result.roi) + '%'
}

function metric(label, value, hint, pictogram, negative = false) {
  return '<div class="card metric"><p class="metric-label">' + icon(pictogram) + ' ' + label +
    '</p><strong' + (negative ? ' class="negative-number"' : '') + '>' + value + '</strong><p>' + hint + '</p></div>'
}

function detailRow(term, description) {
  return '<div><dt>' + term + '</dt><dd>' + description + '</dd></div>'
}

function renderOverview(idea, result, scenario) {
  const capex = result.assumptions
  const verdict = result.verdict
  const budgetNote = result.withinCapexBudget ? formatGBP(Math.max(0, result.budgetHeadroom)) + ' headroom' : formatGBP(-result.budgetHeadroom) + ' over budget'
  return `
    <div class="report-grid outcome-grid">
      ${metric('Projected capex', formatGBP(result.totalCapex), 'PoV and scale combined', 'wallet')}
      ${metric('Payback period', result.paybackMonth === null ? 'Beyond 36 mo.' : payback(result), `${result.meetsPaybackHurdle ? 'Meets' : 'Outside'} the ${decisionRules.proceedPaybackMonths}-month hurdle`, 'clock')}
      ${metric('3-year EBITDA', formatGBP(result.totalEbitda), 'Forecast operating impact', 'chart', result.totalEbitda < 0)}
      ${metric('3-year net cash flow', formatGBP(result.netCashFlow), 'After all modelled cash movements', 'chart', result.netCashFlow < 0)}
      ${metric('3-year ROI', roi(result), 'Return on projected total cost', 'layers', result.roi < 0)}
    </div>
    <article class="card verdict verdict--${verdict.tone}">
      <span class="icon-tile" data-icon="${verdict.tone === 'positive' ? 'check-circle' : 'alert'}"></span>
      <div>
        <div class="verdict-label">Investment verdict</div><h2>${verdict.label}</h2>
        <p>${verdict.summary}</p>
        <ul>${verdict.reasons.map(reason => '<li>' + reason + '</li>').join('')}</ul>
      </div>
    </article>
    <div class="report-columns">
      <article class="card detail-card">
        <div class="section-title"><div><h2>Investment breakdown</h2><p class="section-copy">${scenarioPresets[scenario].label} · 36-month projection</p></div><span class="soft-label">GBP</span></div>
        <dl class="detail-list">
          ${detailRow('Capex budget', formatGBP(capex.budget))}
          ${detailRow('PoV capex', formatGBP(result.totalPovCapex))}
          ${detailRow('Scale capex', formatGBP(result.totalScaleCapex))}
          ${detailRow('Budget position', budgetNote)}
          ${detailRow('Annual EBITDA impact at full ramp', formatGBP(result.annualEbitdaAtMaturity))}
        </dl>
      </article>
      <article class="card detail-card proposal-block">
        <h2>Idea summary</h2>
        <h3>Problem</h3><p>${escapeText(idea.problem)}</p>
        <h3>Proposed solution</h3><p>${escapeText(idea.solution)}</p>
      </article>
    </div>`
}

function renderScenarios(idea, results, selected) {
  const assumptions = results[selected].assumptions
  const buttons = orderedScenarios.map(key =>
    '<button class="button" type="button" data-scenario="' + key + '" aria-pressed="' + (key === selected) + '">' +
    scenarioPresets[key].label + '</button>').join('')
  return `
    <article class="card chart-card scenario-card">
      <div class="section-title"><div><h2>Cumulative cash flow</h2><p class="section-copy">Compare the three 36-month projections.</p></div><div class="scenario-controls" aria-label="Selected scenario" role="group">${buttons}</div></div>
      <div id="cash-chart"></div>
    </article>
    <article class="card detail-card scenario-card">
      <h2>Adjust the base case</h2>
      <p class="section-copy">Changes update all three scenarios and the investment verdict.</p>
      <form class="assumption-form" id="adjust-form">
        <div class="fields">
          <label>Adoption (%) <input name="adoption" type="number" min="0" max="100" step="1" value="${escapeText(idea.adoption ?? 85)}" required></label>
          <label>Ramp (months) <input name="rampMonths" type="number" min="0" max="36" step="1" value="${escapeText(idea.rampMonths ?? 6)}" required></label>
          <label>Annual savings (£) <input name="annualBenefit" type="number" min="0" max="1000000000000" step="0.01" value="${escapeText(idea.annualBenefit ?? 0)}" required></label>
          <label>Annual operating cost (£) <input name="annualOpex" type="number" min="0" max="1000000000000" step="0.01" value="${escapeText(idea.annualOpex ?? 0)}" required></label>
        </div>
        <button class="button button--primary" type="submit"><span data-icon="play"></span> Rerun</button>
      </form>
      <p class="section-copy">${scenarioPresets[selected].label} uses ${wholeNumber.format(assumptions.adoption)}% adoption and a ${assumptions.rampMonths}-month ramp.</p>
    </article>
    <article class="card detail-card">
      <div class="section-title"><h2>Scenario comparison</h2></div>
      <div class="table-scroll"><table><thead><tr><th scope="col">Scenario</th><th scope="col">Capex</th><th scope="col">Payback</th><th scope="col">3-year net</th><th scope="col">3-year ROI</th><th scope="col">Verdict</th></tr></thead>
        <tbody>${orderedScenarios.map(key => {
          const run = results[key]
          return `<tr class="${key === selected ? 'active-row' : ''}"><th scope="row">${scenarioPresets[key].label}</th><td>${formatGBP(run.totalCapex)}</td><td>${payback(run)}</td><td>${formatGBP(run.netCashFlow)}</td><td>${roi(run)}</td><td>${run.verdict.label}</td></tr>`
        }).join('')}</tbody></table></div>
    </article>`
}


function recordIndex(entry) {
  const index = entry?.impact?.stage
  return Number.isInteger(index) && stageNames[index] ? index : 2
}

function noteField(index, title, placeholder) {
  const value = current.impact?.notes?.[index] ?? ''
  return `<label class="evidence-field">${title}<textarea data-note="${index}" rows="2" placeholder="${placeholder}">${escapeText(value)}</textarea></label>`
}

function evidencePanel() {
  if (stage === 2) {
    return `<details class="card impact-notes">
      <summary>Decision and supporting evidence</summary>
      <p class="section-copy">The cohort reviews pilot evidence at Dragon’s Den. Record the recommendation and the SLT decision separately from the model’s verdict.</p>
      ${noteField(2,'Decision and rationale','Progress, Develop or Decline. Include the rationale and feedback to the submitter.')}
      ${noteField(0,'Opportunity','Save money, make money or invest smarter')}
      ${noteField(1,'Baseline and assumptions','Include the source, period, risks and dependencies.')}
    </details>`
  }
  if (stage === 3) return `<section class="card detail-card impact-notes">
    <h2>Delivery commitments</h2>
    ${noteField(3,'Delivery plan','Name the owner, next milestone, due date, support needed and next review.')}
  </section>`
  if (stage === 5) return `<section class="card detail-card impact-notes"><h2>Capture realised benefits</h2>
    <p class="section-copy">Compare actual performance with the original baseline over the same period. Confirm the results with Finance and the business owner.</p>
    ${noteField(4,'Realised benefit and evidence','Record the actual £ impact, customer measure, period, source, verifier and sign-off date.')}
    ${noteField(5,'Sustain and reinvest','Who owns the process now? What did the pilot teach you and which change should come next?')}
  </section>`
  return ''
}

function forecast() {
  const selected = orderedScenarios.includes(current.scenario) ? current.scenario : 'base'
  const results = Object.fromEntries(orderedScenarios.map(key => [key,simulate(current.idea,key)]))
  return {selected,results,result:results[selected],label:scenarioPresets[selected].label}
}

function comparisonView(idea, model) {
  const {selected,results,result,label} = model
  const icons = {financials:'wallet', scenarios:'chart', benchmarks:'layers'}
  const links = Object.entries(sectionNames).map(([key,name]) =>
    `<button type="button" class="button" data-jump="${key}" aria-controls="panel-${key}">${icon(icons[key])} ${name}</button>`).join('')
  return `<nav class="compare-links" aria-label="Capture sections">${links}</nav>
    <section class="compare-block tab-panel" aria-labelledby="financials-title">
      <h2 class="part-title" id="financials-title" tabindex="-1">Financials</h2>
      <div id="panel-financials">${renderFinancialAudit(idea,result,label)}</div>
    </section>
    <section class="compare-block tab-panel" aria-labelledby="scenarios-title">
      <h2 class="part-title" id="scenarios-title" tabindex="-1">Scenario lab</h2>
      <div id="panel-scenarios">${renderScenarios(idea,results,selected)}</div>
    </section>
    <section class="compare-block tab-panel" aria-labelledby="benchmarks-title">
      <h2 class="part-title" id="benchmarks-title" tabindex="-1">Competitors</h2>
      <div id="panel-benchmarks"><div id="idea-benchmark"></div></div>
    </section>`
}

function overviewView(idea, result, selected) {
  return `<div class="report-tabs" role="tablist" aria-label="Prioritise">
    <button type="button" class="tab" role="tab" id="tab-overview" aria-controls="panel-overview" aria-selected="${!mission}" tabindex="${mission?-1:0}" data-priority-tab="overview">${icon('grid')} Overview</button>
    <button type="button" class="tab" role="tab" id="tab-game" aria-controls="panel-game" aria-selected="${mission}" tabindex="${mission?0:-1}" data-priority-tab="game">${icon('gamepad')} Play simulation</button>
  </div>
  <section id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" ${mission?'hidden':''}>${mission?'':renderOverview(idea,result,selected)}</section>
  <section id="panel-game" role="tabpanel" aria-labelledby="tab-game" ${mission?'':'hidden'}><div class="idea-mission" id="idea-game"></div></section>`
}

function selectPriorityTab(name) {
  mission = name === 'game'
  renderReport()
  document.getElementById('tab-' + name).focus({preventScroll:true})
}
pages.report.addEventListener('keydown', event => {
  const tab = event.target.closest('[data-priority-tab]')
  if (!tab) return
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
  event.preventDefault()
  const game = event.key === 'End' || (event.key !== 'Home' && tab.dataset.priorityTab === 'overview')
  selectPriorityTab(game ? 'game' : 'overview')
})


function reportContent(model) {
  if (stage === 2) return overviewView(current.idea, model.result, model.selected)
  if (mission) return '<section id="panel-game"><div class="idea-mission" id="idea-game"></div></section>'
  switch (stage) {
    case 3: return renderScaleMobilisation(model.result, current.impact?.path)
    case 4: return comparisonView(current.idea, model)
    case 5: return renderTransform(current.idea, model.result, current.impact?.evidence || {}, escapeText)
  }
}

function reportControls() {
  if (mission && stage !== 2) return `<button type="button" class="button button--outlined" data-mission>${icon('back')} Back to ${stageNames[stage]}</button>`
  return `
    <button type="button" class="button button--outlined" data-stage="0">${icon('edit')} Edit idea</button>
    <button type="button" class="button button--outlined" data-print>${icon('print')} Print report</button>`
}

function stageActions() {
  return `<div class="report-footer">
    <button type="button" class="button button--outlined" data-stage="${stage-1}">${icon('back')} ${stageNames[stage-1]}</button>
    <span class="local-note" data-save-result role="status">${icon('lock')} ${mostRecentSave ? 'Changes save in this browser.' : 'Could not save changes.'}</span>
    ${stage < 5 ? `<button type="button" class="button button--primary" data-stage="${stage+1}">Continue to ${stageNames[stage+1]} →</button>`
      : '<button type="button" class="button button--primary" data-view="ideas">My ideas →</button>'}
  </div>`
}

function renderReport() {
  stopVisuals()
  const model = forecast()
  activeResult = model.result
  const idea = current.idea
  pages.report.innerHTML = `
    <div class="report-head">
      <div class="page-heading">
        <div>
          <p class="eyebrow">${escapeText(idea.category)} · ${model.label}</p>
          <h1 id="report-title" tabindex="-1">${escapeText(idea.title)}</h1>
        </div>
        <div class="report-actions">${reportControls()}</div>
      </div>
    </div>
    <div class="stage-content">${reportContent(model)}</div>
    ${mission ? '' : evidencePanel() + stageActions()}`
  paintIcons(pages.report)
  if (mission) {
    destroyGame = mountIdeaMission(document.querySelector('#idea-game'),idea,current.id,paintIcons)
  } else if (stage === 4) {
    mountCompetitorBenchmark(document.querySelector('#idea-benchmark'), idea, current.id, paintIcons)
    const summaries = orderedScenarios.map(key => ({ key, label: scenarioPresets[key].label, series: model.results[key].series }))
    destroyChart = createCashChart(document.querySelector('#cash-chart'), summaries, model.selected)
    document.querySelector('#adjust-form').addEventListener('submit', adjustForecast)
  } else if (stage === 5) {
    updateAdoption(pages.report,activeResult,current.impact?.evidence || {})
  }
}

function adjustForecast(event) {
  event.preventDefault()
  const inputs = event.currentTarget.elements
  for (const key of ['adoption', 'rampMonths', 'annualBenefit', 'annualOpex']) {
    const value = inputs[key].valueAsNumber
    if (value !== current.idea[key] && current.impact) current.impact.path = []
    current.idea[key] = value
    form.elements[key].value = String(value)
  }
  updateAdvancedLabel()
  current.updated = new Date().toISOString()
  const saved = saveCurrent()
  renderReport()
  document.querySelector('#adjust-form button[type="submit"]').focus({preventScroll:true})
  if (saved) notify('All three scenarios recalculated. Open Prioritise to review the verdict.')
}

function updateChoice(button) {
  if (button.disabled || stage !== 3 || mission) return
  const index = Number(button.dataset.gate)
  const impact = current.impact ??= {stage:2}
  const path = (impact.path || []).slice(0,index)
  if (impact.path?.[index] !== button.dataset.choice) path.push(button.dataset.choice)
  impact.path = path
  saveCurrent()
  const content = pages.report.querySelector('.stage-content')
  content.innerHTML = renderScaleMobilisation(activeResult, path)
  const focus = content.querySelector(`[data-gate="${index}"][data-choice="${button.dataset.choice}"]`)
  focus?.focus({preventScroll:true})
  if (path[index] === 'yes') {
    const next = content.querySelector('.gate.pending') || content.querySelector('.tree-end')
    next?.scrollIntoView({block:'nearest'})
  }
}

pages.report.addEventListener('input', event => {
  const field = event.target
  if (!field.matches('[data-note], [data-evidence]')) return
  const impact = current.impact ??= {stage:2}
  if (field.hasAttribute('data-note')) {
    impact.notes = {...impact.notes, [field.dataset.note]:field.value}
  } else {
    impact.evidence = {...impact.evidence,[field.dataset.evidence]:field.value}
    if (['eligible','active'].includes(field.dataset.evidence)) updateAdoption(pages.report,activeResult,impact.evidence)
  }
  const ok = saveCurrent()
  const status = pages.report.querySelector('[data-save-result]')
  const message = ok ? 'Saved in this browser.' : 'Could not save changes.'
  if (status && status.textContent !== message) status.textContent = message
})

function renderIdeas() {
  const root = document.querySelector('#idea-list')
  const saved = getSaved()
  if (!saved.length) {
    root.innerHTML = '<div class="card empty-state"><span class="icon-tile icon-tile--large" data-icon="folder"></span><h2>No saved ideas yet</h2><p>Run your first simulation to save it here.</p><button type="button" class="button button--primary" data-new>' + icon('plus') + ' New simulation</button></div>'
  } else {
    root.innerHTML = '<div class="case-list">' + saved.map((entry, i) => {
      const result = simulate(entry.idea, entry.scenario)
      const name = escapeText(entry.idea.title)
      return `<article class="card case-row">
        <div><h2>${name}</h2><p>${escapeText(entry.idea.category)}</p></div>
        <label class="record-stage">Recorded stage
          <select data-record="${i}" aria-label="Recorded stage for ${name}">
            ${stageNames.map((s,k)=>`<option value="${k}" ${recordIndex(entry)===k?'selected':''}>${s}</option>`).join('')}
          </select>
        </label>
        <div><span class="badge">${result.verdict.label}</span><p>${result.paybackMonth === null ? 'Payback beyond 36 months' : payback(result) + ' to payback'}</p></div>
        <button type="button" class="button button--outlined" data-case-index="${i}" aria-label="Open ${name}">Open report</button></article>`
    }).join('') + '</div>'
    for (const select of root.querySelectorAll('[data-record]')) {
      select.onchange = () => {
        const entry = saved[Number(select.dataset.record)]
        const records = getSaved()
        const item = records.find(r => r.id === entry.id)
        if (!item) return renderIdeas()
        const updated = {...item.impact,stage:Number(select.value)}
        try {
          item.impact = updated
          localStorage.setItem(storageKey,JSON.stringify(records))
          entry.impact = updated
          if (entry.id === current?.id) current.impact = updated
          notify('Recorded stage updated.')
        } catch {
          select.value = String(recordIndex(entry))
          notify('This browser could not save the change.')
        }
      }
    }
    for (const button of root.querySelectorAll('[data-case-index]')) {
      button.onclick = () => openSaved(saved[Number(button.dataset.caseIndex)])
    }
  }
  paintIcons(root)
}

document.addEventListener('click', event => {
  const target = event.target.closest('button')
  if (!target || target.disabled) return
  if (target.hasAttribute('data-method')) document.querySelector('#method-dialog').showModal()
  else if (target.hasAttribute('data-new')) newIdea()
  else if (target.dataset.view === 'home') goStage(0)
  else if (target.dataset.view === 'ideas') showPage('ideas')
  else if (target.hasAttribute('data-stage')) goStage(Number(target.dataset.stage))
  else if (target.dataset.priorityTab) selectPriorityTab(target.dataset.priorityTab)
  else if (target.hasAttribute('data-mission')) {
    mission = !mission
    showPage('report')
  } else if (target.hasAttribute('data-gate')) updateChoice(target)
  else if (target.hasAttribute('data-delivery-note')) pages.report.querySelector('[data-note="3"]').focus()
  else if (target.dataset.jump) {
    const heading = document.getElementById(target.dataset.jump + '-title')
    heading.focus({preventScroll:true})
    heading.scrollIntoView({block:'start'})
  } else if (target.dataset.scenario && orderedScenarios.includes(target.dataset.scenario) && current.scenario !== target.dataset.scenario) {
    const scenario = target.dataset.scenario
    current.scenario = scenario
    if (current.impact) current.impact.path = []
    saveCurrent()
    renderReport()
    document.querySelector('[data-scenario="' + scenario + '"]').focus({ preventScroll: true })
  } else if (target.hasAttribute('data-edit-finance')) {
    goStage(1)
    document.querySelector('#finance-inputs').open = true
    form.elements.discountRate.focus()
  } else if (target.hasAttribute('data-print')) window.print()
  else if (target.hasAttribute('data-financial-download')) {
    const model = forecast()
    downloadFinancialAudit(current.idea, model.result, model.label)
  }
})

// Keep the investment report complete whichever stage is currently open.
window.addEventListener('beforeprint', () => {
  if (activeView !== 'report' || !current || document.querySelector('#print-report')) return
  const {result,selected,label} = forecast()
  const root = document.createElement('section')
  root.id = 'print-report'
  root.innerHTML = `<strong>IMPACT Simulation Lab · BT International</strong>
    <h1>${escapeText(current.idea.title)}</h1><p>${label} · ${escapeText(current.idea.category)}</p>
    ${renderOverview(current.idea,result,selected)}
    ${renderScaleMobilisation(result,current.impact?.path)}
    ${renderFinancialAudit(current.idea,result,label)}
    <div class="print-benchmark"></div>
    ${renderTransform(current.idea,result,current.impact?.evidence || {},escapeText)}`
  document.body.append(root)
  mountCompetitorBenchmark(root.querySelector('.print-benchmark'),current.idea,current.id,paintIcons)
  updateAdoption(root,result,current.impact?.evidence || {})
  paintIcons(root)
})
window.addEventListener('afterprint', () => document.querySelector('#print-report')?.remove())


const chartStyle = document.createElement('style')
chartStyle.textContent = chartCss
document.head.append(chartStyle)
document.querySelector('#method-scenarios tbody').innerHTML = orderedScenarios.map(key => {
  const preset = scenarioPresets[key]
  return '<tr><th scope="row">' + preset.label + '</th>' +
    [preset.adoptionMultiplier, preset.benefitMultiplier, preset.scaleCostMultiplier, preset.rampMultiplier].map(value => '<td>' + value + '×</td>').join('') + '</tr>'
}).join('')
paintIcons(document)

const dashboardParams = new URLSearchParams(window.location.search)
const dashboardIdeaId = dashboardParams.get('idea')
if (dashboardIdeaId) {
  current = getSaved().find(entry => entry.id === dashboardIdeaId) ?? null
  if (current) openSaved(current,false)
  else showPage('ideas',false)
} else if (dashboardParams.get('view') === 'ideas') {
  showPage('ideas', false)
}
