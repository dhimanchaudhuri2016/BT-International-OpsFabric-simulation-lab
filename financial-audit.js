import { decisionRules, scenarioPresets } from './model.js'

const money = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 4 })
const numericFields = ['benefit', 'opex', 'ebitda', 'pov', 'scale', 'cashFlow']

const financeNote = 'The EBITDA estimate uses recurring operating savings or incremental contribution after direct costs, then deducts any remaining annual operating cost. It excludes interest, taxes, depreciation, amortisation and amounts entered as PoV or scale capex. Finance should verify benefit recognition and whether each cost qualifies as capex. Any amount treated as an operating expense would affect EBITDA.'
const calculationRules = [
  ['Ramp share', 'Months since scale = max(0, month − PoV duration). Ramp share = min(1, months since scale ÷ max(1, rollout ramp months)).'],
  ['Monthly gross benefit', 'Scenario-adjusted annual gross benefit × (target adoption % ÷ 100) × ramp share ÷ 12.'],
  ['Monthly operating cost', 'Annual operating cost ÷ 12 from the month after scale. Zero before then.'],
  ['Monthly EBITDA impact', 'Monthly gross benefit − monthly operating cost.'],
  ['3-year EBITDA impact', 'Sum of monthly EBITDA impact from month 0 through month 36.'],
  ['Annual EBITDA impact at full ramp', 'Scenario-adjusted annual gross benefit × (target adoption % ÷ 100) − annual operating cost.'],
  ['Monthly capex', 'PoV capex is booked at month 0. Scale capex is booked in the month the PoV ends.'],
  ['Monthly net cash flow', 'Monthly EBITDA impact − PoV capex booked − scale capex booked.'],
  ['Cumulative cash flow', 'Sum of monthly cash flows from month 0 through the selected month.'],
  ['Capex budget headroom', 'Capex budget − planned PoV capex − scenario-adjusted scale capex.'],
  ['Payback', 'First month after the last projected negative cash balance. If the balance never goes negative, use the first positive month.'],
  ['3-year ROI', '100 × 3-year net cash flow ÷ total operating costs and capex booked over the same period.'],
]

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function currency(value) {
  return money.format(value)
}

function formatAssumption(value, unit) {
  if (unit === 'GBP') return currency(value)
  if (unit === '%') return number.format(value) + '%'
  return number.format(value) + ' mo.'
}

function scenarioInputs(idea, result, scenarioLabel) {
  const scenario = Object.values(scenarioPresets).find(preset => preset.label === scenarioLabel) ?? scenarioPresets.base
  const { assumptions } = result
  return [
    ['Capex budget', 'GBP', idea.budget, 'Unchanged', assumptions.budget],
    ['PoV capex', 'GBP', idea.povCapex, 'Unchanged', assumptions.povCapex],
    ['Scale capex', 'GBP', idea.scaleCapex, '× ' + scenario.scaleCostMultiplier, assumptions.scaleCapex],
    ['Annual gross benefit at 100% adoption', 'GBP', idea.annualBenefit, '× ' + scenario.benefitMultiplier, assumptions.annualBenefit],
    ['Annual operating cost', 'GBP', idea.annualOpex, 'Unchanged', assumptions.annualOpex],
    ['PoV duration', 'Months', idea.povMonths, 'Unchanged', assumptions.povMonths],
    ['Target adoption', '%', idea.adoption, '× ' + scenario.adoptionMultiplier + ', capped at 100%', assumptions.adoption],
    ['Rollout ramp', 'Months', idea.rampMonths, '× ' + scenario.rampMultiplier + ', rounded to a whole month', assumptions.rampMonths],
  ]
}

function financialLedger(result) {
  const { assumptions } = result
  const months = result.series.map(point => {
    const monthsAfterScale = Math.max(0, point.month - assumptions.povMonths)
    const rampFraction = Math.min(1, monthsAfterScale / Math.max(1, assumptions.rampMonths))
    const pov = point.month === 0 ? assumptions.povCapex : 0
    const scale = point.month === assumptions.povMonths ? assumptions.scaleCapex : 0
    return { ...point, rampFraction, ebitda: point.benefit - point.opex, pov, scale }
  })

  const yearCount = Math.ceil(decisionRules.horizonMonths / 12)
  const years = Array.from({ length: yearCount }, (_, index) => {
    const firstMonth = index === 0 ? 0 : index * 12 + 1
    const lastMonth = Math.min((index + 1) * 12, decisionRules.horizonMonths)
    const points = months.slice(firstMonth, lastMonth + 1)
    const totals = Object.fromEntries(numericFields.map(field => [
      field, points.reduce((total, point) => total + point[field], 0),
    ]))
    return {
      label: 'Year ' + (index + 1),
      firstMonth,
      lastMonth,
      ...totals,
      cumulative: points.at(-1).cumulative,
    }
  })

  return { months, years, ebitda: result.totalBenefit - result.totalOpex }
}

function reportTable(headers, rows, caption) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escapeText(caption)}">
    <table>
      <caption>${escapeText(caption)}</caption>
      <thead><tr>${headers.map(header => '<th scope="col">' + escapeText(header) + '</th>').join('')}</tr></thead>
      <tbody>${rows.map(([first, ...values]) => '<tr><th scope="row">' + escapeText(first) + '</th>' +
        values.map(value => '<td>' + escapeText(value) + '</td>').join('') + '</tr>').join('')}</tbody>
    </table>
  </div>`
}

const ledgerHeadings = ['Gross benefit', 'Operating cost', 'EBITDA impact', 'PoV capex', 'Scale capex', 'Net cash flow', 'Cumulative cash']
const batchCaption = 'Cash and EBITDA by year in GBP'
const ledgerCaption = 'Monthly financial ledger in GBP'

function ledgerValues(point, format) {
  return [...numericFields, 'cumulative'].map(field => format(point[field]))
}

function breakdownRows(result, ebitda) {
  return [
    ['Modelled EBITDA impact over 3 years', ebitda, 'GBP'],
    ['Annual EBITDA impact at full ramp', result.annualNetAtMaturity, 'GBP'],
    ['Net cash flow over 3 years', result.netCashFlow, 'GBP'],
    ['Planned capex', result.totalCapex, 'GBP'],
    ['Capex budget headroom', result.budgetHeadroom, 'GBP'],
    ['Payback', result.paybackMonth, 'Months'],
    ['3-year ROI', result.roi, '%'],
  ]
}

function formatOutput(label, value, unit) {
  if (value !== null) return formatAssumption(value, unit)
  return label === 'Payback' ? 'Beyond model horizon' : 'No projected cost base'
}

export function renderFinancialAudit(idea, result, scenarioLabel) {
  const { months, years, ebitda } = financialLedger(result)
  const inputRows = scenarioInputs(idea, result, scenarioLabel).map(([label, unit, base, adjustment, active]) => [
    label, formatAssumption(base, unit), adjustment, formatAssumption(active, unit),
  ])

  return `
    <article class="card detail-card scenario-card">
      <div class="section-title">
        <div><h2>Financial calculations</h2><p class="section-copy">${escapeText(scenarioLabel)} · ${decisionRules.horizonMonths}-month projection</p></div>
        <button type="button" class="button button--outlined" data-financial-download>Download CSV</button>
      </div>
      <dl class="detail-list">${breakdownRows(result, ebitda).map(([label, value, unit]) =>
        '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(formatOutput(label, value, unit)) + '</dd></div>').join('')}</dl>
      <p class="section-copy">${financeNote}</p>
    </article>
    <article class="card detail-card scenario-card">
      <h2>Yearly financials</h2>
      <p class="section-copy">Year 1 includes the initial PoV spend at month 0. The model calculates totals before rounding figures for display.</p>
      ${reportTable(['Period', 'Months', ...ledgerHeadings], years.map(year => [
        year.label, year.firstMonth + '–' + year.lastMonth, ...ledgerValues(year, currency),
      ]), batchCaption)}
    </article>
    <article class="card detail-card scenario-card">
      <h2>Inputs and scenario adjustments</h2>
      ${reportTable(['Input', 'Base case', 'Scenario adjustment', 'Value used'], inputRows, 'Base inputs and modelled assumptions')}
    </article>
    <article class="card detail-card scenario-card">
      <h2>Calculation rules</h2>
      <dl class="detail-list">${calculationRules.map(([label, rule]) =>
        '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(rule) + '</dd></div>').join('')}</dl>
    </article>
    <details class="card detail-card">
      <summary>Show monthly ledger</summary>
      ${reportTable(['Month', 'Ramp share', ...ledgerHeadings], months.map(point => [
        point.month, number.format(point.rampFraction * 100) + '%', ...ledgerValues(point, currency),
      ]), ledgerCaption)}
    </details>`
}

function csvField(value) {
  if (value == null) return ''
  if (typeof value === 'number') return String(value)
  const text = String(value)
  const safeText = /^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text
  return '"' + safeText.replaceAll('"', '""') + '"'
}

function exportValue(value) {
  return Number(value.toFixed(8))
}

export function downloadFinancialAudit(idea, result, scenarioLabel) {
  const { months, years, ebitda } = financialLedger(result)
  const rows = [
    ['Ops Fabric financial calculations'],
    ['Idea', idea.title],
    ['Scenario', scenarioLabel],
    ['Currency', 'GBP'],
    ['EBITDA basis', financeNote],
    [],
    ['Metric', 'Value', 'Unit'],
    ...breakdownRows(result, ebitda).map(([label, value, unit]) => [
      label, value === null ? formatOutput(label, value, unit) : exportValue(value), unit,
    ]),
    [],
    ['Input', 'Unit', 'Base case', 'Scenario adjustment', 'Value used'],
    ...scenarioInputs(idea, result, scenarioLabel).map(([label, unit, base, adjustment, active]) => [
      label, unit, base, adjustment, exportValue(active),
    ]),
    [],
    ['Metric', 'Calculation'],
    ...calculationRules,
    [],
    ['Year', 'First month', 'Last month', ...ledgerHeadings],
    ...years.map(year => [year.label, year.firstMonth, year.lastMonth, ...ledgerValues(year, exportValue)]),
    [],
    ['Month', 'Ramp share (%)', ...ledgerHeadings],
    ...months.map(point => [point.month, exportValue(point.rampFraction * 100), ...ledgerValues(point, exportValue)]),
  ]
  const csv = rows.map(row => row.map(csvField).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  const fileName = String(idea.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  link.download = (fileName || 'idea') + '-financial-calculations.csv'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
