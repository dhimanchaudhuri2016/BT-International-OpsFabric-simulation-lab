import { decisionRules, financeScheduleTypes, normalizeFinanceSchedule, scenarioPresets } from './model.js'
import { renderFinanceGlossary } from './finance-glossary.js'

const { horizonMonths, proceedPaybackMonths } = decisionRules
const money = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 4 })
const roiNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
const notAvailable = '—'

const calculationRules = [
  ['Benefit ramp-up', 'Ramp share = MIN(1, MAX(0, elapsed months since rollout started) ÷ rollout ramp months). Measure elapsed time at the end of each month. A zero-month ramp applies 100% in the first operating month.'],
  ['Monthly gross benefit', '(Annual incremental revenue + annual cost savings) × (target adoption percentage ÷ 100) × ramp share ÷ 12. Enter the annual figures at 100% adoption.'],
  ['Monthly operating cost', 'Add PoV, implementation and other incremental operating expenses when incurred, including dated schedule entries. Add one twelfth of annual recurring expenses each month from the selected recurring expense start.'],
  ['Monthly EBITDA impact', 'Incremental revenue + cost savings − incremental operating expenses. CAPEX, depreciation and amortisation are excluded.'],
  ['3-year EBITDA impact', `Add monthly EBITDA impacts through month ${horizonMonths}, including operating expenses at project start (month 0).`],
  ['Annual EBITDA impact at full ramp', 'Annual incremental revenue and cost savings at target adoption − recurring annual operating expenses.'],
  ['Monthly CAPEX', 'Record qualifying PoV and rollout CAPEX separately in their spend months, including any dated entries for each phase.'],
  ['Monthly net cash flow', 'Cash receipts + cash savings − operating payments − CAPEX − working capital investment + other net cash impact. Apply revenue receipt and operating payment delays. The model counts operating savings as cash savings in the same month. Use working capital entries for changes outside the delays, with positive amounts for investment and negative amounts for release.'],
  ['Cumulative cash flow', 'Add monthly net cash flows from month 0 through the selected month.'],
  ['CAPEX budget headroom', 'Approved CAPEX budget − all forecast qualifying PoV and rollout CAPEX, including dated entries.'],
  ['Payback', `First month when cumulative net cash is non-negative and stays non-negative through month ${horizonMonths}. Payback requires cash activity. The investment hurdle is ${proceedPaybackMonths} months.`],
  ['3-year ROI', '100 × (three-year financial benefits − three-year project costs) ÷ three-year project costs. The model uses recognised incremental revenue and savings as benefits and operating expenses plus CAPEX within the forecast as costs. Confirm the definition with Finance.'],
  ['NPV', `Add discounted monthly net cash flows through month ${horizonMonths}, including month 0 at face value. Divide each month’s cash flow by (1 + the annual discount rate agreed with BT Finance, as a decimal) raised to (month ÷ 12).`],
]

const yearColumns = [
  ['grossBenefit', 'Gross benefit'], ['opex', 'Operating expense'], ['ebitda', 'EBITDA impact'],
  ['capex', 'CAPEX'], ['cashFlow', 'Net cash flow'], ['cumulative', 'Cumulative cash'],
]
const ebitdaColumns = [
  ['revenue', 'Incremental revenue'], ['savings', 'Cost savings'], ['grossBenefit', 'Gross benefit'],
  ['povOpex', 'PoV expense'], ['implementationOpex', 'Implementation expense'], ['otherOpex', 'Other operating expense'], ['recurringOpex', 'Recurring expense'],
  ['opex', 'Total operating expense'], ['ebitda', 'EBITDA impact'],
]
const cashColumns = [
  ['cashReceipts', 'Cash receipts'], ['cashSavings', 'Cash savings'], ['cashOpex', 'Operating payments'],
  ['povCapex', 'PoV CAPEX'], ['scaleCapex', 'Rollout CAPEX'], ['workingCapital', 'Working capital investment'],
  ['otherCashImpact', 'Other net cash impact'], ['cashFlow', 'Net cash flow'],
  ['cumulative', 'Cumulative cash'], ['discountedCashFlow', 'Discounted cash flow'],
]

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function formatValue(value, unit) {
  if (!Number.isFinite(value)) return notAvailable
  if (unit === 'GBP') return money.format(value)
  if (unit === '%') return number.format(value) + '%'
  if (unit === 'Month number') return 'Month ' + number.format(value)
  return number.format(value) + (value === 1 ? ' month' : ' months')
}

function scenarioInputs(idea, { assumptions }, scenarioLabel) {
  const scenario = Object.values(scenarioPresets).find(preset => preset.label === scenarioLabel) ?? scenarioPresets.base
  const rolloutStartMonth = idea.rolloutStartMonth ?? Number(idea.povMonths ?? 0) + 1
  return [
    ['Approved CAPEX budget', 'GBP', idea.budget, '', assumptions.budget],
    ['PoV CAPEX', 'GBP', idea.povCapex, '', assumptions.povCapex],
    ['Rollout CAPEX', 'GBP', idea.scaleCapex, '× ' + scenario.scaleCostMultiplier, assumptions.scaleCapex],
    ['Annual cost savings at 100% adoption', 'GBP', idea.annualBenefit, '× ' + scenario.benefitMultiplier, assumptions.annualSavings],
    ['Annual incremental revenue at 100% adoption', 'GBP', idea.annualRevenue ?? 0, '× ' + scenario.benefitMultiplier, assumptions.annualRevenue],
    ['Annual recurring operating expense', 'GBP', idea.annualOpex, '', assumptions.annualOpex],
    ['PoV operating expense', 'GBP', idea.povOpex ?? 0, '', assumptions.povOpex],
    ['Implementation operating expense', 'GBP', idea.implementationOpex ?? 0, '', assumptions.implementationOpex],
    ['PoV duration', 'Months', idea.povMonths, '', assumptions.povMonths],
    ['First rollout operating month', 'Month number', rolloutStartMonth, '', assumptions.rolloutStartMonth],
    ['First recurring expense month', 'Month number', idea.recurringOpexStartMonth ?? rolloutStartMonth, '', assumptions.recurringOpexStartMonth],
    ['PoV spend', 'Month number', idea.povSpendMonth ?? 0, '', assumptions.povSpendMonth],
    ['Rollout spend', 'Month number', idea.scaleSpendMonth ?? idea.povMonths, '', assumptions.scaleSpendMonth],
    ['Target adoption', '%', idea.adoption, '× ' + scenario.adoptionMultiplier + ', capped at 100%', assumptions.adoption],
    ['Rollout ramp', 'Months', idea.rampMonths, '× ' + scenario.rampMultiplier + ', rounded', assumptions.rampMonths],
    ['Revenue collection lag', 'Months', idea.revenueCashLag ?? 0, '', assumptions.revenueCashLag],
    ['Operating payment lag', 'Months', idea.opexCashLag ?? 0, '', assumptions.opexCashLag],
    ['Working capital investment', 'GBP', idea.workingCapital ?? 0, '', assumptions.workingCapital],
    ['Working capital movement', 'Month number', idea.workingCapitalMonth ?? idea.povMonths, '', assumptions.workingCapitalMonth],
    ['Other net cash impact', 'GBP', idea.otherCashImpact ?? 0, '', assumptions.otherCashImpact],
    ['Other cash impact', 'Month number', idea.otherCashMonth ?? idea.povMonths, '', assumptions.otherCashMonth],
    ['Annual discount rate', '%', idea.discountRate, '', assumptions.discountRate],
  ]
}

const scheduleHeadings = ['Month', 'Scheduled item', 'Base amount', 'Amount used']

function scheduleRows(idea, { assumptions }) {
  const base = normalizeFinanceSchedule(idea.financeSchedule)
  return assumptions.financeSchedule.map(({ month, type, amount }, index) => [
    month, financeScheduleTypes[type], base[index].amount, amount,
  ])
}

function yearlyLedger(months) {
  return Array.from({ length: horizonMonths / 12 }, (_, index) => {
    const firstMonth = index === 0 ? 0 : index * 12 + 1
    const lastMonth = (index + 1) * 12
    const points = months.slice(firstMonth, lastMonth + 1)
    const sums = Object.fromEntries(yearColumns.filter(([field]) => field !== 'cumulative').map(([field]) => [
      field, points.reduce((total, point) => total + point[field], 0),
    ]))
    return {
      label: 'Year ' + (index + 1),
      firstMonth,
      lastMonth,
      ...sums,
      cumulative: points.at(-1).cumulative,
    }
  })
}

function reportTable(headers, rows, caption, ledger = false) {
  return `<div class="table-scroll${ledger ? ' ledger-scroll' : ''}" tabindex="0" role="region" aria-label="${escapeText(caption)}">
    <table>
      <caption>${escapeText(caption)}</caption>
      <thead><tr>${headers.map(header => '<th scope="col">' + escapeText(header) + '</th>').join('')}</tr></thead>
      <tbody>${rows.map(([first, ...values]) => '<tr><th scope="row">' + escapeText(first) + '</th>' +
        values.map(value => '<td>' + escapeText(value) + '</td>').join('') + '</tr>').join('')}</tbody>
    </table>
  </div>`
}

function columnLabels(columns) {
  return columns.map(([, label]) => label)
}

function columnValues(columns, point, format) {
  return columns.map(([field]) => format(point[field]))
}

function paybackStatus(result) {
  if (result.meetsPaybackHurdle) return 'Meets the ' + proceedPaybackMonths + '-month hurdle'
  return 'Misses the ' + proceedPaybackMonths + '-month hurdle'
}

function breakdownRows(result) {
  return [
    ['Annual EBITDA impact at full ramp', result.annualEbitdaAtMaturity, 'GBP'],
    ['3-year gross financial benefits', result.totalBenefit, 'GBP'],
    ['3-year project costs for ROI', result.totalCosts, 'GBP'],
    ['3-year net cash flow', result.netCashFlow, 'GBP'],
    ['Total forecast CAPEX', result.totalCapex, 'GBP'],
    ['CAPEX budget headroom', result.budgetHeadroom, 'GBP'],
  ]
}

function summaryItems(result) {
  return [
    {
      label: 'Payback',
      value: result.paybackMonth == null ? 'Not reached' : formatValue(result.paybackMonth, 'Months'),
      note: paybackStatus(result),
      tone: result.meetsPaybackHurdle ? 'positive' : 'negative',
    },
    {
      label: '3-year EBITDA impact',
      value: formatValue(result.totalEbitda, 'GBP'),
      note: 'Includes PoV and implementation expenses',
      tone: result.totalEbitda < 0 ? 'negative' : '',
    },
    {
      label: '3-year ROI',
      value: result.roi == null ? notAvailable : roiNumber.format(result.roi) + '%',
      note: result.roi == null ? 'No project cost entered' : 'Return on project costs',
      tone: result.roi < 0 ? 'negative' : '',
    },
    {
      label: '3-year NPV',
      value: result.npv == null ? '' : formatValue(result.npv, 'GBP'),
      note: result.npv == null ? '' : 'At ' + formatValue(result.assumptions.discountRate, '%') + ' annual discount rate',
      tone: result.npv < 0 ? 'negative' : '',
      action: result.npv == null ? 'Enter BT discount rate' : '',
    },
  ]
}

function renderSummary(result) {
  return `<dl class="finance-summary-grid">
    ${summaryItems(result).map(({ label, value, note, tone, action }) => `<div>
      <dt>${escapeText(label)}</dt>
      <dd>
        ${value ? '<strong class="finance-number' + (tone ? ' finance-number--' + tone : '') + '">' + escapeText(value) + '</strong>' : ''}
        ${note ? '<p>' + escapeText(note) + '</p>' : ''}
        ${action ? '<button type="button" class="finance-rate-button" data-edit-finance>' + escapeText(action) + '</button>' : ''}
      </dd>
    </div>`).join('')}
  </dl>`
}

function financeFold({ title, hint, icon, className = '', content }) {
  return `
    <details class="card finance-fold${className ? ' ' + className : ''}">
      <summary class="finance-fold-summary">
        <span class="icon-tile" data-icon="${icon}"></span>
        <span><strong>${title}</strong><span class="finance-fold-hint">${hint}</span></span>
        <span class="finance-fold-chevron" data-icon="chevron"></span>
      </summary>
      <div class="finance-fold-body">${content}</div>
    </details>`
}

export function renderFinancialAudit(idea, result, scenarioLabel) {
  const { series } = result
  const years = yearlyLedger(series)
  const valuesInGBP = value => formatValue(value, 'GBP')
  const inputRows = scenarioInputs(idea, result, scenarioLabel).map(([label, unit, base, adjustment, active]) => [
    label, formatValue(base, unit), adjustment || notAvailable, formatValue(active, unit),
  ])
  const datedRows = scheduleRows(idea, result).map(([month, type, base, active]) => [
    month, type, valuesInGBP(base), valuesInGBP(active),
  ])

  return `
    <article class="card detail-card scenario-card finance-summary">
      <div class="section-title">
        <div><h2>Financial summary</h2><p class="section-copy">${escapeText(scenarioLabel)} · ${horizonMonths}-month projection · GBP</p></div>
        <button type="button" class="button button--outlined" data-financial-download>Download CSV</button>
      </div>
      ${renderSummary(result)}
      <dl class="detail-list">${breakdownRows(result).map(([label, value, unit]) =>
        '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(formatValue(value, unit)) + '</dd></div>').join('')}</dl>
    </article>
    <article class="card detail-card scenario-card">
      <h2>Yearly financials</h2>
      <p class="section-copy">Year 1 includes any project spending at month 0. Totals use figures before rounding.</p>
      ${reportTable(['Period', 'Months', ...columnLabels(yearColumns)], years.map(year => [
        year.label, year.firstMonth + '–' + year.lastMonth, ...columnValues(yearColumns, year, valuesInGBP),
      ]), 'Cash and EBITDA by year in GBP', true)}
    </article>
    ${financeFold({
      title: 'Inputs and scenario adjustments',
      hint: 'Compare the figures you entered with the values used in this scenario.',
      icon: 'sliders',
      content: reportTable(['Input', 'Base case', 'Scenario adjustment', 'Value used'], inputRows, 'Base inputs and modelled assumptions')
        + (datedRows.length ? reportTable(scheduleHeadings, datedRows, 'Dated financial schedule in GBP') : ''),
    })}
    ${financeFold({
      title: 'Calculation rules',
      hint: 'See how the model calculates EBITDA, cash flow, payback, ROI and NPV.',
      icon: 'chart',
      content: '<ol class="finance-formulas">' + calculationRules.map(([label, rule]) =>
        '<li><strong>' + escapeText(label) + '</strong><p>' + escapeText(rule) + '</p></li>').join('') + '</ol>',
    })}
    ${financeFold({
      title: 'Monthly ledger',
      hint: 'Trace each month’s EBITDA, cash flows and cumulative balance.',
      icon: 'wallet',
      content: reportTable(['Month', 'Ramp share', ...columnLabels(ebitdaColumns)], series.map(point => [
        point.month, formatValue(point.rampFraction * 100, '%'), ...columnValues(ebitdaColumns, point, valuesInGBP),
      ]), 'Monthly EBITDA ledger in GBP', true)
        + reportTable(['Month', ...columnLabels(cashColumns)], series.map(point => [
          point.month, ...columnValues(cashColumns, point, valuesInGBP),
        ]), 'Monthly cash ledger in GBP', true),
    })}
    ${financeFold({
      title: 'Finance learning glossary',
      hint: 'Learn the financial terms and check where your idea could create value.',
      icon: 'help',
      className: 'finance-glossary',
      content: renderFinanceGlossary(),
    })}`
}

export function csvField(value) {
  if (value == null) return ''
  if (typeof value === 'number') return String(value)
  const text = String(value)
  const safeText = /^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text
  return '"' + safeText.replaceAll('"', '""') + '"'
}

function exportValue(value) {
  return Number.isFinite(value) ? Number(value.toFixed(8)) : null
}

export function downloadFinancialAudit(idea, result, scenarioLabel) {
  const { series } = result
  const years = yearlyLedger(series)
  const outputRows = [
    ['Payback', result.paybackMonth, 'Months', paybackStatus(result)],
    ['3-year EBITDA impact', result.totalEbitda, 'GBP'],
    ['3-year ROI', result.roi, '%', result.roi == null ? 'No project cost entered' : ''],
    ['3-year NPV', result.npv, 'GBP', result.npv == null ? 'Enter the agreed annual BT discount rate' : ''],
    ...breakdownRows(result),
  ]
  const monthlyColumns = [...ebitdaColumns, ...cashColumns]
  const datedRows = scheduleRows(idea, result)
  const rows = [
    ['IMPACT Simulation Lab | Financial calculations'],
    ['Idea', idea.title],
    ['Scenario', scenarioLabel],
    ['Currency', 'GBP'],
    ['Payback hurdle', proceedPaybackMonths, 'Months'],
    [],
    ['Metric', 'Value', 'Unit', 'Note'],
    ...outputRows.map(([label, value, unit, note]) => [label, exportValue(value), unit, note ?? '']),
    [],
    ['Input', 'Unit', 'Base case', 'Scenario adjustment', 'Value used'],
    ...scenarioInputs(idea, result, scenarioLabel).map(([label, unit, base, adjustment, active]) => [
      label, unit, exportValue(base), adjustment, exportValue(active),
    ]),
    ...(datedRows.length ? [[], scheduleHeadings, ...datedRows] : []),
    [],
    ['Metric', 'Calculation'],
    ...calculationRules,
    [],
    ['Year', 'First month', 'Last month', ...columnLabels(yearColumns)],
    ...years.map(year => [year.label, year.firstMonth, year.lastMonth, ...columnValues(yearColumns, year, exportValue)]),
    [],
    ['Month', 'Ramp share (%)', ...columnLabels(monthlyColumns)],
    ...series.map(point => [point.month, exportValue(point.rampFraction * 100), ...columnValues(monthlyColumns, point, exportValue)]),
  ]
  const csv = rows.map(row => row.map(csvField).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  const fileName = String(idea.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  link.download = 'impact-' + (fileName || 'idea') + '-financial-calculations.csv'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
