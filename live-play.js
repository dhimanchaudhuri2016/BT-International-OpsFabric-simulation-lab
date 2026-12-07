import { createLiveOperations, getLiveOperationsView, reduceLiveOperations, tickLiveOperations } from './live-operations.js'
import { formatGBP } from './model.js'
import { compileIdeaScenario } from './idea-scenario.js'
import { ideaBriefing, ideaPreview, incidentPanel } from './idea-brief.js'
import { fieldMarkup, launchField, patchField } from './field-operations.js'
import { attachCampusCamera } from './campus-camera.js'
import { campusLocation, campusMarkup, campusModePicker, inspectorMarkup, patchCampus } from './operations-campus.js'

const gameKey = 'ops-fabric-live-operations-v1:'
const weekLength = 3800
const maximumCatchupWeeks = 24
const desks = {
  customer: { label: 'Customer', icon: 'person', detail: 'Choose suppliers, commit your service budget, and protect your deadlines.' },
  bti: { label: 'BT International', icon: 'headset', detail: 'Price service, buy inputs, expand delivery, and fulfil your contracts.' },
  dual: { label: 'Both desks', icon: 'layers', detail: 'Operate both sides of the same exchange and approve investment together.' },
}
const stageLabels = { discovery: 'Current process', pov: 'PoV in progress', validated: 'PoV validated', scaled: 'Scaled solution' }
const customerPolicies = { manual: 'Manual dispatch', balanced: 'Balance cost and ETA', 'lowest-price': 'Lowest total cost', fastest: 'Earliest estimated delivery' }
const deliveryPolicies = { urgent: 'Highest priority first', oldest: 'Oldest contract first', smallest: 'Smallest contract first' }

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function icon(name) {
  return '<span data-icon="' + name + '" aria-hidden="true"></span>'
}

function integer(value) {
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(value ?? 0)
}

function percent(value) {
  return value == null ? '—' : integer(value) + '%'
}

function price(value) {
  return value == null || !Number.isFinite(value) ? '—' : formatGBP(value)
}

function providerName(provider) {
  return provider === 'bti' ? 'BT International' : provider === 'rival' ? 'Alternative supplier' : 'Unassigned'
}

function eta(weeks) {
  return weeks == null || !Number.isFinite(weeks) ? 'ETA pending' : weeks <= 0 ? 'This week' : 'ETA ' + weeks + (weeks === 1 ? ' week' : ' weeks')
}

function savedSession(id, signature) {
  try {
    const saved = JSON.parse(localStorage.getItem(gameKey + id) ?? 'null')
    if (saved?.signature === signature && saved.world?.setup && saved.world.week != null && desks[saved.world.mode]) return saved
  } catch {}
  return null
}

function headline(idea, desk, world) {
  return `<section class="lo-hero" data-desk="${safe(desk)}">
    <div class="lo-hero-inner">
      <span class="lo-kicker">${icon('gamepad')} Live operations exchange</span>
      <h2 tabindex="-1" data-lo-focus>${safe(world ? idea.title : 'Enter the operations campus')}</h2>
      <p>${safe(world ? world.setup.environment : 'Run a live service business across six facilities. Dispatch customer work, grow production, and prove your idea in the same operating world.')}</p>
      ${world ? `<div class="lo-context"><span>${safe(desks[world.mode].label)}</span><span>${safe(stageLabels[world.project.stage])}</span></div>` : `<div class="lo-context"><span>${safe(idea.title)}</span></div>`}
    </div>
  </section>`
}

function setupMarkup(idea, saved) {
  return headline(idea, 'bti', null) + `
    <form class="lo-setup" data-lo-setup>
      ${ideaBriefing(idea)}
      <fieldset class="lo-roles"><legend>Choose your desk</legend>
      <div class="lo-role-grid">${Object.entries(desks).map(([key, desk]) => `<label class="lo-role">
        <input type="radio" name="mode" value="${key}" ${key === 'dual' ? 'checked' : ''}>
        <span class="lo-role-icon">${icon(desk.icon)}</span><strong>${safe(desk.label)}</strong><span>${safe(desk.detail)}</span>
      </label>`).join('')}</div></fieldset>
      <div class="lo-actions">
        ${saved ? '<button type="button" class="button button--primary" data-lo-command="resume-world">' + icon('play') + ' Resume saved operations</button>' : ''}
        <button type="submit" name="workspace" value="field" class="button ${saved ? 'button--outlined' : 'button--primary'}">${icon('gamepad')} ${saved ? 'New field mission' : 'Start field mission'}</button>
        <button type="submit" name="workspace" value="campus" class="button button--outlined">${icon('play')} ${saved ? 'New campus run' : 'Start live simulation'}</button>
      </div>
    </form>`
}

function consoleMarkup() {
  return `<div class="lo-console">
    <div class="lo-clock">${icon('clock')} <div><span>Simulation time</span><strong data-lo-time>Week 0</strong></div><span class="lo-state" data-lo-running data-running="false">Paused</span></div>
    <div class="lo-clock-controls">
      <button type="button" class="button button--primary" data-lo-command="clock">${icon('play')} <span data-lo-clock-label>Run clock</span></button>
      <button type="button" class="button button--outlined" data-lo-command="step">Step one week</button>
      <label class="lo-speed"><span>Speed</span><select data-lo-speed aria-label="Simulation speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
    </div>
  </div>`
}

function metric(label, value, note, pictogram) {
  return `<div class="lo-kpi"><span>${icon(pictogram)} ${safe(label)}</span><strong>${safe(value)}</strong><small>${safe(note)}</small></div>`
}

function kpis(state, view) {
  const { metrics } = view
  return `<div class="lo-kpis">
    ${metric('Work fulfilled', integer(metrics.fulfilled), metrics.onTimeRate == null ? 'Awaiting deliveries' : percent(metrics.onTimeRate) + ' on time', 'check-circle')}
    ${metric('Customer cash', price(state.customer.cash), price(state.customer.escrow) + ' reserved for contracts', 'wallet')}
    ${metric('BTI cash', price(state.bti.cash), price(state.bti.receivable) + ' customer receivables', 'wallet')}
    ${metric('BTI operating EBITDA', price(state.bti.ebitda), 'Revenue less inputs and operations', 'chart')}
    ${metric('Solution capex', price(state.project.capex), price(state.project.budget - state.project.capex) + ' project budget left', 'layers')}
  </div>`
}

function tokens(count) {
  return `<div class="lo-tokens" aria-hidden="true">${Array.from({ length: Math.min(20, Math.max(0, count)) }, (_, index) =>
    '<span class="lo-token" style="--delay:' + (index * 63) + 'ms"></span>').join('')}</div>`
}

function station(lane, label, value, subline, pictogram, count) {
  return `<article class="lo-station" data-lane="${lane}">
    <div class="lo-station-name"><span class="lo-station-icon">${icon(pictogram)}</span><h4>${label}</h4></div>
    <strong>${safe(value)}</strong><p>${safe(subline)}</p>${tokens(count)}
  </article>`
}

function campus(state, view) {
  const m = view.metrics
  return `<section class="lo-campus">
    <div class="lo-section-head"><div><h3>Service production flow</h3><p>${safe(state.setup.workLabel)} move through the exchange as suppliers fulfil contracts.</p></div><span class="lo-label">${safe(stageLabels[state.project.stage])}</span></div>
    <div class="lo-flow">
      ${station('intake', 'Customer intake', integer(m.open), 'Unassigned work orders', 'folder', m.open)}
      ${station('contract', 'Contracts', integer(m.contracted), view.queues.bti.length + ' BTI · ' + view.queues.rival.length + ' alternative', 'layers', m.contracted)}
      ${station('delivery', 'BTI production', integer(state.bti.stock), 'Inputs in stock · ' + (m.effectiveCapacity ?? state.bti.capacity) + ' capacity/week', 'headset', state.bti.stock)}
      ${station('complete', 'Delivered', integer(m.fulfilled), percent(m.onTimeRate) + ' on time · ' + integer(m.lapsed) + ' lapsed', 'check-circle', m.fulfilled)}
    </div>
  </section>`
}

function modeTabs(state, desk) {
  if (state.mode !== 'dual') return ''
  return `<div class="lo-desk-tabs" role="group" aria-label="Operating desk">${['customer', 'bti'].map(key =>
    `<button class="button lo-tab" type="button" data-lo-desk="${key}" aria-pressed="${key === desk}">${icon(desks[key].icon)} ${safe(desks[key].label)}</button>`).join('')}</div>`
}

function optionList(options, current) {
  return Object.entries(options).map(([value, label]) => '<option value="' + value + '"' + (current === value ? ' selected' : '') + '>' + safe(label) + '</option>').join('')
}

function orderRow(order, state) {
  const overdue = order.weeksToDeadline < 0 ? 'past due' : 'due week ' + order.dueWeek
  const quote = (provider, amount, duration) => {
    const affordable = amount != null && Number.isFinite(amount) && amount <= state.customer.cash
    return `<button type="button" class="button button--outlined" data-lo-order="${safe(order.id)}" data-lo-route="${provider}" ${affordable ? '' : 'disabled'}
      aria-label="Contract ${safe(order.name)} with ${providerName(provider)} for ${price(amount)}">
      <strong>${provider === 'bti' ? 'BTI' : 'Alternative'} · ${price(amount)}</strong><small>${safe(eta(duration))}</small>
    </button>`
  }
  return `<div class="lo-order">
    <div class="lo-order-info"><h4>${safe(order.name)}</h4><p>${integer(order.units)} work units · ${safe(overdue)} <span class="lo-priority" data-priority="${safe(order.priority)}">${safe(order.priority)}</span></p></div>
    <div class="lo-order-actions">${quote('bti', order.btiPrice, order.btiEta)}${quote('rival', order.rivalPrice, order.rivalEta)}</div>
  </div>`
}

function openOrders(state, view) {
  const orders = view.queues.open
  if (!orders.length) return '<div class="lo-empty">No unassigned work. Advance the clock to bring in new orders.</div>'
  return `<div class="lo-order-list">${orders.slice(0, 8).map(order => orderRow(order, state)).join('')}</div>
    ${orders.length > 8 ? '<p class="lo-muted">Showing the first 8 of ' + orders.length + ' open orders. Contracting work moves it out of intake.</p>' : ''}`
}

function inputAction({ type, label, body, quantity, maximum, button }) {
  return `<article class="lo-action">
    <h4>${label}</h4><p data-lo-action-info="${type}">${safe(body)}</p>
    <form class="lo-inline-form" data-lo-action="${type}">
      <label><span class="visually-hidden">${label} quantity</span><input type="number" name="quantity" min="1" max="${maximum}" value="${quantity}" step="1" required></label>
      <button type="submit" class="button button--outlined">${button}</button>
    </form>
  </article>`
}

function btiDesk(state) {
  return `
    <div class="lo-panel">
      <div class="lo-section-head"><div><h3>Pricing and production</h3><p>Each week uses available stock and installed capacity to deliver contracted work.</p></div></div>
      <div class="lo-action-grid">
        ${inputAction({ type: 'buy-stock', label: 'Buy input stock', body: stockText(state), quantity: 12, maximum: 120, button: 'Order inputs' })}
        ${inputAction({ type: 'hire-capacity', label: 'Expand capacity', body: hireText(state), quantity: 3, maximum: 20, button: 'Order capacity' })}
      </div>
      <div class="lo-action-grid lo-pricing">
        <form class="lo-action" data-lo-action="bti-quote">
          <h4>BTI spot quote</h4><p>New contracts use this quote. Existing contracts keep their price.</p>
          <div class="lo-inline-form"><label><span class="visually-hidden">BTI quote in pounds per work unit</span><input type="number" name="price" min="80" max="1500" step="1" value="${state.bti.quote}" required></label>
          <button type="submit" class="button button--outlined">Set quote</button></div>
        </form>
        <article class="lo-action"><h4>Delivery priority</h4><p>Choose which contracted work gets available resources first.</p>
          <label><span class="visually-hidden">BTI delivery priority</span><select data-lo-policy="bti-policy">${optionList(deliveryPolicies, state.bti.policy)}</select></label>
        </article>
      </div>
      <div data-lo-region="replenishment"></div>
    </div>`
}

function customerDesk(state) {
  return `<section class="lo-panel">
    <div class="lo-section-head"><div><h3 data-lo-orders-heading tabindex="-1">Customer order book</h3><p>Reserve cash and send a work order to either supplier at today’s quote.</p></div></div>
    <label class="lo-policy">Routing policy <select data-lo-policy="customer-policy">${optionList(customerPolicies, state.customer.policy)}</select></label>
    <div data-lo-region="orders"></div>
  </section>`
}

function stockText(state, payable = state.market.stockQuote) {
  return price(payable) + ' per input · ' + state.market.stockLeadWeeks + '-week supply lead time'
}

function hireText(state) {
  return price(state.market.hireQuote) + ' per capacity unit · ready in ' + state.market.hireLeadWeeks + ' weeks'
}

function replenishment(state) {
  const pipeline = [...state.stockOrders.map(item => ['Inputs', item]), ...state.hires.map(item => ['Delivery capacity', item])]
    .sort((a, b) => a[1].arrivalWeek - b[1].arrivalWeek)
  return `<div class="lo-schedule"><h4>Inbound supplies and capacity</h4>
    ${pipeline.length ? pipeline.slice(0, 8).map(([label, item]) =>
      '<p><strong>' + safe(label) + '</strong> · ' + integer(item.quantity) + ' units · arrives week ' + item.arrivalWeek + ' · ' + price(item.total) + '</p>').join('') :
      '<p>No purchases in transit.</p>'}</div>`
}

function market(state, view) {
  const btiCost = view.metrics.unitMargin == null ? 'Margin pending' : price(view.metrics.unitMargin) + ' estimated unit margin'
  return `<div class="lo-market">
    <div class="lo-offer"><div><strong>BT International</strong><span class="lo-label">Your desk</span></div><span class="lo-quote">${price(state.bti.quote)}<small> / unit</small></span>
      <p>${state.bti.capacity} capacity/week · ${state.bti.stock} inputs in stock</p><p>${safe(btiCost)}</p></div>
    <div class="lo-offer"><div><strong>Alternative supplier</strong><span class="lo-label">Simulated</span></div><span class="lo-quote">${price(state.market.rivalQuote)}<small> / unit</small></span>
      <p>${state.market.rivalCapacity} capacity/week · ${view.queues.rival.length} contracts queued</p></div>
    <div class="lo-offer"><div><strong>Input exchange</strong></div><span class="lo-quote">${price(view.metrics.payableStockQuote ?? state.market.stockQuote)}<small> / input</small></span>
      <p>Input orders arrive in ${state.market.stockLeadWeeks} weeks.</p></div>
  </div>`
}

function deployment(state, view, desk) {
  const project = state.project
  const stage = project.stage
  const key = stage === 'validated' || stage === 'scaled' ? 'scale' : 'pov'
  const gate = view.gates[key]
  const approvals = key === 'pov' ? project.povApprovals : project.scaleApprovals
  const signed = approvals[desk]
  const actionLabel = key === 'pov' ? 'Approve PoV' : 'Approve scale'
  const active = stage === 'discovery' || stage === 'validated'
  const intervention = view.intervention
  const effectValue = value => intervention?.unit === 'GBP'
    ? formatGBP(value ?? 0) : [value ?? 0, intervention?.unit].filter(part => part !== undefined).join(' ')
  const trialTotal = project.trialCompleted
  const evidence = intervention && state.setup.scenario
    ? (trialTotal ? integer(trialTotal) + ' trial cases · ' + integer(project.trialOnTime) + ' successful. ' : '') +
      intervention.kpi + ' · ' + effectValue(intervention.povValue ?? intervention.value)
    : trialTotal ? integer(trialTotal) + ' trial deliveries · ' + integer(project.trialOnTime) + ' on time · ' + integer(project.trialStockSaved) + ' inputs saved'
      : 'Trial evidence will appear as BTI delivers eligible contracts.'
  return `<section class="lo-panel lo-deployment">
    <div class="lo-section-head"><div><h3 data-lo-deploy-heading tabindex="-1">Deploy the idea</h3><p>${safe(intervention?.detail ?? state.setup.changeEffect)}</p></div><span class="lo-label">${safe(stageLabels[stage])}</span></div>
    <p>${safe(state.setup.solution)}</p>
    <div class="lo-approval-list"><span>Customer · ${approvals.customer ? 'Signed' : 'Pending'}</span><span>BTI · ${approvals.bti ? 'Signed' : 'Pending'}</span></div>
    <p class="lo-muted">${safe(evidence)}</p>
    ${active ? `<div class="lo-actions"><button type="button" class="button button--outlined" data-lo-approve="${key}" data-lo-signed="${Boolean(signed)}" ${!signed && !gate.available ? 'disabled' : ''}>${signed ? 'Withdraw approval' : actionLabel}</button><span class="lo-muted">${safe(gate.reason)}</span></div>` :
      stage === 'pov' ? '<p class="lo-muted">The clock and completed trial cases advance validation.</p>'
        : intervention && state.setup.scenario ? '<p class="lo-muted">The selected mechanism is active at scale. ' + safe(intervention.kpi) + ' · ' + safe(effectValue(intervention.scaledValue ?? intervention.value)) + '.</p>'
          : '<p class="lo-muted">New BTI contracts use ' + project.efficiency + '% lower input target in the scaled workflow.</p>'}
  </section>`
}

function table(headers, rows, label) {
  return `<div class="table-scroll" role="region" aria-label="${safe(label)}" tabindex="0"><table>
    <thead><tr>${headers.map(value => '<th scope="col">' + safe(value) + '</th>').join('')}</tr></thead>
    <tbody>${rows.map(([name, ...values]) => '<tr><th scope="row">' + safe(name) + '</th>' + values.map(value => '<td>' + safe(value) + '</td>').join('') + '</tr>').join('')}</tbody>
  </table></div>`
}

function contractBook(view) {
  const live = [...view.queues.bti, ...view.queues.rival]
  if (!live.length) return '<p class="lo-empty">No open contracts. Assign work from the customer order book.</p>'
  return table(['Work order', 'Supplier', 'Delivered', 'Due', 'Value'], live.slice(0, 15).map(order => [
    order.name, providerName(order.provider), (order.units - order.remaining) + ' / ' + order.units, 'Week ' + order.dueWeek, price(order.amount),
  ]), 'Open service contracts') + (live.length > 15 ? '<p class="lo-muted">Showing 15 of ' + live.length + ' contracts.</p>' : '')
}

function eventLog(state) {
  if (!state.events.length) return '<p class="lo-empty">Events appear as operations begin.</p>'
  return `<ol class="lo-log">${state.events.slice(0, 9).map(event =>
    '<li class="lo-event" data-kind="' + safe(event.kind) + '"><span>W' + event.week + '</span><p>' + safe(event.text) + '</p></li>').join('')}</ol>`
}

function outcomes(state, view) {
  const m = view.metrics
  const chart = state.history.slice(-20)
  return `
    <div class="lo-outcome-grid">
      ${metric('BTI deliveries', integer(m.btiFulfilled), percent(m.btiOnTimeRate) + ' on time', 'headset')}
      ${metric('Alternative deliveries', integer(m.rivalFulfilled), percent(m.rivalOnTimeRate) + ' on time', 'layers')}
      ${metric('Lapsed orders', integer(m.lapsed), 'Deadline expired before fulfilment', 'clock')}
    </div>
    ${chart.length ? `<div class="lo-trend"><div><h4>Weekly work flow</h4><span>Arrivals and fulfilment · up to 20 weeks</span></div>
      <div class="lo-trend-bars" role="img" aria-label="${safe(chart.map(point => 'Week ' + point.week + ': ' + point.arrivals + ' arrivals and ' + point.fulfilled + ' deliveries').join('. '))}">
      ${chart.map(point => { const max = Math.max(1, ...chart.flatMap(item => [item.arrivals, item.fulfilled])); return '<div aria-hidden="true"><span style="--height:' + (100 * point.arrivals / max) + '%"></span><span style="--height:' + (100 * point.fulfilled / max) + '%"></span></div>' }).join('')}
      </div><small class="lo-muted">Purple arrivals · Green fulfilled</small></div>` : ''}`
}

function ledger(state) {
  return `<dl class="lo-balances">
    <div><dt>BTI contract revenue</dt><dd>${price(state.bti.revenue)}</dd></div>
    <div><dt>Input cost consumed</dt><dd>${price(state.bti.cogs)}</dd></div>
    <div><dt>Operating expense</dt><dd>${price(state.bti.opex)}</dd></div>
    <div><dt>Operating EBITDA</dt><dd>${price(state.bti.ebitda)}</dd></div>
    <div><dt>Input inventory at cost</dt><dd>${price(state.bti.stockValue)}</dd></div>
    <div><dt>Capacity investment</dt><dd>${price(state.bti.capacityCapex)}</dd></div>
    <div><dt>Solution capex</dt><dd>${price(state.project.capex)}</dd></div>
    <div><dt>Customer spend on delivered work</dt><dd>${price(state.customer.spend)}</dd></div>
  </dl>
  <p class="lo-muted">Game EBITDA equals delivered contract revenue less consumed input cost and operating expense. Capex and receivables affect cash separately. The Financials tab uses your original investment assumptions.</p>
  ${state.history.length ? table(['Week', 'Arrivals', 'Delivered', 'Lapsed', 'Backlog', 'BTI cash', 'EBITDA'], state.history.slice(-15).reverse().map(entry =>
    [entry.week, entry.arrivals, entry.fulfilled, entry.lapsed, entry.backlog, price(entry.btiCash), price(entry.ebitda)]), 'Recent weekly operating ledger') : ''}`
}

function closedContracts(view) {
  const recent = [...view.queues.fulfilled, ...view.queues.lapsed]
    .sort((first, second) => second.closedWeek - first.closedWeek).slice(0, 16)
  if (!recent.length) return '<p class="lo-empty">Completed and expired work appears here.</p>'
  return table(['Work order', 'Supplier', 'Outcome', 'Units delivered', 'Close week'], recent.map(order => [
    order.id + ' · ' + order.name, providerName(order.provider), order.status === 'fulfilled' ? 'Fulfilled' : 'Lapsed',
    (order.units - order.remaining) + ' / ' + order.units, order.closedWeek,
  ]), 'Recently closed work orders')
}

function assumptions(state, view) {
  return `<dl><div><dt>Problem</dt><dd>${safe(state.setup.problem)}</dd></div>
    <div><dt>Proposed solution</dt><dd>${safe(state.setup.solution)}</dd></div>
    <div><dt>Opening event</dt><dd>${safe(state.setup.trigger)}</dd></div>
    <div><dt>Success criterion</dt><dd>${safe(state.setup.success)}</dd></div></dl>
    <ul>${view.assumptions.map(item => '<li>' + safe(item) + '</li>').join('')}</ul>`
}

function shell(idea, world, desk) {
  return headline(idea, desk, world) + consoleMarkup() + `
    <div class="lo-dashboard">
      <p class="lo-status" role="status" data-lo-feedback hidden></p>
      <div data-lo-region="kpis"></div>
      <div data-lo-region="incident"></div>
      <div data-lo-region="campus"></div>
      <div class="lo-workbench">
        <div class="lo-desk">
          ${modeTabs(world, desk)}
          ${world.mode !== 'dual' ? '<p class="lo-muted lo-automated">' + (desk === 'customer' ? 'BT International' : 'The customer') + ' is operated by the simulator.</p>' : ''}
          ${desk === 'customer' ? customerDesk(world) : btiDesk(world)}
          <div data-lo-region="deployment"></div>
          <section class="lo-panel lo-ledger"><div class="lo-section-head"><div><h3>Contract queue</h3><p>Delivered units count against the supplier’s capacity and remaining work.</p></div></div><div data-lo-region="contracts"></div></section>
        </div>
        <aside class="lo-side">
          <section class="lo-panel"><div class="lo-section-head"><div><h3>Live supplier market</h3><p>Offers and lead times change with the operating week.</p></div></div><div data-lo-region="market"></div></section>
          <section class="lo-panel"><div class="lo-section-head"><div><h3>Activity</h3><p>Events, transactions, and fulfilment</p></div></div><div data-lo-region="events"></div></section>
        </aside>
      </div>
      <div class="lo-bottom">
        <section class="lo-panel"><div class="lo-section-head"><div><h3>Operating outcomes</h3><p>Compare delivery performance as work accumulates.</p></div></div><div data-lo-region="outcomes"></div></section>
        <details class="lo-details"><summary>Operating ledger and weekly results</summary><div data-lo-region="ledger"></div></details>
        <details class="lo-details"><summary>Recently closed work orders</summary><div data-lo-region="closed"></div></details>
        <details class="lo-details"><summary>Submitted idea and simulation assumptions</summary><div data-lo-region="assumptions"></div></details>
        <div class="lo-actions"><button type="button" class="button button--outlined" data-lo-command="setup">Game setup</button></div>
      </div>
    </div>`
}


function sceneShell(idea, workspace) {
  return consoleMarkup() + `<div class="oc-play-shell">
    <p class="lo-status" role="status" data-lo-feedback hidden></p>
    <div data-lo-region="incident"></div>
    ${workspace === 'field' ? fieldMarkup(idea) : campusMarkup(idea)}
    <section class="oc-summary-strip" aria-label="Live operating results"><div data-lo-region="kpis"></div></section>
    <details class="lo-details oc-world-details"><summary>Submitted idea and simulation assumptions</summary><div data-lo-region="assumptions"></div></details>
    <div class="lo-actions oc-exit"><button type="button" class="button button--outlined" data-lo-command="setup">Game setup</button></div>
  </div>`
}

function facilityContents(id, world, desk) {
  const customerCanAct = world.mode !== 'bti'
  const btiCanAct = world.mode !== 'customer'
  const queue = `<section class="lo-panel lo-ledger"><div class="lo-section-head"><div><h3>Active contracts</h3><p>Fulfilment draws on weekly delivery capacity and the stock in hand.</p></div></div><div data-lo-region="contracts"></div></section>`
  if (id === 'contracts') return (customerCanAct ? customerDesk(world) :
    '<section class="lo-panel"><h3>Customer dispatch</h3><p>The automated customer desk chooses offers as new work arrives. Set the BTI quote in Operations to compete for that work.</p></section>') + queue
  if (id === 'delivery') return (btiCanAct ? btiDesk(world) :
    '<section class="lo-panel"><h3>Automated operations</h3><p>BTI funds input stock, sets a quote, and fulfils contracts according to its operating policy. Watch open work as the clock advances.</p></section>') + queue
  if (id === 'exchange') return `<section class="lo-panel"><h3>Live supplier offers</h3><div data-lo-region="market"></div></section>
    ${btiCanAct ? '<section class="lo-panel">' + inputAction({ type: 'buy-stock', label: 'Buy input stock', body: stockText(world), quantity: 12, maximum: 120, button: 'Order inputs' }) +
      '<div data-lo-region="replenishment"></div></section>' : ''}`
  if (id === 'expansion') return `<section class="lo-panel"><h3>Delivery capacity</h3>
    <p>BTI currently operates ${integer(world.bti.capacity)} capacity units per week. New capacity takes time to come online and adds weekly payroll.</p>
    ${btiCanAct ? inputAction({ type: 'hire-capacity', label: 'Expand capacity', body: hireText(world), quantity: 3, maximum: 20, button: 'Order capacity' }) :
      '<p>BTI holds investment authority in this run. Play both desks to order expansion directly.</p>'}
    <div data-lo-region="replenishment"></div></section>`
  if (id === 'lab') return `${modeTabs(world, desk)}<div data-lo-region="deployment"></div>`
  return `<section class="lo-panel"><h3>Operating outcomes</h3><div data-lo-region="outcomes"></div></section>
    <section class="lo-panel lo-ledger"><h3>Cash and EBITDA ledger</h3><div data-lo-region="ledger"></div></section>
    <section class="lo-panel lo-ledger"><h3>Recently closed orders</h3><div data-lo-region="closed"></div></section>`
}

export function mountLiveOperations(root, idea, ideaId, paintIcons) {
  const signature = JSON.stringify(idea)
  const saved = savedSession(ideaId, signature)
  let world = saved?.world ?? null
  let desk = saved?.desk ?? (world?.mode === 'bti' ? 'bti' : 'customer')
  let speed = [1, 2, 4].includes(saved?.speed) ? saved.speed : 1
  let resumeElapsedClock = Boolean(saved?.running)
  let running = false
  let interval = null
  let lastTick = Date.now()
  let mode = 'setup'
  let workspace = ['campus', 'desk', 'field'].includes(saved?.workspace) ? saved.workspace : 'campus'
  let player = null
  let fieldPose = saved?.fieldPose
  let fieldVersion = 0
  let fieldDestination = null
  let fieldObjective = null
  let fieldIncident = null
  let selectedFacility = null
  let camera = null
  let completedMissions = null
  let rewardTimer = null
  let message = ''
  let messageType = 'info'

  function persist(asRunning = running) {
    if (!world) return
    try {
      localStorage.setItem(gameKey + ideaId, JSON.stringify({ world, signature, desk, speed, workspace, fieldPose: player?.getPose() ?? fieldPose, running: asRunning, time: asRunning ? lastTick : Date.now() }))
    } catch {}
  }

  function showMessage(text, type = 'info') {
    message = text
    messageType = type
    const element = root.querySelector('[data-lo-feedback]')
    if (!element) return
    element.hidden = !text
    element.dataset.tone = type
    element.textContent = text
  }

  function patchClock() {
    root.dataset.running = String(running)
    const label = root.querySelector('[data-lo-running]')
    if (!label) return
    label.textContent = running ? 'Running' : 'Paused'
    label.dataset.running = String(running)
    root.querySelector('[data-lo-time]').textContent = 'Week ' + world.week
    root.querySelector('[data-lo-clock-label]').textContent = running ? 'Pause clock' : 'Run clock'
    root.querySelector('[data-lo-speed]').value = String(speed)
    root.querySelector('[data-lo-command="step"]').disabled = running
  }

  function patch(force = false) {
    patchClock()
    const view = getLiveOperationsView(world)
    if (workspace === 'campus') {
      const snapshot = patchCampus(root, world, view, desk, selectedFacility)
      if (completedMissions !== null && snapshot.completed > completedMissions) {
        const reward = root.querySelector('[data-oc-reward]')
        const phrase = snapshot.missions.filter(mission => mission.complete).at(-1)?.label
        reward.textContent = phrase ? 'Objective complete · ' + phrase : 'Objective complete'
        reward.hidden = false
        window.clearTimeout(rewardTimer)
        rewardTimer = window.setTimeout(() => { reward.hidden = true }, 4800)
      }
      paintIcons(root.querySelector('.oc-campus'))
      completedMissions = snapshot.completed
    }
    if (workspace === 'field') {
      const nextObjective = patchField(root, world, view, desk, fieldDestination)
      if (nextObjective !== fieldObjective) {
        fieldObjective = nextObjective
        player?.setObjective(fieldObjective)
      }
      if (world.incident?.id !== fieldIncident) {
        fieldIncident = world.incident?.id
        player?.updateConditions(world.incident)
      }
    }
    const regions = {
      incident: () => incidentPanel(world, view),
      kpis: () => kpis(world, view),
      campus: () => campus(world, view),
      orders: () => openOrders(world, view),
      contracts: () => contractBook(view),
      replenishment: () => replenishment(world),
      deployment: () => deployment(world, view, desk),
      market: () => market(world, view),
      events: () => eventLog(world),
      outcomes: () => outcomes(world, view),
      ledger: () => ledger(world),
      closed: () => closedContracts(view),
      assumptions: () => assumptions(world, view),
    }
    for (const [name, html] of Object.entries(regions)) {
      const region = root.querySelector('[data-lo-region="' + name + '"]')
      if (region && (force || !region.contains(document.activeElement))) {
        region.innerHTML = html()
        paintIcons(region)
      }
    }
    const stage = root.querySelector('.lo-context span:last-child')
    if (stage) stage.textContent = stageLabels[world.project.stage]
    const stock = root.querySelector('[data-lo-action-info="buy-stock"]')
    const capacity = root.querySelector('[data-lo-action-info="hire-capacity"]')
    if (stock) stock.textContent = stockText(world, view.metrics.payableStockQuote)
    if (capacity) capacity.textContent = hireText(world)
  }

  function drawInspector() {
    const inspector = root.querySelector('#oc-inspector')
    if (!inspector) return
    inspector.hidden = !selectedFacility
    inspector.innerHTML = selectedFacility ? inspectorMarkup(selectedFacility, facilityContents(selectedFacility, world, desk)) : ''
    root.querySelector('.oc-stage').dataset.inspecting = String(Boolean(selectedFacility))
    paintIcons(inspector)
  }

  function releaseField() {
    fieldVersion += 1
    if (!player) return
    fieldPose = player.getPose()
    player.destroy()
    player = null
  }

  function draw(focus = false, selector = '[data-lo-focus]') {
    releaseField()
    camera?.destroy()
    camera = null
    root.innerHTML = mode === 'setup' ? setupMarkup(idea, world)
      : workspace !== 'desk' ? sceneShell(idea, workspace) : '<div class="oc-desk-view-switch">' + campusModePicker('desk') + '</div>' + shell(idea, world, desk)
    paintIcons(root)
    if (mode === 'play') {
      if (workspace === 'campus') {
        camera = attachCampusCamera(root.querySelector('.oc-viewport'), root.querySelector('.oc-camera'))
        drawInspector()
      }
      if (workspace === 'field') {
        drawInspector()
        const version = fieldVersion
        launchField(root, world, {
          active: () => mode === 'play' && workspace === 'field' && version === fieldVersion && root.isConnected,
          onInteract: location => { if (!selectedFacility) openFacility(location.id, false) },
          initialPose: fieldPose,
        }).then(instance => {
          if (version !== fieldVersion) {
            instance?.destroy()
            return
          }
          player = instance
          player?.setObjective(fieldObjective)
          player?.updateConditions(world.incident)
        })
      }
      patch(true)
      showMessage(message, messageType)
    }
    if (focus) root.querySelector(selector)?.focus()
  }

  function openFacility(id, move = true, focus = true) {
    const location = campusLocation(id)
    if (!location) return
    selectedFacility = id
    if (world.mode === 'dual' && id === 'contracts') desk = 'customer'
    if (world.mode === 'dual' && ['delivery', 'exchange', 'expansion'].includes(id)) desk = 'bti'
    persist()
    drawInspector()
    patch(true)
    if (move && window.matchMedia('(max-width: 780px)').matches) camera?.focus(location.x, location.y)
    if (focus) root.querySelector('[data-oc-inspector-focus]')?.focus({ preventScroll: true })
    if (focus && window.matchMedia('(max-width: 780px)').matches) {
      root.querySelector('#oc-inspector')?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  function closeFacility() {
    if (!selectedFacility) return
    const previous = selectedFacility
    selectedFacility = null
    drawInspector()
    patch()
    const returnTarget = workspace === 'field' ? root.querySelector('[data-fo-host]')
      : root.querySelector('.oc-shortcut[data-oc-facility="' + previous + '"]')
    returnTarget?.focus({ preventScroll: true })
  }

  function advance(weeks) {
    world = tickLiveOperations(world, weeks)
    persist()
    patch()
  }

  function onClock() {
    if (!root.isConnected || mode !== 'play') return
    const intervalMs = weekLength / speed
    const elapsed = Math.floor((Date.now() - lastTick) / intervalMs)
    if (elapsed < 1) return
    lastTick = elapsed > maximumCatchupWeeks ? Date.now() : lastTick + elapsed * intervalMs
    advance(Math.min(elapsed, maximumCatchupWeeks))
  }

  function setClock(play, save = true) {
    window.clearInterval(interval)
    interval = null
    running = play
    lastTick = Date.now()
    if (running) interval = window.setInterval(onClock, 160)
    if (save) persist()
    patchClock()
  }

  function enter(fresh) {
    mode = 'play'
    if (!fresh && resumeElapsedClock && world === saved.world) {
      const away = Math.min(maximumCatchupWeeks, Math.max(0, Math.floor((Date.now() - saved.time) / (weekLength / speed))))
      if (away > 0) {
        world = tickLiveOperations(world, away)
        message = 'The clock advanced ' + away + (away === 1 ? ' week' : ' weeks') + ' while you were away. Operations are paused at week ' + world.week + '.'
      }
    }
    resumeElapsedClock = false
    draw(true)
    setClock(fresh && workspace !== 'field')
  }

  function act(action) {
    world = reduceLiveOperations(world, action)
    persist()
    const latest = world.events[0]?.text
    showMessage(world.error || latest || 'Operating plan updated.', world.error ? 'error' : 'info')
    patch()
  }

  root.onsubmit = event => {
    event.preventDefault()
    const form = event.target
    if (form.matches('[data-lo-setup]')) {
      const choices = new FormData(form)
      const selected = choices.get('mode')
      world = createLiveOperations(idea, {
        mode: selected, seed: choices.get('seed')?.trim() || undefined,
        problem: choices.get('problem'), intervention: choices.get('intervention'),
      })
      desk = selected === 'bti' ? 'bti' : 'customer'
      selectedFacility = null
      completedMissions = null
      fieldPose = null
      fieldDestination = null
      fieldObjective = null
      workspace = event.submitter?.value === 'campus' ? 'campus' : 'field'
      message = workspace === 'field' ? 'Explore on foot or enter the team vehicle. Run the clock when you’re ready for work to advance.'
        : 'The clock is running. Select a facility to operate it, or pause to plan.'
      messageType = 'info'
      enter(true)
      return
    }
    const type = form.dataset.loAction
    const values = new FormData(form)
    if (type === 'bti-quote') act({ type, price: Number(values.get('price')) })
    if (type === 'buy-stock' || type === 'hire-capacity') act({ type, quantity: Number(values.get('quantity')) })
  }

  root.onchange = event => {
    const input = event.target
    if (input.hasAttribute('data-ib-control')) {
      const data = new FormData(input.form)
      const preview = compileIdeaScenario(idea, { problem: data.get('problem'), intervention: data.get('intervention') })
      root.querySelector('[data-ib-preview]').innerHTML = ideaPreview(preview)
      return
    }
    if (input.hasAttribute('data-lo-speed')) {
      speed = Number(input.value)
      setClock(running)
    }
    if (input.dataset.loPolicy) act({ type: input.dataset.loPolicy, policy: input.value })
  }

  root.onclick = event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    if (button.dataset.ocView && workspace !== button.dataset.ocView) {
      workspace = button.dataset.ocView
      draw(true, '[data-oc-view="' + workspace + '"]')
      return
    }
    if (button.dataset.foWaypoint) {
      fieldDestination = button.dataset.foWaypoint
      patch()
      root.querySelector('[data-fo-host]')?.focus({ preventScroll: true })
      return
    }
    if (button.hasAttribute('data-fo-interact')) {
      player?.interact()
      return
    }
    if (button.hasAttribute('data-fo-vehicle')) {
      player?.interact('vehicle')
      root.querySelector('[data-fo-host]')?.focus({ preventScroll: true })
      return
    }
    if (button.dataset.ocFacility) {
      openFacility(button.dataset.ocFacility)
      return
    }
    if (button.hasAttribute('data-oc-close')) {
      closeFacility()
      return
    }
    if (button.dataset.ocCamera) {
      if (button.dataset.ocCamera === 'reset') camera?.reset()
      else camera?.zoom(button.dataset.ocCamera === 'in' ? .25 : -.25)
      return
    }
    if (button.dataset.loDesk && desk !== button.dataset.loDesk) {
      desk = button.dataset.loDesk
      persist()
      if (workspace !== 'desk') {
        drawInspector()
        patch(true)
        root.querySelector('[data-lo-desk="' + desk + '"]')?.focus()
      } else draw(true, '[data-lo-desk="' + desk + '"]')
      return
    }
    if (button.dataset.loOrder) {
      act({ type: 'route', orderId: button.dataset.loOrder, provider: button.dataset.loRoute })
      patch(true)
      root.querySelector('[data-lo-orders-heading]')?.focus({ preventScroll: true })
    }
    if (button.dataset.loApprove) {
      act({ type: 'approve-' + button.dataset.loApprove, desk, approved: button.dataset.loSigned !== 'true' })
      patch(true)
      root.querySelector('[data-lo-deploy-heading]')?.focus({ preventScroll: true })
    }
    switch (button.dataset.loCommand) {
      case 'resume-world':
        enter(false)
        break
      case 'clock':
        setClock(!running)
        showMessage(running ? 'Operations clock running.' : 'Operations paused. You can still place orders and approve changes.')
        break
      case 'step':
        advance(1)
        showMessage('Finished week ' + world.week + '. Check activity and delivery results.')
        break
      case 'setup':
        setClock(false)
        mode = 'setup'
        draw(true)
        break
    }
  }

  root.onkeydown = event => {
    if (event.key === 'Escape' && workspace !== 'desk' && selectedFacility) {
      event.preventDefault()
      closeFacility()
    }
  }

  const saveOnPageExit = () => persist()
  window.addEventListener('pagehide', saveOnPageExit)
  draw()
  return () => {
    window.removeEventListener('pagehide', saveOnPageExit)
    releaseField()
    camera?.destroy()
    window.clearTimeout(rewardTimer)
    persist()
    window.clearInterval(interval)
  }
}
