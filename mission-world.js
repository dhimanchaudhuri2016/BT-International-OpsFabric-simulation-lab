const facilityIds = ['contracts', 'exchange', 'delivery', 'lab', 'expansion', 'finance']

const themes = {
  security: {
    caption: 'Secure operations enclave',
    family: ['Secure operations enclave', 'Identity response campus', 'Protected service park'],
    sky: 0x34445f, sun: 0xbdd7ff, grass: 0x253e41, road: 0x303a49, accent: 0x9c8bff, glass: 0x466080,
    floors: [2, 2, 4, 3, 1, 3], detail: 'Defensive exercise',
  },
  network: {
    caption: 'Network exchange campus',
    family: ['Network exchange campus', 'Edge service park', 'Carrier operations district'],
    sky: 0x5789a5, sun: 0xe9f7ff, grass: 0x456f5a, road: 0x384a54, accent: 0x63e6d2, glass: 0x477a8e,
    floors: [2, 2, 4, 2, 1, 3], detail: 'Managed network',
  },
  customer: {
    caption: 'Customer experience headquarters',
    family: ['Customer experience headquarters', 'Client collaboration district', 'Customer services plaza'],
    sky: 0x88b5cf, sun: 0xffedd5, grass: 0x67815f, road: 0x484e58, accent: 0x7fe4df, glass: 0x639bb2,
    floors: [5, 2, 3, 3, 2, 4], detail: 'Client experience',
  },
  recovery: {
    caption: 'Recovery coordination campus',
    family: ['Recovery coordination campus', 'Business continuity base', 'Resilience operations park'],
    sky: 0x718897, sun: 0xe9f1eb, grass: 0x485e50, road: 0x44494e, accent: 0xf0bb73, glass: 0x527282,
    floors: [2, 2, 3, 2, 1, 2], detail: 'Service continuity',
  },
  commercial: {
    caption: 'Commercial assurance headquarters',
    family: ['Commercial assurance headquarters', 'Partner governance quarter', 'Business assurance district'],
    sky: 0x7795b5, sun: 0xffdfba, grass: 0x616c56, road: 0x414653, accent: 0xc8adfe, glass: 0x7775a0,
    floors: [3, 3, 3, 2, 2, 5], detail: 'Commercial assurance',
  },
  delivery: {
    caption: 'Enterprise activation campus',
    family: ['Enterprise activation campus', 'Implementation and testing park', 'Service commissioning hub'],
    sky: 0x7197a9, sun: 0xffe2bb, grass: 0x5e7159, road: 0x414952, accent: 0x83dbc8, glass: 0x547b8f,
    floors: [2, 2, 3, 3, 1, 3], detail: 'Enterprise activation',
  },
  general: {
    caption: 'Corporate project campus',
    family: ['Corporate project campus', 'Business transformation quarter', 'Enterprise collaboration park'],
    sky: 0x7492b0, sun: 0xffe8cf, grass: 0x59715e, road: 0x404956, accent: 0x8edfda, glass: 0x568391,
    floors: [3, 2, 4, 3, 1, 4], detail: 'Project operations',
  },
}

function themeKey(spec) {
  const key = String(spec.id ?? spec.domain ?? '').toLowerCase()
  if (/cyber|secur|threat|identity|fraud|endpoint|confidential|ransom|access|ddos|malware|outage.flood|data.expos/.test(key)) return 'security'
  if (/network|congest|performance|capacity/.test(key)) return 'network'
  if (/handoff|customer|contact|experience/.test(key)) return 'customer'
  if (/continuity|recovery|resilien|disaster/.test(key)) return 'recovery'
  if (/commerc|billing|cost|finance|supplier|assurance.audit/.test(key)) return 'commercial'
  if (/delivery|provision|activat|rollout|migration/.test(key)) return 'delivery'
  return 'general'
}

function seededRandom(value) {
  let state = 2166136261
  for (const character of String(value)) state = Math.imul(state ^ character.charCodeAt(0), 16777619)
  return () => {
    state += 0x6d2b79f5
    let next = Math.imul(state ^ (state >>> 15), state | 1)
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

export function missionWorldLayout(spec = {}, seed = 'baseline') {
  const key = themeKey(spec)
  const theme = themes[key]
  const random = seededRandom([spec.id, spec.title ?? '', seed].join('|'))
  const variant = Math.floor(random() * 3)
  const layout = ['Avenue', 'Crossroads', 'Central plaza'][variant]
  const time = ['Clear morning', 'Amber evening', 'Blue hour'][Math.floor(random() * 3)]
  const labels = Object.fromEntries(facilityIds.map(id => {
    const configured = spec.facilityLabels?.[id]
    return [id, typeof configured === 'string' ? configured : configured?.label ?? ({
      contracts: 'Client liaison', exchange: 'Assessment suite', delivery: 'Control room',
      lab: 'Pilot lab', expansion: 'Recovery centre', finance: 'Review suite',
    })[id]]
  }))
  const slots = [
    [-26, 27], [26, 27], [-27, 0], [27, 0], [-26, -27], [26, -27],
  ]
  for (let index = slots.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    ;[slots[index], slots[target]] = [slots[target], slots[index]]
  }
  const sites = facilityIds.map((id, index) => {
    const [baseX, baseZ] = slots[index]
    const side = Math.sign(baseX)
    const x = baseX + side * (random() * 4 - 2)
    const z = baseZ + random() * 5 - 2.5
    const w = 15 + random() * 5
    const d = 13 + random() * 5
    return {
      id, label: labels[id], x, z, w, d, side,
      floors: Math.max(1, theme.floors[index] + (random() > 0.73 ? 1 : 0)),
      entrance: x - side * (d / 2 + 2.4),
    }
  })
  const landmarks = sites.map(site => ({ id: site.id, label: site.label, x: site.entrance, z: site.z, radius: 4.2 }))
  return {
    seed, key, name: theme.family[variant], layout, time, variant, labels, sites, landmarks,
    facilityLabels: labels, description: [theme.family[variant], layout, time].join(' · '),
  }
}

export function createMissionWorld(THREE, { spec = {}, seed = 'baseline', incident } = {}) {
  const layout = missionWorldLayout(spec, seed)
  const { key, variant, sites, landmarks, time } = layout
  const theme = themes[key]
  const random = seededRandom([key, seed, 'decoration'].join('|'))
  const scene = new THREE.Scene()
  const bounds = { minX: -56, maxX: 56, minZ: -55, maxZ: 55 }
  const spawn = { x: 4.8, z: 46, yaw: 0 }
  const colliders = []
  const geometry = {
    block: new THREE.BoxGeometry(1, 1, 1),
    round: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
    tree: new THREE.IcosahedronGeometry(0.5, 1),
  }
  const textures = new Set()
  const batches = new Map()
  const dummy = new THREE.Object3D()
  const dusk = time === 'Blue hour'
  const amber = time === 'Amber evening'
  const sky = new THREE.Color(theme.sky).lerp(new THREE.Color(dusk ? 0x253b5a : amber ? 0xd0a48f : 0xb8d8e4), 0.36)
  scene.background = sky.clone()
  scene.fog = new THREE.FogExp2(sky, dusk ? 0.012 : 0.008)
  scene.add(new THREE.HemisphereLight(dusk ? 0xacc3e8 : 0xd6e5ec, 0x596357, dusk ? 1.73 : 2.05))
  const daylight = new THREE.DirectionalLight(amber ? 0xffc094 : theme.sun, dusk ? 0.85 : 2.0)
  daylight.position.set(amber ? 42 : -34, dusk ? 16 : 36, 29)
  scene.add(daylight)
  const fill = new THREE.DirectionalLight(0x9cbbff, 0.6)
  fill.position.set(37, 16, -55)
  scene.add(fill)

  const standard = (color, extras = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.81, ...extras })
  const basic = color => new THREE.MeshBasicMaterial({ color })
  const material = {
    grass: standard(theme.grass),
    asphalt: standard(theme.road),
    paving: standard(0x818d93),
    gravel: standard(0x676e72),
    curb: standard(0x9ba4a3),
    white: standard(0xdde3df),
    yellow: standard(0xc8ab61),
    facade: standard(0x70858d),
    dark: standard(0x354652),
    roof: standard(0x4e5b65),
    metal: standard(0x657781, { metalness: 0.52, roughness: 0.47 }),
    accent: basic(theme.accent),
    glass: standard(theme.glass, { roughness: 0.32, emissive: theme.glass, emissiveIntensity: dusk ? 0.28 : 0.12 }),
    pane: standard(0x243f53, { roughness: 0.33, emissive: 0x304b68, emissiveIntensity: 0.23 }),
    lit: standard(0xbc9d70, { emissive: 0xf5ac63, emissiveIntensity: dusk ? 0.82 : 0.38 }),
    leaf: standard(0x376951),
    leafDark: standard(0x2c4644),
    bark: standard(0x554b3b),
    rubber: standard(0x232933),
    lamp: basic(0xffdfb2),
    water: standard(0x4f8799, { roughness: 0.32, metalness: 0.28 }),
  }

  function stamp(mat, x, y, z, sx, sy, sz, form = 'block', yaw = 0) {
    const shape = geometry[form]
    const batchKey = mat.uuid + form
    if (!batches.has(batchKey)) batches.set(batchKey, { mat, shape, instances: [] })
    batches.get(batchKey).instances.push([x, y, z, sx, sy, sz, yaw])
  }

  function mesh(mat, x, y, z, sx, sy, sz, form = 'block', parent = scene) {
    const object = new THREE.Mesh(geometry[form], mat)
    object.position.set(x, y, z)
    object.scale.set(sx, sy, sz)
    parent.add(object)
    return object
  }

  function finishBatches() {
    for (const { mat, shape, instances } of batches.values()) {
      const batch = new THREE.InstancedMesh(shape, mat, instances.length)
      instances.forEach(([x, y, z, sx, sy, sz, yaw], index) => {
        dummy.position.set(x, y, z)
        dummy.scale.set(sx, sy, sz)
        dummy.rotation.set(0, yaw, 0)
        dummy.updateMatrix()
        batch.setMatrixAt(index, dummy.matrix)
      })
      batch.computeBoundingSphere()
      scene.add(batch)
    }
  }

  function sign(site, x, y, z, turn) {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 150
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#142831'
    ctx.fillRect(0, 0, 640, 150)
    ctx.fillStyle = '#85ddce'
    ctx.fillRect(0, 0, 9, 150)
    ctx.fillStyle = '#e7f3f2'
    ctx.font = 'bold 48px system-ui'
    ctx.fillText(site.label.toUpperCase(), 25, 64, 582)
    ctx.fillStyle = '#a8c1c7'
    ctx.font = '600 29px system-ui'
    ctx.fillText(theme.detail, 25, 111, 582)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    textures.add(texture)
    const label = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.64), new THREE.MeshBasicMaterial({ map: texture }))
    label.position.set(x, y, z)
    label.rotation.y = turn
    scene.add(label)
  }

  // Every site opens onto the same connected road network, even when its assignment and dimensions change.
  stamp(material.grass, 0, -0.13, 0, 195, 0.22, 195)
  const avenue = variant === 0 ? 12.4 : variant === 1 ? 10.8 : 14.8
  stamp(material.asphalt, 0, -0.023, 0, avenue, 0.055, 105)
  for (const z of [-45, 43]) stamp(material.asphalt, 0, -0.018, z, 86, 0.055, 7.6)
  for (const x of [-42, 42]) stamp(material.asphalt, x, -0.016, -1, 6.4, 0.05, 89)
  if (variant === 1) {
    stamp(material.asphalt, 0, -0.014, -14, 85, 0.054, 8)
    stamp(material.asphalt, 0, -0.014, 15, 85, 0.054, 8)
  }
  if (variant === 2) {
    stamp(material.paving, 0, -0.01, 0, 22.8, 0.045, 19.6)
    stamp(material.gravel, 0, 0.04, 0, 6.8, 0.08, 6.4, 'round')
    stamp(material.water, 0, 0.1, 0, 6.3, 0.04, 5.9, 'round')
    stamp(material.curb, 0, 0.63, 0, 0.9, 1.2, 0.9, 'round')
    colliders.push({ minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2 })
  }
  for (const side of [-1, 1]) {
    stamp(material.paving, side * (avenue / 2 + 1.5), 0.026, 0, 2.95, 0.08, 83)
    for (let z = -36; z <= 36; z += 12) {
      const x = side * (avenue / 2 + 0.95)
      stamp(material.dark, x, 2.65, z, 0.13, 5.3, 0.13, 'round')
      stamp(material.metal, x - side * 0.4, 5.2, z, 0.95, 0.10, 0.14)
      stamp(material.lamp, x - side * 0.75, 5.1, z, 0.42, 0.12, 0.23)
    }
  }
  for (let z = -44; z <= 44; z += 5.3) {
    if (variant === 2 && Math.abs(z) < 12) continue
    stamp(material.yellow, 0, 0.015, z, 0.09, 0.015, 2.72)
  }
  for (let x = -5; x <= 5; x += 0.68) for (const z of [-39, 37]) {
    stamp(material.white, x, 0.015, z, 0.29, 0.017, 1.45)
  }

  function building(site) {
    const { id, x, z, w, d, side, floors } = site
    const height = 3.15 * floors
    const front = x - (d / 2) * side
    stamp(material.dark, x, 0.21, z, d + 1, 0.42, w + 1)
    stamp(material.facade, x, height / 2 + 0.13, z, d, height, w)
    stamp(material.roof, x, height + 0.26, z, d + 0.22, 0.48, w + 0.2)
    const office = id !== 'expansion' && !(key === 'security' && id === 'delivery')
    for (let floor = 0; floor < floors; floor += 1) {
      const y = 1.65 + 3.15 * floor
      for (let bay = 0; bay < 7; bay += 1) {
        const p = (bay - 3) * (w - 1.65) / 7
        const pane = random() > (dusk ? 0.59 : 0.82) ? material.lit : random() > 0.38 ? material.glass : material.pane
        stamp(office ? pane : material.pane, front - side * 0.042, y, z + p, 0.12, office ? 2.44 : 0.75, (w - 2.5) / 7)
        stamp(material.pane, x + side * (d / 2 + 0.04), y, z + p, 0.1, 2.4, (w - 2.5) / 7)
      }
      for (const edge of [-1, 1]) for (let bay = 0; bay < 5; bay += 1) {
        const px = x + (bay - 2) * (d - 1.6) / 5
        stamp(material.glass, px, y, z + edge * (w / 2 + 0.032), (d - 2.5) / 5, 2.39, 0.1)
      }
      stamp(material.dark, x, y + 1.32, z, d + 0.14, 0.17, w + 0.2)
    }
    stamp(material.pane, front - side * 0.15, 1.68, z, 0.21, 2.56, 4.5)
    stamp(material.metal, front - side * 1.13, 3.37, z, 2.55, 0.24, 6.5)
    stamp(material.accent, front - side * 2.22, 3.26, z, 0.12, 0.09, 5.7)
    for (const entryZ of [z - 2.7, z + 2.7]) stamp(material.metal, front - side * 2.03, 1.55, entryZ, 0.13, 3.02, 0.13)
    const walkwayWidth = Math.abs(front) - avenue / 2 - 1.9
    stamp(material.paving, side * (avenue / 2 + 1.9 + walkwayWidth / 2), 0.04, z, walkwayWidth, 0.07, 6.4)
    sign(site, front - side * 0.21, 4.36, z, -side * Math.PI / 2)
    const utilityX = x + side * (d / 2 + 1.22)
    for (const utilityZ of [z - 4.15, z, z + 4.15]) {
      stamp(material.dark, utilityX, 0.89, utilityZ, 1.56, 1.74, 2.88)
      stamp(material.metal, utilityX, 1.79, utilityZ, 1.63, 0.16, 2.99)
    }
    if (key === 'security' && (id === 'delivery' || id === 'lab')) {
      // Status lighting and sealed equipment cabinets identify the response facility.
      for (let index = -3; index <= 3; index += 1) {
        stamp(material.accent, front - side * 0.12, height - 0.46, z + index * 1.4, 0.1, 0.13, 0.52)
      }
      for (const post of [-1, 1]) stamp(material.dark, front - side * 3.4, 0.48, z + post * 4.7, 0.28, 0.96, 0.28)
    }
    if (key === 'network' && id === 'delivery') {
      stamp(material.metal, x, height + 2.64, z, 0.21, 4.7, 0.21, 'round')
      stamp(material.accent, x, height + 5.01, z, 0.39, 0.27, 0.39, 'round')
      stamp(material.metal, x, height + 3.7, z, 4.2, 0.11, 0.13)
    }
    if (key === 'recovery' && id === 'expansion') {
      for (let unit = -1; unit <= 1; unit += 1) {
        stamp(material.dark, x, height + 0.85, z + 3.84 * unit, 4.1, 1.35, 2.62)
        stamp(material.accent, x - side * 1.97, height + 1.15, z + 3.84 * unit, 0.16, 0.2, 0.39)
      }
    }
    colliders.push({ minX: x - d / 2, maxX: x + d / 2, minZ: z - w / 2, maxZ: z + w / 2 })
  }
  for (const site of sites) building(site)

  function tree(x, z, size) {
    stamp(material.bark, x, size * 0.29, z, size * 0.085, size * 0.62, size * 0.085, 'round')
    const conifer = key === 'security' || key === 'recovery' || random() > 0.61
    stamp(conifer ? material.leafDark : material.leaf, x, size * 0.74, z, size * 0.43, size * 0.65, size * 0.43, conifer ? 'cone' : 'tree')
    if (conifer) stamp(material.leaf, x, size * 0.98, z, size * 0.27, size * 0.58, size * 0.27, 'cone')
  }
  for (const side of [-1, 1]) {
    for (let index = 0; index < 18; index += 1) {
      tree(side * (47 + random() * 31), -48 + index * 6.2 + random() * 4, 3.3 + random() * 4.2)
    }
    for (const z of [-37, -14, 12, 38]) tree(side * (avenue / 2 + 4.5), z + random() * 1.8, 3.8 + random() * 1.8)
  }
  for (let index = 0; index < 12; index += 1) {
    const x = -83 + index * 14
    stamp(material.leafDark, x, -2.3, -71 - random() * 18, 23 + random() * 28, 10 + random() * 13, 21, 'tree')
  }
  if (key === 'customer' || key === 'commercial') {
    for (const x of [-10.9, 10.9]) for (const z of [-38, 38]) {
      stamp(material.curb, x, 0.23, z, 1.55, 0.47, 3.63)
      stamp(material.leaf, x, 0.64, z, 1.32, 0.55, 3.27, 'tree')
    }
  }
  if (key === 'recovery' || key === 'delivery') {
    for (const x of [-48.7, -45.3]) for (const z of [-25, -20.2, -15.4]) {
      stamp(material.dark, x, 0.85, z, 2.75, 1.72, 4.36)
      stamp(material.metal, x, 1.74, z, 2.81, 0.1, 4.4)
    }
  }
  finishBatches()

  const carPaint = standard(theme.glass, { metalness: 0.47, roughness: 0.35 })
  const vehicle = new THREE.Group()
  vehicle.position.set(spawn.x, 0, spawn.z - 7.9)
  scene.add(vehicle)
  mesh(carPaint, 0, 0.68, 0, 1.85, 0.70, 4.18, 'block', vehicle)
  mesh(material.pane, 0, 1.24, 0.14, 1.68, 0.54, 2.15, 'block', vehicle)
  mesh(carPaint, 0, 1.57, 0.16, 1.67, 0.14, 2.13, 'block', vehicle)
  for (const x of [-0.94, 0.94]) {
    for (const z of [-1.27, 1.27]) {
      const wheel = mesh(material.rubber, x, 0.40, z, 0.75, 0.31, 0.75, 'round', vehicle)
      wheel.rotation.z = Math.PI / 2
    }
  }
  for (const x of [-0.63, 0.63]) mesh(material.lamp, x, 0.76, -2.10, 0.37, 0.17, 0.08, 'block', vehicle)

  const beaconMaterial = basic(0xffc882)
  const beacon = mesh(beaconMaterial, 0, 0, 0, 0.34, 0.34, 0.34, 'round')
  function setIncident(current) {
    const location = current?.facility || (key === 'customer' ? 'contracts' : key === 'commercial' ? 'finance' : key === 'recovery' ? 'expansion' : 'delivery')
    const site = sites.find(item => item.id === location) ?? sites[2]
    beacon.position.set(site.x - site.side * (site.d / 2 - 0.6), site.floors * 3.15 + 0.78, site.z)
    const active = Boolean(current && current.id !== 'normal' && current.id !== 'steady')
    beaconMaterial.color.setHex(active ? 0xffbf78 : theme.accent)
  }
  setIncident(incident)

  return {
    scene, landmarks, spawn, vehicle, colliders, bounds, layout, setIncident,
    update() {},
    dispose() {
      const ownedMaterials = new Set([...Object.values(material), beaconMaterial, carPaint])
      scene.traverse(object => {
        if (object.isInstancedMesh) object.dispose()
        if (object.material) ownedMaterials.add(object.material)
        if (object.geometry?.type === 'PlaneGeometry') object.geometry.dispose()
      })
      for (const mat of ownedMaterials) mat.dispose()
      for (const shape of Object.values(geometry)) shape.dispose()
      for (const texture of textures) texture.dispose()
      scene.clear()
    },
  }
}
