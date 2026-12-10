export const categories = [
  'Network Operations',
  'Cybersecurity',
  'Customer Experience',
  'Service Assurance',
  'Service Delivery',
  'Commercial & Cost',
  'Other',
]

export const sampleIdea = {
  title: 'Predictive Network Assurance',
  category: 'Network Operations',
  problem: 'Network incidents are often detected after customers experience degradation. Operations teams spend time correlating alarms across the estate.',
  solution: 'Use network telemetry and anomaly detection to identify degrading services and route prioritised alerts to the service assurance team.',
  budget: 350000,
  povCapex: 60000,
  scaleCapex: 240000,
  annualBenefit: 420000,
  annualOpex: 72000,
  povMonths: 3,
  adoption: 85,
  rampMonths: 6,
}

export const scenarioPresets = {
  downside: { label: 'Downside', adoptionMultiplier: 0.8, benefitMultiplier: 0.8, scaleCostMultiplier: 1.15, rampMultiplier: 1.5 },
  base: { label: 'Base case', adoptionMultiplier: 1, benefitMultiplier: 1, scaleCostMultiplier: 1, rampMultiplier: 1 },
  upside: { label: 'Upside', adoptionMultiplier: 1.1, benefitMultiplier: 1.15, scaleCostMultiplier: 0.9, rampMultiplier: 0.67 },
}

export const decisionRules = {
  horizonMonths: 36,
  proceedPaybackMonths: 24,
}

export const financeScheduleTypes = {
  povCapex: 'PoV CAPEX',
  scaleCapex: 'Rollout CAPEX',
  povOpex: 'PoV operating expense',
  implementationOpex: 'Implementation operating expense',
  otherOpex: 'Additional operating expense',
  workingCapital: 'Working capital movement',
  otherCashImpact: 'Other cash movement',
}

const cashTolerance = 0.000001
const halfPenny = 0.005
const poundFormat = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
})

export function formatGBP(value) {
  return poundFormat.format(value)
}

function nonnegativeNumber(value) {
  return Math.max(0, optionalNumber(value) ?? 0)
}

function optionalNumber(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function monthNumber(value, fallback = 0) {
  return Math.round(Math.max(0, optionalNumber(value) ?? fallback))
}

export function normalizeFinanceSchedule(entries) {
  if (!Array.isArray(entries)) return []

  const schedule = []
  for (const entry of entries) {
    const type = entry?.type
    if (typeof type !== 'string' || !Object.hasOwn(financeScheduleTypes, type)) continue
    const month = optionalNumber(entry.month)
    const amount = optionalNumber(entry.amount)
    if (!Number.isInteger(month) || month < 0 || month > decisionRules.horizonMonths || amount === null) continue
    if (amount < 0 && type !== 'workingCapital' && type !== 'otherCashImpact') continue
    schedule.push({ month, type, amount })
  }
  return schedule
}

export function sustainedPaybackMonth(series) {
  if (!series.some(point => point.hasCashActivity)) return null

  // Cash amounts are measured to the nearest penny. Ignore floating-point residue below that precision.
  const lastDeficit = series.findLastIndex(point => point.cumulative <= -halfPenny)
  return series[lastDeficit + 1]?.month ?? null
}

export function calculateRoi(totalBenefit, totalCosts) {
  return totalCosts > 0 ? 100 * (totalBenefit - totalCosts) / totalCosts : null
}

export function simulate(idea, scenarioKey = 'base') {
  const scenario = Object.hasOwn(scenarioPresets, scenarioKey) ? scenarioPresets[scenarioKey] : scenarioPresets.base
  const annualSavings = nonnegativeNumber(idea.annualBenefit) * scenario.benefitMultiplier
  const annualRevenue = nonnegativeNumber(idea.annualRevenue) * scenario.benefitMultiplier
  const povMonths = monthNumber(idea.povMonths)
  const rolloutStartMonth = Math.max(1, monthNumber(idea.rolloutStartMonth, povMonths + 1))
  const recurringOpexStartMonth = Math.max(1, monthNumber(idea.recurringOpexStartMonth, rolloutStartMonth))
  const enteredDiscountRate = optionalNumber(idea.discountRate)
  const discountRate = enteredDiscountRate !== null && enteredDiscountRate >= 0 ? enteredDiscountRate : null
  const financeSchedule = normalizeFinanceSchedule(idea.financeSchedule).map(entry => entry.type === 'scaleCapex'
    ? { ...entry, amount: entry.amount * scenario.scaleCostMultiplier }
    : entry)
  const assumptions = {
    budget: nonnegativeNumber(idea.budget),
    povCapex: nonnegativeNumber(idea.povCapex),
    scaleCapex: nonnegativeNumber(idea.scaleCapex) * scenario.scaleCostMultiplier,
    annualBenefit: annualSavings + annualRevenue,
    annualSavings,
    annualRevenue,
    annualOpex: nonnegativeNumber(idea.annualOpex),
    povOpex: nonnegativeNumber(idea.povOpex),
    implementationOpex: nonnegativeNumber(idea.implementationOpex),
    povMonths,
    rolloutStartMonth,
    recurringOpexStartMonth,
    adoption: Math.min(100, Math.min(100, nonnegativeNumber(idea.adoption)) * scenario.adoptionMultiplier),
    rampMonths: Math.round(nonnegativeNumber(idea.rampMonths) * scenario.rampMultiplier),
    povSpendMonth: monthNumber(idea.povSpendMonth),
    scaleSpendMonth: monthNumber(idea.scaleSpendMonth, povMonths),
    revenueCashLag: monthNumber(idea.revenueCashLag),
    opexCashLag: monthNumber(idea.opexCashLag),
    workingCapital: optionalNumber(idea.workingCapital) ?? 0,
    workingCapitalMonth: monthNumber(idea.workingCapitalMonth, povMonths),
    otherCashImpact: optionalNumber(idea.otherCashImpact) ?? 0,
    otherCashMonth: monthNumber(idea.otherCashMonth, povMonths),
    discountRate,
    monthlyDiscountRate: discountRate === null ? null : Math.expm1(Math.log1p(discountRate / 100) / 12),
    financeSchedule,
  }

  let totalPovCapex = assumptions.povCapex
  let totalScaleCapex = assumptions.scaleCapex
  const scheduleByMonth = Array.from({ length: decisionRules.horizonMonths + 1 }, () => ({}))
  for (const { month, type, amount } of financeSchedule) {
    const entries = scheduleByMonth[month]
    entries[type] = (entries[type] ?? 0) + amount
    if (type === 'povCapex') totalPovCapex += amount
    if (type === 'scaleCapex') totalScaleCapex += amount
  }

  const totalCapex = totalPovCapex + totalScaleCapex
  const budgetHeadroom = assumptions.budget - totalCapex
  const withinCapexBudget = budgetHeadroom > -halfPenny
  const targetAdoption = assumptions.adoption / 100
  const annualBenefitAtMaturity = assumptions.annualBenefit * targetAdoption
  const annualEbitdaAtMaturity = annualBenefitAtMaturity - assumptions.annualOpex
  const series = []
  let cumulative = 0
  let cumulativeRounding = 0
  let totalRevenue = 0
  let totalSavings = 0
  let totalOpex = 0
  let totalEbitda = 0
  let capexWithinHorizon = 0
  let npv = discountRate === null ? null : 0

  for (let month = 0; month <= decisionRules.horizonMonths; month += 1) {
    const scheduled = scheduleByMonth[month]
    const monthsSinceRollout = Math.max(0, month - rolloutStartMonth + 1)
    const rampFraction = assumptions.rampMonths === 0
      ? Number(monthsSinceRollout > 0)
      : Math.min(1, monthsSinceRollout / assumptions.rampMonths)
    const realisedShare = targetAdoption * rampFraction
    const revenue = annualRevenue * realisedShare / 12
    const savings = annualSavings * realisedShare / 12
    const benefit = revenue + savings
    const recurringOpex = month >= recurringOpexStartMonth ? assumptions.annualOpex / 12 : 0
    const povOpex = (month === assumptions.povSpendMonth ? assumptions.povOpex : 0) + (scheduled.povOpex ?? 0)
    const implementationOpex = (month === assumptions.scaleSpendMonth ? assumptions.implementationOpex : 0) + (scheduled.implementationOpex ?? 0)
    const otherOpex = scheduled.otherOpex ?? 0
    const opex = recurringOpex + povOpex + implementationOpex + otherOpex
    const ebitda = benefit - opex
    const povCapex = (month === assumptions.povSpendMonth ? assumptions.povCapex : 0) + (scheduled.povCapex ?? 0)
    const scaleCapex = (month === assumptions.scaleSpendMonth ? assumptions.scaleCapex : 0) + (scheduled.scaleCapex ?? 0)
    const capex = povCapex + scaleCapex

    const cashReceipts = assumptions.revenueCashLag > 0
      ? series[month - assumptions.revenueCashLag]?.revenue ?? 0
      : revenue
    const cashSavings = savings
    const cashOpex = assumptions.opexCashLag > 0
      ? series[month - assumptions.opexCashLag]?.opex ?? 0
      : opex
    const workingCapital = (month === assumptions.workingCapitalMonth ? assumptions.workingCapital : 0) + (scheduled.workingCapital ?? 0)
    const otherCashImpact = (month === assumptions.otherCashMonth ? assumptions.otherCashImpact : 0) + (scheduled.otherCashImpact ?? 0)
    const cashFlow = cashReceipts + cashSavings - cashOpex - capex - workingCapital + otherCashImpact
    const discountedCashFlow = assumptions.monthlyDiscountRate === null
      ? null
      : cashFlow / (1 + assumptions.monthlyDiscountRate) ** month

    const compensatedCashFlow = cashFlow - cumulativeRounding
    const nextCumulative = cumulative + compensatedCashFlow
    cumulativeRounding = (nextCumulative - cumulative) - compensatedCashFlow
    cumulative = nextCumulative
    totalRevenue += revenue
    totalSavings += savings
    totalOpex += opex
    totalEbitda += ebitda
    capexWithinHorizon += capex
    if (discountedCashFlow !== null) npv += discountedCashFlow
    series.push({
      month, rampFraction, revenue, savings, benefit, grossBenefit: benefit,
      povOpex, implementationOpex, otherOpex, recurringOpex, opex, ebitda,
      povCapex, scaleCapex, capex, cashReceipts, cashSavings, cashOpex,
      workingCapital, otherCashImpact, cashFlow, cumulative, discountedCashFlow,
      hasCashActivity: Boolean(cashReceipts || cashSavings || cashOpex || capex || workingCapital || otherCashImpact),
    })
  }

  const paybackMonth = sustainedPaybackMonth(series)
  const meetsPaybackHurdle = paybackMonth !== null && paybackMonth <= decisionRules.proceedPaybackMonths
  const netCashFlow = cumulative
  if (discountRate === 0) npv = netCashFlow
  const totalBenefit = totalRevenue + totalSavings
  const totalCosts = capexWithinHorizon + totalOpex
  const roi = calculateRoi(totalBenefit, totalCosts)
  const verdict = getVerdict({ budgetHeadroom, withinCapexBudget, paybackMonth, meetsPaybackHurdle, annualEbitdaAtMaturity })

  return {
    assumptions, totalCapex, totalPovCapex, totalScaleCapex, budgetHeadroom, withinCapexBudget,
    paybackMonth, meetsPaybackHurdle, netCashFlow, roi, npv,
    annualNetAtMaturity: annualEbitdaAtMaturity, annualEbitdaAtMaturity, annualBenefitAtMaturity,
    totalRevenue, totalSavings, totalBenefit, totalOpex, totalEbitda, capexWithinHorizon, totalCosts, series, verdict,
  }
}

function getVerdict({ budgetHeadroom, withinCapexBudget, paybackMonth, meetsPaybackHurdle, annualEbitdaAtMaturity }) {
  const hurdleMonths = decisionRules.proceedPaybackMonths
  const paybackReason = paybackMonth === null
    ? `Sustained payback falls beyond the ${decisionRules.horizonMonths}-month forecast.`
    : `Sustained payback in month ${paybackMonth} ${meetsPaybackHurdle ? 'meets' : 'exceeds'} the ${hurdleMonths}-month hurdle.`
  const reasons = [
    withinCapexBudget
      ? `Projected capex fits the budget with ${formatGBP(Math.max(0, budgetHeadroom))} available.`
      : `Projected capex exceeds the budget by ${formatGBP(-budgetHeadroom)}.`,
    paybackReason,
    `Annual EBITDA impact at full ramp is ${formatGBP(annualEbitdaAtMaturity)}.`,
  ]

  if (!withinCapexBudget || paybackMonth === null || annualEbitdaAtMaturity <= cashTolerance) {
    return {
      label: 'Rework investment case',
      tone: 'negative',
      summary: 'Revisit costs and benefits before committing PoV funding.',
      reasons,
    }
  }

  if (!meetsPaybackHurdle) {
    return {
      label: 'Review assumptions',
      tone: 'caution',
      summary: 'Check adoption, costs and the expected benefit before a funding decision.',
      reasons,
    }
  }

  return {
    label: 'Proceed to PoV',
    tone: 'positive',
    summary: 'Use the PoV to validate benefits, adoption and operating costs before approving scale.',
    reasons,
  }
}
