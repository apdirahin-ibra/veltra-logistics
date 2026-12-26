import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ease, clamp } from './motion'

// Metres, Y up. The camera follows the van east along an illustrative Hodan block.
export function delivery(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 1, 0.08, 190)
  scene.background = new T.Color('#add9e8')
  const haze = new T.FogExp2('#ffeaca', 0.017)
  scene.fog = haze
  const sun = new T.DirectionalLight('#fff0cb', 2.45)
  sun.position.set(20, 31, 16)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -31,
    right: 31,
    top: 29,
    bottom: -29,
    near: 0.1,
    far: 90,
  })
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.018
  scene.add(sun, new T.HemisphereLight('#fff9ed', '#c2b1ab', 1.7))
  const town = new T.Group(),
    van = new T.Group(),
    parcel = new T.Group()
  scene.add(town, van, parcel)
  const red = '#fb3916',
    dark = '#202731',
    glass = '#24414f',
    cream = '#fff1d1',
    teal = '#187870',
    gold = '#e5b457'
  const materials = new Map<string, T.MeshStandardMaterial>()
  const maps: T.Texture[] = []
  function material(color: string) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: color === red ? 0.32 : 0.78 }),
      )
    return materials.get(color)!
  }
  function mesh(
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    parent = town,
  ) {
    const o = new T.Mesh(g, material(color))
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    parent = town,
    r = 0,
  ) {
    return mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      color,
      x,
      y,
      z,
      parent,
    )
  }
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ink: string,
    bg: string,
    parent = town,
  ) {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 192
    const ctx = c.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 768, 192)
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.font = '800 142px "Inter Variable", Arial'
    ctx.fillText(text, 384, 148, 710)
    const texture = new T.CanvasTexture(c)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    maps.push(texture)
    const o = mesh(new T.PlaneGeometry(w, h), bg, x, y, z, parent)
    o.material = new T.MeshStandardMaterial({ map: texture })
    o.castShadow = false
    return o
  }
  // Swept cab and bonnet with a sloped windscreen.
  function profile(points: number[][], width: number, color: string, z = 0) {
    const vs: number[] = []
    const push = (i: number, s: number) => vs.push(points[i][0], points[i][1], (s * width) / 2)
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      for (const s of [-1, 1]) {
        if (i > 0 && i < points.length - 1) {
          push(0, s)
          push(s > 0 ? i : j, s)
          push(s > 0 ? j : i, s)
        }
      }
      push(i, -1)
      push(j, -1)
      push(i, 1)
      push(j, -1)
      push(j, 1)
      push(i, 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
    g.computeVertexNormals()
    return mesh(g, color, 0, 0, z, van)
  }
  box(-0.83, 1.43, 0, 3.68, 2.12, 2.04, red, van, 0.16)
  profile(
    [
      [0.76, 0.39],
      [2.67, 0.39],
      [2.67, 1.14],
      [2.47, 1.34],
      [1.98, 1.43],
      [1.19, 2.36],
      [0.76, 2.45],
    ],
    2,
    red,
  )
  box(1.599, 1.9, 0, 0.055, 1.1, 1.86, glass, van, 0.025).rotation.z = 0.704
  box(2.66, 0.71, 0, 0.1, 0.49, 1.27, dark, van, 0.045)
  for (let i = 0; i < 4; i++) box(2.72, 0.59 + i * 0.1, 0, 0.025, 0.023, 1.1, '#73838b', van)
  box(2.61, 0.4, 0, 0.24, 0.22, 2.04, dark, van, 0.07)
  box(2.745, 0.48, 0, 0.02, 0.125, 0.52, cream, van)
  box(-2.62, 0.41, 0, 0.17, 0.2, 2.04, dark, van, 0.05)
  box(0, 0.43, 0, 5.14, 0.28, 1.89, dark, van, 0.08)
  const wheels: T.Group[] = []
  for (const s of [-1, 1]) {
    profile(
      [
        [0.97, 1.39],
        [1.86, 1.39],
        [1.15, 2.25],
        [0.97, 2.25],
      ],
      0.036,
      glass,
      1.012 * s,
    )
    box(1.73, 1.5, s * 1.115, 0.19, 0.27, 0.2, dark, van, 0.048)
    box(1.02, 1.23, 1.015 * s, 0.23, 0.057, 0.06, dark, van, 0.025)
    box(-0.09, 0.7, s * 1.026, 4.9, 0.095, 0.03, dark, van)
    box(2.648, 1.027, s * 0.736, 0.1, 0.202, 0.452, '#fffbdf', van, 0.035)
    box(-2.637, 1.074, s * 0.958, 0.11, 0.64, 0.12, '#a41b0c', van, 0.045)
    box(-2.65, 1.12, s * 0.968, 0.12, 0.11, 0.12, cream, van)
    label('Veltra', -0.86, 1.61, s * 1.025, 2.78, 0.94, 'white', red, van).rotation.y =
      s < 0 ? Math.PI : 0
    for (const x of [-1.74, 1.73]) {
      const wheel = new T.Group()
      wheel.position.set(x, 0.461, s * 0.97)
      van.add(wheel)
      wheels.push(wheel)
      for (const [r, d, color] of [
        [0.461, 0.266, '#151b21'],
        [0.31, 0.28, '#acb7ba'],
        [0.225, 0.288, dark],
        [0.107, 0.305, '#bec8cd'],
      ] as const)
        mesh(new T.CylinderGeometry(r, r, d, 32), color, 0, 0, 0, wheel).rotation.x = Math.PI / 2
      for (let i = 0; i < 4; i++)
        box(0, 0, 0.15 * s, 0.5, 0.047, 0.021, '#acb7ba', wheel).rotation.z = (i * Math.PI) / 4
    }
  }
  // Painted roads, crosswalks, shops and apartment façades.
  box(0, -0.14, 0, 280, 0.18, 200, '#ceae91')
  box(0, -0.09, 0, 165, 0.18, 17, '#747579')
  for (let i = -13; i < 14; i++) box(i * 4, 0.007, 0, 2, 0.012, 0.1, '#efe6ce')
  for (const x of [-13, 5])
    for (let i = -5; i <= 5; i++) box(x, 0.01, i * 0.79, 2.4, 0.013, 0.4, '#e6decc')
  for (const s of [-1, 1]) {
    box(0, 0.09, s * 6.23, 140, 0.18, 3.45, '#d8c5af')
    for (let j = -36; j <= 36; j++)
      box(j, 0.106, s * 4.49, 0.99, 0.215, 0.18, j % 2 ? cream : '#475057')
  }
  const signs = ['SUUQA', 'HODAN', 'KAFEE', 'BUUGAG', 'SOMALI', 'DHAR', 'BAKAAR']
  const paints = ['#f3c592', '#99d2c2', '#edac94', '#ede0bc', '#afd1df', '#e7c585']
  for (let i = -7; i <= 7; i++) {
    const x = 20 + i * 7.4,
      height = [7.7, 10.8, 7.6, 11.5, 8.2][(i + 10) % 5],
      accent = i % 2 ? '#c75635' : teal
    box(x, height / 2, -11, 7.38, height, 6.4, paints[(i + 12) % 6])
    box(x, height, -11, 7.55, 0.26, 6.62, cream)
    box(x, 3.65, -7.69, 7.4, 0.24, 0.63, cream)
    box(x + 1, height + 0.6, -11, 3.4, 1.3, 3, cream)
    for (let floor = 4.1; floor < height - 2; floor += 3.25) {
      for (const n of [-2.36, 0, 2.36]) {
        box(x + n, floor + 1, -7.78, 1.65, 2.11, 0.2, cream)
        box(x + n, floor + 1, -7.655, 1.36, 1.86, 0.065, glass)
        box(x + n, floor + 1, -7.61, 0.07, 1.93, 0.06, cream)
        box(x + n, floor + 1.97, -7.5, 1.87, 0.135, 0.55, cream)
      }
      box(x, floor, -7.34, 5.52, 0.145, 0.96, cream)
      box(x, floor + 0.8, -6.91, 5.5, 0.075, 0.09, accent)
      for (let k = -9; k <= 9; k++) box(x + k * 0.3, floor + 0.4, -6.91, 0.05, 0.83, 0.05, accent)
    }
    if (i !== 0) {
      box(x, 1.49, -7.78, 6.32, 2.68, 0.12, glass)
      for (const j of [-2, -1, 0, 1, 2]) box(x + j * 1.42, 1.46, -7.67, 0.09, 2.74, 0.1, cream)
      label(signs[(i + 7) % 7], x, 3.18, -7.74, 4.8, 0.73, 'white', accent)
      for (let j = 0; j < 14; j++)
        box(x - 3.25 + j * 0.5, 2.71, -7.16, 0.5, 0.115, 1.35, j % 2 ? cream : accent).rotation.x =
          0.22
    }
    box(x, 3.6, 11, 7.26, 7.2, 6, paints[(i + 10) % 6])
  }
  // Door 24, framed by a tiled stoop and two potted plants.
  box(20, 0.225, -7, 4, 0.14, 1.7, cream)
  box(20, 1.78, -7.69, 2.29, 3, 0.34, cream)
  box(20, 1.71, -7.49, 1.91, 2.86, 0.14, '#11545a')
  for (const x of [19.58, 20.42])
    for (const y of [0.97, 2.32]) {
      box(x, y, -7.4, 0.748, 1.2, 0.1, teal)
      box(x, y, -7.335, 0.61, 1.03, 0.04, '#135c5d')
    }
  box(20.66, 1.45, -7.26, 0.08, 0.46, 0.1, gold)
  label('24', 21.54, 2, -7.74, 0.65, 0.43, cream, teal)
  for (const x of [18.39, 21.61]) {
    mesh(new T.CylinderGeometry(0.33, 0.21, 0.54, 16), '#b85a36', x, 0.57, -6.98)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const leaf = mesh(
        new T.SphereGeometry(0.16, 8, 8),
        i % 2 ? '#39845d' : '#628942',
        x + 0.22 * Math.cos(a),
        1.12,
        -6.98 + 0.22 * Math.sin(a),
      )
      leaf.scale.set(0.67, 3.22, 0.78)
      leaf.rotation.z = Math.cos(a) * 0.73
      leaf.rotation.x = Math.sin(a) * 0.73
    }
  }
  // Palms along the pavement, with arched, tapered fronds.
  for (const x of [-28, -18, -8, 1, 10, 24, 33, 44]) {
    const h = 5.6 + Math.cos(x)
    mesh(new T.CylinderGeometry(0.113, 0.23, h, 10), '#936644', x, h / 2, -5.37)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        len = 1.7 + 0.76 * Math.sin(i),
        v: number[] = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        for (const side of [-1, 1])
          v.push(
            len * t,
            Math.sin(t * Math.PI) * 0.65 + t * Math.sin(i * 5),
            side * 0.27 * Math.sin(t * Math.PI),
          )
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      g.setIndex(
        Array.from({ length: 8 }, (_, n) => [0, 1, 2, 2, 1, 3].map((k) => k + n * 2)).flat(),
      )
      g.computeVertexNormals()
      const leaf = mesh(g, ['#487c44', '#5e903a', '#759b43'][i % 3], x, h, -5.37)
      leaf.material.side = T.DoubleSide
      leaf.rotation.y = a
    }
  }
  box(0, 0.32, 0, 1, 0.64, 0.72, '#d89a56', parcel, 0.024)
  box(0, 0.645, 0, 1.01, 0.014, 0.13, red, parcel)
  label('Veltra', 0, 0.34, 0.364, 0.8, 0.31, '#361f12', '#d89a56', parcel)
  parcel.position.set(20, 0.3, -6.79)
  // Batch static geometry by material to keep draw calls low on mobile.
  function batch(group: T.Group) {
    const sets = new Map<T.Material, T.BufferGeometry[]>()
    for (const obj of [...group.children]) {
      if (!(obj instanceof T.Mesh) || obj.material.map) continue
      obj.updateMatrix()
      const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
      if (geo !== obj.geometry) obj.geometry.dispose()
      geo.applyMatrix4(obj.matrix)
      geo.deleteAttribute('uv')
      if (!sets.has(obj.material)) sets.set(obj.material, [])
      sets.get(obj.material)!.push(geo)
      group.remove(obj)
    }
    for (const [mat, list] of sets) {
      const o = new T.Mesh(mergeGeometries(list), mat)
      o.receiveShadow = o.castShadow = true
      group.add(o)
      list.forEach((g) => g.dispose())
    }
  }
  batch(town)
  batch(van)
  wheels.forEach(batch)
  let lastWidth = 0,
    lastHeight = 0,
    lastProgress = -1
  function draw(t: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (w !== lastWidth || h !== lastHeight) {
      lastWidth = w
      lastHeight = h
      renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, 1550 / Math.max(w, h)))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = 43 + Math.max(0, 1 - camera.aspect) * 30
      camera.updateProjectionMatrix()
    } else if (t === lastProgress) return
    lastProgress = t
    const dive = ease(0.025, 0.4, t),
      park = ease(0.51, 0.77, t),
      door = ease(0.739, 0.973, t)
    // Drive at a steady pace, then brake to zero at the curb.
    const u = clamp(t / 0.77)
    const braking = Math.max(0, u - 0.76)
    const meters = (38 * (u - (braking * braking) / 0.48)) / 0.88
    const x = meters - 22.5,
      z = -2.1 - park * 1.14
    van.position.set(x, 0.014 * Math.sin(meters * 1.3) * (1 - park), z)
    van.rotation.y = 0.17 * Math.sin(park * Math.PI)
    wheels.forEach((o) => (o.rotation.z = -meters / 0.461))
    const portrait = Math.max(0, 1 - camera.aspect)
    const offset = 5.7 - 6.4 * ease(0.27, 0.73, t)
    camera.position.set(
      x + offset * dive,
      65 * (1 - dive) + 3.08,
      z + 1.2 + (6.9 + portrait * 6) * dive,
    )
    camera.position.lerp(new T.Vector3(20.45, 1.42, -3.72 - portrait), door)
    const aim = new T.Vector3(x + 0.48, 1.08, z)
    aim.lerp(new T.Vector3(20.08, 1.24, -7), door)
    camera.lookAt(aim)
    haze.density = 0.005 + 0.012 * dive
    parcel.visible = t > 0.75
    renderer.render(scene, camera)
  }
  return {
    draw,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      maps.forEach((m) => m.dispose())
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
