const pressure = (id, title, detail, every, arrivalDelta = 0, capacityDelta = 0, stockQuoteDelta = 0, deadlineDelta = 0) =>
  ({ id, title, detail, every, arrivalDelta, capacityDelta, stockQuoteDelta, deadlineDelta })

const profiles = [
  {
    id: 'network-assurance', label: 'Network degradation', description: 'Investigate technical signals while service performance deteriorates.',
    environment: 'Network assurance desk', workLabel: 'network work orders',
    workNames: ['Packet loss investigation', 'Telemetry correlation', 'Voice path degradation', 'Service restoration'],
    signals: [/packet loss|jitter|interface alarm|link degradation/, /network (?:degrad|incident)\w*|service degradation|loss signature/, /fault isolation|telemetry|outage detection/],
    demand: [0, -1, 0],
    trigger: 'A customer path shows intermittent degradation and the teams have incomplete evidence about the affected service.',
    success: 'Identify the affected service and contain the issue before the customer misses its service threshold.',
    events: [
      pressure('maintenance-overlap', 'Maintenance overlap', 'A planned change creates a similar alert and limits staffed capacity.', 5, 1, -3),
      pressure('loss-cluster', 'Loss reports cluster', 'Several sites report the same symptom in a short window.', 7, 2, 0, 0, -1),
    ],
  },
  {
    id: 'service-assurance', label: 'Service assurance and SLA risk', description: 'Verify customer impact when monitors and suppliers disagree about service levels.',
    environment: 'Service assurance desk', workLabel: 'assurance cases',
    workNames: ['SLA warning investigation', 'Supplier timestamp conflict', 'Customer impact check', 'Service scope validation'],
    signals: [/sla (?:breach|risk|warning)|service.level breach|service assurance/, /supplier timestamps?|conflicting monitors?|service.level agreements?/, /(?:measured|reported) service impact|provider disagreement/],
    demand: [0, -1, 0],
    trigger: 'An SLA monitor and the customer’s service test show conflicting results.',
    success: 'Confirm customer impact and give a verified update within the service response window.',
    events: [
      pressure('sla-window', 'SLA response window closes', 'Reports arrive late in the measurement window and give the teams less time to verify impact.', 4, 1, 0, 0, -1),
      pressure('supplier-disagreement', 'Suppliers report different breach times', 'Independent verification diverts some of the staffed capacity.', 7, 2, -3),
    ],
  },
  {
    id: 'network-capacity', label: 'Capacity contention', description: 'Handle time-sensitive transfers and service traffic competing for the same resources.',
    environment: 'Network capacity desk', workLabel: 'capacity requests',
    workNames: ['Peak-hour capacity request', 'Transfer deadline at risk', 'Shared circuit headroom', 'Traffic policy exception'],
    signals: [/bandwidth|congest\w*|saturat\w*|overutili[sz]\w*/, /shared links?|capacity shortage|link capacity|network capacity|peak traffic/, /throughput bottleneck|link utilisation|link utilization/],
    demand: [0, 0, 1],
    trigger: 'Peak demand rises while a customer needs to complete a time-sensitive transfer on shared capacity.',
    success: 'Complete priority work while keeping enough capacity for other critical traffic.',
    events: [
      pressure('transfer-overlap', 'Large transfers overlap', 'Two time-sensitive transfers compete for shared capacity.', 4, 2, 0, 20),
      pressure('standby-headroom', 'Standby headroom narrows', 'The alternate path can handle less work than planned.', 7, 0, -5, 0, -1),
    ],
  },
  {
    id: 'service-continuity', label: 'Service continuity', description: 'Preserve or restore critical service when a dependency drops out.',
    environment: 'Continuity and restoration desk', workLabel: 'continuity cases',
    workNames: ['Primary path outage', 'Recovery queue', 'Backup readiness check', 'Priority workload restoration'],
    signals: [/single point of failure|disaster recovery|business continuity/, /failover|backup path|extended outage|service interruption/, /resilien\w*|redundan\w*|lost connectivity/],
    demand: [-1, -1, 1],
    trigger: 'A shared dependency drops out and the teams must prioritise work that needs a reliable fallback.',
    success: 'Restore the critical workload safely and show how long the fallback can sustain it.',
    events: [
      pressure('primary-outage', 'Primary dependency unavailable', 'Operational capacity falls before a recovery decision can be made.', 4, 1, -7, 0, -1),
      pressure('recovery-overlap', 'Recovery requests queue', 'More affected teams need restoration in the same window.', 7, 3, -2),
    ],
  },
  {
    id: 'incident-routing', label: 'Queue and ownership friction', description: 'Resolve duplicate tickets, unclear ownership and work that stalls between queues.',
    environment: 'Incident ownership desk', workLabel: 'incident tickets',
    workNames: ['Duplicate incident review', 'Owner assignment', 'Cross-queue handoff', 'Priority triage'],
    signals: [/(?:duplicate|repeat|unassigned|misrouted) (?:tickets?|incidents?|cases?)/, /ticket triage|incident queue|ticket queues?|multiple queues/, /unclear ownership|no clear owner|manual ticket routing|alarm correlation/],
    demand: [1, 0, -1],
    trigger: 'Related reports arrive in different queues and the teams are not sure which desk owns the response.',
    success: 'Give each incident an accountable owner while preserving the original records.',
    events: [
      pressure('ticket-burst', 'Incident reports spike', 'One service issue creates overlapping reports across multiple queues.', 4, 3),
      pressure('supplier-references', 'Missing supplier references', 'A supplier handoff arrives with incomplete identifiers.', 7, 1, -2, 0, -1),
    ],
  },
  {
    id: 'customer-handoffs', label: 'Customer contact and handoffs', description: 'Keep service cases moving when customers repeat requests across channels.',
    environment: 'Customer support desk', workLabel: 'customer cases',
    workNames: ['Repeat customer contact', 'Cross-channel case', 'Callback request', 'Escalated enquiry'],
    signals: [/repeat contacts?|customer effort|contact cent(?:re|er)|callback/, /repeat\w* (?:their |the )?(?:details|request)|repeated contact|customer journey/, /support queues?|chat|customer handoffs?|cross.channel/],
    demand: [1, 0, 0],
    trigger: 'A customer contacts a second support channel while the original request is still open.',
    success: 'Keep the case history and resolve the request without making the customer start again.',
    events: [
      pressure('callback-spike', 'Callbacks and contacts peak', 'More customers return for updates during the same shift.', 4, 3, -2),
      pressure('second-channel', 'Second-channel burst', 'One channel temporarily sends its backlog to another.', 7, 2, 0, 0, -1),
    ],
  },
  {
    id: 'service-activation', label: 'Service delivery and activation', description: 'Recover orders held by dependencies, cutover checks or late supplier responses.',
    environment: 'Provisioning and activation desk', workLabel: 'service orders',
    workNames: ['Enterprise activation', 'Supplier acknowledgement', 'Inventory reconciliation', 'Cutover exception'],
    signals: [/provision\w*|activat\w*|cutover|service delivery/, /supplier handoffs?|late acknowledgement|order exceptions?/, /service orders?|inventory reservation|missed appointments?/],
    demand: [0, 0, 1],
    trigger: 'An enterprise order is marked ready while the supplier reports that a prerequisite is still missing.',
    success: 'Recover the activation without creating duplicate work or losing the customer commitment.',
    events: [
      pressure('supplier-capacity', 'Supplier appointment shortage', 'The team has to reschedule crowded activation windows.', 5, 2, -3),
      pressure('supplier-price', 'Supplier input cost increases', 'Extra validation and rescheduling increase the cost of external inputs.', 7, 0, 0, 35),
    ],
  },
  {
    id: 'commercial-cost', label: 'Cost and supply exposure', description: 'Resolve cost variances and decide where to absorb, avoid or recover input costs.',
    environment: 'Commercial control desk', workLabel: 'cost cases',
    workNames: ['Forecast variance', 'Supplier credit claim', 'Cost allocation', 'Savings verification'],
    signals: [/cost variance|cost allocation|uncontrolled spend|overspend\w*|supplier rates?/, /invoice|reconcil\w*|credit note|cost transpar\w*/, /pricing exposure|input costs?|unattributed spend/],
    demand: [-1, 1, 1],
    trigger: 'The spend review shows a variance and the teams need to trace it to usage and a responsible owner.',
    success: 'Verify the cause, reconcile the financial impact and preserve agreed service levels.',
    events: [
      pressure('spot-price-variance', 'Spot input prices rise', 'The next supply order costs more to procure.', 4, 0, 0, 45),
      pressure('reconciliation-queue', 'Supplier credits arrive late', 'Part of the apparent saving needs a second reconciliation.', 7, 2, 0, 15),
    ],
  },
  {
    id: 'general-workflow', label: 'Custom work environment', description: 'Represent the submitted problem using ordinary work cases and explicit operating assumptions.',
    environment: 'Service workflow desk', workLabel: 'work cases',
    workNames: ['Urgent request', 'Workflow exception', 'Ownership handoff', 'Case validation'],
    signals: [], demand: [0, 0, 0],
    trigger: 'The problem described in the submission appears on a live work case.',
    success: 'Handle representative work and decide whether it meets the submitted objective.',
    events: [
      pressure('intake-peak', 'Intake rises', 'More cases arrive in a short period than an ordinary week.', 5, 2),
      pressure('resource-window', 'Staffed window narrows', 'A smaller crew has to manage a normal intake.', 7, 0, -3),
    ],
  },
]

const mechanism = (id, label, signals, strength, kpi, detail) => ({
  id, label, signals, description: detail, effect: { type: id, strength, kpi, detail },
})

const interventions = [
  mechanism('early-warning', 'Earlier detection', [[4, /predict\w*|early warn\w*|advance alert|proactive monitor\w*/], [3, /anomaly detect\w*|detect anomalies|detect degradation|leading indicators?/], [2, /continuous monitor\w*|monitor\w* (?:packet loss|network health|service quality)/], [1, /telemetry|real.time monitor\w*|warning alerts?/]], 0.3, 'Early-warning lead time', 'Surface next week’s high-priority work earlier so teams have longer to act before its existing deadline.'),
  mechanism('automation', 'Repeatable work automation', [[4, /automat\w* (?:the )?(?:workflow|checks?|test\w*|provision\w*|activation|reconcil\w*|routine|handling|manual steps?)/], [2, /automat\w*|robotic process|straight.through process/], [2, /remove manual steps?|replace manual work|reduce rework|self.heal\w*/]], 0.24, 'Handling capacity saved', 'Use less staffed handling capacity per completed work unit when repeatable steps are automated.'),
  mechanism('extra-capacity', 'Capacity and throughput', [[4, /add capacity|increase capacity|expand capacity|add bandwidth|pool capacity|dynamic allocat\w*/], [3, /load balanc\w*|traffic shap\w*|capacity optimis\w*|capacity optimiz\w*|reserve bandwidth/], [1, /bandwidth|throughput|headroom|shared capacity/]], 0.25, 'Additional capacity used', 'Make more operating capacity available to clear work in the weekly delivery window.'),
  mechanism('continuity-reserve', 'Failover or service reserve', [[4, /(?:automatic|automated|seamless|active.active) failover|fail over|switch to (?:a )?(?:standby|backup)|redundant (?:circuit|path|link|capacity)/], [3, /failover|disaster recovery|secondary path|standby route|backup link/], [1, /redundan\w*|resilien\w*|recovery/]], 0.5, 'Capacity retained during disruptions', 'Restore a portion of operating capacity lost during a disruption.'),
  mechanism('repeat-deflection', 'Repeat contact prevention', [[4, /self.service|case deflection|shared case history|single case record|customer (?:portal|chatbot)/], [3, /prevent repeat (?:contacts?|requests?)|reuse (?:customer |case )?(?:details|context)|preserve (?:customer |case )?context|resolve at first contact/], [1, /handoff|callback|contact cent(?:re|er)/]], 0.28, 'Repeat requests avoided', 'Reduce duplicate contacts or repeat requests before they enter the intake queue.'),
  mechanism('supply-saving', 'Lower-cost supply', [[4, /lower supplier rates?|renegotiat\w*|bulk purchas\w*|supplier consolidat\w*|volume discounts?/], [3, /cost allocation|reduce stock costs?|unit cost|procurement optimi\w*|prevent overbuy\w*|benchmark supplier prices/], [1, /supplier|invoice|savings|spend analys\w*/]], 0.18, 'Input spending saved', 'Lower the purchase cost on qualifying new supply orders.'),
  mechanism('routing-priority', 'Routing and priority matching', [[4, /(?:auto|automat\w*) (?:ticket )?(?:triage|rout\w*|assign\w*)|de.?duplicat\w* (?:tickets?|incidents?)|match\w* (?:tickets?|incidents?)|link\w* (?:duplicate |matching )?(?:tickets?|incidents?)/], [3, /prioriti[sz]\w* (?:critical |urgent |customer )?(?:tickets?|cases?|alerts?|jobs?)|assign\w* (?:an? )?owners?|smart rout\w*/], [1, /triage|rout\w*|handoff/]], 0.4, 'Urgent cases started before deadline', 'Bring critical jobs forward using the new assignment or prioritisation signals.'),
  mechanism('controlled-trial', 'Custom trial', [], 0, 'Observed completion and resource use', 'Compare completions and resource use under the standard operating rules. Choose a supported effect if one matches the proposed change.'),
]

const categoryDefault = {
  'Network Operations': 'network-assurance',
  'Service Assurance': 'service-assurance',
  'Customer Experience': 'customer-handoffs',
  'Service Delivery': 'service-activation',
  'Commercial & Cost': 'commercial-cost',
}

const tidy = value => typeof value === 'string' ? value.trim() : ''
const displayChoice = ({ id, label, description }) => ({ id, label, description })
const normalization = value => value.replace(/[–—]/g, '-')
const matchSignal = (text, pattern) => {
  const matches = normalization(text).matchAll(new RegExp(`\\b(?:${pattern.source})\\b`, 'gi'))
  for (const match of matches) {
    const prefix = text.slice(Math.max(0, match.index - 35), match.index)
    if (!/\b(?:without|avoid(?:ing)?|instead of|rather than|do not use)\s+(?:(?:an?|the|any|using)\s+)?$/i.test(prefix)) {
      return text.slice(match.index, match.index + match[0].length)
    }
  }
  return null
}

function classify(text, candidates, weighted) {
  return candidates.map(profile => {
    const hits = profile.signals.flatMap(signal => {
      const [points, pattern] = weighted ? signal : [1, signal]
      const evidence = matchSignal(text, pattern)
      return evidence ? [{ points, evidence }] : []
    })
    const score = hits.reduce((total, item) => total + item.points, 0)
    return { profile, score, evidence: [...new Set(hits.map(hit => hit.evidence))] }
  }).sort((a, b) => b.score - a.score)[0]
}

export function compileIdeaScenario(idea = {}, { problem, intervention } = {}) {
  const title = tidy(idea.title) || 'Untitled idea'
  const problemText = tidy(idea.problem)
  const solutionText = tidy(idea.solution)
  const describedProblem = classify(problemText, profiles, false)
  const namedProblem = describeByTitle(describedProblem, title)
  const problemOverride = profiles.find(profile => profile.id === problem)
  const problemMatch = problemOverride ? { profile: problemOverride, source: 'selected', evidence: [] }
    : namedProblem.score ? namedProblem
      : { profile: profiles.find(entry => entry.id === categoryDefault[idea.category]) ?? profiles.at(-1),
          source: categoryDefault[idea.category] ? 'category' : 'fallback', evidence: [] }
  const proposedChange = classify(solutionText, interventions, true)
  const interventionOverride = interventions.find(profile => profile.id === intervention)
  const interventionMatch = interventionOverride ? { profile: interventionOverride, source: 'selected', evidence: [] }
    : proposedChange.score >= 2 ? { ...proposedChange, source: 'solution text' }
      : { profile: interventions.at(-1), source: 'fallback', evidence: [] }

  const { profile: selectedProblem, source: problemSource, evidence: problemEvidence } = problemMatch
  const { profile: selectedChange, source: changeSource, evidence: changeEvidence } = interventionMatch
  const { workLabel, workNames, environment, trigger, success, events } = selectedProblem
  const [arrivalDelta, deadlineDelta, unitDelta] = selectedProblem.demand
  const urgencySignal = matchSignal(problemText, /urgent|same.day|no warning|strict deadlines?/)
  const scopeSignal = matchSignal(problemText, /multi.site|multi.region|multiple (?:regions|sites|suppliers)/)
  const growthSignal = matchSignal(problemText, /surges?|spikes?|volume swings|seasonal demand|demand peaks?/)
  const problemSignals = [...new Set([...problemEvidence, urgencySignal, scopeSignal, growthSignal].filter(Boolean))]
  const ideaEvents = growthSignal ? [...events, pressure('submitted-surge', 'Submitted demand spike', `The problem mentions “${growthSignal}”, reflected as additional intake in this week.`, 6, 2)] : events
  return {
    title,
    problem: {
      ...displayChoice(selectedProblem), environment, workLabel, workNames: [...workNames], trigger, success,
      source: problemSource, evidence: problemSignals, text: problemText,
      demand: { arrivalDelta, deadlineDelta: Math.max(-2, deadlineDelta - Number(Boolean(urgencySignal))), unitDelta: unitDelta + Number(Boolean(scopeSignal)) },
    },
    intervention: { ...displayChoice(selectedChange), source: changeSource, evidence: changeEvidence, text: solutionText,
      effect: { ...selectedChange.effect } },
    events: ideaEvents.map(item => ({ ...item })),
    choices: { problems: profiles.map(displayChoice), interventions: interventions.map(displayChoice) },
  }
}

function describeByTitle(problem, title) {
  if (problem.score) return { ...problem, source: 'problem text' }
  return { ...classify(title, profiles, false), source: 'idea title' }
}
