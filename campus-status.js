const pounds = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
})
const number = new Intl.NumberFormat('en-GB')
const gbp = value => pounds.format(value)
const count = value => number.format(value)
const unit = (value, singular, plural = `${singular}s`) => `${count(value)} ${value === 1 ? singular : plural}`
const signedCount = approvals => Number(approvals.customer) + Number(approvals.bti)

function mission(id, label, description, current, target, facility, progressLabel) {
  return { id, label, description, current, target, facility, progressLabel }
}

function procurementMissions(state, view) {
  const { stats, customer } = state
  const committed = stats.fulfilled + stats.btiLapsed + stats.rivalLapsed + view.metrics.contracted
  const providers = Number(stats.btiFulfilled > 0) + Number(stats.rivalFulfilled > 0)
  const spent = customer.spend > 0 ? 1 : 0
  return [
    mission('place-work', 'Place a first contract', 'Route an open work order to BTI or the rival. Check its deadline and total prepayment before committing.', committed, 1, 'contracts', 'Contract placed'),
    mission('settle-work', 'See a contract settle', 'Get a contracted order delivered by its deadline. Successful delivery releases the customer prepayment.', spent, 1, 'finance', 'Successful settlement'),
    mission('compare-providers', 'Compare both providers', 'Get at least one order delivered by each provider. Compare the quotes and delivery records before routing more critical work.', providers, 2, 'delivery', 'Providers with a delivery'),
  ]
}

function operationsMissions(state) {
  const { bti, stats, stockOrders } = state
  // Stock bought remains represented in inventory, consumed stock or a paid supplier order.
  const openingStockValue = 5600
  const paidStockValue = stockOrders.reduce((total, order) => total + order.total, bti.stockValue + bti.cogs)
  const procured = paidStockValue > openingStockValue + 0.005 ? 1 : 0
  const collected = bti.revenue > bti.receivable ? 1 : 0
  return [
    mission('order-stock', 'Secure the first replenishment', 'Buy supply stock on the exchange. The paid order adds stock only after its lead time.', procured, 1, 'exchange', 'Supply order placed'),
    mission('deliver-work', 'Run a delivery shift', 'Complete three BTI contracts. Keep the bench supplied and choose a dispatch rule that suits the deadlines.', stats.btiFulfilled, 3, 'delivery', 'BTI deliveries'),
    mission('collect-cash', 'Collect a BTI receivable', 'Advance until a delivered order pays out. Receivables convert to working cash two weeks after delivery.', collected, 1, 'finance', 'Payment collected'),
  ]
}

function jointMissions(state, view) {
  const customer = procurementMissions(state, view)
  const operations = operationsMissions(state)
  return [customer[0], operations[0], operations[1], customer[2], operations[2]]
}

function labEffect(state, view) {
  const change = state.setup.scenario?.intervention
  if (!change?.effect) return null
  const report = view.intervention
  return {
    label: report?.label ?? change.label,
    kpi: report?.kpi ?? change.effect.kpi,
    detail: report?.detail ?? change.effect.detail,
    type: report?.type ?? change.effect.type,
    value: report?.value, unit: report?.unit,
  }
}

function displayEffectValue(effect) {
  if (!Number.isFinite(effect.value)) return ''
  if (['GBP', '£', 'gbp'].includes(effect.unit)) return gbp(effect.value)
  if (effect.unit === '%') return `${count(effect.value)}%`
  return [count(effect.value), effect.unit].filter(Boolean).join(' ')
}

function labMissions(state, view) {
  const { mode, project, stats } = state
  const effect = labEffect(state, view)
  const controlledTrial = effect?.type === 'controlled-trial'
  const evidenceGoal = effect ? controlledTrial
    ? 'Compare trial outcomes under the standard operating rules.'
    : `Record evidence for “${effect.kpi}”.` : 'Record measurable stock savings.'
  const trialGoal = effect
    ? `Record at least three successful trial cases. The lab monitors ${effect.kpi.toLowerCase()}.`
    : 'Keep eligible work moving through BTI during the PoV. Deliver at least three trial jobs on time.'
  const scaleResult = effect ? controlledTrial
    ? 'The approved workflow continues under the standard operating rules.'
    : `Scaling applies the ${effect.label.toLowerCase()} mechanism in the game.`
    : 'New BTI work then uses the measured stock reduction.'
  const dual = mode === 'dual'
  const desk = mode === 'bti' ? 'bti' : 'customer'
  const partner = desk === 'bti' ? 'the automated customer' : 'automated BTI'
  const proofFits = project.povCapex <= project.budget
  const scaleFits = project.povCapex + project.scaleCapex <= project.budget + 0.005

  if (!proofFits) {
    return [
      mission('operate-with-budget', 'Deliver within the capital limit', 'The submitted PoV exceeds its capex budget. Complete eight work orders through the existing operation.', stats.fulfilled, 8, 'delivery', 'Delivered work orders'),
    ]
  }

  const approvals = dual ? signedCount(project.povApprovals) : Number(project.povApprovals[desk])
  const scalingApprovals = dual ? signedCount(project.scaleApprovals) : Number(project.scaleApprovals[desk])
  const validated = Number(project.stage === 'validated' || project.stage === 'scaled')
  const proof = [
    mission('sign-proof', dual ? 'Agree the PoV across both desks' : 'Approve the PoV at your desk', dual
      ? 'Sign separately at the customer and BTI desks. BTI commits the submitted proof-of-value capex when both approvals are in.'
      : `Sign your desk’s proof-of-value approval. ${partner[0].toUpperCase() + partner.slice(1)} makes the other approval when funding is available.`,
    approvals, dual ? 2 : 1, 'lab', 'PoV approvals'),
    mission('capture-trials', 'Build live trial evidence', trialGoal, project.trialOnTime, 3, 'delivery', effect ? 'Successful trial cases' : 'Timely PoV deliveries'),
    mission('validate-proof', 'Clear the proof gate', effect
      ? `The PoV needs ${unit(project.requiredWeeks, 'week')} and at least 75% successful trial cases. ${evidenceGoal}`
      : `The PoV needs ${unit(project.requiredWeeks, 'week')}, measurable stock savings, and at least 75% of trial jobs delivered on time.`,
      validated, 1, 'lab', 'PoV validated'),
  ]

  if (scaleFits) {
    proof.push(mission('sign-scale', dual ? 'Commit the scale decision' : 'Approve scale at your desk', dual
      ? `Sign the separate scale gate from both desks. ${scaleResult}`
      : effect ? `Sign the separate scale gate. ${scaleResult} It starts after ${partner} signs.`
        : `Sign the separate scale gate. New BTI work uses the measured stock reduction after ${partner} signs.`,
    scalingApprovals, dual ? 2 : 1, 'lab', 'Scale approvals'))
  }

  return proof
}

function campusFacilities(state, view, desk) {
  const { bti, customer, market, project, week } = state
  const { queues, metrics, gates } = view
  const effect = labEffect(state, view)
  const effectValue = effect ? displayEffectValue(effect) : ''
  const effectKpi = effectValue ? `${effect.kpi} · ${effectValue}.` : effect?.detail
  const intakeDue = queues.open.filter(order => order.dueWeek <= week).length
  const atRisk = [...queues.bti, ...queues.rival].filter(order => order.dueWeek <= week).length
  const totalPending = metrics.stockInTransit + metrics.capacityInTransit
  const stageInfo = {
    discovery: {
      value: 'Discovery', status: `${signedCount(project.povApprovals)} of 2 signed`,
      detail: gates.pov.reason, tone: gates.pov.available ? 'neutral' : 'caution',
    },
    pov: {
      value: 'PoV running', status: effect ? `${count(project.trialOnTime)} successful cases` : `${count(project.trialOnTime)} timely trials`,
      detail: `${Math.max(0, week - project.startedWeek)} of ${project.requiredWeeks} weeks elapsed. ${effect ? effectKpi : `Trials saved ${unit(project.trialStockSaved, 'stock unit')}.`}`,
      tone: 'caution',
    },
    validated: {
      value: 'Proof validated', status: `${signedCount(project.scaleApprovals)} of 2 signed`,
      detail: gates.scale.reason, tone: gates.scale.available ? 'positive' : 'caution',
    },
    scaled: {
      value: effect ? effect.label : `${project.efficiency}% less stock`, status: 'Scale active',
      detail: `${effect ? effectKpi : 'The measured reduction applies to new work.'} ${gbp(project.capex)} of idea capex committed.`, tone: 'positive',
    },
  }
  const customerDesk = desk === 'customer'
  const funds = customerDesk ? customer.cash : bti.cash

  return {
    contracts: {
      value: unit(metrics.open, 'open order'),
      status: intakeDue ? `${intakeDue} due this week` : unit(metrics.contracted, 'contracted order'),
      detail: `BTI quote ${gbp(bti.quote)} per unit. Rival quote ${gbp(market.rivalQuote)} per unit.`,
      tone: intakeDue ? 'caution' : 'neutral',
    },
    exchange: {
      value: `${gbp(market.stockQuote)} per stock unit`,
      status: totalPending ? `${totalPending} units inbound` : `${unit(market.stockLeadWeeks, 'week')} for stock`,
      detail: `${unit(bti.stock, 'stock unit')} on hand. Installed capacity costs ${gbp(market.hireQuote)} per additional unit.`,
      tone: bti.stock === 0 && queues.bti.length ? 'negative' : bti.stock < 8 ? 'caution' : 'neutral',
    },
    delivery: {
      value: metrics.inProgress ? `${metrics.inProgress} in progress` : `${metrics.contracted} queued`,
      status: atRisk ? `${atRisk} due this week` : `${count(metrics.fulfilled)} delivered`,
      detail: `BTI has ${unit(bti.capacity, 'staffed unit')} each week. ${count(metrics.lapsed)} total expired.`,
      tone: atRisk ? 'caution' : metrics.fulfilled ? 'positive' : 'neutral',
    },
    lab: stageInfo[project.stage],
    finance: {
      value: gbp(funds),
      status: customerDesk ? `${gbp(customer.escrow)} in prepayment` : `${gbp(bti.ebitda)} EBITDA`,
      detail: customerDesk ? `${gbp(customer.spend)} settled on delivered work.` : `${gbp(bti.receivable)} still to collect from delivered work.`,
      tone: funds < 0 ? 'negative' : funds < 5000 ? 'caution' : 'neutral',
    },
  }
}

function deskRole(state, view, desk) {
  const { customer, bti, market } = state
  const { metrics } = view
  if (desk === 'customer') {
    const { onTimeRate } = metrics
    return {
      id: desk, label: 'Customer',
      headline: 'Customer procurement desk',
      detail: 'Compare quotes, protect deadlines and decide which changes to authorise.',
      metricLabel: 'Delivery on time',
      metricValue: onTimeRate === null ? '—' : `${onTimeRate}%`,
      tone: onTimeRate === null ? 'neutral' : onTimeRate >= 90 ? 'positive' : 'caution',
      balanceLabel: 'Customer cash', balanceValue: gbp(customer.cash),
    }
  }

  return {
    id: 'bti', label: 'BT International',
    headline: 'BT International operations desk',
    detail: `Run the delivery queue and set the quote. The rival is quoting ${gbp(market.rivalQuote)} per unit.`,
    metricLabel: 'Estimated margin per unit',
    metricValue: gbp(metrics.unitMargin),
    tone: metrics.unitMargin > 0 ? 'positive' : metrics.unitMargin < 0 ? 'negative' : 'neutral',
    balanceLabel: 'BTI working cash', balanceValue: gbp(bti.cash),
  }
}

function facilityNotices(state, view, missionList, activeMission) {
  const messages = []
  const { bti, project, week } = state
  const late = view.queues.open.filter(order => order.dueWeek <= week).length
  if (late) {
    messages.push({ id: 'unrouted-due', facility: 'contracts', tone: 'caution',
      text: `${unit(late, 'unrouted order')} must be placed and delivered before the week closes.` })
  }
  if (bti.stock === 0 && view.queues.bti.length) {
    messages.push({ id: 'stock-out', facility: 'exchange', tone: 'negative',
      text: 'BTI has work in the queue and no stock on hand. Check arrival dates before assigning new work.' })
  }
  if (bti.cash < 0) {
    messages.push({ id: 'overdraft', facility: 'finance', tone: 'negative',
      text: 'BTI is in overdraft. Payroll continues, and new purchases require working cash.' })
  }
  if (project.stage === 'validated') {
    messages.push({ id: 'scale-gate', facility: 'lab', tone: view.gates.scale.available ? 'positive' : 'caution',
      text: view.gates.scale.available ? 'The PoV is validated and the separate scale decision is open.' : view.gates.scale.reason })
  }
  if (!activeMission && missionList.length) {
    messages.push({ id: 'campaign-complete', facility: 'lab', tone: 'positive',
      text: 'All campus objectives are complete. The operation remains open for longer-term decisions.' })
  }
  return messages
}

export function campusSnapshot(state, view, desk) {
  const currentDesk = state.mode === 'dual' ? desk === 'bti' ? 'bti' : 'customer' : state.mode
  const track = state.mode === 'customer' ? procurementMissions(state, view)
    : state.mode === 'bti' ? operationsMissions(state)
      : jointMissions(state, view)
  const objectives = [...track, ...labMissions(state, view)]
  const firstUnmet = objectives.findIndex(objective => objective.current < objective.target)
  const completed = firstUnmet < 0 ? objectives.length : firstUnmet
  const missions = objectives.map((objective, index) => ({
    ...objective,
    complete: index < completed,
    state: index < completed ? 'complete' : index === firstUnmet ? 'active' : 'locked',
  }))
  const activeMission = firstUnmet < 0 ? null : missions[firstUnmet]

  return {
    facilities: campusFacilities(state, view, currentDesk),
    role: deskRole(state, view, currentDesk),
    missions, activeMission, completed, total: missions.length,
    notifications: facilityNotices(state, view, missions, activeMission),
  }
}
