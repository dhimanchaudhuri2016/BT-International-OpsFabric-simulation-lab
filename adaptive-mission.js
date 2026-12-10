import { escapeMission as safe, missionIcon as icon } from './mission-scenes.js'
import { missionWorldLayout } from './mission-world.js'

const modes = {
  signal: {
    title: 'Signal Defence',
    hint: 'Aim at flagged signals and shield the service. Leave verified work online.',
    icon: 'alert',
  },
  routing: {
    title: 'Service Recovery',
    hint: 'Route priority work through the right desks with a limited response budget.',
    icon: 'layers',
  },
  field: {
    title: '3D Field Response',
    hint: 'Walk, sprint or drive to the response stations. Inspect the incident and act on site.',
    icon: 'gamepad',
  },
}

const signals = {
  identity: ['Suspect session', 'Verified sign-in'],
  endpoint: ['Flagged device', 'Verified workspace'],
  availability: ['Disruption signal', 'Legitimate request'],
  'data-exposure': ['Exposure warning', 'Approved access'],
  security: ['Flagged activity', 'Verified activity'],
  capacity: ['Congestion alert', 'Priority traffic'],
  network: ['Degradation alert', 'Healthy connection'],
}
const fastControls = new Set(['monitoring', 'traffic-protection', 'identity-check', 'segmentation', 'protected-access'])
const riskProfiles = new Set(['identity', 'endpoint', 'availability', 'data-exposure', 'security'])
const signalSkins = {
  identity: 'indigo', endpoint: 'green', availability: 'orange', 'data-exposure': 'violet', capacity: 'teal',
}
const routingDesks = [
  { id: 'exchange', need: 'Evidence is missing', help: 'Check the evidence' },
  { id: 'delivery', need: 'Continuity is at risk', help: 'Stabilise the work' },
  { id: 'expansion', need: 'The outcome needs testing', help: 'Confirm recovery' },
]
const solutionDesk = {
  'case-context': 'exchange',
  'commercial-control': 'exchange',
  'workflow-automation': 'delivery',
  'resilient-recovery': 'expansion',
  'traffic-balance': 'delivery',
  monitoring: 'exchange',
  'evidence-trial': 'expansion',
}
const waveCount = { customer: 2, bti: 3 }
const continuityThreshold = 35
const roundMs = 14000

export function recommendedMission(spec) {
  const { id, problem, intervention } = spec
  const physical = /\b(?:site visit|site access|physical|hardware replacement|on.?site|fibre cut|walkthrough|datacentre|data centre|field engineer)\b/i.test(problem)
  let mode = 'routing'
  if (riskProfiles.has(id) || (!physical && fastControls.has(intervention.id))) mode = 'signal'
  else if (physical || ['network', 'continuity'].includes(id)) mode = 'field'
  return { id: mode, ...modes[mode] }
}

export function recommendationMarkup(spec) {
  const mode = recommendedMission(spec)
  return `<article class="am-recommendation" data-style="${mode.id}">
    <span class="am-style-icon">${icon(mode.icon)}</span>
    <div><h3>${mode.title}</h3><p>${mode.hint}</p></div>
  </article>`
}

function seededRandom(key) {
  let value = 2166136261
  for (const letter of key) value = Math.imul(value ^ letter.charCodeAt(0), 16777619)
  return count => {
    value = Math.imul(value ^ (value >>> 15), 2246822507)
    value = Math.imul(value ^ (value >>> 13), 3266489909)
    return (value >>> 0) % count
  }
}

function waveFor(seed, spec, role, number) {
  const random = seededRandom([seed, spec.id, spec.problem, spec.solution, role, number].join('|'))
  const cells = Array.from({ length: 9 }, (_, index) => index)
  const issueCount = spec.id === 'availability' ? 5 : riskProfiles.has(spec.id) ? 4 : 3
  return Array.from({ length: issueCount + 2 }, (_, index) => {
    const asset = spec.assets[(number + index + random(spec.assets.length)) % spec.assets.length]
    return {
      slot: cells.splice(random(cells.length), 1)[0],
      hazard: index < issueCount,
      asset: asset.label,
      weight: asset.criticality ?? 1,
    }
  })
}

function queueFor(seed, spec, role, number) {
  const random = seededRandom([seed, spec.id, spec.problem, spec.solution, role, number, 'routing'].join('|'))
  return spec.assets.map((asset, index) => {
    const desk = routingDesks[(index + number + (role === 'bti' ? 1 : 0)) % routingDesks.length]
    return { asset, desk, weight: 1 + random(3), cost: 2 + random(2) }
  })
}

function newRound(mode) {
  return mode === 'signal' ? { hits: [], running: false } : { choices: [] }
}

function bounded(value) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function freshState(spec, mode, role, useProposal = true, handoff) {
  const weightedHealth = Math.round(spec.assets.reduce((sum, asset) => sum + asset.health, 0) / spec.assets.length)
  const health = handoff ?? weightedHealth - (role === 'bti' ? 37 : 13)
  return {
    phase: 'ready',
    role,
    number: 0,
    start: bounded(health),
    health: bounded(health),
    customerHealth: handoff ?? null,
    btiStart: role === 'bti' ? bounded(health) : null,
    mistakes: 0,
    solved: 0,
    useProposal,
    round: newRound(mode),
  }
}

function phaseResult(state, recoveryTarget) {
  if (state.role === 'customer') return state.health < continuityThreshold ? 'Customer service lost' : 'Customer service still running'
  return state.health >= recoveryTarget ? 'Service restored' : 'Recovery incomplete'
}

const artwork = {
  signal: 'mission-security.webp',
  routing: 'pov-stakeholder.webp',
  delivery: 'mission-provision.webp',
  contact: 'pov-customer.webp',
}

export function mountAdaptiveMission(root, mission, {
  type, saved, handoff, onBack, onChange, paintIcons,
} = {}) {
  const { spec, seed, runCode } = mission
  const mode = type ?? recommendedMission(spec).id
  const role = handoff !== undefined || mission.mode === 'bti' ? 'bti' : 'customer'
  const layout = missionWorldLayout(spec, seed)
  const intervention = spec.intervention
  const recoveryTarget = spec.objective.minHealth
  let state = saved ?? freshState(spec, mode, role, true, handoff)
  let timeLeft = roundMs
  let interval
  let deadline
  let timed = saved?.timed ?? true
  const original = freshState(spec, mode, role, true, handoff)
  const theme = signalSkins[spec.id] ?? 'teal'

  function save() {
    onChange?.({ ...state, timed, round: { ...state.round, running: false } }, mode)
  }

  function stop(keepTime = false) {
    window.clearInterval(interval)
    interval = undefined
    if (keepTime && deadline) timeLeft = Math.max(0, deadline - performance.now())
    deadline = undefined
  }

  function draw(focus) {
    const { health, phase, role: active, number, useProposal } = state
    const art = artwork[mode === 'signal' ? 'signal' : spec.id === 'activation' ? 'delivery' : spec.id === 'handoffs' ? 'contact' : 'routing']
    root.innerHTML = `<section class="am-mission" data-style="${mode}" data-theme="${theme}">
      <header class="am-header" style="--am-art:url(assets/${art})">
        <button class="button am-back" type="button" data-am="back">${icon('back')} Mission setup</button>
        <div><span class="im-kicker">${safe(layout.name)} · ${safe(layout.time)}</span>
          <h2 tabindex="-1" data-am-heading>${modes[mode].title}</h2>
          <p>${safe(spec.title)} · ${safe(spec.environment)}</p></div>
      </header>
      <div class="am-body">
        <div class="am-status-bar">
          <div><span>Perspective</span><strong>${safe(spec.roles[active].label)}</strong></div>
          <div><span>${safe(spec.healthLabel)}</span><strong data-am-health>${health} / 100</strong><meter min="0" max="100" value="${health}" aria-label="${safe(spec.healthLabel)}"></meter></div>
          <div><span>Scenario</span><strong>${useProposal ? active === 'customer' ? 'Proposed solution at handoff' : safe(intervention.label) : 'Existing controls'}</strong></div>
        </div>
        ${phase === 'play' ? `<section class="am-board" aria-label="Interactive challenge">
          <div class="am-board-title"><div><h3 tabindex="-1" data-am-stage>${mode === 'signal' ? 'Wave' : 'Response window'} ${number + 1} of ${waveCount[active]}</h3><p>${safe(incidentLabel())}</p></div>${mode === 'signal' ? '<strong class="am-countdown" data-am-countdown aria-label="Time left"></strong>' : ''}</div>
          ${mode === 'signal' ? signalBoard() : routeBoard()}
        </section>` : resultMarkup()}
        <details class="am-brief"><summary>Submitted problem and solution · Run ${safe(runCode)}</summary>
          <dl><div><dt>Problem</dt><dd>${safe(spec.problem)}</dd></div><div><dt>Solution</dt><dd>${safe(spec.solution)}</dd></div></dl></details>
      </div></section>`
    paintIcons(root)
    paintTime()
    renderBudget()
    save()
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
  }

  function incidentLabel() {
    const events = spec.events
    return state.number === 0 ? spec.opening : events[(seed + state.number + (state.role === 'bti' ? 1 : 0)) % events.length]?.label ?? spec.opening
  }

  function resultMarkup() {
    const { phase, role: active, health, useProposal, comparison } = state
    const title = phase === 'ready' ? active === 'customer' ? 'Play the disruption' : 'Take the recovery desk' : phaseResult(state, recoveryTarget)
    const signalRules = signalSupport()
      ? signalSupport().description
      : 'Choose flagged targets with a click, tap, or the keyboard. Hitting verified work reduces service.'
    const routeRules = active === 'bti' && useProposal
      ? 'The proposed change frees response slots and reduces the routing cost at the highlighted desk.'
      : 'Compare each case’s need with the desk responsibilities. Unhandled cases and wrong desks reduce service.'
    return `<section class="am-result" data-stage="${phase}">
      <div><h3 data-am-stage tabindex="-1">${title}</h3>
      <p>${phase === 'ready' ? safe(spec.opening) : safe(debriefLine())}</p></div>
      ${phase === 'ready' ? `<p>${mode === 'signal' ? signalRules : routeRules}</p>
        ${mode === 'signal' ? '<label class="am-time-option"><input type="checkbox" data-am-untimed ' + (timed ? '' : 'checked') + '> Play without a timer</label>' : ''}
        <button type="button" class="button button--primary" data-am="start">${icon('play')} ${active === 'customer' ? 'Begin customer round' : 'Begin BTI recovery'}</button>`
        : phase === 'handoff' ? `<p>${health < continuityThreshold ? 'The customer could not maintain service. The BTI specialist inherits the outage.' : 'The BTI specialist inherits the current service state and can improve it.'}</p>
        <button type="button" class="button button--primary" data-am="handoff">${icon('headset')} Play BTI recovery</button>`
        : `<div class="am-score-grid">
          ${state.customerHealth !== null ? score('At customer handoff', state.customerHealth + ' / 100') : ''}
          ${score('BTI recovery impact', signed(health - state.btiStart) + ' points')}
          ${score('Correct responses', state.solved)}
          ${score('Missed or incorrect', state.mistakes)}
        </div>
        ${comparison && comparison.useProposal !== useProposal ? `<p>${signed(health - comparison.health)} points from the previous run, which finished at ${comparison.health} / 100 ${comparison.useProposal ? 'with the proposed solution' : 'with existing controls'}. Use the same choices to test the effect of the intervention.</p>` : ''}
        <button type="button" class="button button--primary" data-am="replay">${icon('play')} ${useProposal ? 'Replay with existing controls' : 'Replay with the proposed solution'}</button>`}
    </section>`
  }

  function debriefLine() {
    if (state.phase === 'handoff') return spec.healthLabel + ' is ' + state.health + ' / 100 after the customer round.'
    return state.health >= recoveryTarget
      ? spec.healthLabel + ' reaches the recovery target of ' + recoveryTarget + ' / 100. ' + spec.goal
      : 'The recovery target is ' + recoveryTarget + ' / 100. Review which cases were missed or given the wrong response.'
  }

  function score(label, value) {
    return `<div><span>${safe(label)}</span><strong>${safe(value)}</strong></div>`
  }

  function signed(value) {
    return value > 0 ? '+' + value : String(value)
  }

  function signalsForRound() {
    return waveFor(seed, spec, state.role, state.number)
  }

  function signalSupport() {
    if (state.role !== 'bti' || !state.useProposal) return null
    if (intervention.effect.observe) return { time: 6000, loss: 8, recovery: 10, description: 'Earlier evidence gives you six more seconds to recognise and report flagged signals.' }
    if (intervention.effect.health > 0) return { time: 3000, loss: 7, recovery: 14, description: 'Each correct intervention restores more of the affected service.' }
    return { time: 3000, loss: 5, recovery: 12, description: 'The proposed safeguard reduces the impact of missed warnings and preserves more service.' }
  }

  function signalBoard() {
    const [challenge, healthy] = signals[spec.id] ?? ['Flagged signal', 'Verified work']
    const signalMap = new Map(signalsForRound().map(item => [item.slot, item]))
    return `<p class="am-instructions">${state.role === 'customer' ? 'Report flagged signals' : 'Shield flagged signals'}. Keep verified work running.</p>
      <div class="am-radar" aria-label="Signal grid">
        ${Array.from({ length: 9 }, (_, index) => {
          const signal = signalMap.get(index)
          if (!signal) return '<span class="am-empty-cell" aria-hidden="true"><span>+</span></span>'
          const hit = state.round.hits.includes(index)
          const label = signal.hazard ? challenge : healthy
          const kind = hit ? signal.hazard ? 'protected' : 'interrupted' : signal.hazard ? 'flagged' : 'verified'
          return `<button type="button" class="am-target" data-am-slot="${index}" data-kind="${kind}" ${hit || (timed && !state.round.running) ? 'disabled' : ''} aria-label="${safe(label + ', ' + signal.asset)}">
            <span class="am-reticle" aria-hidden="true"><span>${hit ? icon(signal.hazard ? 'check-circle' : 'alert') : icon(signal.hazard ? 'alert' : 'lock')}</span></span>
            <strong>${safe(hit ? signal.hazard ? 'Protected' : 'Interrupted' : label)}</strong><small>${safe(signal.asset)}</small>
          </button>`
        }).join('')}
      </div>
      <div class="am-actions">
        ${timed ? `<button class="button button--outlined" type="button" data-am="timer">${state.round.running ? 'Pause timer' : 'Run timer'}</button>` : ''}
        <button class="button button--primary" type="button" data-am="next" ${timed && !state.round.running ? 'disabled' : ''}>End wave</button>
      </div>`
  }

  function routeChoices() {
    return queueFor(seed, spec, state.role, state.number)
  }

  function helpDesk() {
    return state.useProposal && state.role === 'bti' ? solutionDesk[intervention.id] ?? 'expansion' : null
  }

  function routeBoard() {
    return `<p class="am-instructions">Choose a desk for each work item you can cover. Prioritise cases with the greatest impact.</p>
      <div class="am-desks">${routingDesks.map(desk => `<div data-assisted="${helpDesk() === desk.id}"><strong>${safe(spec.facilityLabels[desk.id])}</strong>
        <span>${desk.help}${helpDesk() === desk.id ? ' · Proposed solution active' : ''}</span></div>`).join('')}</div>
      <div class="am-queue">${routeChoices().map(({ asset, desk, weight, cost }, index) => {
        const work = state.round.choices[index] || ''
        return `<label class="am-ticket"><strong>${safe(asset.label)}</strong><span>${desk.need} · Impact ${weight}/3</span>
          <span>Response desk</span>
          <select data-am-route="${index}"><option value="">Leave for the next team</option>
            ${routingDesks.map(({ id }) => `<option value="${id}" ${work === id ? 'selected' : ''}>${safe(spec.facilityLabels[id])} · ${routeCost(id, cost)} slots</option>`).join('')}
          </select></label>`
      }).join('')}</div>
      <div class="am-actions"><p data-am-budget role="status"></p><button class="button button--primary" type="button" data-am="next">Commit response</button></div>`
  }

  function routeCost(id, cost) {
    return helpDesk() === id ? Math.max(1, cost - 1) : cost
  }

  function budget() {
    return state.role === 'bti' ? (state.useProposal ? 8 : 6) : 5
  }

  function renderBudget() {
    const node = root.querySelector('[data-am-budget]')
    if (!node) return
    const used = routeChoices().reduce((sum, { cost }, index) => {
      const choice = state.round.choices[index]
      return sum + (choice ? routeCost(choice, cost) : 0)
    }, 0)
    node.textContent = used > budget() ? `Reduce your allocation by ${used - budget()} slots.` : `${budget() - used} of ${budget()} slots left`
    node.dataset.over = String(used > budget())
    root.querySelector('[data-am="next"]').disabled = used > budget()
  }

  function step() {
    stop()
    if (mode === 'signal') {
      for (const signal of signalsForRound()) {
        if (!signal.hazard || state.round.hits.includes(signal.slot)) continue
        state.health = bounded(state.health - (signalSupport()?.loss ?? 10) - signal.weight)
        state.mistakes++
      }
    } else {
      const assisted = helpDesk()
      routeChoices().forEach(({ desk, weight }, index) => {
        const pathway = state.round.choices[index]
        if (pathway === desk.id) {
          state.solved++
          state.health = bounded(state.health + (state.role === 'bti' ? 9 : 3) * weight + (assisted === pathway ? 6 : 0))
        } else {
          state.mistakes++
          state.health = bounded(state.health - (pathway ? 7 : 5) * weight)
        }
      })
    }
    state.number++
    state.round = newRound(mode)
    state.phase = state.number < waveCount[state.role] ? 'play' : state.role === 'customer' ? 'handoff' : 'finished'
    resetTime()
    if (state.phase === 'play' && mode === 'signal' && timed) startTimer()
    draw('[data-am-stage]')
  }

  function resetTime() {
    timeLeft = roundMs + (signalSupport()?.time ?? 0)
  }

  function paintTime() {
    const display = root.querySelector('[data-am-countdown]')
    if (!display) return
    display.hidden = !timed
    display.textContent = Math.ceil(timeLeft / 1000) + ' s'
    display.dataset.urgent = String(timeLeft < 4000)
  }

  function timer() {
    if (state.round.running) {
      stop(true)
      state.round.running = false
    } else startTimer()
    draw('[data-am="timer"]')
  }

  function startTimer() {
    deadline = performance.now() + timeLeft
    state.round.running = true
    interval = window.setInterval(() => {
      timeLeft = Math.max(0, deadline - performance.now())
      if (timeLeft <= 0) step()
      else paintTime()
    }, 125)
  }

  function hit(slot) {
    const signal = signalsForRound().find(entry => entry.slot === slot)
    if (!signal || state.round.hits.includes(slot)) return
    state.round.hits.push(slot)
    if (signal.hazard) {
      state.solved++
      state.health = bounded(state.health + (state.role === 'customer' ? 3 : signalSupport()?.recovery ?? 8))
    } else {
      state.mistakes++
      state.health = bounded(state.health - 12)
    }
    draw('[data-am-slot]:enabled, [data-am="next"]')
  }

  function onClick(event) {
    const button = event.target.closest('button')
    if (!button || !root.contains(button)) return
    if (button.hasAttribute('data-am-slot')) hit(Number(button.dataset.amSlot))
    const action = button.dataset.am
    if (action === 'back') onBack()
    if (action === 'start') {
      timed = !root.querySelector('[data-am-untimed]')?.checked
      state.phase = 'play'
      if (mode === 'signal' && timed) startTimer()
      draw('[data-am-stage]')
    }
    if (action === 'next') step()
    if (action === 'timer') timer()
    if (action === 'handoff') {
      state.customerHealth = state.health
      state.btiStart = state.health
      state.phase = 'ready'
      state.role = 'bti'
      state.number = 0
      state.round = newRound(mode)
      resetTime()
      draw('[data-am-stage]')
    }
    if (action === 'replay') {
      const comparison = { health: state.health, useProposal: state.useProposal }
      state = { ...original, useProposal: !state.useProposal, comparison, round: newRound(mode) }
      resetTime()
      draw('[data-am-stage]')
    }
  }

  function onSelect(event) {
    if (!event.target.matches('[data-am-route]')) return
    state.round.choices[Number(event.target.dataset.amRoute)] = event.target.value
    renderBudget()
    save()
  }

  root.addEventListener('click', onClick)
  root.addEventListener('change', onSelect)
  resetTime()
  draw('[data-am-heading]')
  return () => {
    stop()
    root.removeEventListener('click', onClick)
    root.removeEventListener('change', onSelect)
  }
}
