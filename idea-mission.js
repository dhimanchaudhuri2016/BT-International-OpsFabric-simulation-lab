import { compileMission } from './mission-content.js'
import { actMission, createMission, missionView, tickMission } from './mission-rules.js'
import { missionWorldLayout } from './mission-world.js'
import { attachCampusCamera } from './campus-camera.js'
import { connectMissionField, escapeMission as safe, fieldMissionMarkup, inspectorMissionMarkup, mapMissionMarkup, missionFacilities, missionIcon as icon } from './mission-scenes.js'
import { mountAdaptiveMission, recommendedMission, recommendationMarkup } from './adaptive-mission.js'

const storagePrefix = 'ops-fabric-idea-mission-v1:'
const clockLength = 13000
const views = { command: 'Mission controls', map: 'Facility map', field: '3D field' }
const roleIcons = { bti: 'headset', customer: 'person', dual: 'layers' }
const universalIcons = { incident: 'alert', action: 'check-circle', solution: 'bulb', counterpart: 'person', outcome: 'check-circle' }

function readSave(id, signature) {
  try {
    const saved = JSON.parse(localStorage.getItem(storagePrefix + id) || 'null')
    return saved?.signature === signature && saved.state?.version === 1 && saved.state?.spec?.actions ? saved : null
  } catch {
    return null
  }
}

function heroArt(spec) {
  const type = (spec.id + ' ' + spec.environment).toLowerCase()
  if (/cyber|security|identity|endpoint|data exposure/.test(type)) return 'mission-security.webp'
  if (/provision|activation|delivery/.test(type)) return 'mission-provision.webp'
  if (/customer|handoff|contact/.test(type)) return 'pov-customer.webp'
  if (/cost|finance|commercial|billing/.test(type)) return 'pov-stakeholder.webp'
  return 'pov-bti.webp'
}

function modelCards(spec) {
  return `<div class="im-briefing">
    <article class="im-brief-card"><span class="im-kicker">Submitted problem</span><h3>${safe(spec.label)}</h3><p>${safe(spec.problem)}</p></article>
    <article class="im-brief-card"><span class="im-kicker">Solution in play</span><h3>${safe(spec.intervention.label)}</h3><p>${safe(spec.solution)}</p><p class="im-muted">${safe(spec.intervention.description)}</p></article>
    <article class="im-brief-card"><span class="im-kicker">Mission objective</span><h3>${safe(spec.environment)}</h3><p>${safe(spec.goal)}</p></article>
  </div>`
}

function selectList(options) {
  return options.map(item => `<option value="${safe(item.id)}">${safe(item.label)}</option>`).join('')
}

function configuredSpec(idea, data) {
  const spec = compileMission(idea, { domain: data.get('domain'), mechanism: data.get('mechanism') })
  const name = String(data.get('focusName') || '').trim().slice(0, 100)
  const goal = String(data.get('success') || '').trim().slice(0, 300)
  const newExposure = data.get('maxExposure')
  const newHealth = data.get('minHealth')
  if (name) {
    const mostExposed = spec.assets.slice().sort((first, second) => second.exposure - first.exposure)[0]
    spec.assets = spec.assets.map(asset => asset.id === mostExposed.id ? { ...asset, label: name } : asset)
  }
  if (goal) spec.goal = goal
  if (newExposure !== null && newExposure !== '') spec.objective = { ...spec.objective, maxExposure: Math.max(0, Math.min(100, Number(newExposure))) }
  if (newHealth !== null && newHealth !== '') spec.objective = { ...spec.objective, minHealth: Math.max(0, Math.min(100, Number(newHealth))) }
  return spec
}

function setup(idea, spec, existing) {
  const recommended = recommendedMission(spec)
  const desks = {
    bti: spec.roles.bti,
    customer: spec.roles.customer,
    dual: { label: 'Both perspectives', description: 'Make customer and BTI decisions in the same incident.' },
  }
  return `<section class="im-hero" style="--im-art:url(assets/${heroArt(spec)})">
    <div class="im-hero-copy"><span class="im-kicker">${icon('gamepad')} Idea mission</span><h2 data-im-focus tabindex="-1">${safe(spec.label)}</h2>
      <p>${safe(idea.title)} · ${safe(spec.environment)}</p></div>
  </section>
  <form class="im-setup" data-im-setup>
    <div data-im-preview>${modelCards(spec)}</div>
    <fieldset class="im-roles"><legend>Who will you play?</legend><div class="im-role-grid">
      ${Object.entries(desks).map(([role, desk]) => `<label class="im-role">
        <input type="radio" name="mode" value="${role}" ${role === 'dual' ? 'checked' : ''}>
        <span class="im-role-icon">${icon(roleIcons[role])}</span><strong>${safe(desk.label)}</strong><span>${safe(desk.description)}</span>
      </label>`).join('')}
    </div></fieldset>
    <div data-im-recommendation>${recommendationMarkup(spec)}</div>
    <div class="im-buttons">
      ${existing ? '<button class="button button--primary" type="button" data-im-command="resume">' + icon('play') + ' Resume mission</button>' : ''}
      <button class="button ${existing ? 'button--outlined' : 'button--primary'}" type="submit" value="recommended" data-im-recommended>${icon(recommended.icon)} Play ${recommended.title}</button>
      <button class="button button--outlined" type="submit" value="command">${icon('sliders')} ${existing ? 'New mission' : 'Start mission'}</button>
      <button class="button button--outlined" type="submit" value="field" data-im-field-option ${recommended.id === 'field' ? 'hidden' : ''}>${icon('gamepad')} Start in 3D</button>
    </div>
    <details class="im-controls"><summary>Refine the scenario or replay a run</summary><div class="im-control-grid">
      <label>Problem environment<select name="domain" data-im-config><option value="">Match the submitted problem</option>${selectList(spec.choices.domains)}</select></label>
      <label>Solution mechanism<select name="mechanism" data-im-config><option value="">Match the proposed solution</option>${selectList(spec.choices.mechanisms)}</select></label>
      <label>Run code <small>(optional)</small><input name="seed" maxlength="48" placeholder="Leave blank for a fresh environment"></label>
      <label>Primary area to assess<input name="focusName" data-im-config maxlength="100" placeholder="Use the suggested area"></label>
      <label>Specific success outcome<input name="success" data-im-config maxlength="300" placeholder="Use the suggested outcome"></label>
      <label>Maximum exposure score <small>(3D and mission controls)</small><input name="maxExposure" data-im-config type="number" min="0" max="100" step="1" placeholder="${spec.objective.maxExposure}"></label>
      <label>Minimum health score<input name="minHealth" data-im-config type="number" min="0" max="100" step="1" placeholder="${spec.objective.minHealth}"></label>
    </div><p>Use the same idea, scenario settings, and code to replay an environment and its event sequence.</p></details>
  </form>`
}

function viewPicker(selected) {
  return `<div class="im-views" role="group" aria-label="Mission view">
    ${Object.entries(views).map(([id, label]) => `<button class="button" type="button" data-im-view="${id}" aria-pressed="${id === selected}">${safe(label)}</button>`).join('')}
  </div>`
}

function metric(label, value, note) {
  return `<article class="im-kpi"><span>${safe(label)}</span><strong>${safe(value)}</strong><small>${safe(note)}</small></article>`
}

function kpis(state, view) {
  const { spec } = state
  return `<div class="im-kpis">
    ${metric(spec.exposureLabel, view.summary.exposure + ' / 100', 'Highest across areas · target ≤ ' + spec.objective.maxExposure)}
    ${metric(spec.healthLabel, view.summary.health + ' / 100', 'Lowest across areas · target ≥ ' + spec.objective.minHealth)}
    ${metric('Areas verified', view.summary.verified + ' / ' + state.assets.length, 'Confirm the outcome after stabilising')}
    ${metric('Customer confidence', view.summary.trust + ' / 100', 'Target ≥ ' + spec.objective.minTrust)}
    ${metric('Proposed solution', view.summary.deployed + (view.summary.deployed === 1 ? ' area' : ' areas'), spec.intervention.label)}
  </div>`
}

function announcement(state, layout) {
  const incident = state.incident
  const area = state.assets.find(item => item.id === incident.asset)
  const active = state.outcome === 'active'
  const title = active ? incident.label : state.outcome === 'won' ? 'Mission complete' : 'Response window closed'
  return `<section class="im-incident" data-state="${state.outcome}">
    <div><span class="im-kicker">${icon(active ? 'alert' : 'check-circle')} ${safe(active ? 'Current event' : 'Mission result')}</span>
    <h3>${safe(title)}</h3><p>${safe(active ? incident.description : state.outcome === 'won' ? state.spec.goal : 'Review which mission targets are still open.')}</p>
    ${area && active ? '<span class="im-status">Affected area · ' + safe(area.label) + '</span>' : ''}</div>
    <div class="im-incident-location"><span class="im-kicker">Current environment</span><strong>${safe(layout.description || layout.name || state.spec.environment)}</strong>
    <p>Run ${safe(state.runCode)}</p></div>
  </section>`
}

function rolePicker(state, role) {
  if (state.mode !== 'dual') return `<p class="im-muted">${safe(state.spec.roles[role === 'bti' ? 'customer' : 'bti'].label)} assists automatically.</p>`
  return `<div class="im-role-picker" role="group" aria-label="Active perspective">
    ${['bti', 'customer'].map(desk => `<button class="button" type="button" data-im-role="${desk}" aria-pressed="${role === desk}">${icon(roleIcons[desk])} ${safe(state.spec.roles[desk].label)}</button>`).join('')}
  </div>`
}

function gauge(label, value, type) {
  return `<div class="im-gauge" data-measure="${type}"><span>${safe(label)}</span><strong>${value}</strong><meter min="0" max="100" value="${value}" aria-label="${safe(label)}"></meter></div>`
}

function assetsPanel(state, target, compact = false) {
  return `<div class="im-assets${compact ? ' im-assets-compact' : ''}">
    ${state.assets.map(asset => {
      const tag = asset.verified ? 'Verified' : asset.protected ? 'Protected' : asset.exposure >= 60 ? 'At risk' : 'Active'
      const tone = asset.verified || asset.protected ? 'positive' : asset.exposure >= 60 ? 'danger' : 'neutral'
      return `<button type="button" data-im-asset="${safe(asset.id)}" class="im-asset" aria-pressed="${asset.id === target}">
        <span class="im-asset-head"><strong>${safe(asset.label)}</strong><small class="im-status" data-tone="${tone}">${tag}</small></span>
        ${compact ? '' : '<span class="im-asset-detail">' + safe(asset.observed ? asset.detail : 'Inspect this area to reveal its evidence.') + '</span>'}
        <span class="im-gauges">${gauge(state.spec.exposureLabel, asset.exposure, 'exposure')}${gauge(state.spec.healthLabel, asset.health, 'health')}</span>
        <small class="im-asset-flags">${asset.observed ? 'Evidence inspected' : 'Evidence pending'}${state.deployed.includes(asset.id) ? ' · Solution active' : ''}</small>
      </button>`
    }).join('')}
  </div>`
}

function actionPanel(state, role, target, facility) {
  const view = missionView(state, { role, target, facility })
  const actions = view.actions.filter(action => action.role === role || action.role === 'either')
  const selected = state.assets.find(asset => asset.id === target)
  const label = selected?.label || 'Choose an area'
  return `<div class="im-action-top">${rolePicker(state, role)}
    <p class="im-selected"><strong>Selected area</strong> · ${safe(label)}</p></div>
    <div class="im-actions">
    ${actions.length ? actions.map(action => `<article class="im-action" data-solution="${action.id === 'deploy'}">
      <div><span class="im-action-location">${safe(action.id === 'deploy' ? 'Proposed solution' : state.spec.facilityLabels[action.facility] || action.facility)}</span>
        <h4>${safe(action.label)}</h4><p>${safe(action.description)}</p>
        ${!action.available ? '<small class="im-action-reason" data-reason>' + safe(action.reason) + '</small>' : ''}</div>
      <button type="button" class="button ${action.id === 'deploy' ? 'button--primary' : 'button--outlined'}"
        data-im-action="${safe(action.id)}" ${action.available ? '' : 'disabled'} aria-label="${safe(action.label)}">${action.id === 'deploy' ? 'Deploy' : 'Act'}</button>
    </article>`).join('') : '<p class="im-empty">This station is handled by the other perspective. Use your role’s facilities to continue.</p>'}
    </div>`
}

function timeline(view) {
  return `<section class="im-panel im-timeline"><div class="im-section-head"><h3>Mission timeline</h3><p>Actions, simulated incidents, and their effects</p></div>
    <ol class="im-feed">${view.history.slice(0, 12).map(entry => `<li data-kind="${safe(entry.kind)}">
      <span>${icon(universalIcons[entry.kind] || 'clock')} <small>Step ${entry.turn}</small></span>
      <div><strong>${safe(entry.label)}</strong>${entry.asset || entry.role ? '<small>' + safe([entry.asset, entry.role].filter(Boolean).join(' · ')) + '</small>' : ''}<p>${safe(entry.detail)}</p></div>
    </li>`).join('')}</ol></section>`
}

function checklist(view) {
  return `<ul class="im-checks">${view.checks.map(check => `<li data-met="${check.complete}">${icon(check.complete ? 'check-circle' : 'clock')}
    <span><strong>${safe(check.label)}</strong><small>${check.current} · target ${check.direction === 'max' ? '≤' : '≥'} ${check.target}</small></span></li>`).join('')}</ul>`
}

function changePoints(value) {
  return (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value) + ' points'
}

function endPanel(state, view) {
  if (!view.debrief) return `<details class="im-model"><summary>Mission objectives and modelling assumptions</summary>${checklist(view)}
    <p>${safe(state.spec.intervention.description)} Validate this modelled behavior against real evidence during the PoV.</p></details>`
  const { debrief } = view
  const impact = debrief.impact
  return `<section class="im-debrief" data-outcome="${debrief.outcome}"><div class="im-section-head"><h3>${safe(debrief.title)}</h3>
    <p>${safe(debrief.summary)} ${debrief.achieved} of ${debrief.checks.length} targets reached in ${debrief.turns} steps.</p></div>
    ${checklist(view)}
    <div class="im-effect-result"><span class="im-kicker">Solution contribution in this run</span><h4>${safe(state.spec.intervention.label)}</h4>
    <p>${safe(debrief.measurement)} · ${safe(state.spec.exposureLabel)} ${changePoints(-impact.exposure)} · ${safe(state.spec.healthLabel)} ${changePoints(impact.health)} across affected areas.</p></div>
    <div class="im-buttons">
      ${debrief.outcome === 'lost' ? '<button type="button" class="button button--primary" data-im-command="recovery">' + icon('headset') + ' Try BTI recovery</button>' : ''}
      <button type="button" class="button ${debrief.outcome === 'lost' ? 'button--outlined' : 'button--primary'}" data-im-command="setup">${icon('play')} Play a new environment</button>
    </div>
  </section>`
}

function shell(state, layout, workspace) {
  return `<header class="im-toolbar">
    <div class="im-heading"><span class="im-kicker">${icon('gamepad')} ${safe(state.spec.environment)}</span><h2 tabindex="-1" data-im-focus>${safe(state.spec.title)}</h2></div>
    ${viewPicker(workspace)}
    <div class="im-clock"><span data-im-clock></span><button class="button button--outlined" type="button" data-im-command="clock">Run clock</button>
      <button class="button button--outlined" type="button" data-im-command="step">Advance one step</button></div>
  </header>
  <div class="im-run im-board">
    <p class="im-feedback" role="status" data-im-feedback hidden></p>
    <div data-im-incident></div><div data-im-kpis></div>
    ${workspace === 'command' ? `<div class="im-layout">
      <div class="im-stack"><section class="im-panel"><div class="im-section-head"><h3>${safe(state.spec.assetLabel)}</h3><p>Choose the area you want to work on.</p></div><div data-im-assets></div></section><div data-im-timeline></div></div>
      <section class="im-panel"><div class="im-section-head"><h3>Actions</h3><p>Inspect, intervene, and verify the result before the window closes.</p></div><div data-im-actions></div></section>
    </div>` : workspace === 'field' ? fieldMissionMarkup(state.spec, layout) : mapMissionMarkup(state.spec, layout)}
    <div data-im-debrief></div>${workspace === 'command' ? '' : '<div data-im-timeline></div>'}
    <div class="im-buttons"><button class="button button--outlined" type="button" data-im-command="setup">Mission setup</button></div>
  </div>`
}

export function mountIdeaMission(root, idea, ideaId, paintIcons) {
  const signature = JSON.stringify(idea)
  const saved = readSave(ideaId, signature)
  let state = saved?.state ?? null
  let role = saved?.role ?? 'bti'
  let workspace = Object.hasOwn(views, saved?.workspace) || saved?.workspace === 'adaptive' ? saved.workspace : 'command'
  let target = saved?.target ?? null
  let pose = saved?.pose
  let destination = saved?.destination
  let layout = null
  let mode = 'setup'
  let clock = null
  let field = null
  let camera = null
  let challenge = null
  let challengeSnapshot = saved?.challengeSnapshot ?? null
  let challengeType = saved?.challengeType ?? null
  let challengeHandoff = saved?.challengeHandoff
  let generation = 0
  let facility = null

  function persist() {
    if (!state) return
    try {
      localStorage.setItem(storagePrefix + ideaId, JSON.stringify({
        signature, state, role, workspace, target, pose: field?.getPose() ?? pose, destination,
        challengeSnapshot, challengeType, challengeHandoff,
      }))
    } catch {}
  }

  function stopClock() {
    window.clearInterval(clock)
    clock = null
  }

  function message(text) {
    const notice = root.querySelector('[data-im-feedback]')
    if (!notice) return
    notice.hidden = !text
    notice.textContent = text
  }

  function assign(selector, value) {
    const area = root.querySelector(selector)
    if (area) area.innerHTML = value
  }

  function refreshInspector(focus = false) {
    const inspector = root.querySelector('[data-im-inspector]')
    if (!inspector) return
    inspector.hidden = !facility
    inspector.innerHTML = facility ? inspectorMissionMarkup(state.spec, facility,
      '<div class="im-inspector-content">' + assetsPanel(state, target, true) + actionPanel(state, role, target, facility) + '</div>') : ''
    if (focus) inspector.querySelector('[data-im-inspector-focus]')?.focus({ preventScroll: true })
  }

  function update() {
    const view = missionView(state)
    if (state.outcome !== 'active') stopClock()
    root.querySelector('[data-im-clock]').textContent = 'Step ' + view.turn + ' / ' + view.maxTurns
    const advance = root.querySelector('[data-im-command="step"]')
    advance.disabled = clock !== null || state.outcome !== 'active'
    const toggle = root.querySelector('[data-im-command="clock"]')
    toggle.textContent = clock !== null ? 'Pause clock' : 'Run clock'
    toggle.disabled = state.outcome !== 'active'
    assign('[data-im-incident]', announcement(state, layout))
    assign('[data-im-kpis]', kpis(state, view))
    if (workspace === 'command') {
      assign('[data-im-assets]', assetsPanel(state, target))
      assign('[data-im-actions]', actionPanel(state, role, target))
    }
    assign('[data-im-debrief]', endPanel(state, view))
    assign('[data-im-timeline]', timeline(view))
    refreshInspector()
    for (const button of root.querySelectorAll('[data-im-facility], [data-im-waypoint]')) {
      button.setAttribute('aria-pressed', String((button.dataset.imFacility || button.dataset.imWaypoint) === (workspace === 'field' ? destination : facility)))
    }
    field?.setIncident(state.incident)
    paintIcons(root)
    persist()
  }

  function releaseView() {
    generation += 1
    challenge?.()
    challenge = null
    if (field) {
      pose = field.getPose()
      field.destroy()
      field = null
    }
    camera?.destroy()
    camera = null
  }

  function draw(focus = true) {
    releaseView()
    if (mode === 'play' && workspace === 'adaptive') {
      challenge = mountAdaptiveMission(root, state, {
        type: challengeType,
        saved: challengeSnapshot,
        handoff: challengeHandoff,
        paintIcons,
        onBack: setupView,
        onChange(snapshot, type) {
          challengeSnapshot = snapshot
          challengeType = type
          persist()
        },
      })
      return
    }
    root.innerHTML = mode === 'setup' ? setup(idea, compileMission(idea), state) : shell(state, layout, workspace)
    if (mode === 'play') {
      if (workspace === 'map') camera = attachCampusCamera(root.querySelector('[data-im-map]'), root.querySelector('[data-im-plane]'))
      if (workspace === 'field') {
        const current = generation
        connectMissionField(root, state, {
          active: () => generation === current && root.isConnected,
          onInteract: location => openFacility(location.id),
          pose, waypoint: destination,
        }).then(player => {
          if (generation !== current) player?.destroy()
          else field = player
        })
      }
      update()
    }
    paintIcons(root)
    if (focus) root.querySelector('[data-im-focus]')?.focus({ preventScroll: true })
  }

  function begin(preferred) {
    stopClock()
    mode = 'play'
    workspace = preferred
    layout = missionWorldLayout(state.spec, state.seed)
    if (!state.assets.some(area => area.id === target)) {
      target = state.assets.slice().sort((first, second) => second.exposure - first.exposure)[0]?.id
    }
    destination ??= 'exchange'
    facility = null
    draw()
  }

  function openFacility(id) {
    if (!missionFacilities.includes(id)) return
    facility = id
    if (clock !== null) stopClock()
    update()
    const inspector = root.querySelector('[data-im-inspector]')
    inspector?.querySelector('[data-im-inspector-focus]')?.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 780px)').matches) inspector?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  function closeFacility() {
    const previous = facility
    facility = null
    update()
    const next = workspace === 'field' ? root.querySelector('[data-im-field-host]') :
      root.querySelector('.oc-shortcut[data-im-facility="' + previous + '"]')
    next?.focus({ preventScroll: true })
  }

  function advance() {
    state = tickMission(state)
    update()
  }

  function setupView() {
    stopClock()
    mode = 'setup'
    draw()
    persist()
  }

  root.onsubmit = event => {
    if (!event.target.matches('[data-im-setup]')) return
    event.preventDefault()
    const data = new FormData(event.target)
    const spec = configuredSpec(idea, data)
    state = createMission(spec, { mode: data.get('mode'), seed: data.get('seed') })
    role = state.mode === 'customer' ? 'customer' : 'bti'
    target = null
    pose = null
    destination = null
    challengeSnapshot = null
    challengeHandoff = undefined
    const recommended = recommendedMission(spec)
    challengeType = recommended.id === 'field' ? null : recommended.id
    const requested = event.submitter?.value ?? 'recommended'
    begin(requested === 'recommended' ? (challengeType ? 'adaptive' : 'field') : requested)
  }

  root.onchange = event => {
    if (!event.target.hasAttribute('data-im-config')) return
    const data = new FormData(event.target.form)
    const spec = configuredSpec(idea, data)
    root.querySelector('.im-hero').style.setProperty('--im-art', 'url(assets/' + heroArt(spec) + ')')
    root.querySelector('.im-hero h2').textContent = spec.label
    root.querySelector('.im-hero p').textContent = idea.title + ' · ' + spec.environment
    assign('[data-im-preview]', modelCards(spec))
    assign('[data-im-recommendation]', recommendationMarkup(spec))
    const recommended = recommendedMission(spec)
    assign('[data-im-recommended]', icon(recommended.icon) + ' Play ' + recommended.title)
    root.querySelector('[data-im-field-option]').hidden = recommended.id === 'field'
    paintIcons(root)
  }

  root.onclick = event => {
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    const { imView, imFacility, imWaypoint, imAsset, imAction, imRole, imZoom, imCommand } = button.dataset
    if (imView && Object.hasOwn(views, imView) && imView !== workspace) {
      workspace = imView
      facility = null
      draw()
      return
    }
    if (imFacility) openFacility(imFacility)
    if (imWaypoint) {
      destination = imWaypoint
      field?.destination(imWaypoint)
      update()
      root.querySelector('[data-im-field-host]')?.focus({ preventScroll: true })
    }
    if (imAsset) {
      target = imAsset
      update()
      root.querySelector('[data-im-asset="' + CSS.escape(target) + '"]')?.focus({ preventScroll: true })
    }
    if (imRole) {
      role = imRole
      update()
      root.querySelector('[data-im-role="' + role + '"]')?.focus({ preventScroll: true })
    }
    if (imAction) {
      stopClock()
      state = actMission(state, { id: imAction, target, role })
      update()
      message(state.error || state.history.find(entry => ['action', 'solution'].includes(entry.kind))?.detail || '')
      const next = root.querySelector('[data-im-action="' + CSS.escape(imAction) + '"]:enabled') || root.querySelector('[data-im-inspector-focus], [data-im-focus]')
      next?.focus({ preventScroll: true })
    }
    if (imZoom) {
      if (imZoom === 'fit') camera?.reset()
      else camera?.zoom(imZoom === 'in' ? .25 : -.25)
    }
    if (button.hasAttribute('data-im-close')) closeFacility()
    if (button.hasAttribute('data-im-field-interact')) field?.interact('facility')
    if (button.hasAttribute('data-im-vehicle')) {
      field?.interact('vehicle')
      root.querySelector('[data-im-field-host]')?.focus({ preventScroll: true })
    }
    if (imCommand === 'resume') begin(workspace)
    if (imCommand === 'clock') {
      if (clock === null) clock = window.setInterval(advance, clockLength)
      else stopClock()
      update()
    }
    if (imCommand === 'step') advance()
    if (imCommand === 'setup') setupView()
    if (imCommand === 'recovery') {
      const recommended = recommendedMission(state.spec)
      challengeType = recommended.id === 'field' ? 'routing' : recommended.id
      challengeSnapshot = null
      challengeHandoff = missionView(state).summary.health
      begin('adaptive')
    }
  }

  root.onkeydown = event => {
    if (event.key === 'Escape' && facility) {
      event.preventDefault()
      closeFacility()
    }
  }

  window.addEventListener('pagehide', persist)
  draw(false)
  return () => {
    window.removeEventListener('pagehide', persist)
    stopClock()
    releaseView()
    persist()
  }
}
