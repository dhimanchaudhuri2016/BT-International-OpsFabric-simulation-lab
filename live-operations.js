import { compileIdeaScenario } from './idea-scenario.js'

const priorityRank = { critical: 0, high: 1, standard: 2 }
const customerPolicies = ['manual', 'balanced', 'lowest-price', 'fastest']
const btiPolicies = ['urgent', 'oldest', 'smallest']
const minimumQuote = 80
const maximumQuote = 1500
const money = value => Math.round((value + Number.EPSILON) * 100) / 100
const sum = (items, read) => items.reduce((total, item) => total + read(item), 0)
const clamp = (value, bottom, top) => Math.max(bottom, Math.min(top, value))
const tidy = value => typeof value === 'string' ? value.trim() : ''
const amount = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0
const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 })
const activeOrder = order => order.status === 'open' || order.status === 'contracted'
const percent = (numerator, denominator) => denominator ? Math.round(100 * numerator / denominator) : null

function hash(words) {
  let value = 2166136261
  for (const character of words) value = Math.imul(value ^ character.codePointAt(0), 16777619)
  return value >>> 0
}

function variation(state, week, salt, span) {
  let value = Math.imul((state.seed ^ Math.imul(week, 374761393) ^ Math.imul(salt + 1, 668265263)) >>> 0, 2246822519)
  value ^= value >>> 13
  value = Math.imul(value, 3266489917)
  return ((value ^ (value >>> 16)) >>> 0) % span
}

function newRunCode() {
  const value = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return value.replaceAll('-', '').slice(-12).toUpperCase()
}

const normalWeek = { id: 'normal', title: 'Normal operating week', detail: 'Orders follow this run’s usual workload and deadlines.', arrivalDelta: 0, capacityDelta: 0, stockQuoteDelta: 0, deadlineDelta: 0 }
const sharedMaintenance = { id: 'maintenance-cover', title: 'Staffed capacity reduced', detail: 'Scheduled maintenance takes four BTI capacity units out of service this week.', every: 6, arrivalDelta: 0, capacityDelta: -4, stockQuoteDelta: 0, deadlineDelta: 0 }

function incidentFor(state, week) {
  const scenario = state.setup.scenario
  if (!scenario) return normalWeek
  const events = [...scenario.events, sharedMaintenance]
  if (week === 1) return events[variation(state, week, 161, scenario.events.length)]
  const due = events.filter((item, index) => (week + variation(state, 0, 191 + index, item.every)) % item.every === 0)
  return due.length ? due[variation(state, week, 162, due.length)] : normalWeek
}

function marketFor(state, week) {
  const pressure = (week % 7 === 0 ? 55 : week % 5 === 0 ? 20 : 0) + (state.incident?.stockQuoteDelta ?? 0)
  return {
    stockQuote: 145 + variation(state, week, 1, 81) + pressure,
    stockLeadWeeks: 2 + Number(week % 7 === 0),
    rivalQuote: 365 + variation(state, week, 2, 146) + pressure,
    rivalCapacity: 10 + variation(state, week, 3, 14),
    wagesPerUnit: 90,
    hireQuote: 730 + variation(state, week, 4, 191),
    hireLeadWeeks: 3,
  }
}

function event(state, kind, text) {
  state.events.unshift({ week: state.week, kind, text })
  state.events.length = Math.min(65, state.events.length)
}

function workBatch(state, week) {
  const { setup } = state
  const demand = setup.scenario?.problem.demand
  const incident = incidentFor(state, week)
  const count = Math.max(1, 3 + variation(state, week, 12, 3) + (week % 7 === 0 ? 2 : 0) + (demand?.arrivalDelta ?? 0) + incident.arrivalDelta)
  const orders = []
  for (let index = 0; index < count; index += 1) {
    const signal = variation(state, week, 40 + index, 10)
    const priority = signal < 2 ? 'critical' : signal < 5 ? 'high' : 'standard'
    const units = Math.max(1, 2 + variation(state, week, 76 + index, 7) + (demand?.unitDelta ?? 0))
    const tolerance = priority === 'critical' ? 1 : priority === 'high' ? 2 : 3
    const dueWeek = week + Math.max(0, tolerance + variation(state, week, 110 + index, 2) + (demand?.deadlineDelta ?? 0) + incident.deadlineDelta)
    orders.push({
      id: `WO-${week}-${index + 1}`,
      name: setup.workNames[variation(state, week, 150 + index, setup.workNames.length)],
      units,
      remaining: units,
      priority,
      createdWeek: week,
      dueWeek,
      status: 'open',
      provider: null,
      amount: 0,
      unitPrice: 0,
      committedWeek: null,
      closedWeek: null,
      trial: false,
      stockConsumed: 0,
      workCost: 0,
    })
  }
  return orders
}

const blankApprovals = () => ({ customer: false, bti: false })
const evidence = () => ({ warningWeeks: 0, handlingSaved: 0, capacityUsed: 0, retainedCapacity: 0, repeatsAvoided: 0, supplySavings: 0, supplyOrders: 0, urgentStarts: 0, timely: 0 })

const activePhase = state => ['pov', 'scaled'].includes(state.project.stage) ? state.project.stage : null
const effectFor = state => state.setup.scenario?.intervention.effect

function record(state, phase, metric, value) {
  const results = state.project.evidence?.[phase]
  if (results) results[metric] = money(results[metric] + value)
}

function arrivals(state) {
  const { week, project } = state
  if (!state.setup.scenario) {
    const original = workBatch(state, week)
    state.orders.push(...original)
    state.stats.arrivals += original.length
    return original.length
  }
  const phase = activePhase(state)
  const effect = effectFor(state)
  const prepaid = new Set(state.forecastedOrders)
  const due = workBatch(state, week).filter(order => !prepaid.has(order.id))
  let prevented = 0
  const actual = due.filter((order, index) => {
    const probableRepeat = /repeat|duplicate|callback|handoff|reconciliation/i.test(order.name) || variation(state, week, 481 + index, 5) === 0
    if (!phase || effect.type !== 'repeat-deflection' || !probableRepeat || prevented >= (phase === 'pov' ? 2 : Infinity)) return true
    const chance = Math.round(effect.strength * 100)
    if (variation(state, week, 612 + index, 100) >= chance) return true
    prevented += 1
    return false
  })
  if (prevented) {
    record(state, phase, 'repeatsAvoided', prevented)
    record(state, phase, 'timely', prevented)
    if (phase === 'pov') {
      project.trialCompleted += prevented
      project.trialOnTime += prevented
    }
    event(state, 'project', `${prevented} predicted repeat ${prevented === 1 ? 'request was' : 'requests were'} resolved at intake.`)
  }
  const forecast = phase && effect.type === 'early-warning'
    ? workBatch(state, week + 1).filter(order => order.priority !== 'standard').slice(0, phase === 'pov' ? 2 : Infinity)
    : []
  for (const order of forecast) {
    order.createdWeek = week
    order.warningWeeks = 1
    order.warningPhase = phase
  }
  state.forecastedOrders = forecast.map(order => order.id)
  state.orders.push(...actual, ...forecast)
  if (forecast.length) event(state, 'project', `${forecast.length} ${forecast.length === 1 ? 'case opened' : 'cases opened'} one week early. Their original deadlines remain in force.`)
  state.stats.arrivals += actual.length + forecast.length
  return actual.length + forecast.length
}

export function createLiveOperations(idea = {}, options = {}) {
  const scenario = compileIdeaScenario(idea, options)
  const { problem, intervention } = scenario
  const setup = {
    title: scenario.title, problem: problem.text, solution: intervention.text,
    environment: problem.environment, workLabel: problem.workLabel, workNames: problem.workNames,
    changeEffect: intervention.effect.detail, trigger: tidy(options.trigger) || problem.trigger, success: tidy(options.success) || problem.success, scenario,
  }
  const suppliedCode = typeof options.seed === 'number' ? String(options.seed) : tidy(options.seed)
  const runCode = suppliedCode || newRunCode()
  const mode = ['bti', 'customer', 'dual'].includes(options.mode) ? options.mode : 'dual'
  const budget = money(amount(idea.budget))
  const weeklyBudget = 9000
  const state = {
    version: 2, idea: { ...idea }, mode, week: 1, setup, runCode,
    seed: hash(runCode), forecastedOrders: [], incident: null,
    customer: { cash: 26000, escrow: 0, spend: 0, budgetIn: 0, weeklyBudget, policy: mode === 'bti' ? 'balanced' : 'manual' },
    bti: { cash: money(budget + 42000), stock: 32, stockValue: 5600, capacity: 20, quote: 420, policy: 'urgent', revenue: 0, cogs: 0, opex: 0, ebitda: 0, receivable: 0, capacityCapex: 0 },
    project: {
      stage: 'discovery', budget, povCapex: money(amount(idea.povCapex)), scaleCapex: money(amount(idea.scaleCapex)), capex: 0,
      startedWeek: null, requiredWeeks: Math.max(2, Math.ceil(amount(idea.povMonths) * 52 / 12)),
      validatedWeek: null, scaledWeek: null, povApprovals: blankApprovals(), scaleApprovals: blankApprovals(),
      trialCompleted: 0, trialOnTime: 0, trialStockSaved: 0, trialUnits: 0, efficiency: 0,
      evidence: { pov: evidence(), scaled: evidence() },
    },
    market: null, orders: [], stockOrders: [], hires: [], receivables: [], events: [], history: [], checkpoints: [],
    stats: { arrivals: 0, fulfilled: 0, lapsed: 0, btiFulfilled: 0, btiLapsed: 0, rivalFulfilled: 0, rivalLapsed: 0 },
    sequence: 0, error: '',
  }
  state.incident = incidentFor(state, state.week)
  state.market = marketFor(state, state.week)
  event(state, 'demand', `${arrivals(state)} new work orders arrived. ${setup.trigger}`)
  return state
}

function canControl(state, desk) {
  return state.mode === 'dual' || state.mode === desk
}

function backlogFor(state, provider) {
  return state.orders.filter(order => order.status === 'contracted' && order.provider === provider)
}

function availableCapacity(state) {
  return Math.max(0, state.bti.capacity + (state.incident?.capacityDelta ?? 0))
}

function effectiveCapacity(state) {
  const base = availableCapacity(state)
  const effect = effectFor(state)
  if (!effect) return base + Math.floor(state.bti.capacity * state.project.efficiency / 250)
  const phase = activePhase(state)
  if (!phase) return base
  if (effect.type === 'extra-capacity') return base + Math.max(1, Math.round(base * effect.strength * (phase === 'pov' ? 0.6 : 1)))
  if (effect.type === 'continuity-reserve') return base + Math.ceil((state.bti.capacity - base) * effect.strength * (phase === 'pov' ? 0.65 : 1))
  return base
}

function handlingRatioFor(state, phase) {
  const effect = effectFor(state)
  return phase && effect?.type === 'automation' ? 1 - effect.strength : 1
}

function payableStockQuote(state) {
  const quoted = state.market.stockQuote
  const phase = activePhase(state)
  const effect = effectFor(state)
  if (!phase || effect?.type !== 'supply-saving' || (phase === 'pov' && state.project.evidence.pov.supplyOrders >= 2)) return quoted
  return money(quoted * (1 - effect.strength))
}

function estimateEta(state, order, provider) {
  const rule = provider === 'bti' ? dispatchOrder(state.bti.policy, state) : byDeadline
  const ahead = backlogFor(state, provider).filter(entry => entry.id !== order.id && rule(entry, order) <= 0)
  const workAhead = sum(ahead, entry => entry.remaining)
  const capacity = provider === 'bti' ? effectiveCapacity(state) : state.market.rivalCapacity
  const ratioOf = entry => entry.handlingRatio ?? handlingRatioFor(state, state.project.stage === 'scaled' ? 'scaled' : null)
  const effort = provider === 'bti' ? sum(ahead, entry => entry.remaining * ratioOf(entry)) + order.remaining * ratioOf(order) : workAhead + order.remaining
  const lead = Math.max(1, Math.ceil(effort / Math.max(1, capacity)))
  if (provider === 'rival') return lead
  const ratio = 1 - state.project.efficiency / 100
  const stockNeed = Math.ceil(ratio * (Math.min(workAhead, capacity) + order.remaining))
  if (state.bti.stock >= stockNeed) return lead
  const firstSupply = Math.min(...state.stockOrders.map(item => item.arrivalWeek - state.week))
  return Math.max(lead, Number.isFinite(firstSupply) ? firstSupply + 1 : state.market.stockLeadWeeks + 1)
}

function quoteFor(state, provider) {
  return provider === 'bti' ? state.bti.quote : state.market.rivalQuote
}

function contract(state, order, provider) {
  if (!order || order.status !== 'open') return 'Only an unassigned order can be routed.'
  if (!['bti', 'rival'].includes(provider)) return 'Choose BTI or the rival to route this order.'
  const unitPrice = quoteFor(state, provider)
  const total = money(unitPrice * order.units)
  if (state.customer.cash < total) return 'The customer has insufficient cash to prepay this contract.'
  state.customer.cash = money(state.customer.cash - total)
  state.customer.escrow = money(state.customer.escrow + total)
  Object.assign(order, {
    status: 'contracted', provider, amount: total, unitPrice, committedWeek: state.week,
  })
  event(state, 'contract', `${order.id} routed to ${provider === 'bti' ? 'BTI' : 'the rival'} for ${gbp.format(total)}. The payment is held until fulfilment.`)
  return ''
}

function buy(state, quantity, hire) {
  const maximum = hire ? 20 : 120
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maximum) return `Enter a whole quantity from 1 to ${maximum}.`
  const unitPrice = hire ? state.market.hireQuote : payableStockQuote(state)
  const total = money(quantity * unitPrice)
  if (state.bti.cash < total) return 'BTI has insufficient cash to place this order.'
  const order = {
    id: `${hire ? 'CAP' : 'SUP'}-${++state.sequence}`,
    quantity, unitPrice, total,
    orderedWeek: state.week,
    arrivalWeek: state.week + (hire ? state.market.hireLeadWeeks : state.market.stockLeadWeeks),
  }
  state.bti.cash = money(state.bti.cash - total)
  if (hire) state.bti.capacityCapex = money(state.bti.capacityCapex + total)
  state[hire ? 'hires' : 'stockOrders'].push(order)
  event(state, hire ? 'capacity' : 'supply', `BTI prepaid ${gbp.format(total)} for ${quantity} ${hire ? 'capacity units' : 'stock units'}, due week ${order.arrivalWeek}.`)
  if (!hire && unitPrice < state.market.stockQuote) {
    const phase = activePhase(state)
    const saved = money(quantity * (state.market.stockQuote - unitPrice))
    record(state, phase, 'supplySavings', saved)
    record(state, phase, 'supplyOrders', 1)
    event(state, 'project', `The proposed supply agreement saved ${gbp.format(saved)} against this week's spot quote.`)
  }
  return ''
}

function fundingGate(state, stage) {
  const { project, bti } = state
  const pov = stage === 'pov'
  const expected = pov ? 'discovery' : 'validated'
  const investment = pov ? project.povCapex : project.scaleCapex
  if (project.stage !== expected) {
    if (pov) return { available: false, reason: 'The PoV approval phase has closed.' }
    if (project.stage === 'scaled') return { available: false, reason: 'Scale was approved and funded.' }
    return { available: false, reason: 'Complete and validate the PoV before approving scale.' }
  }
  if (project.budget - project.capex < investment) return { available: false, reason: 'This commitment exceeds the remaining idea capex budget.' }
  if (bti.cash < investment) return { available: false, reason: 'BTI working cash cannot cover this commitment.' }
  return { available: true, reason: `Both desks can sign. BTI commits ${gbp.format(investment)} only once both sign.` }
}

function approve(state, stage, desk, approved) {
  const pov = stage === 'pov'
  const { project } = state
  if (project.stage !== (pov ? 'discovery' : 'validated')) return fundingGate(state, stage).reason
  const approvals = project[pov ? 'povApprovals' : 'scaleApprovals']
  if (!approved) {
    if (approvals[desk]) event(state, 'project', `${desk === 'bti' ? 'BTI' : 'Customer'} withdrew approval for ${pov ? 'the PoV' : 'scale'}.`)
    approvals[desk] = false
    return ''
  }
  const gate = fundingGate(state, stage)
  if (!gate.available) return gate.reason
  if (!approvals[desk]) event(state, 'project', `${desk === 'bti' ? 'BTI' : 'Customer'} approved ${pov ? 'the PoV' : 'scale'}.`)
  approvals[desk] = true
  if (!approvals.customer || !approvals.bti) return ''

  const capex = pov ? project.povCapex : project.scaleCapex
  project.capex = money(project.capex + capex)
  state.bti.cash = money(state.bti.cash - capex)
  if (pov) {
    project.stage = 'pov'
    project.startedWeek = state.week
    event(state, 'project', `The PoV began. BTI committed ${gbp.format(capex)} to test the submitted solution on a limited number of live jobs.`)
  } else {
    project.stage = 'scaled'
    project.scaledWeek = state.week
    if (state.setup.scenario) {
      event(state, 'project', `Scale started. BTI committed ${gbp.format(capex)} and applied ${state.setup.scenario.intervention.label.toLowerCase()} to live operations.`)
    } else {
      project.efficiency = clamp(Math.floor(100 * project.trialStockSaved / Math.max(1, project.trialUnits)), 5, 35)
      event(state, 'project', `Scale started. BTI committed ${gbp.format(capex)} and applied the measured in-game stock reduction of ${project.efficiency}% across new work.`)
    }
  }
  return ''
}

function byDeadline(a, b) {
  return a.dueWeek - b.dueWeek || priorityRank[a.priority] - priorityRank[b.priority] || a.createdWeek - b.createdWeek
}

function dispatchOrder(policy, state) {
  const base = policy === 'oldest' ? (a, b) => a.createdWeek - b.createdWeek || byDeadline(a, b)
    : policy === 'smallest' ? (a, b) => a.remaining - b.remaining || byDeadline(a, b) : byDeadline
  if (!activePhase(state) || effectFor(state)?.type !== 'routing-priority') return base
  return (a, b) => priorityRank[a.priority] - priorityRank[b.priority] || base(a, b)
}

function autoCustomer(state) {
  const policy = state.customer.policy
  if (policy === 'manual') return
  const intake = state.orders.filter(order => order.status === 'open').sort(byDeadline)
  for (const order of intake) {
    const candidates = ['bti', 'rival'].map(provider => ({
      provider,
      total: order.units * quoteFor(state, provider),
      eta: estimateEta(state, order, provider),
    })).filter(quote => quote.total <= state.customer.cash)
    const slack = order.dueWeek - state.week + 1
    const score = quote => {
      if (policy === 'lowest-price') return quote.total
      if (policy === 'fastest') return quote.eta * 100000 + quote.total
      const late = quote.eta > slack ? 2500 : 0
      return quote.total + quote.eta * (order.priority === 'critical' ? 650 : 300) + late
    }
    candidates.sort((a, b) => score(a) - score(b))
    if (candidates.length) contract(state, order, candidates[0].provider)
  }
}

function autoBti(state) {
  const { bti, market } = state
  const desired = 3 * bti.capacity
  const pending = sum(state.stockOrders, order => order.quantity)
  const stockQuote = payableStockQuote(state)
  const restock = Math.min(120, desired - bti.stock - pending, Math.floor((bti.cash - 5000) / stockQuote))
  if (restock >= 8) buy(state, restock, false)
  bti.quote = clamp(Math.round(stockQuote + market.wagesPerUnit + 95), minimumQuote, maximumQuote)
}

function autoApprovals(state) {
  if (state.mode === 'dual') return
  const desk = state.mode === 'bti' ? 'customer' : 'bti'
  const phase = state.project.stage === 'validated' ? 'scale' : 'pov'
  if (fundingGate(state, phase).available) approve(state, phase, desk, true)
}

function fulfil(state, order) {
  const { bti, customer, project, stats } = state
  order.status = 'fulfilled'
  order.closedWeek = state.week
  customer.escrow = money(customer.escrow - order.amount)
  customer.spend = money(customer.spend + order.amount)
  stats.fulfilled += 1
  if (order.provider === 'bti') {
    stats.btiFulfilled += 1
    bti.revenue = money(bti.revenue + order.amount)
    bti.receivable = money(bti.receivable + order.amount)
    state.receivables.push({ id: `AR-${order.id}`, orderId: order.id, amount: order.amount, dueWeek: state.week + 2 })
    if (order.trial) {
      project.trialCompleted += 1
      project.trialOnTime += 1
      project.trialUnits += order.units
      project.trialStockSaved += order.units - order.stockConsumed
    }
    if (order.projectPhase) {
      record(state, order.projectPhase, 'timely', 1)
      record(state, order.projectPhase, 'handlingSaved', order.units * (1 - (order.handlingRatio ?? 1)))
      if (order.warningWeeks) record(state, order.projectPhase, 'warningWeeks', order.warningWeeks)
    }
  } else {
    stats.rivalFulfilled += 1
  }
  event(state, 'fulfilled', `${order.provider === 'bti' ? 'BTI' : 'Rival'} delivered ${order.id} and released its ${gbp.format(order.amount)} prepayment.`)
}

function processBTI(state) {
  const allCapacity = effectiveCapacity(state)
  let capacity = allCapacity
  let trialStarts = 0
  const { type } = effectFor(state) ?? {}
  const active = activePhase(state)
  const queue = backlogFor(state, 'bti').sort(dispatchOrder(state.bti.policy, state))
  for (const order of queue) {
    if (capacity <= 1e-9) break
    const fresh = order.remaining === order.units
    const eligible = type === 'early-warning' ? order.warningPhase === 'pov'
      : type === 'routing-priority' ? order.priority !== 'standard'
        : type !== 'repeat-deflection'
    const trial = fresh && active === 'pov' && trialStarts < 2 && eligible
    const phase = fresh ? trial ? 'pov' : active === 'scaled' ? 'scaled' : null : order.projectPhase
    const ratio = order.stockRatio ?? (type ? 1 : trial ? 0.7 : 1 - state.project.efficiency / 100)
    const processingRatio = order.handlingRatio ?? handlingRatioFor(state, phase)
    const alreadyDone = order.units - order.remaining
    let units = Math.min(order.remaining, Math.floor((capacity + 1e-9) / processingRatio))
    while (units > 0 && Math.ceil((alreadyDone + units) * ratio) - order.stockConsumed > state.bti.stock) units -= 1
    if (units === 0) continue

    if (trial) {
      order.trial = true
      trialStarts += 1
    }
    if (fresh) {
      order.projectPhase = phase
      if (phase && type === 'routing-priority' && order.priority !== 'standard') record(state, phase, 'urgentStarts', 1)
    }
    order.stockRatio = ratio
    order.handlingRatio = processingRatio
    const consumed = Math.ceil((alreadyDone + units) * ratio) - order.stockConsumed
    const cost = consumed === state.bti.stock
      ? state.bti.stockValue
      : consumed > 0 ? money(consumed * state.bti.stockValue / state.bti.stock) : 0
    state.bti.stock -= consumed
    state.bti.stockValue = money(state.bti.stockValue - cost)
    state.bti.cogs = money(state.bti.cogs + cost)
    order.stockConsumed += consumed
    order.workCost = money(order.workCost + cost)
    order.remaining -= units
    capacity -= units * processingRatio
    if (!order.remaining) fulfil(state, order)
  }
  const usedExtra = Math.max(0, allCapacity - capacity - availableCapacity(state))
  if (active && type === 'extra-capacity') record(state, active, 'capacityUsed', usedExtra)
  if (active && type === 'continuity-reserve') record(state, active, 'retainedCapacity', usedExtra)
}

function processRival(state) {
  let capacity = state.market.rivalCapacity
  for (const order of backlogFor(state, 'rival').sort(byDeadline)) {
    if (capacity <= 0) break
    const units = Math.min(capacity, order.remaining)
    order.remaining -= units
    capacity -= units
    if (!order.remaining) fulfil(state, order)
  }
}

function expireOrders(state) {
  for (const order of state.orders) {
    if (!activeOrder(order) || order.dueWeek > state.week) continue
    if (order.status === 'contracted') {
      state.customer.escrow = money(state.customer.escrow - order.amount)
      state.customer.cash = money(state.customer.cash + order.amount)
      if (order.provider === 'bti') {
        state.stats.btiLapsed += 1
        if (order.trial) state.project.trialCompleted += 1
      } else {
        state.stats.rivalLapsed += 1
      }
    }
    order.status = 'lapsed'
    order.closedWeek = state.week
    state.stats.lapsed += 1
    const refund = order.amount ? ` ${gbp.format(order.amount)} returned to the customer.` : ''
    event(state, 'lapsed', `${order.id} expired with ${order.remaining} units outstanding.${refund}`)
  }
  const closed = state.orders.filter(order => !activeOrder(order)).sort((a, b) => b.closedWeek - a.closedWeek).slice(0, 70)
  state.orders = [...state.orders.filter(activeOrder), ...closed]
}

function receive(state) {
  state.stockOrders = state.stockOrders.filter(order => {
    if (order.arrivalWeek > state.week) return true
    state.bti.stock += order.quantity
    state.bti.stockValue = money(state.bti.stockValue + order.total)
    event(state, 'supply', `Stock order ${order.id} arrived with ${order.quantity} units.`)
    return false
  })
  state.hires = state.hires.filter(order => {
    if (order.arrivalWeek > state.week) return true
    state.bti.capacity += order.quantity
    event(state, 'capacity', `Capacity order ${order.id} added ${order.quantity} units of weekly staffed capacity.`)
    return false
  })
  state.receivables = state.receivables.filter(invoice => {
    if (invoice.dueWeek > state.week) return true
    state.bti.receivable = money(state.bti.receivable - invoice.amount)
    state.bti.cash = money(state.bti.cash + invoice.amount)
    event(state, 'payment', `BTI collected ${gbp.format(invoice.amount)} for ${invoice.orderId}.`)
    return false
  })
}

const kpis = {
  'early-warning': ['warningWeeks', 'order-weeks'],
  automation: ['handlingSaved', 'capacity units'],
  'extra-capacity': ['capacityUsed', 'capacity units'],
  'continuity-reserve': ['retainedCapacity', 'capacity units'],
  'repeat-deflection': ['repeatsAvoided', 'requests'],
  'supply-saving': ['supplySavings', 'GBP'],
  'routing-priority': ['urgentStarts', 'cases'],
  'controlled-trial': ['timely', 'cases'],
}

function interventionView(state) {
  const { project } = state
  const intervention = state.setup.scenario?.intervention
  if (!intervention) return {
    label: 'Input efficiency', detail: state.setup.changeEffect, kpi: 'Trial stock saved', type: 'legacy', unit: 'stock units', stage: project.stage,
    value: project.trialStockSaved, povValue: project.trialStockSaved, scaledValue: 0,
  }
  const [metric, unit] = kpis[intervention.effect.type]
  const povValue = project.evidence.pov[metric]
  const scaledValue = project.evidence.scaled[metric]
  return {
    label: intervention.label, detail: intervention.effect.detail, kpi: intervention.effect.kpi, type: intervention.effect.type, unit, stage: project.stage,
    value: project.stage === 'scaled' ? scaledValue : povValue, povValue, scaledValue,
  }
}

function validatePoV(state) {
  const { project, week } = state
  if (project.stage !== 'pov' || week - project.startedWeek < project.requiredWeeks) return
  const result = interventionView(state)
  const hasEvidence = project.trialOnTime >= 3 && result.povValue > 0
  const reliable = project.trialOnTime >= project.trialCompleted * 0.75
  if (!hasEvidence || !reliable) return
  project.stage = 'validated'
  project.validatedWeek = week
  const measured = result.unit === 'GBP' ? gbp.format(result.povValue) : `${result.povValue} ${result.unit}`
  event(state, 'project', `PoV reached its in-game evidence threshold. ${project.trialOnTime} timely cases. ${result.kpi}: ${measured}.`)
}

function closeWeek(state) {
  const { bti, customer, stats, week } = state
  const previous = { fulfilled: stats.fulfilled, lapsed: stats.lapsed, revenue: bti.revenue, ebitda: bti.ebitda }
  autoApprovals(state)
  if (state.mode === 'customer') autoBti(state)
  autoCustomer(state)

  const payroll = bti.capacity * state.market.wagesPerUnit
  bti.cash = money(bti.cash - payroll)
  bti.opex = money(bti.opex + payroll)
  processBTI(state)
  processRival(state)
  expireOrders(state)
  bti.ebitda = money(bti.revenue - bti.cogs - bti.opex)
  state.history.push({
    week,
    arrivals: state.orders.filter(order => order.createdWeek === week).length,
    fulfilled: stats.fulfilled - previous.fulfilled,
    lapsed: stats.lapsed - previous.lapsed,
    stock: bti.stock,
    capacity: bti.capacity,
    revenue: bti.revenue - previous.revenue,
    ebitda: money(bti.ebitda - previous.ebitda),
    btiCash: bti.cash,
    customerCash: customer.cash,
    backlog: state.orders.filter(activeOrder).length,
  })
  state.history = state.history.slice(-104)
  if ([4, 13, 26, 52].includes(week) || week % 26 === 0) {
    const checkpoint = { week, fulfilled: stats.fulfilled, lapsed: stats.lapsed, cash: bti.cash, ebitda: bti.ebitda, stage: state.project.stage }
    state.checkpoints = [...(state.checkpoints ?? []), checkpoint].slice(-40)
    event(state, 'checkpoint', `Week ${week} checkpoint. ${stats.fulfilled} delivered, ${stats.lapsed} expired, BTI EBITDA ${gbp.format(bti.ebitda)}.`)
  }

  state.week += 1
  if (state.setup.scenario) state.incident = incidentFor(state, state.week)
  state.market = marketFor(state, state.week)
  receive(state)
  customer.cash = money(customer.cash + customer.weeklyBudget)
  customer.budgetIn = money(customer.budgetIn + customer.weeklyBudget)
  validatePoV(state)
  if (state.incident && state.incident.id !== 'normal') event(state, 'incident', `${state.incident.title}. ${state.incident.detail}`)
  event(state, 'demand', `${arrivals(state)} new work orders arrived. Spot stock is ${gbp.format(state.market.stockQuote)} per unit.`)
}

export function tickLiveOperations(state, weeks = 1) {
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) return { ...state, error: 'Advance from 1 to 52 whole weeks at a time.' }
  const next = structuredClone(state)
  next.error = ''
  for (let step = 0; step < weeks; step += 1) closeWeek(next)
  return next
}

const deskForAction = {
  route: 'customer',
  'customer-policy': 'customer',
  'bti-quote': 'bti',
  'bti-policy': 'bti',
  'buy-stock': 'bti',
  'hire-capacity': 'bti',
}

export function reduceLiveOperations(state, action) {
  if (!action || typeof action.type !== 'string') return state
  if (action.type === 'tick') return tickLiveOperations(state, action.weeks ?? 1)
  const { type } = action
  const approval = type === 'approve-pov' || type === 'approve-scale'
  const desk = approval ? action.desk : deskForAction[type]
  if (!desk) return state
  if (!['customer', 'bti'].includes(desk) || !canControl(state, desk)) return { ...state, error: 'This decision belongs to the automated counterpart.' }
  const next = structuredClone(state)
  next.error = ''

  if (type === 'route') next.error = contract(next, next.orders.find(order => order.id === action.orderId), action.provider)
  if (type === 'buy-stock') next.error = buy(next, action.quantity, false)
  if (type === 'hire-capacity') next.error = buy(next, action.quantity, true)
  if (approval) next.error = approve(next, type === 'approve-pov' ? 'pov' : 'scale', desk, action.approved !== false)
  if (type === 'customer-policy') {
    if (customerPolicies.includes(action.policy)) next.customer.policy = action.policy
    else next.error = 'Choose an available customer routing policy.'
  }
  if (type === 'bti-policy') {
    if (btiPolicies.includes(action.policy)) next.bti.policy = action.policy
    else next.error = 'Choose an available BTI dispatch policy.'
  }
  if (type === 'bti-quote') {
    if (Number.isFinite(action.price) && action.price >= minimumQuote && action.price <= maximumQuote) next.bti.quote = money(action.price)
    else next.error = `Enter a BTI quote between ${gbp.format(minimumQuote)} and ${gbp.format(maximumQuote)} per work unit.`
  }
  return next
}

export function getLiveOperationsView(state) {
  const queueNames = ['open', 'bti', 'rival', 'fulfilled', 'lapsed']
  const queues = Object.fromEntries(queueNames.map(name => [name, []]))
  for (const order of state.orders) {
    const queue = order.status === 'contracted' ? order.provider : order.status
    const active = activeOrder(order)
    queues[queue].push({
      ...order,
      age: (order.closedWeek ?? state.week) - order.createdWeek,
      weeksToDeadline: order.dueWeek - state.week,
      btiPrice: money(order.units * state.bti.quote),
      rivalPrice: money(order.units * state.market.rivalQuote),
      btiEta: active ? estimateEta(state, order, 'bti') : null,
      rivalEta: active ? estimateEta(state, order, 'rival') : null,
    })
  }
  for (const queue of ['open', 'bti', 'rival']) queues[queue].sort(byDeadline)
  const { bti, customer, market, project, stats } = state
  const stockCost = payableStockQuote(state) * (1 - project.efficiency / 100)
  const wageCost = market.wagesPerUnit * bti.capacity / Math.max(1, effectiveCapacity(state)) * handlingRatioFor(state, project.stage === 'scaled' ? 'scaled' : null)
  const unitMargin = money(bti.quote - stockCost - wageCost)
  const metrics = {
    open: queues.open.length,
    contracted: queues.bti.length + queues.rival.length,
    inProgress: [...queues.bti, ...queues.rival].filter(order => order.remaining < order.units).length,
    fulfilled: stats.fulfilled,
    lapsed: stats.lapsed,
    onTimeRate: percent(stats.fulfilled, stats.fulfilled + stats.lapsed),
    btiFulfilled: stats.btiFulfilled,
    rivalFulfilled: stats.rivalFulfilled,
    btiOnTimeRate: percent(stats.btiFulfilled, stats.btiFulfilled + stats.btiLapsed),
    rivalOnTimeRate: percent(stats.rivalFulfilled, stats.rivalFulfilled + stats.rivalLapsed),
    stockInTransit: sum(state.stockOrders, order => order.quantity),
    capacityInTransit: sum(state.hires, order => order.quantity),
    quoteMargin: Math.round((bti.quote - stockCost) / bti.quote * 100),
    unitMargin,
    quoteStatus: unitMargin < 0 ? 'Below estimated unit cost'
      : bti.quote > market.rivalQuote ? 'Premium to the rival quote'
        : 'Competitive at current quotes',
    cash: bti.cash, ebitda: bti.ebitda, receivable: bti.receivable, escrow: customer.escrow,
    payableStockQuote: payableStockQuote(state), effectiveCapacity: effectiveCapacity(state),
  }

  return {
    queues,
    metrics,
    checkpoints: state.checkpoints ?? [],
    gates: { pov: fundingGate(state, 'pov'), scale: fundingGate(state, 'scale') },
    intervention: interventionView(state),
    automation: {
      customer: state.mode === 'bti' ? 'The automated customer balances price and expected time, then signs available project gates.' : customer.policy === 'manual' ? 'You choose where each order goes.' : 'Your selected routing policy assigns uncontracted work each week.',
      bti: state.mode === 'customer' ? 'Automated BTI restocks towards three weeks of capacity, quotes from the stock market and signs available project gates.' : 'You set BTI’s quote, purchase stock or capacity and choose the queue’s dispatch rule.',
    },
    assumptions: [
      'Each week brings new orders. The order fixes its rate at routing, and cash moves into customer prepayment until fulfilment or expiry.',
      'Every job needs installed capacity. BTI also uses stock. Orders can span weeks, and stock and hires arrive after their quoted lead times.',
      'BTI recognises contract revenue on fulfilment and collects two weeks later. Expired orders refund the customer, including on partially completed work.',
      'BTI pays weekly staffing even when idle. Payroll can put cash into overdraft and new purchases require available cash. EBITDA deducts stock consumed and staffing. Capex and stock purchases affect cash when committed.',
      state.setup.scenario
        ? 'The PoV tests the selected mechanism. Validation requires the submitted duration, three timely trial cases, 75% reliability and recorded evidence for its own KPI. Both desks approve PoV and scale separately.'
        : 'The PoV tests limited orders using the submitted solution. It takes at least the submitted duration, three timely trial jobs, 75% trial reliability and measurable stock savings. Both desks approve PoV and scale separately.',
      'All work, market prices and operating fees are illustrative game inputs. The customer starts with £26,000 and receives £9,000 each week. BTI starts with the idea budget plus a £42,000 operating reserve. The submitted budget separately caps idea capex.',
    ],
  }
}
