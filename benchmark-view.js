import { competitorBenchmark, evidenceDate, priceGap, unitPrice } from './benchmark-model.js'

const filters = { all: 'All offers', peer: 'Telco peers', platform: 'Technology alternatives' }
const storagePrefix = 'ops-fabric-benchmark-price-v1:'

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function sourceLink(source, label = source?.label) {
  if (!source?.url?.startsWith('https://')) return ''
  return '<a class="ci-source" href="' + safe(source.url) + '" target="_blank" rel="noopener noreferrer">' + safe(label) + '</a>'
}

function titleForGroup(group) {
  return group === 'peer' ? 'Telco peer' : 'Platform alternative'
}

function priceKind(pricing) {
  if (pricing.kind === 'published') return 'Public list price'
  if (pricing.kind === 'metered') return 'Usage pricing'
  return pricing.kind === 'quote' ? 'Supplier quote' : 'Price unlisted'
}

function priceAmount(point) {
  return unitPrice(point.amount, point.currency) + ' / ' + point.unit
}

function kpi(value, label, note) {
  return `<article class="ci-kpi"><span>${safe(label)}</span><strong>${value}</strong><p>${safe(note)}</p></article>`
}

function keywords({ keywords, matched, offers }) {
  return `<article class="ci-card ci-keywords">
    <div class="ci-head"><div><h3>How your idea was matched</h3><p>The benchmark checks both fields against public supplier evidence.</p></div></div>
    <dl class="ci-keyword-grid">
      ${Object.entries(keywords).map(([field, terms]) => `<div><dt>${field === 'problem' ? 'Problem keywords' : 'Solution keywords'}</dt>
        <dd>${terms.length ? `<ul>${terms.map(term => '<li>' + safe(term) + '</li>').join('')}</ul>` : 'No specific keywords identified'}</dd></div>`).join('')}
    </dl>
    ${matched === 0 ? `<div class="ci-baseline-empty"><strong>No market baseline available</strong>
      <p>The reviewed sources contain no offer that matches specific terms from both your problem and solution.${offers.length ? ' The offers below are related references.' : ''}</p></div>` : ''}
  </article>`
}

function position(report) {
  const { fit, closest } = report
  return `<article class="ci-card ci-position">
    <div class="ci-head"><div><h3>Where your idea could stand</h3><p>Positioning to test in the PoV</p></div></div>
    <strong>${safe(fit.angle)}</strong><p>${safe(fit.context)}</p>
    <dl class="ci-position-rows">
      ${closest ? `<div><dt>Closest documented offer</dt><dd>${safe(closest.vendor + ' ' + closest.offer)} · ${safe(closest.coverage[0] ?? '')}
        ${sourceLink(closest.sources[0], 'Capability source')}</dd></div>` : ''}
      <div><dt>What to measure</dt><dd>${safe(fit.test)}</dd></div>
    </dl>
  </article>`
}

function pricePanel(prices) {
  return `<article class="ci-card ci-price-panel">
    <div class="ci-head"><div><h3>Check a proposed price</h3><p>Use the same unit, market, and commitment as the published offer.</p></div></div>
    ${prices.length ? `<form class="ci-price-form" data-ci-price-form>
      <label>Published reference<select name="reference" aria-describedby="ci-price-terms" required>
        ${prices.map(point => `<option value="${safe(point.key)}">${safe(point.vendor + ' · ' + point.tier + ' · ' + priceAmount(point) + (point.baseline ? '' : ' · Related offer'))}</option>`).join('')}
      </select></label>
      <p class="ci-cell-note" id="ci-price-terms" data-ci-terms></p>
      <label><span data-ci-amount-label>Proposed price</span><input name="amount" type="number" min="0" max="1000000000000" step="any" inputmode="decimal" placeholder="Enter a price" required></label>
      <button class="button button--primary" type="submit">Compare price</button>
    </form><output class="ci-price-result" aria-live="polite" data-ci-result></output>`
    : `<p class="ci-empty">The reviewed sources give no comparable numeric price. Match service coverage, SLA, and term when you have a tariff or supplier quote.</p>`}
  </article>`
}

function rowPrices(offer) {
  const { pricing } = offer
  const points = pricing.points ?? []
  return `<span class="ci-tag" data-price="${pricing.kind}">${priceKind(pricing)}</span>
    ${points.map(point => `<div class="ci-price">
      <strong>${safe(priceAmount(point))}</strong><small>${safe(point.tier + ' · ' + point.region)}</small><small class="ci-tier-terms">${safe(point.terms.split('. ')[0])}</small>
    </div>`).join('')}
    <p class="ci-cell-note">${safe(pricing.note)}</p>`
}

function matchDetails(offer) {
  const scope = offer.baseline ? 'Problem and solution match' : 'Related reference'
  return `<span class="ci-match-scope">${scope}</span>
    ${[['Problem', offer.problemTerms], ['Solution', offer.solutionTerms]].map(([field, matches]) =>
      matches.length ? `<span class="ci-cell-note"><strong>${field}</strong> ${matches.slice(0, 4).map(item => safe(item.term)).join(', ')}</span>` : '').join('')}`
}

function comparison(offers) {
  if (!offers.length) return '<p class="ci-empty">The evidence set has no offer for this selection.</p>'
  return `<div class="table-scroll ci-table-wrap" role="region" aria-label="Competitive offers" tabindex="0">
    <table class="ci-table">
      <thead><tr><th scope="col">Provider and offer</th><th scope="col">What they offer</th><th scope="col">Published price basis</th><th scope="col">Implication for BT International</th></tr></thead>
      <tbody>${offers.map(offer => `<tr>
        <th scope="row"><span class="ci-vendor">${safe(offer.vendor)}</span><span class="ci-offer">${safe(offer.offer)}</span>
          <span class="ci-tag" data-market="${offer.group}">${titleForGroup(offer.group)}</span>${matchDetails(offer)}</th>
        <td><p>${safe(offer.summary)}</p><ul class="ci-coverage">${offer.coverage.slice(0, 3).map(item => '<li>' + safe(item) + '</li>').join('')}</ul>
          ${sourceLink(offer.sources[0], 'Capability source')}</td>
        <td>${rowPrices(offer)}${sourceLink(offer.pricing.source, 'Pricing source')}</td>
        <td><p>${safe(offer.marketInsight)}</p><p class="ci-cell-note"><strong>PoV comparison</strong> ${safe(offer.compare)}</p></td>
      </tr>`).join('')}</tbody>
    </table>
  </div>`
}

function evidence(offers) {
  return offers.map(offer => {
    const links = [...offer.sources]
    if (offer.pricing.source) links.push(offer.pricing.source)
    for (const point of offer.pricing.points ?? []) {
      if (point.url) links.push({ label: 'Pricing · ' + point.tier, url: point.url })
    }
    const unique = Array.from(new Map(links.map(source => [source.url, source])).values())
    return `<details class="ci-entry"><summary>${safe(offer.vendor + ' · ' + offer.offer)}</summary>
      <div>${matchDetails(offer)}</div>
      <ul>${(offer.pricing.points ?? []).map(point => '<li>' + safe(priceAmount(point) + ' · ' + point.tier + ' · ' + point.region + '. ' + point.terms) + '</li>').join('')}</ul>
      <p>${unique.map(source => sourceLink(source)).join(' ')}</p>
    </details>`
  }).join('')
}

function markup(report) {
  return `<div class="ci-report">
    <header class="ci-hero">
      <div><span class="ci-kicker"><span data-icon="chart"></span> Market evidence</span><h2>Competitive benchmark</h2>
        <p>See what suppliers offer for this idea, how they price it, and where BT International could compete.</p></div>
      <div class="ci-snapshot"><span>Catalogue updated</span><strong>${evidenceDate}</strong></div>
    </header>
    ${keywords(report)}
    ${report.offers.length ? `<div class="ci-kpis">
      ${kpi(report.matched, 'Comparable offers', 'Specific keywords from both fields')}
      ${kpi(report.peerCount, 'Telco peers', 'Direct service and managed-offer references')}
      ${kpi(report.publishedCount, 'Offers with public prices', 'Native currency and plan terms')}
    </div>
    <article class="ci-card ci-comparison">
      <div class="ci-head"><div><h3>Compare offers</h3><p>Supplier product claims, public tariff points, and PoV comparisons</p></div>
        <div class="ci-controls" role="group" aria-label="Filter competitor offers">
          ${Object.entries(filters).map(([filter, label]) => `<button type="button" class="button" data-ci-filter="${filter}" aria-pressed="${filter === 'all'}">${label}</button>`).join('')}
        </div>
      </div>
      <div data-ci-comparison>${comparison(report.offers)}</div>
    </article>
    <div class="ci-workbench">${position(report)}${pricePanel(report.prices)}</div>
    <section class="ci-card ci-evidence"><div class="ci-head"><div><h3>Evidence and pricing terms</h3><p>Open the provider records behind the comparison.</p></div></div>
      ${evidence(report.offers)}</section>` : ''}
    <p class="ci-method">The benchmark searches a catalogue of reviewed supplier pages. Keyword matches identify possible comparisons. Public prices cover the stated market, plan, and billing term.</p>
  </div>`
}

function readPrice(id) {
  try { return JSON.parse(localStorage.getItem(storagePrefix + id) ?? 'null') } catch { return null }
}

export function mountCompetitorBenchmark(root, idea, ideaId, paintIcons) {
  const report = competitorBenchmark(idea)
  root.innerHTML = markup(report)
  paintIcons(root)

  root.onclick = event => {
    const button = event.target.closest('[data-ci-filter]')
    if (!button) return
    const filter = button.dataset.ciFilter
    for (const option of root.querySelectorAll('[data-ci-filter]')) {
      option.setAttribute('aria-pressed', String(option === button))
    }
    const offers = filter === 'all' ? report.offers : report.offers.filter(offer => offer.group === filter)
    root.querySelector('[data-ci-comparison]').innerHTML = comparison(offers)
  }

  const form = root.querySelector('[data-ci-price-form]')
  if (!form) return
  const reference = form.elements.reference
  const amount = form.elements.amount
  const terms = root.querySelector('[data-ci-terms]')
  const result = root.querySelector('[data-ci-result]')
  const selected = () => report.prices.find(point => point.key === reference.value)
  const displayContext = () => {
    const point = selected()
    root.querySelector('[data-ci-amount-label]').textContent = 'Proposed price (' + point.currency + ' / ' + point.unit + ')'
    terms.textContent = priceAmount(point) + ' · ' + point.region + ' · ' + point.terms
      + (point.baseline ? '' : ' This price is for a related offer.')
  }

  function compare(save = true) {
    const point = selected()
    const position = priceGap(amount.value, point)
    if (!position) {
      result.textContent = ''
      return
    }
    const { difference, changePercent } = position
    const gap = difference === 0 ? 'Matches the listed unit price.'
      : unitPrice(Math.abs(difference), point.currency) + ' ' + (difference < 0 ? 'below' : 'above') + ' the listed unit price' +
        (changePercent == null ? '.' : ' (' + changePercent.toLocaleString('en-GB', { maximumFractionDigits: 1 }) + '%).')
    result.textContent = gap + ' Reference: ' + point.vendor + ' ' + point.tier + ', ' + priceAmount(point) + '.'
    if (save) {
      try { localStorage.setItem(storagePrefix + ideaId, JSON.stringify({ key: point.key, amount: amount.value })) } catch {}
    }
  }

  const saved = readPrice(ideaId)
  if (saved && report.prices.some(point => point.key === saved.key)) {
    reference.value = saved.key
    amount.value = saved.amount
    compare(false)
  }
  displayContext()
  reference.onchange = () => {
    amount.value = ''
    result.textContent = ''
    displayContext()
    try { localStorage.removeItem(storagePrefix + ideaId) } catch {}
  }
  amount.oninput = () => { result.textContent = '' }
  form.onsubmit = event => {
    event.preventDefault()
    compare()
  }
}
