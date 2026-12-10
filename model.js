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

const cashTolerance = 0.000001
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
  if (value == null || (typeof value === 'string' && value.trim() === '')) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function monthNumber(value, fallback = 0) {
  return Math.round(Math.max(0, optionalNumber(value) ?? fallback))
}

export function simulate(idea, scenarioKey = 'base') {
  const scenario = Object.hasOwn(scenarioPresets, scenarioKey) ? scenarioPresets[scenarioKey] : scenarioPresets.base
  const annualSavings = nonnegativeNumber(idea.annualBenefit) * scenario.benefitMultiplier
  const annualRevenue = nonnegativeNumber(idea.annualRevenue) * scenario.benefitMultiplier
  const povMonths = monthNumber(idea.povMonths)
  const enteredDiscountRate = optionalNumber(idea.discountRate)
  const discountRate = enteredDiscountRate !== null && enteredDiscountRate >= 0 ? enteredDiscountRate : null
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
  }

  const totalCapex = assumptions.povCapex + assumptions.scaleCapex
  const budgetHeadroom = assumptions.budget - totalCapex
  const targetAdoption = assumptions.adoption / 100
  const annualBenefitAtMaturity = assumptions.annualBenefit * targetAdoption
  const annualEbitdaAtMaturity = annualBenefitAtMaturity - assumptions.annualOpex
  const series = []
  let cumulative = 0
  let totalRevenue = 0
  let totalSavings = 0
  let totalOpex = 0
  let totalEbitda = 0
  let capexWithinHorizon = 0
  let npv = discountRate === null ? null : 0

  for (let month = 0; month <= decisionRules.horizonMonths; month += 1) {
    const monthsSinceRollout = Math.max(0, month - assumptions.povMonths)
    const rampFraction = Math.min(1, monthsSinceRollout / Math.max(1, assumptions.rampMonths))
    const realisedShare = targetAdoption * rampFraction
    const revenue = annualRevenue * realisedShare / 12
    const savings = annualSavings * realisedShare / 12
    const benefit = revenue + savings
    const recurringOpex = monthsSinceRollout > 0 ? assumptions.annualOpex / 12 : 0
    const povOpex = month === assumptions.povSpendMonth ? assumptions.povOpex : 0
    const implementationOpex = month === assumptions.scaleSpendMonth ? assumptions.implementationOpex : 0
    const opex = recurringOpex + povOpex + implementationOpex
    const ebitda = benefit - opex
    const povCapex = month === assumptions.povSpendMonth ? assumptions.povCapex : 0
    const scaleCapex = month === assumptions.scaleSpendMonth ? assumptions.scaleCapex : 0
    const capex = povCapex + scaleCapex

    const cashReceipts = assumptions.revenueCashLag > 0
      ? series[month - assumptions.revenueCashLag]?.revenue ?? 0
      : revenue
    const cashSavings = savings
    const cashOpex = assumptions.opexCashLag > 0
      ? series[month - assumptions.opexCashLag]?.opex ?? 0
      : opex
    const workingCapital = month === assumptions.workingCapitalMonth ? assumptions.workingCapital : 0
    const otherCashImpact = month === assumptions.otherCashMonth ? assumptions.otherCashImpact : 0
    const cashFlow = cashReceipts + cashSavings - cashOpex - capex - workingCapital + otherCashImpact
    const discountedCashFlow = assumptions.monthlyDiscountRate === null
      ? null
      : cashFlow / (1 + assumptions.monthlyDiscountRate) ** month

    cumulative += cashFlow
    totalRevenue += revenue
    totalSavings += savings
    totalOpex += opex
    totalEbitda += ebitda
    capexWithinHorizon += capex
    if (discountedCashFlow !== null) npv += discountedCashFlow
    series.push({
      month, rampFraction, revenue, savings, benefit, grossBenefit: benefit,
      povOpex, implementationOpex, recurringOpex, opex, ebitda,
      povCapex, scaleCapex, capex, cashReceipts, cashSavings, cashOpex,
      workingCapital, otherCashImpact, cashFlow, cumulative, discountedCashFlow,
    })
  }

  const lastDeficit = series.findLastIndex(point => point.cumulative < -cashTolerance)
  const hasCashActivity = series.some(point => point.cashReceipts || point.cashSavings || point.cashOpex ||
    point.capex || point.workingCapital || point.otherCashImpact)
  const paybackMonth = hasCashActivity ? series[lastDeficit + 1]?.month ?? null : null
  const meetsPaybackHurdle = paybackMonth !== null && paybackMonth <= decisionRules.proceedPaybackMonths
  const netCashFlow = cumulative
  const totalBenefit = totalRevenue + totalSavings
  const totalCosts = capexWithinHorizon + totalOpex
  const roi = totalCosts > 0 ? (totalBenefit - totalCosts) / totalCosts * 100 : null
  const verdict = getVerdict({ budgetHeadroom, paybackMonth, meetsPaybackHurdle, annualEbitdaAtMaturity })

  return {
    assumptions, totalCapex, budgetHeadroom, paybackMonth, meetsPaybackHurdle, netCashFlow, roi, npv,
    annualNetAtMaturity: annualEbitdaAtMaturity, annualEbitdaAtMaturity, annualBenefitAtMaturity,
    totalRevenue, totalSavings, totalBenefit, totalOpex, totalEbitda, capexWithinHorizon, totalCosts, series, verdict,
  }
}

function getVerdict({ budgetHeadroom, paybackMonth, meetsPaybackHurdle, annualEbitdaAtMaturity }) {
  const withinBudget = budgetHeadroom >= -cashTolerance
  const hurdleMonths = decisionRules.proceedPaybackMonths
  const paybackReason = paybackMonth === null
    ? `Sustained payback falls beyond the ${decisionRules.horizonMonths}-month forecast.`
    : `Sustained payback in month ${paybackMonth} ${meetsPaybackHurdle ? 'meets' : 'exceeds'} the ${hurdleMonths}-month hurdle.`
  const reasons = [
    withinBudget
      ? `Projected capex fits the budget with ${formatGBP(Math.max(0, budgetHeadroom))} available.`
      : `Projected capex exceeds the budget by ${formatGBP(-budgetHeadroom)}.`,
    paybackReason,
    `Annual EBITDA impact at full ramp is ${formatGBP(annualEbitdaAtMaturity)}.`,
  ]

  if (!withinBudget || paybackMonth === null || annualEbitdaAtMaturity <= cashTolerance) {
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
