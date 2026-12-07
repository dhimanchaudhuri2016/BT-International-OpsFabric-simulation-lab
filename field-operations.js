import { campusModePicker, campusLocation } from './operations-campus.js'
import { campusSnapshot } from './campus-status.js'

const waypoints = ['contracts', 'exchange', 'delivery', 'lab', 'expansion', 'finance']

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

function icon(name) {
  return '<span data-icon="' + name + '" aria-hidden="true"></span>'
}

export function fieldMarkup(idea) {
  return `<section class="fo-shell oc-campus" aria-labelledby="fo-title">
    <header class="fo-header oc-zone-header">
      <div class="fo-title oc-zone-title"><span class="oc-kicker">${icon('gamepad')} BT International field operations</span>
        <h3 id="fo-title" tabindex="-1" data-lo-focus>${safe(idea.title)}</h3><p data-fo-context>Corporate campus · On-site mission</p></div>
      ${campusModePicker('field')}
    </header>
    <div class="fo-stage oc-stage">
      <div class="fo-player" role="region" aria-label="Free-roam corporate campus" aria-describedby="fo-instructions" tabindex="0" data-fo-host></div>
      <div class="fo-loading" data-fo-loading role="status">${icon('layers')} Loading the corporate campus…</div>
      <div class="fo-error" data-fo-error hidden><h4>Field view is unavailable</h4><p data-fo-error-text></p>
        <button class="button button--primary" type="button" data-oc-view="campus">Open the campus map</button></div>
      <div class="fo-hud">
        <span class="fo-status" data-fo-mode>On foot</span><span class="fo-status" data-fo-speed hidden></span>
        <div class="fo-objective"><span class="oc-kicker">Current mission</span><strong data-fo-mission></strong>
          <small data-fo-progress></small></div>
        <div class="fo-waypoint-indicator" data-fo-indicator hidden><span data-fo-direction aria-hidden="true">▲</span><strong data-fo-waypoint-name></strong><small data-fo-distance></small></div>
      </div>
      <p class="fo-instructions" id="fo-instructions"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move · <kbd>Shift</kbd> Run · Drag to look · <kbd>E</kbd> Interact · <kbd>F</kbd> Vehicle</p>
      <div class="fo-tools">
        <span class="fo-prompt" data-fo-prompt>Approach a facility or the parked team car.</span>
        <button class="button" type="button" data-fo-vehicle disabled>${icon('play')} <span data-fo-vehicle-label>Enter vehicle</span></button>
        <button class="button button--primary" type="button" data-fo-interact disabled>${icon('layers')} Open facility</button>
      </div>
      <div class="fo-touch" role="group" aria-label="Movement controls">
        <button type="button" data-fo-input="forward" aria-label="Move forward">▲</button>
        <button type="button" data-fo-input="left" aria-label="Turn left">◀</button>
        <button type="button" data-fo-input="backward" aria-label="Move backward">▼</button>
        <button type="button" data-fo-input="right" aria-label="Turn right">▶</button>
      </div>
      <aside class="oc-inspector" id="oc-inspector" aria-label="Facility controls" hidden></aside>
    </div>
    <div class="fo-waypoints oc-directory" role="group" aria-label="Facility destinations">
      ${waypoints.map(id => { const item = campusLocation(id); return `<button class="fo-waypoint oc-shortcut" type="button" data-fo-waypoint="${id}"
        aria-pressed="false">${icon(item.icon)}<span><strong>${item.label}</strong><small data-fo-value></small></span></button>` }).join('')}
    </div>
  </section>`
}

export function patchField(root, state, view, desk, destination) {
  const snapshot = campusSnapshot(state, view, desk)
  const objective = snapshot.activeMission
  const waypoint = destination || objective?.facility
  root.querySelector('[data-fo-context]').textContent = snapshot.role.label + ' · ' + state.setup.environment
  root.querySelector('[data-fo-mission]').textContent = objective?.label ?? 'Campus objectives complete'
  root.querySelector('[data-fo-progress]').textContent = objective ? Math.min(objective.target, objective.current) + ' / ' + objective.target : 'Continue operating the campus.'
  for (const button of root.querySelectorAll('[data-fo-waypoint]')) {
    const id = button.dataset.foWaypoint
    button.setAttribute('aria-pressed', String(id === waypoint))
    button.querySelector('[data-fo-value]').textContent = snapshot.facilities[id]?.value ?? state.bti.capacity + ' capacity/wk'
  }
  return waypoint
}

function setText(root, selector, text) {
  const element = root.querySelector(selector)
  if (element.textContent !== text) element.textContent = text
}

function patchPlayer(root, status, destination) {
  const driving = status.mode === 'drive'
  setText(root, '[data-fo-mode]', driving ? 'Driving' : 'On foot')
  const speed = root.querySelector('[data-fo-speed]')
  speed.hidden = !driving
  if (driving) speed.textContent = Math.round(status.speed) + ' km/h'
  setText(root, '[data-fo-prompt]', status.prompt || 'Approach a facility or the parked team car.')
  root.querySelector('[data-fo-interact]').disabled = !status.canInteract
  root.querySelector('[data-fo-vehicle]').disabled = !status.canVehicle && !driving
  setText(root, '[data-fo-vehicle-label]', driving ? 'Exit vehicle' : 'Enter vehicle')

  const indicator = root.querySelector('[data-fo-indicator]')
  const position = destination && status.landmarks?.find(item => item.id === destination)
  const target = destination && campusLocation(destination)
  const waypoint = position ?? status.objective
  indicator.hidden = !waypoint || !target
  if (waypoint && target) {
    const dx = waypoint.x - status.x
    const dz = waypoint.z - status.z
    const turn = Math.atan2(-dx, -dz) - status.yaw
    root.querySelector('[data-fo-direction]').style.rotate = -turn + 'rad'
    setText(root, '[data-fo-waypoint-name]', target.label)
    setText(root, '[data-fo-distance]', Math.round(Math.hypot(dx, dz)) + ' m')
  }
}

export async function launchField(root, worldState, { active, onInteract, initialPose }) {
  const host = root.querySelector('[data-fo-host]')
  if (!host) return null
  const stage = root.querySelector('.fo-stage')
  stage.dataset.ready = 'false'
  let destination = null
  let scene = null
  const loading = root.querySelector('[data-fo-loading]')
  const error = root.querySelector('[data-fo-error]')
  function failed(text) {
    if (!active()) return
    loading.hidden = true
    error.hidden = false
    setText(root, '[data-fo-error-text]', text || 'Try the campus map to operate this game on your device.')
    stage.dataset.ready = 'false'
  }
  try {
    const [THREE, { createFieldWorld }, { mountFieldPlayer }] = await Promise.all([
      import('./vendor/three.module.min.js'), import('./field-world.js'), import('./field-player.js'),
    ])
    if (!active()) return null
    scene = createFieldWorld(THREE, { intervention: worldState.setup.scenario?.intervention, incident: worldState.incident })
    const player = mountFieldPlayer(host, {
      THREE, world: scene, onInteract, initialPose,
      onStatus: status => {
        if (active()) patchPlayer(root, { ...status, landmarks: scene.landmarks }, destination)
      },
      onError: message => failed(typeof message === 'string' ? message : ''),
    })
    if (!player) {
      scene.dispose()
      failed()
      return null
    }
    loading.hidden = true
    stage.dataset.ready = 'true'
    const controls = root.querySelector('.fo-touch')
    const pressed = new Map()
    function release(event) {
      const key = pressed.get(event.pointerId)
      if (!key) return
      pressed.delete(event.pointerId)
      player.setInput(key, false)
    }
    controls.addEventListener('pointerdown', event => {
      const button = event.target.closest('[data-fo-input]')
      if (!button) return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      pressed.set(event.pointerId, button.dataset.foInput)
      player.setInput(button.dataset.foInput, true)
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) controls.addEventListener(type, release)
    return {
      ...player,
      setObjective(id) {
        destination = id
        player.setObjective(id)
      },
      updateConditions(incident) {
        scene.setIncident?.(incident)
      },
    }
  } catch {
    scene?.dispose()
    failed('Your browser could not start the 3D view. You can play the same operation from the campus map.')
    return null
  }
}
