export const roleplayMetrics = {
  trust: { label: 'Stakeholder trust', description: 'How well you set expectations, communicate uncertainty and follow through.' },
  impact: { label: 'Impact contained', description: 'How well your choices limit the disruption in this scenario.' },
  delivery: { label: 'Delivery confidence', description: 'How much evidence and operational control supports your next decision.' },
}

const modes = [
  { id: 'proposed', label: 'With proposed solution', description: 'Try the proposed solution on the incident and decide when to use current controls.' },
  { id: 'baseline', label: 'Current process', description: 'Work the same incident using current tools and workflows.' },
]

const tracks = {
  network: {
    trigger: 'Packet loss starts rising on a network route used by a customer’s critical applications.',
    success: 'Identify the affected path and agree an action before the customer’s application crosses its performance threshold.',
    stakeholder: 'Network change manager',
    signal: 'a cluster of latency and loss events on one route',
    baselineSignal: 'a customer ticket and a series of interface alarms',
    affected: 'the affected network path',
    customerCheck: 'compare application failures across sites and share an affected circuit ID',
    customerFallback: 'move a limited set of sessions to our alternate circuit',
    opsCheck: 'correlate interface counters, path probes and open change records',
    opsFallback: 'follow the incident runbook and run active path tests',
    stakeholderCheck: 'check the maintenance window, backup path and change approval',
    stakeholderFallback: 'allow a bounded traffic shift with a rollback owner',
    risk: 'moving healthy traffic onto a congested backup path',
    checkpoint: 'the next 15-minute update',
    outcome: 'application performance and network loss',
    trialAction: 'test the proposed response on the affected network path',
    setback: 'A second site reports similar symptoms while the path probes disagree about where the loss begins.',
    proof: 'Compare time to detection and normal service, missed incidents, false alarms and traffic moved.',
    records: 'Collect route and circuit IDs, time-stamped telemetry, customer experience measures and rollback logs.',
  },
  predictive: {
    trigger: 'At 09:05, edge routers serving a customer’s Asia–Europe video traffic report rising loss. The customer’s voice SLA is still green.',
    success: 'Confirm the affected circuit and contain the degradation before the voice SLA is breached.',
    stakeholder: 'Network change manager',
    signal: 'a predictive alert linking growing packet loss on two edge routers to a shared path',
    baselineSignal: 'a set of individual interface alarms with no service correlation',
    affected: 'one Asia–Europe circuit carrying voice and video',
    customerCheck: 'compare voice quality across sites and share affected circuit IDs and timestamps',
    customerFallback: 'move a limited set of voice sessions to our alternate circuit',
    opsCheck: 'cross-check the reported path against interface counters, active probes and maintenance logs',
    opsFallback: 'open an incident bridge and run point-to-point probes for each reported circuit',
    stakeholderCheck: 'review spare circuit capacity, the current change window and rollback authority',
    stakeholderFallback: 'authorise a bounded voice traffic shift while protecting spare capacity',
    risk: 'failing over healthy traffic and worsening congestion',
    checkpoint: 'the 09:20 update',
    outcome: 'packet loss, voice quality and service impact',
    trialAction: 'trial the predictive alert on the affected circuit',
    trialResult: 'I match the alert to the circuit and use that evidence to contain voice traffic while checking spare capacity.',
    setback: 'The same warning pattern appears on another path during planned maintenance, while the customer reports a brief voice interruption.',
    proof: 'Compare alert lead time, time to containment, false alerts and missed degradations against the existing workflow.',
    records: 'Capture raw telemetry, circuit-to-service mapping, customer-impact timestamps and who authorised any traffic shift.',
  },
  capacity: {
    trigger: 'A customer starts a scheduled data transfer while an evening demand spike pushes their shared link close to capacity.',
    success: 'Complete the critical transfer while keeping application latency within its agreed service limit.',
    stakeholder: 'Network capacity manager',
    signal: 'a forecast of link saturation during the transfer window',
    baselineSignal: 'an interface utilisation graph after demand has already risen',
    affected: 'the customer’s shared access link and scheduled transfer',
    customerCheck: 'confirm the transfer deadline and identify which applications must stay responsive',
    customerFallback: 'pause a non-urgent transfer and keep the critical jobs running',
    opsCheck: 'compare utilisation, queue drops and the bandwidth contract on the active and standby links',
    opsFallback: 'apply the approved traffic policy and confirm spare headroom on the standby link',
    stakeholderCheck: 'check spare capacity and confirm which traffic can move without breaking a commitment',
    stakeholderFallback: 'reserve enough headroom for critical applications through the peak window',
    risk: 'prioritising a transfer while congesting critical applications',
    checkpoint: 'the first peak-hour capacity review',
    outcome: 'transfer completion, link utilisation and application latency',
    trialAction: 'trial the capacity intervention on the shared link',
    trialResult: 'I check whether the transfer is progressing without adding delay to the critical application. The team can undo the change if the link has insufficient headroom.',
    setback: 'Demand rises a second time and the standby link has less headroom than expected.',
    proof: 'Compare peak utilisation, application latency, transfer completion time and interventions on equivalent peak windows.',
    records: 'Save queue drop counters, traffic profiles, spare capacity checks and the time each intervention took effect.',
  },
  ticketFlow: {
    trigger: 'Two operations queues receive tickets from the same customer for related symptoms, and both assume the other queue owns the response.',
    success: 'Assign one accountable owner, preserve the original evidence and give the customer a single usable update.',
    stakeholder: 'Incident queue owner',
    signal: 'two ticket records flagged as likely related',
    baselineSignal: 'two queue entries with different service identifiers',
    affected: 'the overlapping incidents in the affected support queues',
    customerCheck: 'share both references and confirm which symptoms came from which site',
    customerFallback: 'ask for one incident owner and preserve both ticket references',
    opsCheck: 'check sites, timestamps and service identifiers before linking the tickets',
    opsFallback: 'agree a lead queue and link the tickets manually with both histories available',
    stakeholderCheck: 'confirm ownership of the response and preserve an audit trail before merging any records',
    stakeholderFallback: 'assign a coordinator to link, de-duplicate and audit the active records',
    risk: 'merging separate incidents or losing a customer update in the handoff',
    checkpoint: 'the next incident queue review',
    outcome: 'duplicate work, time to ownership and case history retained',
    trialAction: 'trial the ticket-handling change in one queue',
    trialResult: 'I find a candidate link between the records and preserve both customer histories. A queue lead checks whether one owner can now handle the response.',
    setback: 'A third ticket arrives for the same location, but the service identifiers point to a separate incident.',
    proof: 'Measure routing accuracy, time to ownership and duplicate touches against manually reviewed ticket records.',
    records: 'Keep de-identified case links, merge reasons, correction history and the time of the first useful customer update.',
  },
  experience: {
    trigger: 'A customer seeking help during a service issue restarts the same conversation after being handed from chat to a phone queue.',
    success: 'Give the customer one accountable owner and keep the case history through the next handoff.',
    stakeholder: 'Contact centre duty manager',
    signal: 'duplicate conversations about the same service issue',
    baselineSignal: 'a phone queue entry and a chat transcript labelled as separate cases',
    affected: 'one customer case across two support channels',
    customerCheck: 'share the case reference and ask the next agent to confirm the details already provided',
    customerFallback: 'ask for a named case owner and a scheduled callback',
    opsCheck: 'check timestamps, identity verification and the history in both queues',
    opsFallback: 'join the records manually and assign one agent to own the callback',
    stakeholderCheck: 'review routing rules, agent permissions and the number of customers waiting',
    stakeholderFallback: 'reserve a small number of agents to own handoffs and callbacks',
    risk: 'routing sensitive case details to the wrong queue or adding new delays',
    checkpoint: 'the promised callback',
    outcome: 'handoffs, repeat contacts and resolution time',
    trialAction: 'try the new handoff on the affected customer case',
    setback: 'The customer receives a callback while the original chat is still open, leaving two agents with parts of the case.',
    proof: 'Compare repeat contacts, context preserved at handoff and time to resolution on matched cases.',
    records: 'Collect redacted routing events, the customer’s reason for re-contact and the time each queue spent on the case.',
  },
  assurance: {
    trigger: 'An SLA monitor raises a warning after a planned change, but the first service desk check shows no open customer tickets.',
    success: 'Verify whether a customer service is affected and make an accountable, time-stamped decision within the SLA response window.',
    stakeholder: 'Service assurance manager',
    signal: 'an SLA warning shortly after a planned change',
    baselineSignal: 'an SLA alert in one queue and a change ticket in another',
    affected: 'the service covered by the warning',
    customerCheck: 'run a normal business transaction and share the result with its timestamp',
    customerFallback: 'ask the service desk to name an owner and confirm the next update',
    opsCheck: 'compare active test results, site telemetry and the recent change log',
    opsFallback: 'raise an incident and confirm the scope with manual service tests',
    stakeholderCheck: 'review SLA response obligations, affected accounts and change ownership',
    stakeholderFallback: 'assign an incident coordinator and require a status check before the SLA clock expires',
    risk: 'escalating a false alarm or overlooking a real service problem',
    checkpoint: 'the SLA response checkpoint',
    outcome: 'test results, SLA status and reported customer impact',
    trialAction: 'test the proposed assurance process on the SLA warning',
    setback: 'A second monitor timestamps the breach differently and the customer asks for a verified update.',
    proof: 'Compare time to a confirmed scope, validated SLA risk and the frequency of false assurance alerts.',
    records: 'Collect active tests, service-to-customer mapping, incident timeline and SLA clock events.',
  },
  delivery: {
    trigger: 'A service order is still marked ready for activation while the access supplier reports that a required prerequisite is outstanding.',
    success: 'Find the blocker, give the customer an updated commitment and avoid an activation that fails validation.',
    stakeholder: 'Service delivery manager',
    signal: 'an access dependency and an activation milestone showing conflicting statuses',
    baselineSignal: 'the service order record and a supplier email with different dates',
    affected: 'the customer’s pending service activation',
    customerCheck: 'check our site access plan and ask which dependency prevents the booked activation',
    customerFallback: 'hold the old service in place and request a revised activation appointment',
    opsCheck: 'check the order history, supplier acknowledgement and dependencies for the activation',
    opsFallback: 'ring the supplier and update the order milestone by hand',
    stakeholderCheck: 'review supplier ownership, contractual dates and the cutover plan',
    stakeholderFallback: 'reschedule one activation with the supplier and protect the customer’s existing service',
    risk: 'committing a date the supplier cannot meet or disconnecting an active service too soon',
    checkpoint: 'the activation go/no-go call',
    outcome: 'dependency status, revised delivery date and activation test results',
    trialAction: 'test the proposed handoff on the stalled activation',
    setback: 'The supplier sends a late acknowledgement after the team has started arranging a replacement appointment.',
    proof: 'Compare verified on-time activations, order exceptions and time from blocker to owner.',
    records: 'Capture order event history, supplier acknowledgements, revised promises and acceptance test results.',
  },
  commercial: {
    trigger: 'The month-end forecast shows an unexpected cost increase and finance asks for a verified explanation before the next spend review.',
    success: 'Attribute the change to an accountable owner and identify a reversible saving without breaching a service commitment.',
    stakeholder: 'Finance business partner',
    signal: 'a material spend change in a cost line shared by multiple teams',
    baselineSignal: 'a month-end forecast and invoices using different service identifiers',
    affected: 'the service and budget behind the cost change',
    customerCheck: 'confirm what service level we need and flag any change that could affect our workload',
    customerFallback: 'request a reversible efficiency test that preserves the agreed service level',
    opsCheck: 'reconcile the invoice with usage, commitments and service ownership',
    opsFallback: 'check the invoice line by line with finance and the service owner',
    stakeholderCheck: 'confirm the budget owner, charging basis and the minimum service commitment',
    stakeholderFallback: 'hold the uncommitted spend while the team validates one saving opportunity',
    risk: 'counting a forecast saving twice or cutting capacity the service still needs',
    checkpoint: 'the spend review',
    outcome: 'actual spend, service performance and forecast variance',
    trialAction: 'test the proposed cost control on one cost line',
    setback: 'A supplier credit arrives after the forecast snapshot and changes the apparent saving.',
    proof: 'Compare actual invoiced cost and normalised usage before and after the change. Track performance and costs shifted elsewhere.',
    records: 'Collect invoices, usage measures, decisions and the owner’s approval of a savings baseline.',
  },
  other: {
    trigger: 'The submitted problem occurs on a live case while the team is handling its normal workload.',
    success: 'Resolve a representative case with an accountable owner and record whether the intended improvement occurred.',
    stakeholder: 'Accountable service owner',
    signal: 'an early warning that matches the submitted problem',
    affected: 'the case described in the submission',
    customerCheck: 'describe what changed for us and share one affected example',
    customerFallback: 'ask the current service team to take ownership and agree a time to update us',
    opsCheck: 'check the case history and reproduce what the affected team reports',
    opsFallback: 'route the case to its current owner and log each manual action',
    stakeholderCheck: 'review who can approve an intervention and what accountability they retain',
    stakeholderFallback: 'agree a single controlled exception with a named owner and rollback',
    risk: 'intervening before the cause and the practical constraints are understood',
    checkpoint: 'the agreed next update',
    outcome: 'the effect on the affected case and any knock-on work',
    trialAction: 'try the submitted solution on this case',
    setback: 'I receive new information from another person working on the case. I need to decide whether it changes the response.',
    proof: 'Compare the submitted success measure on equivalent cases with and without the change.',
    records: 'Collect time-stamped events, a measure of the outcome and confirmation from the people who handled the case.',
  },
}

const categoryTrack = {
  'Network Operations': 'network',
  'Service Assurance': 'assurance',
  'Customer Experience': 'experience',
  'Service Delivery': 'delivery',
  'Commercial & Cost': 'commercial',
}

function roleplayTrack(idea = {}) {
  const topic = [idea.title, idea.problem, idea.solution].join(' ').toLowerCase()
  const category = categoryTrack[idea.category]
  const networkTopic = category === 'network' || category === 'assurance' || /\b(network|bandwidth|circuit|router|noc)\b/.test(topic)
  if (/predictive network assurance/.test(tidy(idea.title).toLowerCase())) return tracks.predictive
  if (networkTopic && /bandwidth|congest|saturat|capacity planning|utilisation|utilization|peering/.test(topic)) return tracks.capacity
  if (networkTopic && /tickets?|routing|triag|handoffs?/.test(topic) && /duplicat|automat|owner|assignment|escalat|queue|triag/.test(topic)) return tracks.ticketFlow
  if (networkTopic && /\b(telemetry|alerts?|alarms?)\b/.test(topic) && /anomaly|degradation|predict/.test(topic)) return tracks.predictive
  return tracks[category] ?? tracks.other
}

function getPersonas(track) {
  return [
    { id: 'customer', label: 'Customer service lead', description: 'Represent the people affected and decide what you need BTI to do.' },
    { id: 'bti', label: 'BTI operations lead', description: 'Investigate the issue and own the immediate operational response.' },
    { id: 'stakeholder', label: track.stakeholder, description: 'Own the decision, control or commitment that makes the intervention possible.' },
    { id: 'custom', label: 'Custom persona', description: 'Play as another participant you define.' },
  ]
}

export function getRoleplaySetup(idea) {
  const track = roleplayTrack(idea)
  return { personas: getPersonas(track), modes, trigger: track.trigger, success: track.success }
}

const score = (trust, impact, delivery) => ({ trust, impact, delivery })
const option = (id, label, detail) => ({ id, label, detail })
const result = (outcome, next, changes) => ({ outcome, next, changes })
const tidy = value => String(value ?? '').trim()
const preview = text => text.length > 240 ? text.slice(0, 239).trimEnd() + '…' : text
const sentence = text => (text && !/[.!?…]$/.test(text) ? `${text}.` : text)

function personaChoices(state) {
  const { idea, persona, mode } = state
  const track = roleplayTrack(idea)
  const proposed = mode === 'proposed'
  const name = persona.label
  const customer = persona.id === 'customer'
  const ops = persona.id === 'bti'
  const custom = persona.id === 'custom'
  const role = {
    checkpoint: track.checkpoint,
    check: customer ? track.customerCheck : ops ? track.opsCheck : track.stakeholderCheck,
    fallback: customer ? track.customerFallback : ops ? track.opsFallback : track.stakeholderFallback,
    trial: customer ? `I ask BTI to ${track.trialAction}`
      : ops ? `I ${track.trialAction}`
        : `I approve a limited test for ${track.affected}`,
    trialDetail: customer ? 'Agree what BTI will do, when I’ll hear back and how we’ll know it helped.'
      : ops ? 'Use the submitted workflow with one owner, a measured outcome and an exit condition.'
        : 'Agree who can act, what is in scope and how to reverse the intervention.',
    disclose: customer ? 'I share the impact and agree what I’ll update'
      : ops ? 'I give the customer a timed update with the evidence'
        : 'I confirm who owns the decision and the next update',
  }

  if (custom) {
    role.check = 'check what I can see in my role and ask the service owner to confirm it'
    role.fallback = 'route the issue to the current owner and agree what I’m responsible for'
    role.trial = 'I ask for a limited trial and confirm my role in it'
    role.trialDetail = 'Agree what I can do, who can approve the change, and who monitors the result.'
    role.disclose = 'I communicate what I’ve confirmed and who is responsible for the next action'
  }

  const intro = customer
    ? 'I’m responsible for the service my teams rely on, and I need to know who is affected and what I can tell them.'
    : ops
      ? 'I’m on duty for BT International. I need to establish scope and route the response.'
      : custom
        ? `I’m playing as ${name}. I need to work out what I can decide and where I need someone else’s authority.`
        : `I’m the ${name.toLowerCase()}. I need to know what I can approve and how to protect the existing service.`

  return { track, role, intro, proposed }
}

function prior(state) {
  return state.history.at(-1)
}

function signalScene(state, context) {
  const { track, role, intro, proposed } = context
  const firstSignal = proposed ? track.signal : (track.baselineSignal ?? track.signal)
  const qualifier = proposed ? 'The team can try the submitted solution.' : 'The team has its current tools and procedures available.'
  const problem = tidy(state.idea.problem)
  const background = problem ? `The submission describes the issue as “${sentence(preview(problem))}” ` : ''
  return {
    title: 'The first signal',
    context: `${intro} ${background}${sentence(state.trigger)} I have ${firstSignal}. ${qualifier}`,
    prompt: 'What do I do first?',
    options: [
      option('verify', 'I verify the scope', `I ${role.check} before asking the team to act.`),
      option('escalate', 'I escalate with what I know', 'I start a response early and say what is still unconfirmed.'),
      option('wait', 'I wait for a second signal', 'I give the first signal time to resolve or become clearer.'),
    ],
  }
}

function decisionScene(state, context) {
  const { idea } = state
  const { track, role, proposed } = context
  const path = prior(state).path
  const evidence = {
    verified: 'I have confirmed which case needs attention. I can limit an intervention to that scope.',
    escalated: 'An owner is responding, and I’m still waiting for corroboration. A limited intervention could contain the impact while the team checks.',
    delayed: 'The same issue is now being reported elsewhere. I still have a partial picture and there is less time to act.',
  }

  const first = proposed
    ? option('trial', role.trial, role.trialDetail)
    : option('coordinate', 'I coordinate a manual response', 'I ask the existing teams to work in parallel with one shared record and checkpoint.')
  const solution = tidy(idea.solution)
  const proposal = solution ? ` The team’s proposed approach is “${sentence(preview(solution))}”` : ''

  return {
    title: proposed ? 'Choose how to use the idea' : 'Choose a response',
    context: `${evidence[path]} ${proposed ? `I can try “${idea.title}” on ${track.affected}.${proposal}` : `I need to protect ${track.affected} using tools already in service.`}`,
    prompt: `How do I contain the issue while limiting the risk of ${track.risk}?`,
    options: [
      first,
      option('fallback', 'I use an existing fallback', `I ${role.fallback}.`),
      option('monitor', 'I monitor with a time limit', `I watch ${track.outcome} and set ${role.checkpoint} as the decision point.`),
    ],
  }
}

function communicationScene(state, context) {
  const { track, role } = context
  const paths = {
    trial: 'I have an initial result from the limited trial. Wider use still depends on evidence from this case.',
    coordinate: 'I have reports from different teams and no single view of the whole case yet.',
    fallback: 'I have a way to contain the immediate issue. The original cause still needs an owner.',
    monitor: 'I have more observations, and the people affected are waiting for a decision.',
  }

  return {
    title: 'Give an update',
    context: `${paths[prior(state).path]} ${track.setback} People want to know whether they can rely on the service by ${role.checkpoint}.`,
    prompt: 'What do I say or commit to?',
    options: [
      option('transparent', role.disclose, `I report ${track.outcome}, explain what I’m still checking and name the next checkpoint.`),
      option('commit', 'I give a firm commitment', 'I tell the team when I expect the issue to be resolved based on the results so far.'),
      option('quiet', 'I wait until I have a complete update', 'I avoid another partial message and let the team keep working.'),
    ],
  }
}

function reviewScene(state, context) {
  const { track, proposed } = context
  const paths = {
    transparent: 'I’ve kept people informed and have a shared record of the response.',
    committed: 'People have planned around the commitment I gave. They need to know if the evidence backs it up.',
    quiet: 'People are asking for an update again. I need to close the loop and check what actually changed.',
  }

  return {
    title: 'Decide what the case proves',
    context: `${paths[prior(state).path]} I have a response record for this case. My objective for the exercise was “${sentence(state.success)}”`,
    prompt: `What do I take forward about ${track.outcome}?`,
    options: [
      option('compare', 'I ask for a measured comparison', proposed
        ? 'I compare the limited trial with matched cases handled using the current process.'
        : 'I keep this timeline as a control and define what a future trial would have to improve.'),
      option('confirm', 'I close this case and record one improvement', 'I confirm the outcome with the people affected and give the next action an owner.'),
      option('standardise', 'I adopt this response for the next group', 'I act on the result we have and watch for follow-on problems.'),
    ],
  }
}

const scenes = [signalScene, decisionScene, communicationScene, reviewScene]

function resolveSignal(optionId) {
  const outcomes = {
    verify: result('I confirm the affected scope and record what the signal actually shows. The team uses some of its response window doing the checks.', 'verified', score(4, -2, 14)),
    escalate: result('I get an owner looking at the issue while I’m still collecting evidence. That helps the response start early and leaves some scope to verify.', 'escalated', score(5, 9, -3)),
    wait: result('I avoid acting on an isolated signal, but the repeated reports mean the case now has a wider potential impact.', 'delayed', score(-5, -11, 2)),
  }

  return outcomes[optionId]
}

function resolveDecision(state, optionId) {
  const verified = prior(state).path === 'verified'
  const delayed = prior(state).path === 'delayed'
  const track = roleplayTrack(state.idea)
  const trialResult = track.trialResult
    ?? `I see a useful result for ${track.affected}. I can check it against ${track.outcome} while keeping the agreed safeguard in place.`
  const outcomes = {
    trial: verified
      ? result(trialResult, 'trial', score(7, 16, 11))
      : result(`I get a preliminary result for ${track.affected}. I need a second check on ${track.outcome} before relying on it.`, 'trial', score(2, delayed ? 7 : 11, -4)),
    coordinate: result('I bring the teams together using their current tools. Progress depends on manual checks and consistent handoffs.', 'coordinate', score(6, delayed ? 5 : 10, 7)),
    fallback: result('I reduce the immediate exposure with an existing control. I still need to understand and resolve the original cause.', 'fallback', score(5, 10, 2)),
    monitor: result('I collect more information but give up time to intervene. I now have to explain why no action was taken yet.', 'monitor', score(-3, delayed ? -12 : -7, 10)),
  }

  return outcomes[optionId]
}

function resolveCommunication(state, optionId) {
  const track = roleplayTrack(state.idea)
  const confidence = state.scores.delivery >= 62
  const outcomes = {
    transparent: result(`I agree what was observed, who owns the response and what I’ll check by ${track.checkpoint}. The people affected can make a decision with that information.`, 'transparent', score(13, 4, 5)),
    commit: confidence
      ? result('I have enough evidence to give a commitment. The people affected can plan around the agreed time.', 'committed', score(9, 7, 2))
      : result('I give a time before the teams have validated it. The uncertainty resurfaces when they ask what the commitment depends on.', 'committed', score(-11, 2, -5)),
    quiet: result('I let the team focus on the work. People chase for a status update because the handoff timing is unclear.', 'quiet', score(-12, 1, -2)),
  }

  return outcomes[optionId]
}

function resolveReview(state, optionId) {
  const cautious = state.scores.delivery < 65
  const outcomes = {
    compare: result('I agree what evidence to collect and how to compare it. I leave the wider decision open until I have equivalent cases.', 'compared', score(6, 1, 16)),
    confirm: result('I close the loop with the affected people and give an owner one action. I still have a limited sample for future decisions.', 'confirmed', score(8, 4, 5)),
    standardise: cautious
      ? result('I move the response into wider use with gaps in the evidence. The next team inherits these uncertainties as well as the workflow.', 'standardised', score(-8, 5, -12))
      : result('I have enough evidence to repeat the approach in a controlled group. I still need to track whether the first result holds.', 'standardised', score(4, 9, -2)),
  }

  return outcomes[optionId]
}

const resolvers = [(_state, optionId) => resolveSignal(optionId), resolveDecision, resolveCommunication, resolveReview]

function applyScore(scores, changes) {
  return Object.fromEntries(Object.keys(scores).map(key => [key, Math.max(0, Math.min(100, scores[key] + changes[key]))]))
}

function buildDebrief(state) {
  const track = roleplayTrack(state.idea)
  const proposed = state.mode === 'proposed'
  const { trust, impact, delivery } = state.scores
  const contained = impact >= 65
  const supported = delivery >= 65
  const title = contained && supported ? 'Controlled response'
    : contained ? 'Impact contained, evidence still open'
      : supported ? 'Clearer evidence, limited containment'
        : 'The scenario exposed gaps in the response'
  const outcome = contained
    ? 'Your choices contained the impact in this playthrough.'
    : 'The impact remained open or grew in this playthrough.'
  const confidence = supported
    ? 'You gathered enough evidence to plan a controlled follow-up.'
    : 'The next decision still needs stronger evidence.'
  const reflection = trust >= 65
    ? 'Which decision helped people trust the response, and would it work under greater pressure?'
    : 'What could you share earlier to give the people affected a clearer decision and checkpoint?'

  return {
    title,
    summary: `${outcome} ${confidence} Treat the scores as feedback on the choices you made in this scenario.`,
    evidence: [
      track.proof,
      track.records,
      `Use “${state.success}” to define a measurable pass threshold.`,
      proposed
        ? 'Run an equivalent current-process playthrough and agree what evidence a real PoV should collect.'
        : 'Use this playthrough as a comparison and replay the same trigger with the proposed solution.',
    ],
    reflection,
  }
}

function counterpartFor(state, context) {
  const { track, proposed } = context
  const firstSignal = proposed ? track.signal : (track.baselineSignal ?? track.signal)
  const handoff = proposed
    ? `I can limit the proposed change to ${track.affected} and agree when to stop.`
    : `I can work through our existing process for ${track.affected} and check in at ${track.checkpoint}.`
  const operations = [
    `I have ${firstSignal}. Can you confirm when your team first noticed the impact?`,
    handoff,
    `I'm checking ${track.outcome}. I’ll tell you what I’ve confirmed and what I can do at ${track.checkpoint}.`,
    `I can show the evidence for ${track.outcome}. What else would you need before I repeat this approach?`,
  ]
  const customer = [
    `My team depends on ${track.affected}. What do I need to record for you?`,
    `I can make time to check ${track.outcome}. I need an owner and a fallback before we act.`,
    `My team needs to make a decision by ${track.checkpoint}. What can I safely rely on now?`,
    `My goal for this case is clear. “${state.success}” What did we actually achieve?`,
  ]
  const isOps = state.persona.id === 'bti'
  const isObserver = state.persona.id === 'stakeholder' || state.persona.id === 'custom'
  const speaksAsCustomer = isOps || (isObserver && state.index % 2 === 0)

  return speaksAsCustomer
    ? { label: 'Customer service lead', line: customer[state.index] }
    : { label: 'BTI operations lead', line: operations[state.index] }
}

function renderScene(state) {
  const context = personaChoices(state)
  return { ...scenes[state.index](state, context), counterpart: counterpartFor(state, context) }
}

export function startRoleplay(idea, {
  personaId = 'customer', customPersona = '', mode = 'proposed', trigger = '', success = '',
} = {}) {
  const track = roleplayTrack(idea)
  const personas = getPersonas(track)
  const selected = personas.find(persona => persona.id === personaId) ?? personas[0]
  const persona = selected.id === 'custom' ? { ...selected, label: tidy(customPersona) || selected.label } : selected
  const state = {
    idea: { ...idea },
    persona,
    mode: modes.some(entry => entry.id === mode) ? mode : 'proposed',
    trigger: tidy(trigger) || track.trigger,
    success: tidy(success) || track.success,
    index: 0,
    total: scenes.length,
    scores: score(60, 48, 45),
    history: [],
    debrief: null,
  }

  return { ...state, scene: renderScene(state) }
}

export function chooseRoleplayOption(state, optionId) {
  const choice = state.scene?.options.find(option => option.id === optionId)
  if (!choice) return state

  const response = resolvers[state.index](state, optionId)
  const scores = applyScore(state.scores, response.changes)
  const changes = Object.fromEntries(Object.keys(scores).map(key => [key, scores[key] - state.scores[key]]))
  const history = [...state.history, {
    title: state.scene.title, choice: choice.label, result: response.outcome, changes, path: response.next,
    speaker: state.persona.label,
  }]
  const next = { ...state, index: state.index + 1, scores, history }

  if (next.index === next.total) return { ...next, scene: null, debrief: buildDebrief(next) }
  return { ...next, scene: renderScene(next) }
}
