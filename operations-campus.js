import { campusSnapshot } from './campus-status.js'

const locations = {
  contracts: { label: 'Customer HQ', icon: 'person', x: 14, y: 42, purpose: 'Customer orders and supplier contracts' },
  exchange: { label: 'Supply Exchange', icon: 'layers', x: 26, y: 16, purpose: 'Input stock and live supplier offers' },
  delivery: { label: 'BTI Operations', icon: 'headset', x: 55, y: 30, purpose: 'Delivery capacity, priorities and pricing' },
  lab: { label: 'PoV Lab', icon: 'flask', x: 85, y: 18, purpose: 'Trial evidence and investment approvals' },
  expansion: { label: 'Expansion Plot', icon: 'plus', x: 46, y: 63, purpose: 'Order new staffed capacity' },
  finance: { label: 'Finance Centre', icon: 'wallet', x: 86, y: 56, purpose: 'Cash, EBITDA and delivery outcomes' },
}

const assets = {
  image: 'assets/operations-campus.webp',
  ratio: 1672 / 941,
}

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function icon(name) {
  return '<span data-icon="' + name + '" aria-hidden="true"></span>'
}

export function campusLocation(id) {
  return Object.hasOwn(locations, id) ? locations[id] : null
}

export function campusModePicker(selected) {
  return `<div class="oc-mode-picker" role="group" aria-label="Simulation view">
    <button class="button" type="button" aria-pressed="${selected === 'field'}" data-oc-view="field">${icon('gamepad')} Field mode</button>
    <button class="button" type="button" aria-pressed="${selected === 'campus'}" data-oc-view="campus">${icon('layers')} Campus map</button>
    <button class="button" type="button" aria-pressed="${selected === 'desk'}" data-oc-view="desk">${icon('grid')} Operations desk</button>
  </div>`
}

function pinnedLocation([id, place]) {
  return `<button type="button" class="oc-pin" data-oc-facility="${id}" data-tone="neutral" aria-expanded="false"
    aria-controls="oc-inspector" style="--x:${place.x}%;--y:${place.y}%" aria-label="Open ${place.label}">
    <span class="oc-pin-icon">${icon(place.icon)}</span>
    <span class="oc-pin-text"><span class="oc-pin-title">${place.label}</span><strong class="oc-pin-value" data-oc-value></strong></span>
  </button>`
}

function routePath(from, to, id) {
  const start = locations[from]
  const end = locations[to]
  const dx = end.x - start.x
  const dy = (end.y - start.y) / assets.ratio
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  const width = Math.sqrt(dx ** 2 + dy ** 2)
  return `<span class="oc-link" data-oc-link="${id}" data-active="false"
    style="--x:${start.x}%;--y:${start.y}%;--path-length:${width}%;--angle:${angle}deg"></span>`
}

export function campusMarkup(idea) {
  return `<section class="oc-campus" aria-labelledby="oc-zone-title">
    <div class="oc-zone-header">
      <div class="oc-zone-title">
        <span class="oc-kicker">${icon('gamepad')} Live operations campus</span>
        <h3 id="oc-zone-title" tabindex="-1" data-lo-focus>${safe(idea.title)}</h3>
        <p data-oc-role></p>
      </div>
      ${campusModePicker('campus')}
    </div>
    <div class="oc-stage">
      <div class="oc-viewport" tabindex="0" role="region" aria-label="Operations campus map" aria-describedby="oc-camera-help" style="--oc-map-ratio:${assets.ratio}">
        <div class="oc-camera">
          <img src="${assets.image}" width="1672" height="941" class="oc-map-image" alt="" draggable="false">
          <div class="oc-expansion-scene" data-oc-plot data-built="false" data-pending="false" aria-hidden="true">
            <img class="oc-expansion-module" src="assets/operations-expansion.webp" alt="" draggable="false">
            <span class="oc-construction-light"></span>
          </div>
          <div class="oc-links" aria-hidden="true">
            ${routePath('contracts', 'delivery', 'contracts')}
            ${routePath('exchange', 'delivery', 'supply')}
            ${routePath('expansion', 'delivery', 'capacity')}
            ${routePath('lab', 'delivery', 'trial')}
          </div>
          ${Object.entries(locations).map(pinnedLocation).join('')}
        </div>
      </div>
      <div class="oc-hud" data-oc-hud></div><div class="oc-reward" role="status" data-oc-reward hidden></div>
      <div class="oc-camera-tools" role="group" aria-label="Map camera">
        <button type="button" data-oc-camera="out" aria-label="Zoom out">−</button>
        <button type="button" data-oc-camera="in" aria-label="Zoom in">+</button>
        <button type="button" data-oc-camera="reset" aria-label="Reset map view">Fit</button>
      </div>
      <p class="oc-map-tip" id="oc-camera-help">Drag to pan · Select a facility to operate it</p>
      <aside class="oc-inspector" id="oc-inspector" aria-label="Facility controls" hidden></aside>
    </div>
    <div class="oc-directory" role="group" aria-label="Campus facilities">
      ${Object.entries(locations).map(([id, place]) => `<button type="button" class="oc-shortcut" data-oc-facility="${id}" data-tone="neutral"
        aria-expanded="false" aria-controls="oc-inspector">
        ${icon(place.icon)}<span><strong>${place.label}</strong><small data-oc-value></small></span></button>`).join('')}
    </div>
    <details class="oc-field-guide"><summary>Mission log <span data-oc-progress></span></summary><ol data-oc-missions></ol></details>
  </section>`
}

function expandStatus(state, installed) {
  const inbound = state.hires.reduce((total, order) => total + order.quantity, 0)
  const arrival = state.hires.reduce((first, order) => Math.min(first, order.arrivalWeek), Infinity)
  return inbound ? {
    value: '+' + inbound + ' incoming', status: 'Expansion in progress', detail: 'Next capacity arrives in week ' + arrival, tone: 'caution',
  } : {
    value: state.bti.capacity + ' capacity/wk', status: installed ? 'Capacity online' : 'Plot available', detail: 'Order staffed delivery capacity with a lead time', tone: installed ? 'positive' : 'neutral',
  }
}

function hudMarkup(snapshot) {
  const mission = snapshot.activeMission
  if (!mission) {
    return `<p class="oc-hud-kicker">${icon('check-circle')} Campaign complete</p><h4>Campus fully operational</h4><p>Keep trading and refining the operation.</p>`
  }
  const progress = Math.min(mission.current, mission.target) + ' / ' + mission.target
  return `<p class="oc-hud-kicker">Objective ${snapshot.completed + 1} of ${snapshot.total}</p>
    <h4>${safe(mission.label)}</h4><p>${safe(mission.description)}</p>
    <div class="oc-hud-progress">
      <meter min="0" max="${mission.target}" value="${Math.min(mission.current, mission.target)}" aria-label="Mission progress"></meter>
      <span>${safe(progress)}</span>
    </div>
    <button type="button" class="oc-mission-action" data-oc-facility="${safe(mission.facility)}">${icon('play')} Locate facility</button>`
}

function missionMarkup(snapshot) {
  return snapshot.missions.map(mission => `<li data-state="${safe(mission.state)}">
    ${icon(mission.complete ? 'check-circle' : mission.state === 'active' ? 'play' : 'lock')}
    <div><strong>${safe(mission.label)}</strong><p>${safe(mission.description)}</p></div>
    <span>${safe(Math.min(mission.current, mission.target) + ' / ' + mission.target)}</span>
  </li>`).join('')
}

function updateMarkup(element, markup) {
  if (element && element.dataset.content !== markup && !element.contains(document.activeElement)) {
    element.innerHTML = markup
    element.dataset.content = markup
  }
}

export function patchCampus(root, state, view, desk, selected) {
  const snapshot = campusSnapshot(state, view, desk)
  const plot = root.querySelector('[data-oc-plot]')
  const pendingInvestment = state.hires.reduce((total, order) => total + order.total, 0)
  const installed = state.bti.capacityCapex - pendingInvestment > .005
  const facilities = { ...snapshot.facilities, expansion: expandStatus(state, installed) }
  plot.dataset.built = String(installed)
  plot.dataset.pending = String(state.hires.length > 0)
  root.querySelector('[data-oc-role]').textContent = snapshot.role.label + ' · ' + state.setup.environment
  for (const button of root.querySelectorAll('.oc-pin, .oc-shortcut')) {
    const facility = button.dataset.ocFacility
    const status = facilities[facility]
    const label = locations[facility].label
    button.querySelector('[data-oc-value]').textContent = status.value
    button.setAttribute('aria-expanded', String(facility === selected))
    button.setAttribute('aria-label', label + ', ' + status.value + ', ' + status.status)
    button.title = status.detail
    button.dataset.tone = status.tone
  }
  for (const path of root.querySelectorAll('[data-oc-link]')) {
    const flags = {
      contracts: view.queues.bti.length > 0,
      supply: state.stockOrders.length > 0,
      capacity: state.hires.length > 0,
      trial: state.project.stage === 'pov' || state.project.stage === 'scaled',
    }
    path.dataset.active = String(flags[path.dataset.ocLink])
  }
  root.querySelector('[data-oc-progress]').textContent = snapshot.completed + ' / ' + snapshot.total
  updateMarkup(root.querySelector('[data-oc-hud]'), hudMarkup(snapshot))
  updateMarkup(root.querySelector('[data-oc-missions]'), missionMarkup(snapshot))
  return snapshot
}

export function inspectorMarkup(facility, body) {
  const place = campusLocation(facility)
  return `<div class="oc-inspector-head">
    <div><span class="oc-kicker">${icon(place.icon)} ${safe(place.purpose)}</span><h3 tabindex="-1" data-oc-inspector-focus>${safe(place.label)}</h3></div>
    <button type="button" class="button" data-oc-close aria-label="Close facility">${icon('close')}</button>
  </div><div class="oc-inspector-body">${body}</div>`
}
