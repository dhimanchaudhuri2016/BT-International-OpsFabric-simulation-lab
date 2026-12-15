import { categories, sampleIdea, scenarioPresets, decisionRules, simulate, formatGBP, financeScheduleTypes, normalizeFinanceSchedule } from './model.js'
import { createCashChart, chartCss } from './chart.js'
import { mountIdeaMission } from './idea-mission.js'
import { renderFinancialAudit, downloadFinancialAudit } from './financial-audit.js'
import { mountCompetitorBenchmark } from './benchmark-view.js'
import { renderScaleMobilisation } from './scale-mobilisation.js'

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
const tabs = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'game', label: 'Idea mission', icon: 'gamepad' },
  { id: 'scenarios', label: 'Scenario lab', icon: 'chart' },
  { id: 'financials', label: 'Financials', icon: 'wallet' },
  { id: 'benchmarks', label: 'Competitors', icon: 'layers' },
]
const wholeNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
let current = null
let editingId = null
let activeView = 'home'
let activeTab = 'overview'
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
    return true
  } catch {
    notify('Your simulation ran. This browser could not save the idea.')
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

function showPage(view, focus = true) {
  activeView = view
  for (const [name, page] of Object.entries(pages)) page.hidden = name !== view
  for (const nav of document.querySelectorAll('.nav-button')) {
    const selected = nav.dataset.view === (view === 'report' ? 'home' : view)
    if (selected) nav.setAttribute('aria-current', 'page')
    else nav.removeAttribute('aria-current')
  }
  if (view === 'ideas') renderIdeas()
  if (view === 'report') renderReport()
  if (view !== 'report') {
    destroyGame?.()
    destroyGame = null
    destroyChart?.()
    destroyChart = null
  }
  if (!focus) return
  window.scrollTo(0, 0)
  const headings = { home: '#hero-heading', ideas: '#ideas-title', report: '#report-title' }
  const target = document.querySelector(headings[view])
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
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

function newIdea() {
  editingId = null
  setForm(null)
  updateFormTitle()
  showPage('home')
  document.querySelector('#intake-title').focus()
}

function updateFormTitle() {
  document.querySelector('#intake-title').textContent = editingId ? 'Edit simulation' : 'New simulation'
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
  updateFormTitle()
  setForm(idea)
  notify('Example loaded. Run the simulation to see its results.')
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
  const idea = {}
  for (const key of textFields) {
    const field = form.elements[key]
    const value = field.value.trim()
    if (!value) {
      field.setCustomValidity('Enter a value for this field.')
      field.reportValidity()
      return
    }
    idea[key] = value
  }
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
  current = { id, idea, impact: revising ? current.impact : undefined, updated: new Date().toISOString(), scenario: revising ? current.scenario : 'base' }
  document.querySelector('#toast').hidden = true
  saveCurrent()
  if (!revising) activeTab = 'overview'
  showPage('report')
})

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
    <div class="report-grid">
      ${metric('Projected capex', formatGBP(result.totalCapex), 'PoV and scale combined', 'wallet')}
      ${metric('Payback period', result.paybackMonth === null ? 'Beyond 36 mo.' : payback(result), `${result.meetsPaybackHurdle ? 'Meets' : 'Outside'} the ${decisionRules.proceedPaybackMonths}-month hurdle`, 'clock')}
      ${metric('3-year net cash flow', formatGBP(result.netCashFlow), 'After all modelled cash movements', 'chart', result.netCashFlow < 0)}
      ${metric('3-year ROI', roi(result), 'Return on projected total cost', 'layers', result.roi < 0)}
    </div>
    <article class="card verdict verdict--${verdict.tone}">
      <span class="icon-tile" data-icon="${verdict.tone === 'positive' ? 'check-circle' : 'alert'}"></span>
      <div>
        <h2>${verdict.label}</h2>
        <p>${verdict.summary}</p>
        <ul>${verdict.reasons.map(reason => '<li>' + reason + '</li>').join('')}</ul>
      </div>
    </article>
    ${renderScaleMobilisation(idea, result)}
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

function renderReport() {
  destroyGame?.()
  destroyGame = null
  destroyChart?.()
  destroyChart = null
  const { idea, scenario } = current
  const selected = orderedScenarios.includes(scenario) ? scenario : 'base'
  const results = Object.fromEntries(orderedScenarios.map(key => [key, simulate(idea, key)]))
  pages.report.innerHTML = `
    <button class="button back-link" type="button" data-view="ideas">${icon('back')} My ideas</button>
    <div class="report-head">
      <div class="page-heading">
        <div><p class="eyebrow">${escapeText(idea.category)} · ${scenarioPresets[selected].label}</p><h1 id="report-title" tabindex="-1">${escapeText(idea.title)}</h1></div>
        <div class="report-actions">
          ${activeTab === 'game' ? '' : `<button type="button" class="button button--primary" data-tab="game">${icon('gamepad')} Play simulation</button>`}
          <button type="button" class="button button--outlined" data-edit>${icon('edit')} Edit idea</button>
          <button type="button" class="button button--outlined" data-print>${icon('print')} Print report</button>
        </div>
      </div>
    </div>
    <section class="imCycle"></section><div class="report-tabs" role="tablist" aria-label="Simulation report">
      ${tabs.map(({ id, label, icon: pictogram }) => `
        <button class="tab" type="button" id="tab-${id}" role="tab" aria-controls="panel-${id}" data-tab="${id}" aria-selected="${id === activeTab}" tabindex="${id === activeTab ? 0 : -1}">${icon(pictogram)} ${label}</button>`).join('')}
    </div>
    <section class="tab-panel" id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" ${activeTab === 'overview' ? '' : 'hidden'}>${renderOverview(idea, results[selected], selected)}</section>
    <section class="tab-panel" id="panel-game" role="tabpanel" aria-labelledby="tab-game" ${activeTab === 'game' ? '' : 'hidden'}><div class="idea-mission" id="idea-game"></div></section>
    <section class="tab-panel" id="panel-scenarios" role="tabpanel" aria-labelledby="tab-scenarios" ${activeTab === 'scenarios' ? '' : 'hidden'}>${renderScenarios(idea, results, selected)}</section>
    <section class="tab-panel" id="panel-financials" role="tabpanel" aria-labelledby="tab-financials" ${activeTab === 'financials' ? '' : 'hidden'}>${renderFinancialAudit(idea, results[selected], scenarioPresets[selected].label)}</section>
    <section class="tab-panel" id="panel-benchmarks" role="tabpanel" aria-labelledby="tab-benchmarks" ${activeTab === 'benchmarks' ? '' : 'hidden'}><div id="idea-benchmark"></div></section>`
  impactPanel(pages.report.querySelector(".imCycle"),current)
  paintIcons(pages.report)
  mountCompetitorBenchmark(document.querySelector('#idea-benchmark'), idea, current.id, paintIcons)
  if (activeTab === 'game') destroyGame = mountIdeaMission(document.querySelector('#idea-game'), idea, current.id, paintIcons)
  if (activeTab === 'scenarios') {
    const summaries = orderedScenarios.map(key => ({ key, label: scenarioPresets[key].label, series: results[key].series }))
    destroyChart = createCashChart(document.querySelector('#cash-chart'), summaries, selected)
  }
  document.querySelector('#adjust-form').addEventListener('submit', event => {
    event.preventDefault()
    const inputs = event.currentTarget.elements
    for (const key of ['adoption', 'rampMonths', 'annualBenefit', 'annualOpex']) {
      current.idea[key] = inputs[key].valueAsNumber
    }
    current.updated = new Date().toISOString()
    const saved = saveCurrent()
    renderReport()
    document.querySelector('#adjust-form button[type="submit"]').focus({ preventScroll: true })
    if (saved) notify('All three scenarios recalculated.')
  })
}

function selectTab(tab) {
  activeTab = tab
  renderReport()
  document.querySelector('#tab-' + tab).focus({ preventScroll: true })
}

function editIdea(focusDiscountRate) {
  editingId = current.id
  setForm(current.idea)
  updateFormTitle()
  showPage('home')
  if (focusDiscountRate) {
    document.querySelector('#finance-inputs').open = true
    form.elements.discountRate.focus()
    return
  }
  document.querySelector('#intake-title').focus()
}

function renderIdeas() {
  const root = document.querySelector('#idea-list')
  const saved = getSaved()
  if (!saved.length) {
    root.innerHTML = '<div class="card empty-state"><span class="icon-tile icon-tile--large" data-icon="folder"></span><h2>No saved ideas yet</h2><p>Run your first simulation to save it here.</p><button type="button" class="button button--primary" data-new>' + icon('plus') + ' New simulation</button></div>'
  } else {
    root.innerHTML = '<div class="case-list">' + saved.map((entry, i) => {
      const result = simulate(entry.idea, entry.scenario)
      return `<article class="card case-row"><div><h2>${escapeText(entry.idea.title)}</h2><p>${escapeText(entry.idea.category)} · IMPACT · ${impactSteps[impactIndex(entry)][0]}</p></div>
        <div><span class="badge">${result.verdict.label}</span><p>${result.paybackMonth === null ? 'Payback beyond 36 months' : payback(result) + ' to payback'}</p></div>
        <button type="button" class="button button--outlined" data-case-index="${i}" aria-label="Open ${escapeText(entry.idea.title)}">Open report</button></article>`
    }).join('') + '</div>'
    for (const [index, button] of [...root.querySelectorAll('[data-case-index]')].entries()) {
      button.addEventListener('click', () => {
        current = saved[index]
        activeTab = 'overview'
        showPage('report')
      })
    }
  }
  paintIcons(root)
}

document.addEventListener('click', event => {
  const target = event.target.closest('button')
  if (!target) return
  if (target.hasAttribute('data-method')) document.querySelector('#method-dialog').showModal()
  if (target.hasAttribute('data-new')) newIdea()
  if (target.dataset.view && target.dataset.view !== activeView) showPage(target.dataset.view)
  if (target.dataset.tab) selectTab(target.dataset.tab)
  if (target.dataset.scenario && current.scenario !== target.dataset.scenario) {
    const scenario = target.dataset.scenario
    current.scenario = scenario
    saveCurrent()
    renderReport()
    document.querySelector('[data-scenario="' + scenario + '"]').focus({ preventScroll: true })
  }
  if (target.hasAttribute('data-edit') || target.hasAttribute('data-edit-finance')) editIdea(target.hasAttribute('data-edit-finance'))
  if (target.hasAttribute('data-print')) window.print()
  if (target.hasAttribute('data-financial-download')) {
    const key = current.scenario
    downloadFinancialAudit(current.idea, simulate(current.idea, key), scenarioPresets[key].label)
  }
})

pages.report.addEventListener('keydown', event => {
  const focusedTab = event.target.closest('[data-tab]')
  if (!focusedTab) return
  const index = tabs.findIndex(({ id }) => id === focusedTab.dataset.tab)
  const destinations = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }
  if (!Object.hasOwn(destinations, event.key)) return
  event.preventDefault()
  selectTab(tabs[destinations[event.key]].id)
})

const chartStyle = document.createElement('style')
chartStyle.textContent = chartCss
document.head.append(chartStyle)
document.querySelector('#method-scenarios tbody').innerHTML = orderedScenarios.map(key => {
  const preset = scenarioPresets[key]
  return '<tr><th scope="row">' + preset.label + '</th>' +
    [preset.adoptionMultiplier, preset.benefitMultiplier, preset.scaleCostMultiplier, preset.rampMultiplier].map(value => '<td>' + value + '×</td>').join('') + '</tr>'
}).join('')
paintIcons(document)

const impactSteps = [
 ['Identify','What problem have you seen, who faces it and how often?','Value lever and opportunity','Save money, make money or invest smarter'],
 ['Measure','Compare the scenarios below. Record the current cost or revenue, expected change, risks and dependencies.','Baseline and assumptions','Include the source, period and unit of measure'],
 ['Prioritise','Use pilot evidence and feasibility to rank the idea for the monthly Dragon’s Den. The cohort recommends and SLT decides funding.','Decision and rationale','Progress, Develop or Decline. Include the reason and feedback to the submitter'],
 ['Act','After approval, agree delivery support and review progress fortnightly.','Delivery plan','Owner, next milestone, due date and support needed'],
 ['Capture','Compare actual performance with the baseline for the same period. Keep verified EBITDA separate from simulated cash flow.','Realised benefit','Actual £ impact, period, evidence, verifier and sign-off date'],
 ['Transform','Check adoption and recurring value. Feed lessons back into Identify.','Sustain and reinvest','BAU owner, adoption measure, review date and next opportunity']
]
function impactIndex(entry){
 const i=entry?.impact?.stage
 return Number.isInteger(i)&&impactSteps[i]?i:entry?1:0
}
function impactPanel(root,entry=null){
 const active=impactIndex(entry)
 root.innerHTML='<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px"><strong style="font-size:19px;color:#53159a">Project IMPACT</strong><span>From idea to verified EBITDA impact</span></div><div class="imSteps"></div><div class="imDetail"></div>'
 const strip=root.querySelector('.imSteps'), detail=root.querySelector('.imDetail')
 function display(i){
   const [,help,label,hint]=impactSteps[i]
   Array.from(strip.children).forEach((b,n)=>{
     b.setAttribute('aria-pressed',String(n===i))
     if(n===impactIndex(entry))b.setAttribute('aria-current','step')
     else b.removeAttribute('aria-current')
   })
   detail.replaceChildren()
   const prompt=document.createElement('p')
   prompt.textContent=help
   detail.append(prompt)
   if(!entry){
     const action=document.createElement('button')
     action.type='button'
     action.className='button button--primary'
     action.textContent='Start with your idea ↓'
     action.onclick=()=>document.querySelector('#intake-title').focus()
     detail.append(action)
     return
   }
   const field=document.createElement('textarea')
   field.rows=2
   field.placeholder=hint
   field.value=entry.impact?.notes?.[i]??''
   const caption=document.createElement('label')
   caption.textContent=label
   caption.append(field)
   const status=document.createElement('small')
   status.setAttribute('role','status')
   const mark=document.createElement('button')
   mark.type='button'
   mark.className='button button--primary'
   mark.textContent='Set as current stage'
   mark.hidden=i===impactIndex(entry)
   status.textContent='Current stage · '+impactSteps[impactIndex(entry)][0]+' · Saved on this browser only'
   function persist(stage){
     entry.impact={stage,notes:{...entry.impact?.notes,[i]:field.value}}
     const ok=saveCurrent()
     status.textContent=ok?'Current stage · '+impactSteps[stage][0]+' · Saved on this browser only':'Unable to save on this browser'
     return ok
   }
   field.oninput=()=>persist(impactIndex(entry))
   mark.onclick=()=>{if(persist(i)){display(i);strip.children[i].focus()}}
   detail.append(caption,mark,status)
 }
 impactSteps.forEach(([name],i)=>{
   const button=document.createElement('button')
   button.type='button'
   button.innerHTML='<b>'+name[0]+'</b>'+name
   button.onclick=()=>display(i)
   strip.append(button)
 })
 display(active)
}
document.head.insertAdjacentHTML('beforeend',`<style>
.imCycle{background:white;color:#241635;border:1px solid #e2d9ef;border-radius:18px;margin:20px 0;padding:clamp(14px,2vw,26px);font-size:14px;line-height:1.5}
.imSteps{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:15px 0}
.imSteps button{border:1px solid transparent;background:#f4effb;color:#50168f;border-radius:10px;padding:10px 2px;font:inherit;font-weight:600;cursor:pointer}
.imSteps b{display:block;font-size:20px}
.imSteps button[aria-current]{border-color:#600bb3}
.imSteps button[aria-pressed=true]{background:#56109e;color:white}
.imSteps button:hover{box-shadow:0 0 0 2px #ae83e5}
.imDetail p{margin:0 0 10px}
.imDetail label,.imDetail small{display:block;margin:8px 0 0}
.imDetail textarea{display:block;width:100%;box-sizing:border-box;font:inherit;color:inherit;background:#faf9fd;border:1px solid #bcb0d0;border-radius:8px;padding:10px;margin:6px 0 10px;resize:vertical}
.imDetail [hidden]{display:none}
@media(max-width:760px){.imSteps{grid-template-columns:repeat(3,1fr);font-size:12px}}
</style>`)
const impactHome=document.createElement('section')
impactHome.className='imCycle'
document.querySelector('#home-page .hero').after(impactHome)
impactPanel(impactHome)

const dashboardParams = new URLSearchParams(window.location.search)
const dashboardIdeaId = dashboardParams.get('idea')
if (dashboardIdeaId) {
  current = getSaved().find(entry => entry.id === dashboardIdeaId) ?? null
  showPage(current ? 'report' : 'ideas', false)
} else if (dashboardParams.get('view') === 'ideas') {
  showPage('ideas', false)
}
