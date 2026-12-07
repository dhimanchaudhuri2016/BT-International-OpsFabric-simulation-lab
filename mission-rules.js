const roles = ['bti', 'customer']
const defaultMaxTurns = 28

function bounded(value) {
  return Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
}

function hash(value) {
  let result = 2166136261
  for (const symbol of String(value)) result = Math.imul(result ^ symbol.codePointAt(0), 16777619)
  return result >>> 0
}

function roll(state, salt, limit) {
  return hash(state.seed + '/' + state.turn + '/' + salt) % limit
}

function freshCode() {
  const random = globalThis.crypto?.getRandomValues(new Uint32Array(2))
  return random
    ? Array.from(random, value => value.toString(36)).join('-').toUpperCase()
    : (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 11)).toUpperCase()
}

function actionList(spec) {
  const intervention = spec.intervention
  return [...spec.actions, {
    id: 'deploy',
    label: intervention.label,
    description: intervention.description,
    role: intervention.role ?? 'bti',
    target: intervention.target ?? 'asset',
    facility: intervention.facility ?? 'lab',
    effect: intervention.effect ?? {},
    requires: intervention.requires ?? ['observed'],
    repeatable: false,
  }]
}

function stable(state, asset) {
  return asset.exposure <= state.spec.objective.maxExposure && asset.health >= state.spec.objective.minHealth
}

const requirementText = {
  observed: 'Inspect this area first.',
  protected: 'Protect this area first.',
  stable: 'Bring exposure and service health within the mission targets first.',
  authorized: 'Ask the customer desk to authorise this action first.',
  deployed: 'Apply the proposed solution first.',
}

function hasRequirement(state, asset, requirement) {
  if (requirement === 'observed') return asset ? asset.observed : state.assets.some(item => item.observed)
  if (requirement === 'protected') return asset ? asset.protected : state.assets.some(item => item.protected)
  if (requirement === 'stable') return asset ? stable(state, asset) : state.assets.every(item => stable(state, item))
  if (requirement === 'authorized') return state.authorized
  if (requirement === 'deployed') return state.deployed.length > 0
  return false
}

function actionKey(action, asset) {
  return action.id + '/' + (asset?.id ?? 'global')
}

function actionReason(state, action, asset, role, automated = false) {
  if (state.outcome !== 'active') return 'The mission has ended.'
  if (!roles.includes(role)) return 'Choose an available role.'
  if (!automated && state.mode !== 'dual' && state.mode !== role) return 'The other desk is operated by the simulator.'
  if (action.role !== 'either' && action.role !== role) return 'This action belongs to the ' + state.spec.roles[action.role].label + '.'
  if (action.target === 'asset' && !asset) return 'Select an area.'
  if (action.repeatable === false && !action.effect?.verify && state.used[actionKey(action, asset)]) return 'This action has already been applied here.'
  if (action.id !== 'deploy' && action.effect?.observe && asset?.observed) return 'This area has already been inspected.'
  if (action.effect?.verify && asset?.verified) return 'This area has already been verified.'
  const pending = (action.requires ?? []).find(requirement => !hasRequirement(state, asset, requirement))
  return pending ? requirementText[pending] ?? 'Complete the prerequisite before using this action.' : ''
}

function addHistory(state, entry) {
  state.history.unshift({ turn: state.turn, ...entry })
  if (state.history.length > 80) state.history.pop()
}

function affectedAssets(state, asset) {
  return asset ? [asset] : state.assets
}

function measureEffect(state, asset, effect, countImpact = false) {
  const total = { exposure: 0, health: 0, trust: 0, readiness: 0 }
  if (Number.isFinite(effect.trust)) {
    const previous = state.trust
    state.trust = bounded(previous + effect.trust)
    total.trust = state.trust - previous
  }
  if (Number.isFinite(effect.readiness)) {
    const previous = state.readiness
    state.readiness = bounded(previous + effect.readiness)
    total.readiness = state.readiness - previous
  }
  if (effect.authorize) state.authorized = true

  for (const target of affectedAssets(state, asset)) {
    const beforeExposure = target.exposure
    const beforeHealth = target.health
    target.exposure = bounded(target.exposure + (effect.exposure ?? 0))
    target.health = bounded(target.health + (effect.health ?? 0))
    total.exposure += beforeExposure - target.exposure
    total.health += target.health - beforeHealth
    if (effect.observe) target.observed = true
    if (typeof effect.protect === 'boolean') target.protected = effect.protect
    if (effect.verify) target.verified = true
    if ((target.exposure > beforeExposure || target.health < beforeHealth) && !stable(state, target)) target.verified = false
  }

  if (countImpact) {
    for (const [key, change] of Object.entries(total)) state.impact[key] += change
  }
  return total
}

function describeEffect(state, changes, effect) {
  const pieces = []
  const descriptions = [
    [changes.exposure, state.spec.exposureLabel ?? 'Exposure', 'lower', 'higher'],
    [changes.health, state.spec.healthLabel ?? 'Health', 'higher', 'lower'],
    [changes.trust, 'Customer confidence', 'higher', 'lower'],
    [changes.readiness, 'Response readiness', 'higher', 'lower'],
  ]
  for (const [value, label, positive, negative] of descriptions) {
    if (value) pieces.push(label + ' ' + Math.abs(value) + ' points ' + (value > 0 ? positive : negative))
  }
  if (effect.observe && !pieces.length) pieces.push('Evidence recorded')
  if (effect.protect) pieces.push('Protection active')
  if (effect.verify) pieces.push('Outcome verified')
  if (effect.authorize) pieces.push('Customer authorisation recorded')
  return pieces.length ? pieces.join(' · ') + '.' : 'Decision recorded.'
}

function perform(state, action, asset, role, automated = false) {
  const effect = action.effect ?? {}
  const applied = action.id === 'deploy'
  const change = measureEffect(state, asset, effect, applied)
  if (action.repeatable === false) state.used[actionKey(action, asset)] = true
  if (applied) {
    for (const target of affectedAssets(state, asset)) {
      if (!state.deployed.includes(target.id)) state.deployed.push(target.id)
    }
  }
  addHistory(state, {
    kind: applied ? 'solution' : automated ? 'counterpart' : 'action',
    label: action.label,
    detail: describeEffect(state, change, effect),
    asset: asset?.label,
    role: state.spec.roles[role].label + (automated ? ' · simulator' : ''),
  })
}

function summarise(state) {
  return {
    exposure: Math.max(0, ...state.assets.map(asset => asset.exposure)),
    health: Math.min(100, ...state.assets.map(asset => asset.health)),
    verified: state.assets.filter(asset => asset.verified).length,
    trust: state.trust,
    readiness: state.readiness,
    deployed: state.deployed.length,
  }
}

function goals(state, summary) {
  const { objective } = state.spec
  const checks = [
    ['exposure', state.spec.exposureLabel, summary.exposure, objective.maxExposure, summary.exposure <= objective.maxExposure, 'max'],
    ['health', state.spec.healthLabel, summary.health, objective.minHealth, summary.health >= objective.minHealth, 'min'],
    ['verified', 'Areas verified', summary.verified, objective.minVerified, summary.verified >= objective.minVerified, 'min'],
    ['trust', 'Customer confidence', summary.trust, objective.minTrust, summary.trust >= objective.minTrust, 'min'],
    ['solution', 'Proposed solution applied', summary.deployed, 1, summary.deployed > 0, 'min'],
  ]
  return checks.map(([id, label, current, target, complete, direction]) => ({ id, label, current, target, complete, direction }))
}

function resolve(state) {
  if (goals(state, summarise(state)).every(check => check.complete)) {
    state.outcome = 'won'
    addHistory(state, { kind: 'outcome', label: 'Mission complete', detail: state.spec.goal })
    return
  }
  if (state.turn >= state.maxTurns) {
    state.outcome = 'lost'
    addHistory(state, { kind: 'outcome', label: 'Response window closed', detail: 'Review the remaining mission targets before trying another run.' })
  }
}

function supportScore(state, action, asset) {
  const effect = action.effect ?? {}
  if (effect.authorize) return state.authorized ? 0 : 34
  if (action.id === 'deploy') return state.deployed.length ? 0 : 31
  if (effect.observe) return state.assets.some(item => item.observed) ? 7 : 28 + (asset?.exposure ?? 0) / 10
  if (effect.verify) return asset && stable(state, asset) ? 24 : 0
  const repair = asset ? Math.min(100 - asset.health, Math.max(0, effect.health ?? 0)) : 0
  const containment = asset ? Math.min(asset.exposure, Math.max(0, -(effect.exposure ?? 0))) : 0
  const trust = Math.min(100 - state.trust, Math.max(0, effect.trust ?? 0))
  const protection = effect.protect && asset && !asset.protected ? 8 : 0
  return repair + containment + trust / 2 + protection
}

function counterpartTurn(state) {
  if (state.mode === 'dual' || state.turn % 2 !== 0) return
  const role = state.mode === 'customer' ? 'bti' : 'customer'
  const candidates = actionList(state.spec).filter(action => action.role === role).flatMap(action => {
    const targets = action.target === 'asset' ? state.assets : [null]
    return targets.filter(asset => !actionReason(state, action, asset, role, true)).map(asset => ({ action, asset, score: supportScore(state, action, asset) }))
  }).sort((first, second) => second.score - first.score)
  const choice = candidates[0]
  if (choice?.score > 0) perform(state, choice.action, choice.asset, role, true)
}

function incidentTurn(state) {
  const events = state.spec.events
  if (!events.length || state.turn < state.nextIncident) return
  const choices = events.length > 1 ? events.filter(event => event.id !== state.incident.id) : events
  const incident = choices[roll(state, 'incident', choices.length)]
  const asset = state.assets.find(item => item.id === incident.asset) ?? state.assets[roll(state, 'asset', state.assets.length)]
  const damping = asset.protected ? 0.35 : 1
  const exposure = Math.round((incident.exposure ?? 0) * damping)
  const health = Math.round((incident.health ?? 0) * damping)
  const change = measureEffect(state, asset, { exposure, health })
  const effect = describeEffect(state, change, {})
  state.incident = { ...incident, asset: asset.id }
  state.nextIncident = state.turn + 2 + roll(state, 'interval', 3)
  addHistory(state, { kind: 'incident', label: incident.label, detail: incident.description + ' ' + effect, asset: asset.label })
}

function advance(state) {
  const ongoing = state.spec.intervention.ongoing
  if (ongoing) {
    for (const asset of state.assets.filter(item => state.deployed.includes(item.id))) measureEffect(state, asset, ongoing, true)
  }
  counterpartTurn(state)
  resolve(state)
  if (state.outcome !== 'active') return state
  incidentTurn(state)
  resolve(state)
  return state
}

export function createMission(spec, { mode = 'dual', seed } = {}) {
  const code = String(seed ?? '').trim() || freshCode()
  const assets = spec.assets.map(asset => ({
    ...asset,
    observed: Boolean(asset.observed),
    protected: Boolean(asset.protected),
    verified: Boolean(asset.verified),
    exposure: bounded(asset.exposure),
    health: bounded(asset.health),
  }))
  const initial = {
    version: 1, spec, mode: roles.includes(mode) ? mode : 'dual',
    runCode: code, seed: hash(code), turn: 0, maxTurns: spec.objective.maxTurns ?? defaultMaxTurns,
    assets, trust: bounded(spec.objective.initialTrust ?? 65), readiness: 0, authorized: false,
    deployed: [], impact: { exposure: 0, health: 0, trust: 0, readiness: 0 },
    outcome: 'active', incident: { id: 'opening', label: spec.label, description: spec.opening },
    history: [], used: {}, error: '', nextIncident: 0,
  }
  initial.nextIncident = 1 + roll(initial, 'opening', 3)
  initial.baseline = summarise(initial)
  addHistory(initial, { kind: 'incident', label: spec.label, detail: spec.opening })
  return initial
}

export function actMission(state, { id, target, role = state.mode === 'customer' ? 'customer' : 'bti' } = {}) {
  if (id === 'tick' || id === 'wait') return tickMission(state)
  const action = actionList(state.spec).find(item => item.id === id)
  if (!action) return { ...state, error: 'Choose one of the mission actions.' }
  const asset = action.target === 'asset' ? state.assets.find(item => item.id === target) : null
  const reason = actionReason(state, action, asset, role)
  if (reason) return { ...state, error: reason }
  const next = structuredClone(state)
  next.error = ''
  next.turn += 1
  perform(next, action, asset ? next.assets.find(item => item.id === asset.id) : null, role)
  return advance(next)
}

export function tickMission(state) {
  if (state.outcome !== 'active') return state
  const next = structuredClone(state)
  next.error = ''
  next.turn += 1
  return advance(next)
}

function debrief(state, summary, checks) {
  if (state.outcome === 'active') return null
  return {
    outcome: state.outcome,
    title: state.outcome === 'won' ? 'Mission complete' : 'Response window closed',
    summary: state.outcome === 'won'
      ? state.spec.goal : 'The simulation reached its response limit with targets still open.',
    checks,
    achieved: checks.filter(check => check.complete).length,
    turns: state.turn,
    baseline: state.baseline,
    final: summary,
    impact: state.impact,
    measurement: state.spec.intervention.measurement,
  }
}

export function missionView(state, options = {}) {
  const selected = typeof options === 'string' ? { role: options } : options
  const role = selected.role ?? (state.mode === 'customer' ? 'customer' : 'bti')
  const summary = summarise(state)
  const checks = goals(state, summary)
  const actions = actionList(state.spec).filter(action => !selected.facility || action.facility === selected.facility).map(action => {
    const candidates = action.target === 'asset' ? state.assets : []
    const targets = candidates.map(asset => {
      const reason = actionReason(state, action, asset, role)
      return { id: asset.id, label: asset.label, available: !reason, reason }
    })
    const picked = selected.target ? targets.find(asset => asset.id === selected.target) : null
    const reason = action.target !== 'asset' ? actionReason(state, action, null, role)
      : picked ? picked.reason : targets.some(asset => asset.available) ? '' : targets[0]?.reason ?? 'Select an area.'
    return { ...action, targets, available: !reason, reason }
  })
  return {
    role, runCode: state.runCode, turn: state.turn, maxTurns: state.maxTurns,
    outcome: state.outcome, incident: state.incident, history: state.history,
    summary, checks, actions, assets: state.assets, authorized: state.authorized,
    intervention: { ...state.spec.intervention, deployed: state.deployed.length, impact: state.impact },
    debrief: debrief(state, summary, checks),
  }
}
