import { compileIdeaScenario } from './idea-scenario.js'
import { formatGBP } from './model.js'

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

function excerpt(text) {
  return text.length > 340 ? text.slice(0, 337).trimEnd() + '…' : text
}

function signals(profile) {
  if (!profile.evidence.length) return profile.source === 'selected' ? 'Selected for this run.' :
    profile.source === 'category' ? 'Starting model from the idea’s category.' :
    'Starting model for a custom idea.'
  return 'Matched “' + profile.evidence.slice(0, 3).join('”, “') + '” in the ' + profile.source + '.'
}

function workload(demand) {
  const { arrivalDelta, deadlineDelta, unitDelta } = demand
  return [
    arrivalDelta ? (arrivalDelta > 0 ? '+' : '−') + Math.abs(arrivalDelta) + ' orders per week' : '',
    deadlineDelta ? Math.abs(deadlineDelta) + ' week ' + (deadlineDelta < 0 ? 'less' : 'more') + ' for delivery' : '',
    unitDelta ? (unitDelta > 0 ? '+' : '−') + Math.abs(unitDelta) + ' work units per order' : '',
  ].filter(Boolean).join(' · ') || 'Standard weekly intake and delivery windows'
}

export function ideaPreview(scenario) {
  return `<article class="ib-preview">
    <span class="ib-kicker">Playable conditions</span>
    <h3>${safe(scenario.problem.label)}</h3>
    <p>${safe(scenario.problem.trigger)}</p>
    <p class="ib-muted">${safe(signals(scenario.problem))}</p>
    <div class="ib-chips"><span>${safe(workload(scenario.problem.demand))}</span></div>
    <h4>${safe(scenario.intervention.label)}</h4>
    <p>${safe(scenario.intervention.effect.detail)}</p>
    <p class="ib-muted">${safe(signals(scenario.intervention))}</p>
    <div class="ib-chips"><span>Test metric · ${safe(scenario.intervention.effect.kpi)}</span></div>
  </article>`
}

function options(entries) {
  return entries.map(item => '<option value="' + safe(item.id) + '">' + safe(item.label) + '</option>').join('')
}

export function ideaBriefing(idea) {
  const scenario = compileIdeaScenario(idea)
  return `<div class="ib-briefing">
    <article class="ib-submission"><span class="ib-kicker">Your brief</span><h3>${safe(idea.title)}</h3>
      <dl><div><dt>Business problem</dt><dd>${safe(excerpt(idea.problem))}</dd></div>
      <div><dt>Proposed solution</dt><dd>${safe(excerpt(idea.solution))}</dd></div></dl>
    </article>
    <div data-ib-preview>${ideaPreview(scenario)}</div>
  </div>
  <details class="ib-controls"><summary>Adjust the scenario or replay a run code</summary>
    <div class="ib-control-fields">
      <label>Operating problem<select name="problem" data-ib-control><option value="">Match the submission</option>${options(scenario.choices.problems)}</select></label>
      <label>Solution mechanism<select name="intervention" data-ib-control><option value="">Match the submission</option>${options(scenario.choices.interventions)}</select></label>
      <label>Run code <span class="ib-muted">(optional)</span><input name="seed" maxlength="48" placeholder="Leave blank for a new run"></label>
    </div>
    <p>Each new run draws a fresh event sequence. Use the same code and scenario choices to replay it.</p>
  </details>`
}

function measurement(effect) {
  if (effect.unit === 'GBP') return formatGBP(effect.value ?? 0)
  const count = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 }).format(effect.value ?? 0)
  return effect.unit ? count + ' ' + effect.unit : count
}

export function incidentPanel(state, view) {
  const scenario = state.setup.scenario
  const incident = state.incident
  if (!scenario || !incident) return `<section class="ib-incident"><div><span class="ib-kicker">Live brief</span>
    <h3>${safe(state.setup.environment)}</h3><p>${safe(state.setup.trigger)}</p></div>
    <div class="ib-next"><span class="ib-kicker">Current objective</span><p>${safe(state.setup.success)}</p></div></section>`
  const intervention = view.intervention
  const depth = [
    incident.arrivalDelta ? (incident.arrivalDelta > 0 ? '+' : '−') + Math.abs(incident.arrivalDelta) + ' orders' : '',
    incident.deadlineDelta ? (incident.deadlineDelta > 0 ? '+' : '−') + Math.abs(incident.deadlineDelta) + ' week SLA window' : '',
    incident.capacityDelta ? (incident.capacityDelta > 0 ? '+' : '−') + Math.abs(incident.capacityDelta) + ' capacity' : '',
    incident.stockQuoteDelta ? (incident.stockQuoteDelta > 0 ? '+' : '−') + '£' + Math.abs(incident.stockQuoteDelta) + ' input price' : '',
  ].filter(Boolean)
  const active = state.project.stage !== 'discovery'
  return `<section class="ib-incident" aria-label="Current operating incident">
    <div><span class="ib-kicker">Week ${state.week} · ${safe(scenario.problem.label)}</span>
      <h3>${safe(incident.title)}</h3><p>${safe(incident.detail)}</p>
      ${depth.length ? '<div class="ib-chips">' + depth.map(change => '<span>' + safe(change) + '</span>').join('') + '</div>' : ''}
    </div>
    <div class="ib-next"><span class="ib-kicker">Run ${safe(state.runCode)}</span><h4>${safe(intervention?.label ?? scenario.intervention.label)}</h4>
      <p>${safe(active && intervention ? intervention.kpi + ' · ' + measurement(intervention) : scenario.intervention.effect.detail)}</p></div>
  </section>`
}
