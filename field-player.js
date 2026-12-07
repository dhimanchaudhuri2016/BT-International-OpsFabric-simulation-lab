const actions = {
  w: 'forward', arrowup: 'forward', s: 'backward', arrowdown: 'backward',
  a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
  shift: 'sprint', ' ': 'brake',
}
const touchActions = new Set(Object.values(actions))
const clamp = (value, low, high) => Math.max(low, Math.min(value, high))
const approach = (value, target, step) => value + clamp(target - value, -step, step)
const blend = (rate, dt) => 1 - Math.exp(-rate * dt)
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function createAvatar(T) {
  const skin = new T.MeshStandardMaterial({ color: 0xad765a, roughness: 0.75 })
  const hair = new T.MeshStandardMaterial({ color: 0x211929, roughness: 0.89 })
  const jacket = new T.MeshStandardMaterial({ color: 0x33476a, roughness: 0.78 })
  const shirt = new T.MeshStandardMaterial({ color: 0xc1d7dc, roughness: 0.77 })
  const trousers = new T.MeshStandardMaterial({ color: 0x232d40, roughness: 0.88 })
  const shoes = new T.MeshStandardMaterial({ color: 0x19242a, roughness: 0.47 })
  const trim = new T.MeshStandardMaterial({ color: 0x9362ca, roughness: 0.79 })
  const group = new T.Group()
  const shapes = []
  function mesh(parent, geometry, material, x, y, z) {
    const part = new T.Mesh(geometry, material)
    part.position.set(x, y, z)
    part.castShadow = true
    part.receiveShadow = true
    parent.add(part)
    shapes.push(geometry)
    return part
  }
  function capsule(radius, height) {
    return new T.CapsuleGeometry(radius, height, 5, 10)
  }
  const body = new T.Group()
  group.add(body)
  const chest = mesh(body, capsule(0.22, 0.30), jacket, 0, 1.24, 0)
  chest.scale.set(1, 1, 0.64)
  mesh(body, new T.BoxGeometry(0.13, 0.50, 0.037), shirt, 0, 1.29, -0.13)
  mesh(body, capsule(0.078, 0.07), skin, 0, 1.55, 0)
  const head = mesh(body, new T.SphereGeometry(0.135, 12, 10), skin, 0, 1.71, -0.015)
  head.scale.set(0.89, 1.14, 0.93)
  const hairCap = mesh(body, new T.SphereGeometry(0.137, 12, 8, 0, Math.PI * 2, 0, 1.74), hair, 0, 1.745, 0.002)
  hairCap.scale.set(0.91, 1.01, 0.97)
  for (const side of [-1, 1]) mesh(body, new T.SphereGeometry(0.034, 8, 6), skin, side * 0.112, 1.695, -0.005)
  mesh(body, new T.BoxGeometry(0.066, 0.082, 0.016), trim, -0.085, 1.24, -0.157)
  mesh(body, new T.BoxGeometry(0.166, 0.062, 0.018), trim, 0, 1.39, 0.143)
  const arms = []
  const legs = []
  for (const side of [-1, 1]) {
    const arm = new T.Group()
    arm.position.set(0.23 * side, 1.42, 0)
    arm.rotation.z = 0.08 * side
    body.add(arm)
    mesh(arm, capsule(0.067, 0.18), jacket, 0, -0.13, 0)
    const forearm = new T.Group()
    forearm.position.y = -0.25
    arm.add(forearm)
    mesh(forearm, capsule(0.052, 0.13), jacket, 0, -0.11, 0)
    mesh(forearm, capsule(0.039, 0.048), skin, 0, -0.22, 0)
    arms.push({ upper: arm, lower: forearm })

    const leg = new T.Group()
    leg.position.set(0.115 * side, 0.96, 0)
    body.add(leg)
    mesh(leg, capsule(0.081, 0.27), trousers, 0, -0.21, 0)
    const calf = new T.Group()
    calf.position.y = -0.44
    leg.add(calf)
    mesh(calf, capsule(0.062, 0.26), trousers, 0, -0.17, 0)
    mesh(calf, new T.BoxGeometry(0.142, 0.105, 0.26), shoes, 0, -0.435, -0.055)
    legs.push({ upper: leg, lower: calf })
  }
  let phase = 0
  function update(speed, dt) {
    const strength = clamp(speed / 4, 0, 1)
    phase += dt * speed * 1.8
    body.position.y = Math.sin(phase * 2) * 0.028 * strength
    for (let index = 0; index < 2; index += 1) {
      const swing = Math.sin(phase + index * Math.PI)
      const ease = blend(15, dt)
      arms[index].upper.rotation.x += (swing * 0.57 * strength - arms[index].upper.rotation.x) * ease
      arms[index].lower.rotation.x += (-0.23 * strength - arms[index].lower.rotation.x) * ease
      legs[index].upper.rotation.x += (-swing * 0.64 * strength - legs[index].upper.rotation.x) * ease
      legs[index].lower.rotation.x += (Math.max(0, swing) * 0.68 * strength - legs[index].lower.rotation.x) * ease
    }
  }
  return {
    group, update,
    dispose() {
      shapes.forEach(shape => shape.dispose())
      for (const material of [skin, hair, jacket, shirt, trousers, shoes, trim]) material.dispose()
    },
  }
}

function markerSet(T, world, document) {
  const poleGeometry = new T.CylinderGeometry(0.022, 0.022, 1, 6)
  const padGeometry = new T.TorusGeometry(0.81, 0.018, 6, 24)
  const beaconGeometry = new T.OctahedronGeometry(0.26)
  const promptCanvas = document.createElement('canvas')
  const markers = world.landmarks.map(place => {
    const color = new T.Color(0x83e5e0)
    const material = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false })
    const pole = new T.Mesh(poleGeometry, material)
    pole.position.y = 1.3
    pole.scale.y = 2.55
    const beacon = new T.Mesh(beaconGeometry, material)
    beacon.position.y = 2.65
    const pad = new T.Mesh(padGeometry, material)
    pad.rotation.x = -Math.PI / 2
    pad.position.y = 0.075

    const label = promptCanvas.cloneNode()
    label.width = 512
    label.height = 104
    const drawing = label.getContext('2d')
    drawing.fillStyle = '#061c29'
    drawing.fillRect(8, 8, 496, 88)
    drawing.strokeStyle = '#82dfd9'
    drawing.lineWidth = 3
    drawing.strokeRect(8, 8, 496, 88)
    drawing.fillStyle = '#eaf8fd'
    drawing.textAlign = 'center'
    drawing.textBaseline = 'middle'
    drawing.font = '650 35px system-ui'
    drawing.fillText(place.label, 256, 51, 458)
    const texture = new T.CanvasTexture(label)
    if ('SRGBColorSpace' in T) texture.colorSpace = T.SRGBColorSpace
    const labelMaterial = new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
    const tag = new T.Sprite(labelMaterial)
    tag.scale.set(4.25, 0.86, 1)
    tag.position.y = 3.45
    const group = new T.Group()
    group.add(pole, beacon, pad, tag)
    group.position.set(place.x, place.y ?? 0, place.z)
    world.scene.add(group)
    return { place, group, pad, pole, beacon, tag, material, texture, labelMaterial }
  })

  return {
    update(time, actor, objective) {
      for (const marker of markers) {
        const length = distance(marker.place, actor)
        const selected = marker.place.id === objective
        marker.group.visible = length < 57 || selected
        marker.tag.visible = length < 28 || selected
        marker.labelMaterial.opacity = length < 22 ? 1 : selected ? 0.94 : 0.72
        marker.beacon.position.y = 2.65 + Math.sin(time * 2.1) * 0.12
        marker.beacon.rotation.y = time * 0.65
        marker.beacon.scale.setScalar(selected ? 1.28 : 1)
        marker.material.opacity = selected ? 0.98 : 0.67
        marker.material.color.setHex(selected ? 0xfcda94 : 0x7ac9d6)
      }
    },
    dispose() {
      for (const marker of markers) {
        world.scene.remove(marker.group)
        marker.material.dispose()
        marker.texture.dispose()
        marker.labelMaterial.dispose()
      }
      poleGeometry.dispose()
      padGeometry.dispose()
      beaconGeometry.dispose()
    },
  }
}

export function mountFieldPlayer(host, {
  THREE: T, world, onInteract = () => {}, onStatus = () => {}, onError = () => {}, initialPose,
} = {}) {
  const document = host.ownerDocument
  const window = document.defaultView
  let renderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  } catch {
    onError('Field view needs WebGL. The campus map and operations desk are available.')
    return null
  }
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'fp-canvas'
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'
  const context = renderer.getContext()
  const debug = context.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /SwiftShader|llvmpipe|software/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, software ? 0.55 : 1.65))
  renderer.shadowMap.enabled = !software
  if (software) world.scene.traverse(object => {
    if (object.isPointLight || object.isSpotLight) object.visible = false
  })
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.14
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace
  const hadTabIndex = host.hasAttribute('tabindex')
  if (!hadTabIndex) host.tabIndex = 0
  host.append(canvas)

  const avatar = createAvatar(T)
  const camera = new T.PerspectiveCamera(60, 1, 0.14, 210)
  world.scene.add(avatar.group)
  const guide = markerSet(T, world, document)
  const { vehicle } = world
  const vehicleHome = {
    x: vehicle.position.x, z: vehicle.position.z, yaw: vehicle.rotation.y,
  }
  const limits = world.bounds ?? { minX: -58, maxX: 58, minZ: -58, maxZ: 58 }
  const colliders = world.colliders ?? []
  const pressed = new Set()
  const touch = new Set()
  const cleanup = []
  const focus = new T.Vector3()
  const desiredCamera = new T.Vector3()
  const target = new T.Vector3()
  let yaw = world.spawn.yaw ?? 0
  let cameraYaw = yaw
  let cameraLift = 0
  let playerSpeed = 0
  let carSpeed = 0
  let driving = false
  let objective = null
  let drag = null
  let cameraDraggedAt = -Infinity
  let lastStatusAt = -Infinity
  let startTime = 0
  let lastFrame = 0
  let request = 0
  let isDestroyed = false
  let lastStatusKey = ''
  let failure = ''

  const player = avatar.group.position
  const readInput = key => touch.has(key) || [...pressed].some(code => actions[code] === key)

  function listen(node, event, callback, options) {
    node.addEventListener(event, callback, options)
    cleanup.push(() => node.removeEventListener(event, callback, options))
  }

  function blocked(x, z, radius, includeVehicle = false) {
    const againstVehicle = includeVehicle && Math.hypot(x - vehicle.position.x, z - vehicle.position.z) < radius + 1.05
    return againstVehicle || colliders.some(box =>
      x + radius > box.minX && x - radius < box.maxX && z + radius > box.minZ && z - radius < box.maxZ,
    )
  }

  function move(position, x, z, radius, includeVehicle) {
    const xNext = clamp(position.x + x, limits.minX + radius, limits.maxX - radius)
    const zNext = clamp(position.z + z, limits.minZ + radius, limits.maxZ - radius)
    const xBefore = position.x
    const zBefore = position.z
    if (!blocked(xNext, position.z, radius, includeVehicle)) position.x = xNext
    if (!blocked(position.x, zNext, radius, includeVehicle)) position.z = zNext
    return Math.hypot(position.x - xBefore, position.z - zBefore)
  }

  function actor() {
    return driving ? vehicle.position : player
  }

  function closest() {
    const point = actor()
    let place = null
    let nearest = Infinity
    for (const candidate of world.landmarks) {
      const range = distance(point, candidate)
      if (range < nearest) {
        place = candidate
        nearest = range
      }
    }
    return { place, nearest }
  }

  function status(time = window.performance.now(), force = false) {
    const { place, nearest } = closest()
    const range = distance(player, vehicle.position)
    const vehicleAvailable = driving ? Math.abs(carSpeed) < 1.25 : range <= 3.75
    const facilityAvailable = Boolean(place && nearest <= (place.radius ?? 3.9) && (!driving || Math.abs(carSpeed) < 1.25))
    const state = {
      mode: driving ? 'drive' : 'walk', nearest: place,
      canInteract: facilityAvailable, canVehicle: vehicleAvailable,
      speed: Math.round(Math.abs(driving ? carSpeed : playerSpeed) * 3.6),
      distance: Number.isFinite(nearest) ? Math.round(nearest) : null,
      x: actor().x, z: actor().z, yaw: driving ? vehicle.rotation.y : yaw,
      prompt: failure || (facilityAvailable ? 'Open ' + place.label : vehicleAvailable ? (driving ? 'Exit service car' : 'Enter service car') : driving ? 'Stop near a facility to use it' : 'Approach a facility marker'),
    }
    const key = [state.prompt, state.speed, place?.id, Math.round(state.x), Math.round(state.z), state.distance, state.canVehicle].join('|')
    if (force || (time - lastStatusAt >= 110 && key !== lastStatusKey)) {
      lastStatusAt = time
      lastStatusKey = key
      onStatus(state)
    }
    return state
  }

  function toggleVehicle() {
    if (!driving) {
      if (distance(player, vehicle.position) > 3.75) return false
      driving = true
      avatar.group.visible = false
      playerSpeed = 0
      carSpeed = 0
    } else {
      if (Math.abs(carSpeed) > 1.25) return false
      const heading = vehicle.rotation.y
      const offsets = [[1.82, 0], [-1.82, 0], [0, 2.65], [0, -2.65]]
      const side = offsets.map(([x, z]) => ({
        x: vehicle.position.x + x * Math.cos(heading) + z * Math.sin(heading),
        z: vehicle.position.z - x * Math.sin(heading) + z * Math.cos(heading),
      })).find(point =>
        point.x >= limits.minX + 0.34 && point.x <= limits.maxX - 0.34 &&
        point.z >= limits.minZ + 0.34 && point.z <= limits.maxZ - 0.34 &&
        !blocked(point.x, point.z, 0.34),
      )
      if (!side) {
        failure = 'Move the car away from the obstacle before exiting.'
        status(window.performance.now(), true)
        return false
      }
      player.set(side.x, 0, side.z)
      yaw = heading
      driving = false
      avatar.group.visible = true
      carSpeed = 0
    }
    failure = ''
    status(window.performance.now(), true)
    return true
  }

  function interact(kind) {
    if (isDestroyed) return false
    failure = ''
    if (kind === 'vehicle') return toggleVehicle()
    const state = status(window.performance.now(), true)
    if (state.canInteract) {
      pressed.clear()
      touch.clear()
      carSpeed = 0
      onInteract(state.nearest)
      return true
    }
    return kind === 'facility' ? false : toggleVehicle()
  }

  function getPose() {
    return {
      x: player.x, z: player.z, yaw, cameraYaw, cameraLift, driving,
      car: { x: vehicle.position.x, z: vehicle.position.z, yaw: vehicle.rotation.y },
    }
  }

  function setPose(saved) {
    const fallback = { ...world.spawn, car: vehicleHome }
    const pose = saved?.car && [saved.x, saved.z, saved.yaw, saved.car.x, saved.car.z, saved.car.yaw].every(Number.isFinite)
      ? saved : fallback
    const walkPoint = blocked(pose.x, pose.z, 0.34) ? fallback : pose
    const carPoint = blocked(pose.car.x, pose.car.z, 1.16) ? vehicleHome : pose.car
    player.set(clamp(walkPoint.x, limits.minX + 0.34, limits.maxX - 0.34), 0, clamp(walkPoint.z, limits.minZ + 0.34, limits.maxZ - 0.34))
    vehicle.position.set(clamp(carPoint.x, limits.minX + 1.16, limits.maxX - 1.16), vehicle.position.y, clamp(carPoint.z, limits.minZ + 1.16, limits.maxZ - 1.16))
    vehicle.rotation.y = carPoint.yaw
    yaw = walkPoint.yaw
    cameraYaw = pose.cameraYaw ?? yaw
    cameraLift = pose.cameraLift ?? 0
    avatar.group.rotation.y = yaw
    driving = Boolean(pose.driving)
    avatar.group.visible = !driving
    carSpeed = 0
    playerSpeed = 0
    failure = ''
    pressed.clear()
    touch.clear()
    updateCamera(0, window.performance.now(), true)
    status(window.performance.now(), true)
  }

  function updateWalk(dt) {
    const forward = Number(readInput('forward')) - Number(readInput('backward'))
    const side = Number(readInput('right')) - Number(readInput('left'))
    if (!forward && !side) {
      playerSpeed = approach(playerSpeed, 0, 29 * dt)
      avatar.update(playerSpeed, dt)
      return
    }
    const direction = Math.atan2(-side, forward) + cameraYaw
    const speed = readInput('sprint') ? 7.8 : 4.85
    const x = -Math.sin(direction) * speed * dt
    const z = -Math.cos(direction) * speed * dt
    const travelled = move(player, x, z, 0.34, true)
    playerSpeed = travelled / Math.max(dt, 0.001)
    yaw += angleDelta(yaw, direction) * blend(16, dt)
    avatar.group.rotation.y = yaw
    avatar.update(playerSpeed, dt)
    failure = ''
  }

  function updateDrive(dt) {
    const throttle = Number(readInput('forward')) - Number(readInput('backward'))
    const steering = Number(readInput('left')) - Number(readInput('right'))
    const braking = readInput('brake')
    const reverse = throttle < 0
    const targetSpeed = braking ? 0 : throttle > 0 ? 13.3 : reverse ? -5.1 : 0
    const acceleration = braking ? 16 : !throttle ? 2.2 : throttle * carSpeed < 0 ? 12.8 : 6.9
    carSpeed = approach(carSpeed, targetSpeed, acceleration * dt)
    if (Math.abs(carSpeed) > 0.1) {
      const turn = steering * Math.sign(carSpeed) * clamp(Math.abs(carSpeed) * 0.34, 0.1, 1.65) * dt
      vehicle.rotation.y += turn
      const movement = carSpeed * dt
      const travelled = move(vehicle.position, -Math.sin(vehicle.rotation.y) * movement, -Math.cos(vehicle.rotation.y) * movement, 1.16, false)
      if (travelled < Math.abs(movement) * 0.48) carSpeed *= 0.33
      failure = ''
    }
  }

  function updateCamera(dt, time, instant = false) {
    const point = actor()
    if (driving && time - cameraDraggedAt > 1700) {
      cameraYaw += angleDelta(cameraYaw, vehicle.rotation.y) * blend(3.5, dt)
    }
    const range = driving ? 7.9 : 4.95
    const elevation = (driving ? 3.8 : 2.85) + cameraLift
    const lookHeight = driving ? 1.2 : 1.38
    target.set(point.x, lookHeight, point.z)
    focus.lerp(target, instant ? 1 : blend(11, dt))
    let availableRange = range
    for (let sample = 0.65; sample < range; sample += 0.4) {
      if (blocked(point.x + Math.sin(cameraYaw) * sample, point.z + Math.cos(cameraYaw) * sample, 0.16)) {
        availableRange = Math.max(0.55, sample - 0.28)
        break
      }
    }
    desiredCamera.set(
      focus.x + Math.sin(cameraYaw) * availableRange,
      elevation,
      focus.z + Math.cos(cameraYaw) * availableRange,
    )
    camera.position.lerp(desiredCamera, instant ? 1 : blend(11, dt))
    camera.lookAt(focus)
  }

  function resize() {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
  }

  const observer = new window.ResizeObserver(resize)
  observer.observe(host)
  resize()

  listen(window, 'keydown', event => {
    if (!host.contains(document.activeElement) || event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (actions[key]) {
      if (key === ' ' && !driving) return
      event.preventDefault()
      pressed.add(key)
    } else if (key === 'e' || key === 'f') {
      event.preventDefault()
      if (!event.repeat) interact(key === 'f' ? 'vehicle' : undefined)
    }
  })
  listen(window, 'keyup', event => { pressed.delete(event.key.toLowerCase()) })
  const release = () => { pressed.clear(); touch.clear() }
  listen(window, 'blur', release)
  listen(host, 'focusout', event => { if (!host.contains(event.relatedTarget)) release() })
  listen(document, 'visibilitychange', () => { if (document.hidden) release() })

  listen(canvas, 'pointerdown', event => {
    if (event.button !== 0) return
    host.focus({ preventScroll: true })
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  })
  listen(canvas, 'pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return
    cameraYaw -= (event.clientX - drag.x) * 0.007
    cameraLift = clamp(cameraLift + (event.clientY - drag.y) * 0.021, -0.7, 2.3)
    cameraDraggedAt = window.performance.now()
    drag.x = event.clientX
    drag.y = event.clientY
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(canvas, type, event => { if (drag?.id === event.pointerId) drag = null })
  }
  listen(canvas, 'webglcontextlost', event => {
    event.preventDefault()
    onError('Field graphics paused after the graphics context was lost. Reopen Field mode to resume.')
  })

  setPose(initialPose)

  function frame(time) {
    if (isDestroyed) return
    if (!startTime) startTime = time
    const dt = lastFrame ? clamp((time - lastFrame) / 1000, 0.001, 0.45) : 1 / 60
    lastFrame = time
    request = window.requestAnimationFrame(frame)
    if (document.hidden || !host.isConnected) return
    const steps = Math.ceil(dt / 0.04)
    for (let step = 0; step < steps; step += 1) {
      if (driving) updateDrive(dt / steps)
      else updateWalk(dt / steps)
    }
    updateCamera(dt, time)
    const seconds = (time - startTime) / 1000
    world.update?.(dt, seconds)
    guide.update(seconds, actor(), objective)
    renderer.render(world.scene, camera)
    status(time)
  }
  request = window.requestAnimationFrame(frame)

  return {
    interact,
    getPose,
    reset() { setPose(null) },
    setObjective(id) {
      if (id === objective) return
      objective = id
      status(window.performance.now(), true)
    },
    setInput(action, active) {
      if (!touchActions.has(action)) return
      if (active) touch.add(action)
      else touch.delete(action)
    },
    destroy() {
      if (isDestroyed) return
      isDestroyed = true
      window.cancelAnimationFrame(request)
      observer.disconnect()
      cleanup.forEach(cancel => cancel())
      canvas.remove()
      if (!hadTabIndex) host.removeAttribute('tabindex')
      world.scene.remove(avatar.group)
      avatar.dispose()
      guide.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      world.dispose?.()
    },
  }
}
