export function createFieldWorld(THREE, { intervention, incident } = {}) {
  const scene = new THREE.Scene()
  const horizon = 0x6b899c
  scene.background = new THREE.Color(horizon)
  scene.fog = new THREE.FogExp2(horizon, 0.008)
  const bounds = { minX: -58, maxX: 58, minZ: -58, maxZ: 58 }
  const spawn = { x: 4.2, z: 30, yaw: 0 }
  const colliders = []
  const landmarks = []
  const textures = new Set()
  const batches = new Map()
  const dummy = new THREE.Object3D()
  let seed = 63592
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function standard(color, roughness = 0.8, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness, ...extra })
  }

  function stipple(color, noise, repetitions) {
    const width = 64
    const data = new Uint8Array(width * width * 4)
    const rgb = [color >> 16, (color >> 8) & 255, color & 255]
    for (let i = 0; i < width * width; i += 1) {
      const shift = (random() - 0.5) * noise
      for (let channel = 0; channel < 3; channel += 1) data[i * 4 + channel] = Math.max(0, Math.min(255, rgb[channel] + shift))
      data[i * 4 + 3] = 255
    }
    const texture = new THREE.DataTexture(data, width, width)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(repetitions, repetitions)
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    textures.add(texture)
    return texture
  }

  const mat = {
    grass: standard(0xffffff, 0.96, { map: stipple(0x3c6052, 32, 105) }),
    road: standard(0xffffff, 0.82, { map: stipple(0x364452, 27, 24) }),
    paving: standard(0xffffff, 0.91, { map: stipple(0x76858c, 23, 11) }),
    soil: standard(0x344d40),
    curb: standard(0x849197),
    concrete: standard(0x76848a),
    pearl: standard(0x939fa0, 0.6),
    basalt: standard(0x354850, 0.68),
    metal: standard(0x547081, 0.45, { metalness: 0.56 }),
    grille: standard(0x213238, 0.59),
    roof: standard(0x40515a, 0.88),
    white: standard(0xd5d9cf, 0.8),
    yellow: standard(0xb4a373, 0.85),
    glass: standard(0x4d778f, 0.21, { metalness: 0.44, emissive: 0x173a48, emissiveIntensity: 0.68 }),
    glassDark: standard(0x304956, 0.26, { metalness: 0.43, emissive: 0x183b4e, emissiveIntensity: 0.47 }),
    glassWarm: standard(0xaa9777, 0.34, { emissive: 0xa87838, emissiveIntensity: 0.64 }),
    glassCool: standard(0x86aebd, 0.34, { emissive: 0x438eaa, emissiveIntensity: 0.42 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffe9bd }),
    teal: new THREE.MeshBasicMaterial({ color: 0x73e5d6 }),
    red: new THREE.MeshBasicMaterial({ color: 0xbd3b42 }),
    orange: standard(0xc48455),
    bark: standard(0x4a4840),
    leavesNear: standard(0x315a53),
    leavesMid: standard(0x466e5d),
    leavesDark: standard(0x274946),
    leavesPale: standard(0x597e6a),
    alloy: standard(0xa7b5b9, 0.22, { metalness: 0.72 }),
    rubber: standard(0x252b31),
    vehicle: standard(0x386678, 0.25, { metalness: 0.57 }),
    vehicleGlass: standard(0x233f52, 0.15, { metalness: 0.55 }),
  }

  const cube = new THREE.BoxGeometry(1, 1, 1)
  const trunk = new THREE.CylinderGeometry(0.29, 0.48, 1, 8)
  const canopy = new THREE.IcosahedronGeometry(1, 1)
  const conifer = new THREE.ConeGeometry(1, 1, 8)
  const circle = new THREE.CylinderGeometry(0.5, 0.5, 1, 24)
  const tireShape = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 20)
  const lampPosition = new THREE.Vector3(-0.34, 0.23, 0.91).normalize()

  function mesh(geometry, material, x, y, z, parent = scene) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(x, y, z)
    parent.add(object)
    return object
  }

  function stamp(material, x, y, z, w, h, d, yaw = 0, geometry = cube) {
    const key = geometry.uuid + material.uuid
    if (!batches.has(key)) batches.set(key, { geometry, material, instances: [] })
    batches.get(key).instances.push({ x, y, z, w, h, d, yaw })
  }

  function finishBatches() {
    for (const { geometry, material, instances } of batches.values()) {
      const group = new THREE.InstancedMesh(geometry, material, instances.length)
      instances.forEach(({ x, y, z, w, h, d, yaw }, index) => {
        dummy.position.set(x, y, z)
        dummy.scale.set(w, h, d)
        dummy.rotation.set(0, yaw, 0)
        dummy.updateMatrix()
        group.setMatrixAt(index, dummy.matrix)
      })
      group.computeBoundingSphere()
      scene.add(group)
    }
  }

  function flat(material, x, z, w, d, height) {
    const ground = mesh(new THREE.PlaneGeometry(w, d), material, x, height, z)
    ground.rotation.x = -Math.PI / 2
    return ground
  }

  const sky = mesh(new THREE.SphereGeometry(178, 40, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { sun: { value: lampPosition } },
    vertexShader: 'varying vec3 sphereDirection; void main(){sphereDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      varying vec3 sphereDirection;
      uniform vec3 sun;
      void main(){
        vec3 d=normalize(sphereDirection);
        float lift=max(d.y,0.0);
        vec3 color=mix(vec3(.34,.46,.58),vec3(.064,.145,.28),pow(lift,.45));
        float glow=pow(max(dot(d,sun),0.0),8.0);
        float disc=smoothstep(.99955,.99978,dot(d,sun));
        color += glow*vec3(.24,.13,.063)+disc*vec3(1.0,.64,.37);
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), 0, 0, 0)
  sky.renderOrder = -10
  sky.frustumCulled = false

  const reflectionData = new Uint8Array(64 * 32 * 4)
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 64; x += 1) {
      const index = (y * 64 + x) * 4
      const shine = Math.exp(-((x - 38) ** 2 + (y - 15) ** 2) / 36)
      reflectionData[index] = 27 + y * 2 + shine * 155
      reflectionData[index + 1] = 52 + y * 2 + shine * 117
      reflectionData[index + 2] = 76 + y * 2 + shine * 81
      reflectionData[index + 3] = 255
    }
  }
  const reflection = new THREE.DataTexture(reflectionData, 64, 32)
  reflection.colorSpace = THREE.SRGBColorSpace
  reflection.mapping = THREE.EquirectangularReflectionMapping
  reflection.needsUpdate = true
  textures.add(reflection)
  scene.environment = reflection
  scene.environmentIntensity = 0.45
  scene.add(new THREE.HemisphereLight(0xc4def2, 0x526557, 1.9))
  const keyLight = new THREE.DirectionalLight(0xffe3bd, 2)
  keyLight.position.set(-32, 26, 64)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0xbad8ff, 0.85)
  fillLight.position.set(45, 28, -51)
  scene.add(fillLight)

  flat(mat.grass, 0, 0, 260, 260, -0.035)
  flat(mat.road, 0, 1, 13.2, 103, 0.014)
  for (const x of [-42, 42]) flat(mat.road, x, 0, 7, 83, 0.019)
  for (const z of [-41, 41]) flat(mat.road, 0, z, 91, 10, 0.022)
  for (const side of [-1, 1]) {
    flat(mat.paving, side * 8.5, 0, 3.2, 77, 0.035)
    stamp(mat.curb, side * 6.87, 0.086, 0, 0.27, 0.16, 76)
    for (const z of [-39, -36, 36, 39]) {
      stamp(mat.white, side * 3.15, 0.032, z, 3.5, 0.018, 0.09)
    }
    for (let z = -32; z <= 31; z += 8) stamp(mat.white, side * 5.9, 0.029, z, 0.09, 0.012, 3.75)
  }
  for (let z = -33; z <= 33; z += 5.5) stamp(mat.yellow, 0, 0.028, z, 0.1, 0.015, 2.7)
  for (const z of [-32.5, 33.5]) {
    for (let x = -5.4; x <= 5.5; x += 0.67) stamp(mat.white, x, 0.034, z, 0.33, 0.018, 2.2)
  }
  for (const z of [-41, 41]) {
    for (let x = -37; x <= 38; x += 6) {
      if (Math.abs(x) > 7) stamp(mat.yellow, x, 0.033, z, 2.65, 0.015, 0.10)
    }
  }
  for (const [x,z] of [[2.3,27],[-3,4],[3.55,-22],[-3.2,-36],[22,41]]) {
    stamp(mat.grille, x, 0.029, z, 0.64, 0.018, 0.64, 0, circle)
    stamp(mat.metal, x, 0.038, z, 0.33, 0.018, 0.33, 0, circle)
  }

  function placeSign(title, subline, x, y, z, width, height, rotation, light = false) {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 160
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = light ? '#dbebee' : '#183440'
    context.fillRect(0, 0, 768, 160)
    context.fillStyle = '#4ad7bb'
    context.fillRect(0, 0, 12, 160)
    context.fillStyle = light ? '#132e3a' : '#e6f5f7'
    context.font = '700 55px Arial, sans-serif'
    context.textBaseline = 'middle'
    context.fillText(title, 37, subline ? 61 : 80, 690)
    if (subline) {
      context.fillStyle = light ? '#315f6b' : '#a3cbd0'
      context.font = '600 29px Arial, sans-serif'
      context.fillText(subline, 39, 117, 690)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    textures.add(texture)
    const sign = mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }), x, y, z)
    sign.rotation.y = rotation
  }

  const sites = [
    { id: 'contracts', label: 'Customer HQ', name: 'CUSTOMER HQ', sub: 'Service contracts · Visitor centre', x: -25, z: 24, w: 18, d: 18, floors: 3, face: 'pearl' },
    { id: 'exchange', label: 'Supply Exchange', name: 'SUPPLY EXCHANGE', sub: 'Commercial partnerships', x: 25, z: 24, w: 17, d: 17, floors: 2, face: 'basalt' },
    { id: 'delivery', label: 'BTI Operations', name: 'BTI OPERATIONS', sub: 'Network and service delivery', x: -25, z: 0, w: 20, d: 18, floors: 3, face: 'basalt' },
    { id: 'lab', label: 'PoV Lab', name: 'INNOVATION LAB', sub: 'Proof of value · Enterprise engineering', x: 25, z: 0, w: 20, d: 19, floors: 3, face: 'pearl' },
    { id: 'expansion', label: 'Expansion Plot', name: 'CAPACITY CENTRE', sub: 'Resources · Service expansion', x: -25, z: -25, w: 19, d: 18, floors: 2, face: 'pearl' },
    { id: 'finance', label: 'Finance Centre', name: 'BT INTERNATIONAL', sub: 'HQ · Finance and performance', x: 25, z: -25, w: 20, d: 20, floors: 5, face: 'basalt' },
  ]

  function office(site) {
    const { id, label, name, sub, x, z, w, d, floors, face } = site
    const side = Math.sign(x)
    const floorHeight = 3.2
    const tall = floorHeight * floors + 0.36
    const turn = side * Math.PI / 2
    const local = (u, v) => [x + side * v, z - side * u]
    const block = (material, u, y, v, width, height, depth) => {
      const [px, pz] = local(u, v)
      stamp(material, px, y, pz, width, height, depth, turn)
    }
    const buildingFront = -d / 2
    const frontX = x + side * buildingFront
    const entryX = frontX - side * 2.35
    landmarks.push({ id, label, x: entryX, z })
    colliders.push({ minX: x - d / 2, maxX: x + d / 2, minZ: z - w / 2, maxZ: z + w / 2 })
    block(mat[face], 0, tall / 2, 0, w, tall, d)
    block(mat.roof, 0, tall + 0.16, 0, w + 0.35, 0.36, d + 0.35)
    block(mat.metal, 0, tall + 0.36, 0, w + 0.55, 0.13, d + 0.55)
    block(mat.concrete, -w * 0.18, tall + 0.78, d * 0.19, 4.3, 1.0, 3.3)
    block(mat.grille, -w * 0.18, tall + 1.31, d * 0.19, 4.5, 0.19, 3.5)
    block(mat.metal, w * 0.25, tall + 0.47, -d * 0.12, 2.6, 0.57, 2.45)
    block(mat.basalt, 0, 0.2, 0, w + 0.45, 0.40, d + 0.45)

    const selectGlass = () => {
      const roll = random()
      return roll < 0.15 ? mat.glassWarm : roll < 0.30 ? mat.glassCool : roll < 0.53 ? mat.glassDark : mat.glass
    }
    for (let floor = 0; floor < floors; floor += 1) {
      const y = floor * floorHeight + 1.78
      for (const front of [-1, 1]) {
        const depth = front * (d / 2 + 0.04)
        block(mat.metal, 0, y - 1.27, depth, w + 0.12, 0.14, 0.16)
        const columns = Math.round(w / 2)
        const span = (w - 1.15) / columns
        for (let column = 0; column < columns; column += 1) {
          const u = (column - (columns - 1) / 2) * span
          if (front === -1 && floor === 0 && Math.abs(u) < 2.8) continue
          block(selectGlass(), u, y, depth, span - 0.16, 2.55, 0.13)
          block(mat.metal, u - span / 2 + 0.04, y, depth + front * 0.065, 0.08, 2.55, 0.12)
        }
      }
      const sideWindows = Math.round(d / 2.4)
      const span = (d - 1.4) / sideWindows
      for (const edge of [-1, 1]) {
        const panelX = edge * (w / 2 + 0.05)
        block(mat.metal, panelX, y - 1.27, 0, 0.15, 0.14, d + 0.13)
        for (let pane = 0; pane < sideWindows; pane += 1) {
          const v = (pane - (sideWindows - 1) / 2) * span
          block(selectGlass(), panelX, y, v, 0.13, 2.49, span - 0.23)
        }
      }
    }

    block(mat.basalt, 0, 1.7, buildingFront - 0.1, 5.4, 3.05, 0.3)
    block(mat.glassCool, 0, 1.66, buildingFront - 0.29, 4.55, 2.55, 0.13)
    for (const u of [-1.52, 0, 1.52]) block(mat.metal, u, 1.65, buildingFront - 0.4, 0.085, 2.65, 0.16)
    block(mat.alloy, 0, 3.43, buildingFront - 1.23, 6.6, 0.22, 2.72)
    block(mat.grille, 0, 3.26, buildingFront - 1.18, 6.4, 0.16, 2.58)
    for (const u of [-2.3, 0, 2.3]) {
      block(mat.lamp, u, 3.166, buildingFront - 1.76, 0.63, 0.045, 0.1)
      block(mat.metal, u + 0.43, 0.52, buildingFront - 2.75, 0.12, 1.04, 0.12)
    }
    const [sx,sz] = local(0, buildingFront - 0.24)
    placeSign(name, sub, sx, 4.34, sz, 7.0, 1.45, turn + Math.PI)
    const plaza = (Math.abs(frontX) - 9.4)
    flat(mat.paving, side * (9.4 + plaza / 2), z, plaza, 10.7, 0.04)
    for (const pz of [z - 4.4, z + 4.4]) {
      stamp(mat.curb, side * 11.7, 0.32, pz, 1.25, 0.65, 2.37)
      stamp(mat.soil, side * 11.7, 0.65, pz, 1.12, 0.10, 2.21)
      for (const offset of [-0.62, 0, 0.62]) stamp(mat.leavesPale, side * 11.7, 0.82, pz + offset, 0.48, 0.37, 0.49, 0, canopy)
    }
  }
  for (const site of sites) office(site)

  function streetlamp(x, z, side) {
    stamp(mat.basalt, x, 0.16, z, 0.47, 0.32, 0.47, 0, circle)
    stamp(mat.metal, x, 2.85, z, 0.14, 5.7, 0.14, 0, trunk)
    stamp(mat.metal, x + side * 0.55, 5.61, z, 1.25, 0.11, 0.12)
    stamp(mat.basalt, x + side * 1.14, 5.58, z, 0.62, 0.16, 0.32)
    stamp(mat.lamp, x + side * 1.11, 5.479, z, 0.49, 0.035, 0.21)
  }
  for (const z of [-34, -14, 11, 34]) {
    streetlamp(-7.5, z, 1)
    streetlamp(7.5, z + 2, -1)
  }
  for (const [x, z] of [[-7.6, 25], [7.6, -25], [7.6, 2], [-7.6, -11]]) {
    const pool = new THREE.PointLight(0xffd7a1, 19, 15, 2)
    pool.position.set(x, 4.7, z)
    scene.add(pool)
  }

  flat(mat.paving, -36.4, 20.4, 7.9, 20, 0.034)
  for (let z = 11.5; z <= 30; z += 2.8) stamp(mat.white, -37.3, 0.049, z, 4.7, 0.016, 0.085)
  flat(mat.paving, -36.6, -20.2, 7.5, 20, 0.034)
  for (const z of [-23.5, -19, -14.5]) {
    stamp(mat.basalt, -38.6, 0.95, z, 2.18, 1.9, 3.3)
    stamp(mat.metal, -37.45, 0.91, z, 0.11, 1.65, 3.05)
    for (let slat = -1.2; slat <= 1.2; slat += 0.19) stamp(mat.grille, -37.36, 0.96, z + slat, 0.045, 1.61, 0.038)
    stamp(mat.orange, -36.5, 0.39, z - 1.78, 0.16, 0.79, 0.16)
  }
  for (const x of [-39.7, -35.2]) {
    for (let z = -28; z <= -12; z += 2.75) stamp(mat.metal, x, 0.75, z, 0.10, 1.50, 0.10)
    stamp(mat.metal, x, 1.1, -19.8, 0.09, 0.09, 16.2)
  }
  colliders.push({ minX: -39.75, maxX: -37.3, minZ: -25.2, maxZ: -12.7 })

  stamp(mat.basalt, -10.9, 0.225, 47.4, 7.7, 0.45, 1.3)
  stamp(mat.concrete, -10.9, 1.28, 47.4, 7.2, 1.84, 0.75)
  placeSign('BT INTERNATIONAL', 'OPERATIONS CAMPUS', -10.9, 1.34, 47.79, 6.68, 1.25, 0, true)

  function tree(x, z, size, isPine = false) {
    const variation = random()
    stamp(mat.bark, x, size * 0.31, z, size * 0.1, size * 0.69, size * 0.1, variation, trunk)
    if (isPine) {
      for (let tier = 0; tier < 3; tier += 1) {
        const breadth = size * (0.36 - tier * 0.063)
        stamp(tier === 1 ? mat.leavesMid : mat.leavesDark, x, size * (0.52 + tier * 0.18), z, breadth, size * 0.48, breadth, variation, conifer)
      }
      return
    }
    stamp(mat.leavesNear, x, size * 0.72, z, size * 0.34, size * 0.36, size * 0.33, variation, canopy)
    stamp(mat.leavesMid, x - size * 0.18, size * 0.74, z + size * 0.13, size * 0.21, size * 0.27, size * 0.24, variation * 3, canopy)
    stamp(mat.leavesPale, x + size * 0.16, size * 0.83, z, size * 0.20, size * 0.21, size * 0.23, variation * 2, canopy)
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 24; row += 1) {
      const x = side * (48 + random() * 31)
      const z = -63 + row * 5.1 + random() * 6.5
      tree(x, z, 3.7 + random() * 6.3, random() > 0.52)
    }
  }
  for (let index = 0; index < 37; index += 1) {
    const x = -85 + index * 4.55
    const z = -54 - random() * 29
    tree(x, z, 3.5 + random() * 7, random() > 0.34)
  }
  for (const [x,z,size] of [[-12,38,4.2], [12,33,4.5], [-13,13,4.1], [13,13.5,5], [-12,-13,4.4], [13,-14,4.4], [-13,-36,5], [13,-35,4.3], [35,34,5.6], [-36,32,4.15], [34,-36,4.1], [-34,-35,4.2], [-13,49,3.8], [12,48,5.7]]) tree(x,z,size)
  for (const [x,z] of [[-12.2,16.3],[12.4,16.8],[-12.2,-14.3],[12.4,-15.3]]) {
    stamp(mat.metal, x, 0.28, z, 0.37, 0.57, 0.38)
    stamp(mat.bark, x, 0.57, z, 1.88, 0.14, 0.58)
  }

  const flagMaterial = new THREE.MeshStandardMaterial({ color: 0x48b9ae, roughness: 0.9, side: THREE.DoubleSide })
  const flags = []
  for (const [x, z] of [[-7.7,45.9],[-9.6,45.9],[-11.5,45.9]]) {
    stamp(mat.alloy, x, 3.5, z, 0.085, 7, 0.085)
    stamp(mat.lamp, x, 7.05, z, 0.14, 0.15, 0.14, 0, circle)
    const flagGeometry = new THREE.PlaneGeometry(1.7, 0.93, 12, 5)
    flagGeometry.translate(0.85, -0.465, 0)
    const flag = mesh(flagGeometry, flagMaterial, x, 6.83, z)
    flags.push(flag)
  }

  function serviceCar() {
    const car = new THREE.Group()
    scene.add(car)
    car.position.set(4.2, 0, 21)
    const part = (material, x, y, z, w, h, d) => {
      const item = mesh(cube, material, x, y, z, car)
      item.scale.set(w, h, d)
      return item
    }
    function bodyProfile(outline, depth, material) {
      const shape = new THREE.Shape()
      outline.forEach(([x, y], i) => {
        if (!i) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      })
      shape.closePath()
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSize: 0.11, bevelThickness: 0.11, bevelSegments: 2, steps: 1,
      })
      geometry.rotateY(Math.PI / 2)
      geometry.translate(-depth / 2, 0, 0)
      return mesh(geometry, material, 0, 0, 0, car)
    }
    bodyProfile([[-2.14,0.53],[-2.08,0.85],[-1.9,1.04],[1.72,1.1],[2.16,0.89],[2.2,0.56],[1.85,0.43],[-1.97,0.42]], 1.65, mat.vehicle)
    bodyProfile([[-1.39,0.91],[-1.07,1.57],[-0.65,1.67],[0.47,1.67],[0.89,1.49],[1.47,0.93]], 1.27, mat.vehicleGlass)
    part(mat.vehicle, 0, 1.68, 0.16, 1.39, 0.12, 1.24)
    part(mat.grille, 0, 0.57, -2.23, 1.58, 0.18, 0.15)
    part(mat.grille, 0, 0.56, 2.18, 1.59, 0.19, 0.15)
    part(mat.alloy, 0, 0.47, -2.32, 0.45, 0.14, 0.035)
    part(mat.alloy, 0, 0.47, 2.27, 0.38, 0.13, 0.035)
    const headlights = []
    for (const side of [-1, 1]) {
      part(mat.teal, side * 0.54, 0.89, -2.19, 0.53, 0.088, 0.078)
      part(mat.red, side * 0.62, 0.84, 2.14, 0.42, 0.115, 0.075)
      part(mat.metal, side * 0.93, 1.23, -0.77, 0.25, 0.11, 0.22)
      part(mat.alloy, side * 0.87, 1.08, 0.43, 0.052, 0.055, 0.21)
      part(mat.grille, side * 0.88, 0.52, 0, 0.13, 0.19, 3.18)
      for (const z of [-1.4, 1.39]) {
        const wheel = mesh(tireShape, mat.rubber, side * 0.83, 0.444, z, car)
        wheel.rotation.z = Math.PI / 2
        const hub = mesh(circle, mat.alloy, side * 0.998, 0.444, z, car)
        hub.rotation.z = Math.PI / 2
        hub.scale.set(0.57, 0.045, 0.57)
        part(mat.grille, side * 1.031, 0.445, z, 0.1, 0.12, 0.12)
      }
      const light = new THREE.SpotLight(0xe0f8ff, 7, 15, Math.PI / 7, 0.8, 2)
      light.position.set(side * 0.57, 0.8, -2.28)
      light.target.position.set(side * 0.73, 0.18, -12)
      car.add(light, light.target)
      headlights.push(light)
    }
    car.userData.headlights = headlights
    return car
  }
  const vehicle = serviceCar()

  const alertMaterial = new THREE.MeshBasicMaterial({ color: 0xe4ad68 })
  const alert = mesh(cube, alertMaterial, 0, 0, 0)
  alert.scale.set(0.30, 0.23, 0.30)
  const alertLight = new THREE.PointLight(0xffc67b, 5, 8, 2)
  scene.add(alertLight)
  const normalColor = new THREE.Color(horizon)
  const disruptionColor = new THREE.Color(0x536d87)

  function setIncident(event) {
    const disruption = Boolean(event && event.id !== 'normal')
    const location = event?.facility || (event?.stockQuoteDelta ? 'exchange'
      : event?.capacityDelta < 0 ? 'delivery' : event?.arrivalDelta > 0 ? 'contracts'
      : intervention?.effect?.type === 'extra-capacity' ? 'expansion' : 'lab')
    const site = sites.find(entry => entry.id === location) ?? sites[2]
    const x = site.x - Math.sign(site.x) * (site.d / 2 + 0.5)
    alert.position.set(x, site.floors * 3.2 + 0.5, site.z)
    alertLight.position.copy(alert.position).y -= 0.37
    alertMaterial.color.setHex(disruption ? 0xffca7b : 0x71e6d2)
    alertLight.color.copy(alertMaterial.color)
    alertLight.intensity = disruption ? 8 : 3
    scene.background.copy(disruption ? disruptionColor : normalColor)
    scene.fog.color.copy(scene.background)
    scene.fog.density = disruption ? 0.010 : 0.008
  }

  finishBatches()
  setIncident(incident)

  function update(dt, time) {
    const elapsed = Number.isFinite(time) ? time : 0
    for (const [index, flag] of flags.entries()) {
      const position = flag.geometry.attributes.position
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i)
        position.setZ(i, Math.sin(x * 4.6 - elapsed * 2.2 + index * 0.7) * 0.12 * x)
      }
      position.needsUpdate = true
      flag.geometry.computeVertexNormals()
    }
  }

  function dispose() {
    const geometries = new Set()
    const materials = new Set(Object.values(mat))
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry)
      if (object.isInstancedMesh) object.dispose()
      if (object.material) materials.add(object.material)
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) material.dispose()
    for (const texture of textures) texture.dispose()
    scene.clear()
  }

  return { scene, landmarks, spawn, vehicle, colliders, bounds, update, setIncident, dispose }
}
