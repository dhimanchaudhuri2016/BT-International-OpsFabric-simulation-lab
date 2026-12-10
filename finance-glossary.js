const glossary = [
  ['Financial Benefit', [
    ['TLC: Direct Labour', 'Total Labour Cost associated with BT employees, including salaries, employer contributions and other employment-related costs.'],
    ['TLC: Subcontractors (Subcon)', 'Costs associated with subcontracted resources delivering services or activities on behalf of BT.'],
    ['TLC: Agency', 'Costs of temporary workers supplied through recruitment or staffing agencies to support business activities.'],
    ['TLR: Total Labour Resource', 'The number of people or full-time equivalent resources supporting the business, including BT employees, agency workers and subcontractors.'],
    ['Non-TLC Costs', 'Operating costs not directly associated with labour resources, such as travel, property, IT, fleet, software, equipment and other business expenses.'],
    ['GMC: Gross Managed Costs', 'The total operating costs managed by the business, including TLC and Non-TLC costs, before recoveries are deducted.'],
    ['EBITDA', 'Earnings Before Interest, Tax, Depreciation and Amortisation. A measure of operating financial performance. Improvements can come from reducing costs, increasing revenue or improving recoveries.'],
    ['Revenue', 'Income generated from providing products or services to customers. Ideas that increase sales, create new revenue opportunities or protect existing income.'],
    ['Cash', 'The actual money received or paid by the business. Ideas that improve cash flow by increasing receipts, reducing payments or accelerating collections.'],
  ]],
  ['Investment Required', [
    ['CAPEX: Capital Expenditure', 'Investment in assets, technology or infrastructure that delivers benefits over multiple years, rather than being fully expensed immediately.'],
  ]],
  ['Financial Assessment', [
    ['Payback', 'The time it takes for an investment to recover its initial cost through savings or additional cash generated.'],
    ['NPV: Net Present Value', "The value of expected future cash flows, adjusted to today's value, less the initial investment. A positive NPV indicates that an investment is expected to create financial value."],
  ]],
]

const checklist = [
  ['Cost Reduction', 'Does your idea reduce TLC, Non-TLC or Gross Managed Costs?'],
  ['Resource Efficiency', 'Does your idea reduce TLR or improve productivity?'],
  ['Profitability', 'Does your idea improve EBITDA?'],
  ['Investment', 'Does your idea require CAPEX?'],
  ['Revenue Growth', 'Does your idea generate or protect revenue?'],
  ['Cash Improvement', 'Does your idea improve cash flow?'],
  ['Investment Return', 'How quickly will the investment pay back, and does it generate a positive NPV?'],
]

function definitionRows(items) {
  return items.map(([term, definition]) => `<div><dt>${term}</dt><dd>${definition}</dd></div>`).join('')
}

export function renderFinanceGlossary() {
  return `
    ${glossary.map(([group, items]) => `
      <section class="finance-group">
        <h3>${group}</h3>
        <dl class="finance-definitions">${definitionRows(items)}</dl>
      </section>`).join('')}
    <section class="finance-group">
      <h3>Financial impact checklist</h3>
      <dl class="finance-definitions finance-checklist">${definitionRows(checklist)}</dl>
    </section>`
}
