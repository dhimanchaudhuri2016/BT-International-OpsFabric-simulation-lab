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
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : 0
}

export function simulate(idea, scenarioKey = 'base') {
  const scenario = Object.hasOwn(scenarioPresets, scenarioKey) ? scenarioPresets[scenarioKey] : scenarioPresets.base
  const assumptions = {
    budget: nonnegativeNumber(idea.budget),
    povCapex: nonnegativeNumber(idea.povCapex),
    scaleCapex: nonnegativeNumber(idea.scaleCapex) * scenario.scaleCostMultiplier,
    annualBenefit: nonnegativeNumber(idea.annualBenefit) * scenario.benefitMultiplier,
    annualOpex: nonnegativeNumber(idea.annualOpex),
    povMonths: Math.round(nonnegativeNumber(idea.povMonths)),
    adoption: Math.min(100, Math.min(100, nonnegativeNumber(idea.adoption)) * scenario.adoptionMultiplier),
    rampMonths: Math.round(nonnegativeNumber(idea.rampMonths) * scenario.rampMultiplier),
  }

  const totalCapex = assumptions.povCapex + assumptions.scaleCapex
  const budgetHeadroom = assumptions.budget - totalCapex
  const annualBenefitAtMaturity = assumptions.annualBenefit * assumptions.adoption / 100
  const annualNetAtMaturity = annualBenefitAtMaturity - assumptions.annualOpex
  const series = []
  let cumulative = 0
  let totalBenefit = 0
  let totalOpex = 0
  let capexWithinHorizon = 0

  for (let month = 0; month <= decisionRules.horizonMonths; month += 1) {
    const monthsAfterScale = Math.max(0, month - assumptions.povMonths)
    const rampFraction = Math.min(1, monthsAfterScale / Math.max(1, assumptions.rampMonths))
    const benefit = annualBenefitAtMaturity / 12 * rampFraction
    const opex = monthsAfterScale > 0 ? assumptions.annualOpex / 12 : 0
    const pov = month === 0 ? assumptions.povCapex : 0
    const scale = month === assumptions.povMonths ? assumptions.scaleCapex : 0
    const capex = pov + scale
    const cashFlow = benefit - opex - capex

    cumulative += cashFlow
    totalBenefit += benefit
    totalOpex += opex
    capexWithinHorizon += capex
    series.push({ month, cashFlow, cumulative, benefit, opex, capex })
  }

  const lastDeficit = series.findLastIndex(point => point.cumulative < -cashTolerance)
  const paybackPoint = lastDeficit >= 0
    ? series[lastDeficit + 1]
    : series.find(point => point.cumulative > cashTolerance)
  const paybackMonth = paybackPoint?.month ?? null
  const netCashFlow = cumulative
  const totalCosts = capexWithinHorizon + totalOpex
  const roi = totalCosts > 0 ? netCashFlow / totalCosts * 100 : null
  const verdict = getVerdict({ budgetHeadroom, paybackMonth, annualNetAtMaturity })

  return {
    assumptions, totalCapex, budgetHeadroom, paybackMonth, netCashFlow, roi,
    annualNetAtMaturity, annualBenefitAtMaturity, totalBenefit, totalOpex, capexWithinHorizon, totalCosts, series, verdict,
  }
}

function getVerdict({ budgetHeadroom, paybackMonth, annualNetAtMaturity }) {
  const withinBudget = budgetHeadroom >= -cashTolerance
  const reasons = [
    withinBudget
      ? `Projected capex fits the budget with ${formatGBP(Math.max(0, budgetHeadroom))} available.`
      : `Projected capex exceeds the budget by ${formatGBP(-budgetHeadroom)}.`,
    paybackMonth === null
      ? 'The model does not reach payback within 36 months.'
      : `The model reaches payback in month ${paybackMonth}.`,
    `Annual net benefit at modelled adoption is ${formatGBP(annualNetAtMaturity)}.`,
  ]

  if (!withinBudget || paybackMonth === null || annualNetAtMaturity <= cashTolerance) {
    return {
      label: 'Rework investment case',
      tone: 'negative',
      summary: 'Revisit costs and benefits before committing PoV funding.',
      reasons,
    }
  }

  if (paybackMonth > decisionRules.proceedPaybackMonths) {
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
    summary: 'Use the PoV to validate savings, adoption and operating costs before approving scale.',
    reasons,
  }
}
