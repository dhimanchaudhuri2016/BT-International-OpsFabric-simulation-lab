const symbols = {
  contracts: 'person', exchange: 'layers', delivery: 'headset', lab: 'flask', expansion: 'check-circle', finance: 'wallet',
}
export const missionFacilities = Object.keys(symbols)

export function escapeMission(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])
}

export function missionIcon(name) {
  return '<span data-icon="' + name + '" aria-hidden="true"></span>'
}

function labelFor(spec, id) {
  return spec.facilityLabels?.[id] || id
}

function directory(spec, type) {
  return `<div class="oc-directory im-directory" role="group" aria-label="Scenario locations">
    ${missionFacilities.map(id => `<button type="button" class="oc-shortcut" data-im-${type}="${id}" aria-pressed="false">
      ${missionIcon(symbols[id])}<span><strong>${escapeMission(labelFor(spec, id))}</strong></span></button>`).join('')}
  </div>`
}

export function mapMissionMarkup(spec, layout) {
  const landmarks = layout.landmarks
  return `<div class="live-ops im-scene"><section class="oc-campus">
    <header class="oc-zone-header"><div class="oc-zone-title"><span class="oc-kicker">Facility map</span>
      <h3>${escapeMission(layout.description || layout.name || spec.environment)}</h3><p>Open a location to use its mission tools.</p></div>
      <div class="oc-mode-picker" role="group" aria-label="Map camera">
        <button type="button" class="button" data-im-zoom="out" aria-label="Zoom out">−</button>
        <button type="button" class="button" data-im-zoom="in" aria-label="Zoom in">+</button>
        <button type="button" class="button" data-im-zoom="fit">Fit</button>
      </div></header>
    <div class="oc-stage">
      <div class="oc-viewport im-map-viewport" data-im-map tabindex="0" role="region" aria-label="Mission facility map">
        <div class="oc-camera im-map-plane" data-im-plane data-layout="${layout.variant}" data-theme="${escapeMission(layout.key)}">
          <div class="im-map-path im-path-one" aria-hidden="true"></div><div class="im-map-path im-path-two" aria-hidden="true"></div>
          ${landmarks.map(place => {
            const initial = missionFacilities.indexOf(place.id)
            const x = 50 + place.x / 1.52
            const y = 52 + place.z / 1.65
            return `<div class="im-map-site" style="--im-x:${x}%;--im-y:${y}%;--im-spin:${(initial % 3 - 1) * 13}deg" aria-hidden="true"></div>
              <button type="button" class="oc-pin im-map-pin" data-im-facility="${escapeMission(place.id)}" aria-pressed="false" style="--x:${x}%;--y:${y}%">
                <span class="oc-pin-icon">${missionIcon(symbols[place.id])}</span><span class="oc-pin-text"><span class="oc-pin-title">${escapeMission(labelFor(spec, place.id))}</span></span>
              </button>`
          }).join('')}
        </div>
      </div>
      <p class="oc-map-tip">Drag to pan · Select a facility</p>
      <aside class="oc-inspector" data-im-inspector aria-label="Facility tools" hidden></aside>
    </div>
    ${directory(spec, 'facility')}
  </section></div>`
}

export function fieldMissionMarkup(spec, layout) {
  return `<div class="live-ops im-scene">
    <section class="fo-shell oc-campus" aria-label="3D mission environment">
      <header class="oc-zone-header fo-header"><div class="oc-zone-title">
        <span class="oc-kicker">${missionIcon('gamepad')} 3D field mission</span><h3>${escapeMission(layout.description || layout.name || spec.environment)}</h3>
        <p>Visit a marked facility to use its tools on the live mission.</p>
      </div></header>
      <div class="fo-stage oc-stage" data-ready="false">
        <div class="fo-player" data-im-field-host tabindex="0" role="region" aria-label="Walkable corporate environment" aria-describedby="im-field-instructions"></div>
        <div class="fo-loading" data-im-field-loading role="status">Loading the mission environment…</div>
        <div class="fo-error" data-im-field-error hidden><h4>Field graphics are unavailable</h4><p>You can play this mission from the facility map.</p>
          <button class="button button--primary" type="button" data-im-view="map">Open facility map</button></div>
        <div class="fo-hud">
          <span class="fo-status" data-im-travel>On foot</span>
          <div class="fo-objective"><span class="oc-kicker">Current destination</span><strong data-im-destination></strong><small data-im-range></small></div>
        </div>
        <p class="fo-instructions" id="im-field-instructions"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move · Drag to look · <kbd>E</kbd> Interact · <kbd>F</kbd> Vehicle</p>
        <div class="fo-tools">
          <span class="fo-prompt" data-im-field-prompt>Approach a facility marker.</span>
          <button class="button" type="button" data-im-vehicle disabled>Enter vehicle</button>
          <button class="button button--primary" type="button" data-im-field-interact disabled>Open facility</button>
        </div>
        <div class="fo-touch" data-im-touch role="group" aria-label="Movement controls">
          <button type="button" data-im-input="forward" aria-label="Move forward">▲</button>
          <button type="button" data-im-input="left" aria-label="Move left">‹</button>
          <button type="button" data-im-input="backward" aria-label="Move backward">▼</button>
          <button type="button" data-im-input="right" aria-label="Move right">›</button>
        </div>
        <aside class="oc-inspector" data-im-inspector aria-label="Facility tools" hidden></aside>
      </div>
      ${directory(spec, 'waypoint')}
    </section>
  </div>`
}

export function inspectorMissionMarkup(spec, facility, body) {
  return `<div class="oc-inspector-head">
    <div><span class="oc-kicker">${missionIcon(symbols[facility])} Mission station</span>
      <h3 tabindex="-1" data-im-inspector-focus>${escapeMission(labelFor(spec, facility))}</h3></div>
    <button class="button" type="button" data-im-close aria-label="Close facility">${missionIcon('close')}</button>
  </div><div class="oc-inspector-body">${body}</div>`
}

export async function connectMissionField(root, state, options) {
  const host = root.querySelector('[data-im-field-host]')
  const stage = host.closest('.fo-stage')
  const loading = root.querySelector('[data-im-field-loading]')
  const error = root.querySelector('[data-im-field-error]')
  const update = (selector, text) => {
    const node = stage.querySelector(selector)
    if (node.textContent !== text) node.textContent = text
  }
  const fail = () => {
    if (!options.active()) return
    loading.hidden = true
    error.hidden = false
    stage.dataset.ready = 'false'
  }
  let world
  let waypoint = options.waypoint
  try {
    const [THREE, { createMissionWorld }, { mountFieldPlayer }] = await Promise.all([
      import('./vendor/three.module.min.js'), import('./mission-world.js'), import('./field-player.js'),
    ])
    if (!options.active()) return null
    world = createMissionWorld(THREE, { spec: state.spec, seed: state.seed, incident: state.incident })
    const player = mountFieldPlayer(host, {
      THREE, world, initialPose: options.pose, onInteract: options.onInteract, onError: fail,
      onStatus: status => {
        if (!options.active()) return
        const driving = status.mode === 'drive'
        update('[data-im-travel]', driving ? 'Driving · ' + status.speed + ' km/h' : 'On foot')
        update('[data-im-field-prompt]', status.prompt || 'Approach a facility marker.')
        const open = stage.querySelector('[data-im-field-interact]')
        const vehicle = stage.querySelector('[data-im-vehicle]')
        open.disabled = !status.canInteract
        vehicle.disabled = !status.canVehicle
        vehicle.textContent = driving ? 'Exit vehicle' : 'Enter vehicle'
        const target = world.landmarks.find(place => place.id === waypoint)
        update('[data-im-destination]', target?.label || 'Explore the surroundings')
        update('[data-im-range]', target ? Math.round(Math.hypot(target.x - status.x, target.z - status.z)) + ' m away' : '')
      },
    })
    if (!player) {
      world.dispose()
      fail()
      return null
    }
    loading.hidden = true
    stage.dataset.ready = 'true'
    const touch = root.querySelector('[data-im-touch]')
    const pointers = new Map()
    touch.addEventListener('pointerdown', event => {
      const button = event.target.closest('[data-im-input]')
      if (!button) return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId, button.dataset.imInput)
      player.setInput(button.dataset.imInput, true)
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      touch.addEventListener(type, event => {
        const key = pointers.get(event.pointerId)
        if (!key) return
        pointers.delete(event.pointerId)
        player.setInput(key, false)
      })
    }
    const destination = id => {
      waypoint = id
      player.setObjective(id)
    }
    destination(waypoint)
    return { ...player, destination, setIncident: event => world.setIncident?.(event) }
  } catch {
    world?.dispose()
    fail()
    return null
  }
}
