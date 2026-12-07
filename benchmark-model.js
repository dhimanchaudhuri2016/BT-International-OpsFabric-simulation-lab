import { compileMission } from './mission-content.js'
import { peerEvidence } from './benchmark-peers.js'
import { pricedEvidence } from './benchmark-priced.js'
import { commercialEvidence } from './benchmark-commercial.js'

const catalogue = [...peerEvidence, ...pricedEvidence, ...commercialEvidence]

export const evidenceDate = '7 December 2026'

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

function normalized(text) {
  return ' ' + String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '
}

function keywordHits(keywords, input) {
  return [...new Set(keywords)].filter(keyword => input.includes(normalized(keyword)))
}

function relevance(entry, idea, words) {
  const solutionTerms = keywordHits(entry.keywords, words.solution)
  const problemTerms = keywordHits(entry.keywords, words.problem).filter(term => !solutionTerms.includes(term))
  const category = entry.categories.includes(idea.category)
  const score = 5 * solutionTerms.length + 3 * problemTerms.length + Number(category)
  return { ...entry, solutionTerms, problemTerms, category, score }
}

export function competitorBenchmark(idea) {
  const spec = compileMission(idea)
  const words = {
    solution: normalized(idea.solution),
    problem: normalized([idea.title, idea.problem].join(' ')),
  }
  const ranked = catalogue.map(entry => relevance(entry, idea, words))
    .filter(entry => entry.category || entry.solutionTerms.length || entry.problemTerms.length > 1)
    .sort((first, second) => second.score - first.score || first.vendor.localeCompare(second.vendor, 'en-GB'))
  const peer = ranked.filter(entry => entry.group === 'peer')
  const platform = ranked.filter(entry => entry.group === 'platform')
  const hasFeatureMatch = ranked.some(entry => entry.score > 1)
  const relevant = entries => hasFeatureMatch
    ? entries.filter(entry => entry.score > 1).slice(0, 4)
    : entries.slice(0, 2)
  const offers = [...relevant(peer), ...relevant(platform)]
  const prices = offers.flatMap(offer => (offer.pricing.points ?? []).map((point, index) => ({
    ...point, key: offer.id + '-' + index, vendor: offer.vendor, offer: offer.offer, group: offer.group,
  })))
  const matched = offers.filter(offer => offer.score > 1)
  return {
    offers, prices,
    peerCount: offers.filter(offer => offer.group === 'peer').length,
    publishedCount: offers.filter(offer => offer.pricing.kind === 'published').length,
    matched: matched.length,
    closest: matched.slice().sort((a, b) => b.score - a.score)[0] ?? null,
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
