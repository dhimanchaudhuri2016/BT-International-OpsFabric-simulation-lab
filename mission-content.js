const asset = (id, label, detail, exposure, health, criticality = 1) => ({ id, label, detail, exposure, health, criticality })
const action = (id, label, description, role, target, facility, effect, requires = [], repeatable = false) =>
  ({ id, label, description, role, target, facility, effect, requires, repeatable })
const event = (id, label, description, asset, exposure, health) => ({ id, label, description, asset, exposure, health })
const study = (id, label, description, role = 'bti', facility = 'exchange') =>
  action(id, label, description, role, 'asset', facility, { observe: true, readiness: 15 })
const verify = (id, label, description, role = 'either', facility = 'finance') =>
  action(id, label, description, role, 'asset', facility, { verify: true, trust: 6 }, ['observed', 'stable'])
const update = (label, description) =>
  action('customer-update', label, description, 'customer', 'global', 'contracts', { trust: 14, authorize: true, readiness: 8 })
const statusUpdate = action('response-brief', 'Brief the customer lead', 'Share the observed impact and tell the customer what the next decision will address.', 'bti', 'global', 'contracts', { trust: 9, readiness: 5 })
const bti = (label, description) => ({ label, description })
const customer = (label, description) => ({ label, description })
const labels = (contracts, exchange, delivery, lab, expansion, finance) => ({ contracts, exchange, delivery, lab, expansion, finance })
const goal = (maxExposure, minHealth, minVerified = 2, minTrust = 60) => ({ maxExposure, minHealth, minVerified, minTrust })

const securitySites = labels('Customer response room', 'Security signals', 'Containment desk', 'Control testing lab', 'Recovery desk', 'Incident review')
const securityCustomer = customer('Customer security lead', 'Confirm which services the business needs, approve controlled changes, and verify that users can work again.')
const networkCustomer = customer('Customer service lead', 'Confirm service impact, prioritise critical work, and compare results from the customer side.')

const profiles = [
  {
    id: 'identity', label: 'Account compromise', environment: 'Identity and access response',
    signals: [/account takeover|stolen (?:account|credential|session)|compromised (?:account|credential|session)/i, /phishing|passkey|identity threat|unauthori[sz]ed (?:login|sign.in)|unusual (?:login|sign.in)/i, /authentication|credential abuse|session risk/i],
    opening: 'A sign-in alert flags an unrecognised session on a business account. Its legitimate owner still needs access to a critical service.',
    goal: 'Contain suspect access and confirm the account owner can safely resume work.',
    assetLabel: 'Accounts and services', exposureLabel: 'Access risk', healthLabel: 'Usable access',
    roles: { bti: bti('BTI identity specialist', 'Review simulated identity signals, contain sessions, and test safe access.'), customer: securityCustomer },
    facilityLabels: { ...securitySites, exchange: 'Identity signals', delivery: 'Access response', expansion: 'Access recovery' },
    assets: [
      asset('primary-account', 'Finance operator account', 'The account has a flagged session and supports the payment approval desk.', 80, 61, 3),
      asset('customer-portal', 'Customer service portal', 'The portal depends on the same identity service. Legitimate users still need it.', 48, 80, 2),
      asset('service-access', 'Service administration', 'Verify the affected boundary before applying new controls.', 35, 82, 2),
    ],
    actions: [
      study('review-session', 'Review the flagged session', 'Reveal who reports the sign-in and which simulated service depends on it.'),
      action('check-owner', 'Confirm the legitimate owner', 'Record the business owner’s confirmation and how urgently access is needed.', 'customer', 'asset', 'contracts', { observe: true, readiness: 12, trust: 5 }),
      action('revoke-session', 'Contain the suspect session', 'Disable the flagged simulated session. Restricting access may interrupt the account owner until recovery.', 'bti', 'asset', 'delivery', { exposure: -42, health: -10, protect: true }, ['observed']),
      action('recover-access', 'Restore verified access', 'Return the protected account to its verified owner and check the service can be used safely.', 'bti', 'asset', 'expansion', { exposure: -13, health: 32, trust: 5 }, ['protected'], true),
      update('Approve controlled access recovery', 'Agree who may return to work and tell affected teams when they will hear back.'),
      verify('verify-access', 'Verify safe sign-in', 'Confirm that the legitimate owner can continue work without reopening the suspect session.'),
    ],
    events: [
      event('session-review', 'A second sign-in alert appears', 'Contact centre staff flag another simulated sign-in for review.', 'customer-portal', 9, -3),
      event('user-locked', 'A legitimate user reports a lockout', 'Safe recovery matters as much as reducing the exposure.', 'primary-account', 1, -8),
      event('access-warning', 'A linked service is flagged', 'An access review identifies another affected dependency.', 'service-access', 8, -4),
    ],
    objective: goal(31, 78),
  },
  {
    id: 'endpoint', label: 'Endpoint security alert', environment: 'Endpoint containment and business recovery',
    signals: [/ransomware|malware|infected (?:device|laptop|endpoint)|endpoint security/i, /unexpected file activity|endpoint detection|edr|affected (?:device|laptop|workstation)/i],
    opening: 'A simulated endpoint alert has interrupted part of a team’s work. The team needs a safe alternative while the specialist checks the affected devices.',
    goal: 'Contain the affected devices, maintain a usable business route, and verify the recovered endpoints.',
    assetLabel: 'Devices and services', exposureLabel: 'Endpoint risk', healthLabel: 'Business continuity',
    roles: { bti: bti('BTI endpoint specialist', 'Assess endpoint warnings, isolate affected assets, and validate their return to service.'), customer: securityCustomer },
    facilityLabels: { ...securitySites, exchange: 'Endpoint telemetry', delivery: 'Device containment', expansion: 'Endpoint recovery' },
    assets: [
      asset('user-devices', 'Operations workstations', 'Monitoring flags a group of devices used by the operations team.', 85, 55, 3),
      asset('team-workspace', 'Shared working area', 'Staff need a reliable workspace while affected devices are unavailable.', 57, 68, 2),
      asset('spare-devices', 'Verified spare devices', 'A reserve group can keep urgent work moving during recovery.', 22, 88, 2),
    ],
    actions: [
      study('inspect-device', 'Review device evidence', 'Separate affected devices from the verified spare group using simulated alert and user evidence.'),
      action('quarantine-device', 'Isolate the affected asset', 'Reduce exposure by placing the selected test asset in isolation. This temporarily removes its capacity.', 'bti', 'asset', 'delivery', { exposure: -46, health: -16, protect: true }, ['observed']),
      action('restore-endpoint', 'Restore the verified baseline', 'Return the isolated asset to a clean, approved configuration before it is put back into use.', 'bti', 'asset', 'expansion', { exposure: -16, health: 43 }, ['protected'], true),
      action('use-spares', 'Move critical work to verified spares', 'Preserve the customer’s urgent work while the isolated asset is recovered.', 'customer', 'asset', 'contracts', { observe: true, health: 15, trust: 7, readiness: 8 }, [], true),
      update('Approve phased reopening', 'Tell users what is safe to use and agree a staged return to normal work.'),
      verify('validate-endpoint', 'Verify restored operation', 'Confirm usability and clean simulated monitoring evidence before marking the asset recovered.'),
    ],
    events: [
      event('endpoint-alert', 'Monitoring flags another device', 'The specialist has new fictional endpoint evidence to check.', 'user-devices', 10, -5),
      event('workspace-impact', 'The shared workspace is disrupted', 'The customer needs continuity while device recovery continues.', 'team-workspace', 5, -11),
      event('spares-tested', 'A spare-device check is requested', 'The continuity route requires verification before more users can move.', 'spare-devices', 7, -3),
    ],
    objective: goal(29, 76),
  },
  {
    id: 'availability', label: 'Cyber availability incident', environment: 'Public service availability and defensive response',
    signals: [/(?:d|distributed denial of service|denial of service)[ -]?dos|ddos|traffic flood|malicious traffic surge/i, /cyber(?:attack| attack).*(?:availability|outage)|application flood|service exhaustion/i],
    opening: 'A fictional attack coincides with a service slowdown. The BTI team must protect availability without unnecessarily restricting legitimate users.',
    goal: 'Restore the customer-facing service and verify real business activity under the defensive controls.',
    assetLabel: 'Service boundaries', exposureLabel: 'Disruption pressure', healthLabel: 'Service availability',
    roles: { bti: bti('BTI service defence specialist', 'Review simulated service impact, apply protective measures, and validate availability.'), customer: securityCustomer },
    facilityLabels: { ...securitySites, exchange: 'Availability signals', delivery: 'Service protection', expansion: 'Continuity routing' },
    assets: [
      asset('public-service', 'Public service portal', 'Customer requests are delayed during the simulated traffic spike.', 81, 47, 3),
      asset('protected-edge', 'Managed edge service', 'A controlled defensive boundary can shield the service from pressure.', 64, 58, 2),
      asset('continuity-route', 'Verified continuity route', 'The alternate service path needs a customer-side check before use.', 24, 81),
    ],
    actions: [
      study('review-availability', 'Review service impact', 'Compare simulated availability signals with the experience reported by the customer.'),
      action('activate-protection', 'Activate defensive service protection', 'Apply the protective setting to the selected test boundary. Some legitimate requests may be delayed.', 'bti', 'asset', 'delivery', { exposure: -37, health: 3, protect: true }, ['observed'], true),
      action('serve-continuity', 'Activate the verified continuity route', 'Restore the affected service on the approved alternative after protective controls are in place.', 'bti', 'asset', 'expansion', { exposure: -11, health: 29 }, ['protected'], true),
      action('test-customer-path', 'Test an ordinary customer visit', 'Report whether the portal remains useful during defensive intervention.', 'customer', 'asset', 'contracts', { observe: true, trust: 8, readiness: 11 }),
      update('Confirm the acceptable service level', 'Agree the level of usable service needed to protect the customer’s critical work.'),
      verify('verify-public-use', 'Verify normal customer activity', 'Check that legitimate customer journeys work under the active defensive control.'),
    ],
    events: [
      event('second-spike', 'A second availability wave hits', 'New simulated pressure lowers service availability.', 'public-service', 11, -10),
      event('false-impact', 'Legitimate activity slows', 'Protective controls may be affecting ordinary demand alongside the incident.', 'protected-edge', 6, -9),
      event('alternate-checked', 'Continuity route is retested', 'A customer check highlights a dependency on the alternate route.', 'continuity-route', 5, -5),
    ],
    objective: goal(34, 80),
  },
  {
    id: 'data-exposure', label: 'Sensitive data exposure', environment: 'Data protection and customer response',
    signals: [/data breach|data exposure|data leak|exfiltrat|sensitive data|data loss prevention|dlp/i, /over.?shared data|excessive access|unauthori[sz]ed data access|unexpected data movement/i],
    opening: 'A simulated exposure alert flags sensitive information. The business needs to understand who could see it and how to preserve safe access.',
    goal: 'Contain suspected exposure and verify legitimate access using an auditable review.',
    assetLabel: 'Data access boundaries', exposureLabel: 'Exposure level', healthLabel: 'Approved access',
    roles: { bti: bti('BTI data protection specialist', 'Assess the exposed boundary, restrict access, and verify that approved users retain safe access.'), customer: securityCustomer },
    facilityLabels: { ...securitySites, exchange: 'Data access evidence', delivery: 'Exposure containment', expansion: 'Access restoration' },
    assets: [
      asset('sensitive-workspace', 'Sensitive records workspace', 'The alert concerns access to a shared collection of business records.', 83, 64, 3),
      asset('partner-view', 'External partner view', 'The specialist must check what the partner is authorised to see.', 62, 69, 2),
      asset('audit-record', 'Audit and evidence record', 'The investigation depends on a preserved, reviewed evidence trail.', 28, 83),
    ],
    actions: [
      study('classify-scope', 'Confirm the exposed scope', 'Review the fictional alert and identify the affected information and business owners.'),
      action('hold-sharing', 'Place suspect sharing on hold', 'Contain the selected exposure boundary while keeping its evidence available.', 'bti', 'asset', 'delivery', { exposure: -43, health: -9, protect: true }, ['observed']),
      action('restore-approved', 'Restore approved access only', 'Reopen the protected workspace to approved business users under the reviewed access scope.', 'bti', 'asset', 'expansion', { exposure: -18, health: 33 }, ['protected'], true),
      action('confirm-data-owner', 'Confirm the responsible data owner', 'Identify the owner who can verify source, scope, and business impact.', 'customer', 'asset', 'contracts', { observe: true, readiness: 12, trust: 5 }),
      update('Agree the customer notification plan', 'Set a clear audience for the simulated notification and agree when the next review will happen.'),
      verify('verify-scope', 'Verify approved access', 'Check that the selected business activity works within the approved access scope.'),
    ],
    events: [
      event('sharing-discovered', 'The review finds another shared view', 'The simulated access boundary now needs a further check.', 'partner-view', 12, -4),
      event('business-dependency', 'A customer team requests access', 'Continue useful business work while restrictions remain in place.', 'sensitive-workspace', 4, -9),
      event('audit-review', 'The evidence trail needs review', 'New details are available to confirm the incident scope.', 'audit-record', 8, -3),
    ],
    objective: goal(30, 77),
  },
  {
    id: 'security', label: 'Security incident response', environment: 'Security operations and service continuity',
    signals: [/cyber|security threat|security incident|security monitoring|security alert|suspicious activit/i, /compromis|attack|security breach|security control/i],
    opening: 'The exercise opens with plausible security alerts on an enterprise service. Their scope is uncertain and important customer work is still in progress.',
    goal: 'Check the alerts, limit the simulated incident, and return the business to verified operation.',
    assetLabel: 'Affected assets', exposureLabel: 'Incident exposure', healthLabel: 'Service health',
    roles: { bti: bti('BTI security specialist', 'Review defensive signals, contain the selected assets, and verify service recovery.'), customer: securityCustomer },
    facilityLabels: securitySites,
    assets: [
      asset('critical-service', 'Contract management service', 'The fictional alert concerns a critical business service.', 82, 59, 3),
      asset('staff-access', 'Staff access service', 'Staff access may be affected. Collect evidence before imposing restrictions.', 59, 73, 2),
      asset('recovery-service', 'Approved recovery service', 'The reserve environment can support continuity if validated.', 31, 82),
    ],
    actions: [
      study('review-alerts', 'Review incident evidence', 'Confirm which simulated signals relate to the selected asset and the user impact.'),
      action('contain-asset', 'Contain the affected asset', 'Apply the test containment boundary so the incident has less impact on other work.', 'bti', 'asset', 'delivery', { exposure: -39, health: -12, protect: true }, ['observed']),
      action('restore-service', 'Restore the protected service', 'Bring the selected protected service back under verified operating conditions.', 'bti', 'asset', 'expansion', { exposure: -16, health: 35 }, ['protected'], true),
      action('check-critical-work', 'Check critical customer work', 'Confirm what the customer cannot complete and report evidence to the specialist.', 'customer', 'asset', 'contracts', { observe: true, trust: 5, readiness: 12 }),
      update('Authorise a controlled response', 'Agree service priorities and the next customer update.'),
      verify('verify-recovery', 'Verify safe service recovery', 'Check that the selected service is usable and the simulated incident remains contained.'),
    ],
    events: [
      event('secondary-signal', 'A linked security signal appears', 'An additional simulated alert broadens the scope of the investigation.', 'staff-access', 11, -3),
      event('work-interrupted', 'A business process is interrupted', 'The customer’s critical work needs either safe recovery or continuity.', 'critical-service', 6, -10),
      event('recovery-check', 'Extra recovery verification requested', 'The standby service needs testing against the user’s priority work.', 'recovery-service', 6, -4),
    ],
    objective: goal(30, 77),
  },
  workflow({
    id: 'capacity', label: 'Network congestion', environment: 'Traffic and service continuity',
    signals: [/congest|saturat|bandwidth|limited capacity|traffic peak|capacity contention/i, /shared (?:path|link)|headroom|resource contention/i],
    opening: 'Critical traffic is competing with a routine transfer on a constrained route. You have to protect the customer service while the specialist makes room.',
    goal: 'Relieve the congested path and confirm that both critical and routine work can proceed.',
    assetLabel: 'Traffic paths', exposureLabel: 'Congestion pressure', healthLabel: 'Traffic continuity',
    role: 'BTI network capacity specialist', roleDetail: 'Check path load, reshape traffic and validate the customer experience.',
    facilities: labels('Service priorities', 'Traffic monitor', 'Traffic control', 'Solution test lab', 'Alternate paths', 'Service review'),
    assets: [asset('primary-link','Primary enterprise link','Most critical traffic uses this path.',84,58,3), asset('critical-flow','Critical customer flows','These sessions must stay usable while the link is rebalanced.',58,70,2), asset('alternate-link','Alternate traffic path','Its remaining headroom must be verified before use.',34,86)],
    operations: [
      ['measure-load','Measure path and flow load','Check signs of saturation and locate the work most affected.'],
      ['protect-flow','Reserve the critical traffic window','Protect urgent traffic and postpone some routine activity until capacity is freed.',-37,-7],
      ['rebalance','Move suitable traffic to the alternate path','Release pressure on the protected path without blocking critical sessions.',-21,27],
      ['confirm-priorities','Confirm critical traffic','Identify the customer sessions that need protected service.'],
      ['verify-throughput','Verify service under load','Validate customer experience with the new traffic balance.'],
    ],
    events: [event('traffic-spike','A transfer overlaps the critical window','The shared route must carry extra traffic during the priority window.','primary-link',13,-8),event('lower-headroom','Reserve headroom tightens','The alternate route has less room than the earlier estimate.','alternate-link',9,-6)],
  }),
  workflow({
    id: 'network', label: 'Network degradation', environment: 'Network assurance and incident resolution',
    signals: [/packet loss|jitter|latency|network degrad|network assurance|telemetry|sla warn|network incident|intermittent fault/i, /service performance|network visibility|alarm correlation/i],
    opening: 'The customer sees intermittent degradation while the alarms disagree about the affected route. Verify the boundary and restore dependable service.',
    goal: 'Localise the issue, protect the affected path, and prove that the customer service has recovered.',
    assetLabel: 'Network service paths', exposureLabel: 'Degradation', healthLabel: 'Service health',
    role: 'BTI network assurance specialist', roleDetail: 'Reconcile service evidence, stabilise the affected path, and test recovery.',
    facilities: labels('Customer service desk','Telemetry workspace','Network response','PoV lab','Service restoration','Assurance review'),
    assets: [asset('affected-path','Affected service path','The main reported loss appears on this path.',81,57,3),asset('dependent-service','Customer application dependency','The customer application shows the business impact.',61,66,2),asset('reserve-path','Reserve connection','The fallback path is available for a controlled test.',27,85)],
    operations: [
      ['correlate-telemetry','Correlate service telemetry','Compare the simulated path evidence with the customer’s reported impact.'],
      ['stabilise-path','Put the affected path under control','Pause avoidable changes and protect the route while the service fault is addressed.',-36,-5],
      ['restore-path','Restore the verified path','Recover performance after stabilising the affected route.',-20,34],
      ['capture-symptom','Record customer symptoms','Confirm which user activity is affected and feed that evidence to assurance.'],
      ['verify-sla','Verify service from the customer side','Confirm the selected path supports the affected user activity again.'],
    ],
    events: [event('loss-cluster','Intermittent loss returns','Telemetry shows a new period of poor service on the affected path.','affected-path',11,-8),event('customer-recheck','An application user repeats the test','The customer reports the result of a business service check.','dependent-service',7,-6)],
  }),
  workflow({
    id: 'handoffs', label: 'Stalled cases and handoffs', environment: 'Customer journey and case resolution',
    signals: [/case handoff|repeated contacts?|repeat contacts?|customer effort|support queue|customer journey|contact cent(?:re|er)|callback|duplicate ticket|unclear ownership|case routing|service desk/i, /manual triage|incident routing|handoff|repeat requests?/i],
    opening: 'Customers have been passed between teams. Some must repeat their account of the issue and no one owns the next decision.',
    goal: 'Give the open cases traceable owners, remove repeat handling, and verify that customers can progress.',
    assetLabel: 'Customer journeys', exposureLabel: 'Handoff friction', healthLabel: 'Resolution progress',
    role: 'BTI service resolution specialist', roleDetail: 'Reconcile case context, assign clear ownership, and verify completed handoffs.',
    facilities: labels('Customer contact','Case history','Resolution workspace','Workflow test lab','Follow-up desk','Journey review'),
    assets: [asset('repeat-contact','Repeat contact case','The customer has described the issue twice and is waiting for a next step.',83,49,3),asset('handoff-case','Cross-team handoff','Two teams have different information and neither owns the response.',66,63,2),asset('callback','Callback commitment','The customer expects a clear answer at the next contact.',37,79)],
    operations: [
      ['recover-history','Recover the case history','Review the existing information and spot gaps before transferring the case.'],
      ['assign-owner','Assign one accountable owner','Accept end-to-end responsibility for the selected case and make the next action visible.',-38,11],
      ['resolve-case','Complete the owned case','Use the reviewed case context to solve the outstanding request and send a clear update.',-17,26],
      ['verify-customer-story','Confirm the customer’s account','Check the context with the customer so they do not have to explain the case again.'],
      ['check-resolution','Verify customer resolution','Ask the affected customer whether they can finish what they came to do.'],
    ],
    events: [event('repeat-call','The customer returns for an update','A stalled case creates another contact because no resolution reached the customer.','repeat-contact',10,-8),event('team-mismatch','The handoff records disagree','Two teams report inconsistent case context.','handoff-case',12,-6)],
  }),
  workflow({
    id: 'activation', label: 'Blocked service activation', environment: 'Enterprise provisioning and cutover',
    signals: [/provision|cutover|activat|service delivery|service order|installation|late supplier acknowledgement/i, /onboard|dependency sequencing|commission/i],
    opening: 'An enterprise service is marked ready but an essential dependency has not cleared. Check the work before a customer cutover.',
    goal: 'Clear the blockers, complete a controlled activation, and confirm the customer can use the service.',
    assetLabel: 'Activation dependencies', exposureLabel: 'Release risk', healthLabel: 'Readiness',
    role: 'BTI provisioning specialist', roleDetail: 'Validate prerequisites, protect the cutover, and confirm activation.',
    facilities: labels('Customer rollout desk','Dependency review','Cutover control','Activation test lab','Recovery path','Acceptance review'),
    assets: [asset('primary-activation','Enterprise cutover','The service cannot enter production until the blocked dependency is ready.',82,52,3),asset('supplier-prerequisite','Supplier prerequisite','The supplier has provided an incomplete readiness confirmation.',60,67,2),asset('customer-check','Customer acceptance check','The customer needs a stable service before signing off.',32,85)],
    operations: [
      ['verify-prerequisites','Verify the prerequisite evidence','Find which dependency is missing and determine what the cutover needs.'],
      ['hold-release','Hold the unsafe cutover','Protect the customer from an unverified release while the upstream issue is resolved.',-41,-5],
      ['activate-service','Activate the validated service','Resume the protected cutover only after the dependency has been checked.',-26,39],
      ['confirm-window','Confirm the customer’s cutover window','Identify what the customer can accept and what must remain available.'],
      ['accept-activation','Verify customer acceptance','Run the simulated acceptance check across the activated service.'],
    ],
    events: [event('supplier-pending','The supplier updates its completion time','The cutover plan must reflect a new upstream dependency delay.','supplier-prerequisite',12,-8),event('customer-window','The customer change window narrows','The remaining activation must fit a shorter window.','primary-activation',10,-5)],
  }),
  workflow({
    id: 'continuity', label: 'Continuity and service restoration', environment: 'Service disruption and recovery',
    signals: [/disaster recovery|failover|redundan|business continuity|single point of failure|service disruption|extended outage|backup path|lost connectivity|recovery time/i],
    opening: 'A service dependency is unavailable. The team needs to preserve critical work on a verified fallback while the primary service is assessed.',
    goal: 'Keep high-priority work running and recover the primary service without losing verified continuity.',
    assetLabel: 'Service dependencies', exposureLabel: 'Disruption risk', healthLabel: 'Continuity',
    role: 'BTI continuity specialist', roleDetail: 'Check affected dependencies, activate the approved fallback, and verify recovery.',
    facilities: labels('Business impact desk','Dependency diagnostics','Continuity control','Recovery test lab','Primary restoration','Recovery review'),
    assets: [asset('primary-service','Primary service dependency','Its interruption affects critical user activity.',87,47,3),asset('priority-work','Urgent customer work','The customer must keep this activity available during recovery.',62,61,2),asset('backup-route','Approved fallback','The fallback has to be tested against the actual operational need.',27,79)],
    operations: [
      ['assess-impact','Assess the service dependencies','Confirm which dependencies are unavailable and what customer work is affected.'],
      ['activate-fallback','Protect critical service on the fallback','Move the selected service to the approved continuity arrangement.',-34,20],
      ['restore-primary','Restore the protected service','Bring the affected service safely back and preserve the verified fallback.',-23,35],
      ['rank-critical-work','Rank customer-critical activity','Tell the specialist what the customer needs to keep running first.'],
      ['verify-restoration','Verify continuity with the customer','Confirm that the customer’s critical work can run after restoration.'],
    ],
    events: [event('dependency-loss','A dependency remains unavailable','The primary restoration plan needs the continuity route longer than expected.','primary-service',13,-11),event('fallback-load','Priority activity moves to the fallback','The standby route needs to support more critical users.','backup-route',10,-7)],
  }),
  workflow({
    id: 'commercial', label: 'Billing and supplier cost discrepancy', environment: 'Commercial assurance and client reconciliation',
    signals: [/bill(?:ing)?|invoic|credit note|supplier rates?|cost allocation|overspend|cost variance|ledger|reconcil|pricing exposure|unattributed spend/i],
    opening: 'The customer’s billed amount and the agreed commercial terms disagree. Trace the source before the next approval cycle.',
    goal: 'Reconcile the affected entries, protect the customer from repeat discrepancies, and verify the corrected statement.',
    assetLabel: 'Commercial review items', exposureLabel: 'Cost discrepancy', healthLabel: 'Reconciliation confidence',
    role: 'BTI commercial assurance specialist', roleDetail: 'Review discrepancies, control the affected charges, and verify the correction.',
    facilities: labels('Customer accounts','Contract evidence','Charge review','Commercial PoV lab','Reconciliation desk','Statement review'),
    assets: [asset('customer-charge','Disputed customer charge','The billed line exceeds the terms the customer expected.',82,58,3),asset('supplier-charge','Supplier cost line','Verify the supplier basis before passing the cost through.',59,72,2),asset('rate-record','Contract rate record','Use the current agreed terms as evidence for the adjustment.',28,86)],
    operations: [
      ['trace-charge','Trace the charge to its source','Compare the charge record with its supplier terms and the customer evidence.'],
      ['hold-dispute','Put the disputed item on controlled hold','Suspend clearance of the selected charge until the discrepancy is addressed.',-42,-4],
      ['reconcile-item','Reconcile the reviewed item','Record the agreed adjustment and assemble a clear audit trail.',-24,34],
      ['confirm-terms','Confirm the customer’s agreed terms','Supply the customer’s contract evidence and the impact of the disputed charge.'],
      ['verify-statement','Verify the corrected statement','Confirm that the adjustment matches the evidence and the customer’s terms.'],
    ],
    events: [event('late-cost','A late supplier charge appears','Additional evidence puts the supplier item in question.','supplier-charge',12,-5),event('repeat-charge','The discrepancy recurs at review','Another review cycle produces the same discrepancy.','customer-charge',9,-7)],
  }),
  workflow({
    id: 'custom', label: 'Custom business scenario', environment: 'Idea-specific working session',
    signals: [],
    opening: 'One occurrence of the submitted problem is open. Check its impact, try the proposed change, and verify the result against the submitted situation.',
    goal: 'Use evidence from the selected case to judge whether the proposed change addresses the problem.',
    assetLabel: 'Scenario evidence and outcomes', exposureLabel: 'Unresolved impact', healthLabel: 'Working outcome',
    role: 'BTI solution specialist', roleDetail: 'Investigate the actual submitted problem, apply the selected test, and verify the outcome.',
    facilities: labels('Stakeholder briefing','Problem evidence','Response workspace','Solution test','Outcome validation','Decision review'),
    assets: [asset('problem-case','Submitted problem','Investigate a representative occurrence of the problem in the submission.',81,55,3),asset('dependent-work','Dependent business activity','Check another activity that depends on the affected process.',57,73,2),asset('solution-test','Proposed solution test','Record the result of the submitted intervention in the exercise.',31,84)],
    operations: [
      ['collect-evidence','Collect evidence on the submitted problem','Identify which part of the stated problem applies to this case.'],
      ['stabilise-case','Stabilise the current case','Limit the unresolved impact while the proposed change is prepared.',-38,-6],
      ['restore-activity','Restore the affected activity','Use the reviewed evidence to bring the affected activity back into use.',-21,34],
      ['record-impact','Record the stakeholder impact','Describe what the affected stakeholder needs the proposed solution to change.'],
      ['verify-result','Verify the submitted outcome','Review whether the observed result addresses the actual submitted problem.'],
    ],
    events: [event('impact-expands','The problem affects a second activity','A linked activity now needs a check using the same submitted context.','dependent-work',11,-6),event('result-retested','The first result needs another check','Verify the solution against another observation before closing the case.','solution-test',8,-5)],
  }),
]

function workflow(config) {
  const [observe, protect, recover, confirm, check] = config.operations
  const { role, roleDetail, facilities, ...profile } = config
  return {
    ...profile,
    roles: { bti: bti(role, roleDetail), customer: networkCustomer },
    facilityLabels: facilities,
    actions: [
      study(...observe),
      action(...protect.slice(0, 3), 'bti', 'asset', 'delivery', { exposure: protect[3], health: protect[4], protect: true }, ['observed']),
      action(...recover.slice(0, 3), 'bti', 'asset', 'expansion', { exposure: recover[3], health: recover[4], trust: 3 }, ['protected'], true),
      action(...confirm, 'customer', 'asset', 'contracts', { observe: true, trust: 7, readiness: 10 }),
      update('Agree the business outcome', 'Agree with the specialist what the customer needs and which intervention may proceed.'),
      verify(...check),
    ],
    objective: goal(32, 78),
  }
}

const mechanism = (id, label, description, measurement, patterns, effect, ongoing = {}, requires = ['observed']) =>
  ({ id, label, description, measurement, patterns, facility: 'lab', effect, ongoing, requires })

const mechanisms = [
  mechanism('identity-check', 'Stronger sign-in controls', 'Apply the proposed sign-in safeguard to the selected simulated account. It reduces suspect access, and the legitimate owner may need to re-establish access.', 'Access risk after applying the proposed safeguard', [/passkeys?|passwordless|\bmfa\b|multi.factor|conditional access|stronger authentication|sign.in control/i], { exposure: -37, health: -6, protect: true }, { exposure: -3 }),
  mechanism('segmentation', 'Smaller containment boundary', 'Apply the proposed isolation or segmentation to the selected simulated asset. It limits continuing exposure while affected work is recovered.', 'Incident exposure after containment', [/segmen|isolate|isolation|quarantine|containment|zero trust|least privilege/i], { exposure: -44, health: -12, protect: true }, { exposure: -3 }),
  mechanism('monitoring', 'Earlier defensive evidence', 'Apply the proposed monitoring to the selected asset. It surfaces a defensive signal and improves readiness for a targeted response.', 'Exposure and readiness after earlier evidence', [/predict|monitor|telemetry|anomaly detection|early warning|\bsiem\b|observability|correlat|threat detection/i], { observe: true, exposure: -19, readiness: 21 }, { exposure: -2 }, []),
  mechanism('traffic-protection', 'Protection against service disruption', 'Apply the proposed defensive traffic control to the selected service. It reduces pressure and improves availability in the scenario.', 'Availability after the proposed defensive control', [/traffic filter|traffic protect|scrub|shield|rate limit|managed ddos|ddos protection|defensive filtering/i], { exposure: -34, health: 17, protect: true }, { health: 3 }),
  mechanism('protected-access', 'Reviewed data access', 'Apply the proposed access protection to the affected information. The game restricts suspect access while preparing approved access for recovery.', 'Residual data exposure after the proposed protection', [/data loss prevention|\bdlp\b|access review|access governance|token revoc|encrypt|redact|classification policy/i], { exposure: -39, health: -5, protect: true }, { exposure: -2 }),
  mechanism('resilient-recovery', 'Verified fallback and recovery', 'Apply the proposed fallback to restore priority service. A customer authorisation is needed because the action changes the active operating path.', 'Continuity after the proposed recovery', [/failover|fallback|standby|backup|resilien|recover|redundan|continuity/i], { exposure: -25, health: 32, protect: true }, { health: 3 }, ['observed', 'authorized']),
  mechanism('traffic-balance', 'Traffic rebalancing', 'Apply the proposed traffic or capacity management change to free the constrained path without losing its critical flows.', 'Congestion and service continuity after rebalancing', [/load balanc|traffic shap|bandwidth|routing polic|traffic prioriti|capacity|headroom|throughput/i], { exposure: -30, health: 24, protect: true }, { health: 2 }),
  mechanism('case-context', 'Persistent case context', 'Apply the proposed shared context or routing to the selected case. Its ownership and prior evidence stay attached while work proceeds.', 'Handoff friction after preserving case context', [/shared case|single case|case context|case history|ticket rout|triage|assign owner|context|handoff|self.service/i], { exposure: -35, health: 21, observe: true, protect: true }, { health: 2 }),
  mechanism('commercial-control', 'Source and terms reconciliation', 'Apply the proposed billing, supplier or pricing check to the selected discrepancy. This improves the evidence and reduces repeat exposure.', 'Commercial discrepancy after reconciliation', [/bill|invoic|reconcil|negotiat|cost allocat|supplier rate|pricing|supplier terms|financial report/i], { exposure: -40, health: 18, protect: true, readiness: 10 }, { exposure: -2 }),
  mechanism('workflow-automation', 'Automated workflow control', 'Apply the proposed workflow to the selected item after reviewing the prerequisite evidence. It reduces unresolved handling and protects the controlled path.', 'Remaining impact after the proposed workflow', [/automat|workflow|provision|activat|orchestrat|prerequisite|approval gate|integrat/i], { exposure: -26, health: 22, protect: true, readiness: 10 }, { health: 2 }),
  mechanism('evidence-trial', 'Evaluate the submitted change', 'Test the proposed change on a selected case and log a planning-model result for that case. The exact operating hypothesis is the solution entered in the brief.', 'Observed proof-of-value outcome against the submitted problem', [], { observe: true, exposure: -18, health: 12, readiness: 17 }),
]

const tidy = value => typeof value === 'string' ? value.trim() : ''
const canonical = value => tidy(value).replaceAll(/[–—]/g, '-')
const choices = entries => entries.map(({ id, label }) => ({ id, label }))
const scores = (entries, text, field) =>
  entries.map(entry => ({ entry, score: entry[field].reduce((sum, expression, index) => sum + (expression.test(text) ? 4 / (index + 1) : 0), 0) }))
    .sort((a, b) => b.score - a.score)

const categoryProfile = {
  Cybersecurity: 'security',
  'Cyber Security': 'security',
  Security: 'security',
  'Network Operations': 'network',
  'Service Assurance': 'network',
  'Service Delivery': 'activation',
  'Customer Experience': 'handoffs',
  'Commercial & Cost': 'commercial',
}

function pickProblem(idea, domain) {
  const match = profiles.find(profile => profile.id === domain)
  if (match) return match
  const problemMatch = scores(profiles, canonical(idea.problem), 'signals')[0]
  if (problemMatch.score) return problemMatch.entry
  const titleMatch = scores(profiles, canonical(idea.title), 'signals')[0]
  if (titleMatch.score) return titleMatch.entry
  return profiles.find(profile => profile.id === categoryProfile[idea.category]) ?? profiles.at(-1)
}

export function compileMission(idea = {}, { domain, mechanism: change } = {}) {
  const profile = pickProblem(idea, domain)
  const selected = mechanisms.find(item => item.id === change)
  const proposed = scores(mechanisms, canonical(idea.solution), 'patterns')[0]
  const chosen = selected ?? (proposed.score ? proposed.entry : mechanisms.at(-1))
  const { patterns, ...intervention } = chosen
  const { signals, operations, role, roleDetail, ...content } = profile
  const title = tidy(idea.title) || 'New BTI idea'
  const problem = tidy(idea.problem)
  const solution = tidy(idea.solution)
  const urgent = /\b(?:urgent|critical|severe|widespread|ongoing outage|time-sensitive)\b/i.test(problem)
  const linked = /\b(?:multi-site|cross-team|shared dependency|multiple (?:sites|regions|teams|services))\b/i.test(problem)
  const selectedAssets = profile.id === 'custom' ? [
    { ...content.assets[0], label: title, detail: problem || content.assets[0].detail },
    content.assets[1],
    { ...content.assets[2], detail: solution || content.assets[2].detail },
  ] : content.assets
  const assets = selectedAssets.map((item, index) => {
    if (index === 0 && urgent) return { ...item, exposure: Math.min(95, item.exposure + 5), health: item.health - 5 }
    if (index === 1 && linked) return { ...item, exposure: Math.min(90, item.exposure + 6), criticality: Math.min(3, item.criticality + 1) }
    return { ...item }
  })
  const pressure = urgent
    ? ' Protect the urgent activity first.'
    : linked ? ' Check the linked area before closing the case.' : ''

  return {
    ...content,
    title,
    problem,
    solution,
    opening: content.opening + pressure,
    assets,
    intervention,
    actions: [...content.actions, statusUpdate],
    choices: { domains: choices(profiles), mechanisms: choices(mechanisms) },
  }
}
