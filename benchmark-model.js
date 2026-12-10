import { compileMission } from './mission-content.js'
import { peerEvidence } from './benchmark-peers.js'
import { pricedEvidence } from './benchmark-priced.js'
import { commercialEvidence } from './benchmark-commercial.js'
import { additionalEvidence } from './benchmark-additional.js'

const catalogue = [...peerEvidence, ...pricedEvidence, ...commercialEvidence, ...additionalEvidence]

export const evidenceDate = '10 December 2026'

const fitByDomain = {
  identity: {
    angle: 'Prove recovery across customer and corporate access',
    context: 'Identity controls are available as software and as managed services. A BT International case could stand out on how quickly a verified owner regains access across the applications and identity providers in scope.',
    test: 'Measure time to contain a suspect session, time to restore legitimate access, and repeat incidents against the same baseline.',
  },
  endpoint: {
    angle: 'Prove an end-to-end managed response',
    context: 'Endpoint tools can detect and contain alerts. The opportunity is to show who investigates, who owns recovery, and what happens on the endpoints the deployment cannot easily reach.',
    test: 'Measure investigation time, containment coverage, service interruption, and recovery across a representative device estate.',
  },
  availability: {
    angle: 'Prove availability during disruption',
    context: 'Traffic protection is already a purchasable capability. A managed BT International offer could compete on whole-service recovery, cross-provider accountability, and the impact on legitimate traffic.',
    test: 'Compare service availability, time to mitigation, and false blocking under the same synthetic load and covered endpoints.',
  },
  'data-exposure': {
    angle: 'Prove containment with usable access',
    context: 'Comparable tools cover data controls and access policy. A BT International offer could compete on coordinating the response and restoring approved access across the customer estate.',
    test: 'Measure verified reduction in exposure, review effort, time to restore approved access, and platform coverage.',
  },
  security: {
    angle: 'Prove response ownership across the estate',
    context: 'Managed security peers and tools address different portions of the problem. A BT International offer could compete on a joined-up response with measurable ownership and restoration across providers.',
    test: 'Measure detection, containment and restoration times, escalation ownership, and the service impact during matched exercises.',
  },
  network: {
    angle: 'Prove earlier detection across the managed network',
    context: 'Network visibility and assurance are established capabilities. A BT International case could compete on end-to-end incident ownership and earlier warning across the networks, devices, and services in scope.',
    test: 'Compare lead time before customer impact, false alerts, time to restoration, and supported network and service coverage.',
  },
  capacity: {
    angle: 'Prove capacity gains under the same peak load',
    context: 'Network peers can supply capacity and tools can expose bottlenecks. The BT International proposal needs evidence that its intervention protects the customer’s critical traffic and lowers delivery friction.',
    test: 'Measure peak utilisation, affected applications, latency, and time to activate capacity for an equivalent bandwidth, route and SLA.',
  },
  handoffs: {
    angle: 'Prove that the customer keeps context across handoffs',
    context: 'Contact-centre platforms already route and manage interactions. A BT International proposal could stand out if managed delivery improves resolution across existing tools and third-party teams.',
    test: 'Compare repeat contact, transfer count, time to resolution, and percentage of handoffs that preserve useful context.',
  },
  activation: {
    angle: 'Prove faster activation across dependencies',
    context: 'Workflow and telecom peers support service activation. The proposal could stand out if it handles partner exceptions, avoids repeat work, and provides a credible cutover commitment.',
    test: 'Measure lead time from order to activation, failed cutovers, and rework across equivalent service types and carrier dependencies.',
  },
  continuity: {
    angle: 'Prove recovery for the full service',
    context: 'Backup products and managed recovery services have different scopes. The BT International opportunity is to show that the customer-facing service can recover with measurable downtime across dependencies.',
    test: 'Compare recovery time and data loss against matched workload size, dependency coverage, recovery tests, and support.',
  },
  commercial: {
    angle: 'Prove realised savings and explain the variance',
    context: 'Cost tools surface spend and commercial services help reconcile it. A BT International case could stand out if a customer can verify the saving, preserve the service level, and assign ownership.',
    test: 'Track reconciled spend, realised savings, service outcomes, and staff effort for the same in-scope usage and supplier terms.',
  },
  custom: {
    angle: 'Identify the alternative the customer would actually choose',
    context: 'Start with the public offers that match the submitted capability or operating area. Confirm the customer’s buyer, use case, and required service coverage before drawing a positioning conclusion.',
    test: 'Compare the proposed result on a matched customer case and price the same deliverables, support, integration, and volume.',
  },
}

const broadTerms = new Set([
  'activation', 'automation', 'bandwidth', 'capacity', 'chat', 'cloud', 'connectivity',
  'contact center', 'contact centre', 'customer experience', 'customer service', 'customer support', 'email',
  'handoff', 'identity', 'monitoring', 'observability', 'orchestration', 'portal',
  'provisioning', 'resilience', 'restore', 'routing', 'voice', 'workflow',
])
const stopWords = new Set(
  'about across add after all also always among and apply are before being both bring business but can cannot cause change could deploy detected develop does down during each even every first for from further give had has have having help here how improve increase install into may might more most much need new now offer often once only other ours out over own people proposed quicker reduce same set should some still such system team than that the their them then there these they thing this those through time today together under use used user very want was were what when where which while will with within work would year you your'.split(' '),
)

function tokenKey(word) {
  const key = word.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/centre$/, 'center').replace(/isation$/, 'ization').replace(/ising$/, 'izing')
  if (key.length < 4 || /(?:ddos|ss|us|ics|ops|aas|ware)$/.test(key)) return key
  if (key.endsWith('ies')) return key.slice(0, -3) + 'y'
  if (/(?:ches|shes|xes|sses)$/.test(key)) return key.slice(0, -2)
  return key.endsWith('s') ? key.slice(0, -1) : key
}

function words(text) {
  return Array.from(String(text ?? '').matchAll(/[\p{L}\p{N}]+/gu), match => ({
    word: match[0], key: tokenKey(match[0]), start: match.index, end: match.index + match[0].length,
  }))
}

function keywordPattern(label) {
  const keys = words(label).map(word => word.key)
  return { key: keys.join(' '), keys, broad: broadTerms.has(label), label }
}

const indexedOffers = catalogue.map(offer => ({
  ...offer, patterns: [...new Map(offer.keywords.map(label => {
    const pattern = keywordPattern(label)
    return [pattern.key, pattern]
  })).values()],
}))
const frequencies = new Map()
for (const offer of indexedOffers) {
  for (const pattern of offer.patterns) frequencies.set(pattern.key, (frequencies.get(pattern.key) ?? 0) + 1)
}

function keywordsIn(field, patterns) {
  const tokens = words(field)
  const bySpecificity = patterns.slice().sort((a, b) => b.keys.length - a.keys.length)
  const matched = []
  const covered = new Set()
  for (const pattern of bySpecificity) {
    const position = tokens.findIndex((_token, index) => pattern.keys.every(
      (key, offset) => tokens[index + offset]?.key === key && !covered.has(index + offset),
    ))
    if (position < 0) continue
    const last = position + pattern.keys.length - 1
    for (let index = position; index <= last; index += 1) covered.add(index)
    const term = field.slice(tokens[position].start, tokens[last].end)
    const weight = pattern.broad ? 1 : 3 + pattern.keys.length + 1 / frequencies.get(pattern.key)
    matched.push({ key: pattern.key, term, weight, specific: !pattern.broad })
  }
  return matched.sort((first, second) => second.weight - first.weight)
}

function relevance({ patterns, ...offer }, idea) {
  const problemTerms = keywordsIn(String(idea.problem ?? ''), patterns)
  const solutionTerms = keywordsIn(String(idea.solution ?? ''), patterns)
  const category = offer.categories.includes(idea.category)
  const score = 1.2 * strength(solutionTerms) + strength(problemTerms) + Number(category) / 4
  const problemFit = problemTerms.some(term => term.specific)
  const solutionFit = solutionTerms.some(term => term.specific)
  const specific = problemFit || solutionFit
  const baseline = problemFit && solutionFit
  return { ...offer, problemTerms, solutionTerms, category, score, specific, baseline }
}

function strength(matches) {
  return matches.slice(0, 3).reduce((sum, term, index) => sum + term.weight / (index + 1), 0)
}

function fieldTerms(field, offers, name) {
  const matched = offers.flatMap(offer => offer[name]).sort((a, b) => b.weight - a.weight)
  const wanted = new Map()
  for (const { key, term } of matched) {
    const represented = [...wanted.keys()].some(phrase => ` ${phrase} `.includes(` ${key} `))
    if (!represented) wanted.set(key, term)
    if (wanted.size === 6) break
  }
  if (wanted.size) return [...wanted.values()]

  for (const { key, word } of words(field)) {
    if (wanted.size >= 4) break
    if (key.length >= 3 && !stopWords.has(key) && !/^\d+$/.test(key)) wanted.set(key, word)
  }
  return [...wanted.values()]
}

export function competitorBenchmark(idea) {
  const spec = compileMission(idea)
  const ranked = indexedOffers.map(entry => relevance(entry, idea))
    .filter(entry => entry.specific || (entry.category && (entry.problemTerms.length || entry.solutionTerms.length)) ||
      (entry.problemTerms.length > 0 && entry.solutionTerms.length > 0))
    .sort((first, second) => Number(second.baseline) - Number(first.baseline) || Number(second.specific) - Number(first.specific) ||
      second.score - first.score || first.vendor.localeCompare(second.vendor, 'en-GB'))
  const groups = ['peer', 'platform'].flatMap(group => ranked.filter(offer => offer.group === group).slice(0, 4))
  const offers = ranked.filter(offer => groups.includes(offer))
  const prices = offers.flatMap(offer => (offer.pricing.points ?? []).map((point, index) => ({
    ...point, key: offer.id + '-' + index, vendor: offer.vendor, offer: offer.offer, group: offer.group, baseline: offer.baseline,
  })))
  const matched = offers.filter(offer => offer.baseline)
  return {
    offers, prices,
    keywords: {
      problem: fieldTerms(idea.problem, ranked, 'problemTerms'),
      solution: fieldTerms(idea.solution, ranked, 'solutionTerms'),
    },
    peerCount: offers.filter(offer => offer.group === 'peer').length,
    publishedCount: offers.filter(offer => offer.pricing.kind === 'published').length,
    matched: matched.length,
    closest: matched[0] ?? null,
    fit: matched.length ? (fitByDomain[spec.id] ?? fitByDomain.custom) : fitByDomain.custom,
  }
}

export function unitPrice(amount, currency) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency, currencyDisplay: 'code',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 4,
  }).format(amount)
}

export function priceGap(proposed, reference) {
  const amount = Number(proposed)
  if (String(proposed ?? '').trim() === '' || !Number.isFinite(amount) || amount < 0 || !reference) return null
  const difference = Math.round((amount - reference.amount) * 10000) / 10000
  return {
    difference,
    changePercent: reference.amount > 0 ? Math.abs(difference / reference.amount * 100) : null,
  }
}
