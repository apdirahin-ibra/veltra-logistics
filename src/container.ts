import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Dimensions in metres. Local +X is the door end, +Z is the branded side.
const width = 6.06,
  depth = 2.44,
  height = 2.58
const red = '#f64019'
function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshPhongMaterial({ map, shininess: 14, specular: 0x17100b })
}

function enamel(c: CanvasRenderingContext2D) {
  const { width: w, height: h } = c.canvas
  const gradient = c.createLinearGradient(0, 0, 0, h)
  for (const [offset, color] of [
    [0, '#9c240e'],
    [0.03, '#fb461c'],
    [0.27, '#ff4a1f'],
    [0.92, '#ee3811'],
    [1, '#c12b0f'],
  ] as const)
    gradient.addColorStop(offset, color)
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
}
function sidePrint(c: CanvasRenderingContext2D) {
  enamel(c)
  c.fillStyle = '#fff'
  c.save()
  c.translate(331, 320)
  c.scale(4.8, 4.8)
  c.fill(new Path2D('M0 3h12l13 27-5 9h-3zM17 3h10l3 6-5 10zM36 3h12L30 39h-9z'))
  c.restore()
  c.font = '800 260px "Inter Variable", Arial, sans-serif'
  c.letterSpacing = '-16px'
  c.fillText('Veltra', 580, 505, 790)
  c.font = 'bold 26px monospace'
  c.letterSpacing = '1px'
  c.fillText('VLTU  240817  6', 1745, 80)
  c.fillText('22G1', 1745, 116)
  c.save()
  c.translate(47, 56)
  c.rotate(Math.PI / 2)
  c.font = 'bold 21px monospace'
  c.fillText('V L T U   2 4 0 8 1 7   6', 0, 0)
  c.restore()
  c.fillStyle = '#ffcb30'
  c.fillRect(1835, 660, 86, 80)
  c.fillStyle = '#241f19'
  c.font = 'bold 17px monospace'
  c.fillText('2.6 m', 1845, 690)
  c.fillText('8\'6"', 1847, 718)
  c.fillStyle = '#fff'
  c.fillRect(90, 680, 130, 53)
  c.fillStyle = '#111'
  for (let i = 0; i < 117; i += 4) c.fillRect(96 + i, 686, 1 + (i % 7) / 3, 40)
  // Shallow ambient occlusion where folded steel meets the stiles.
  for (let i = 0; i < 22; i++) {
    const x = (i * 2048) / 22
    const g = c.createLinearGradient(x, 0, x + 2048 / 22, 0)
    for (const [at, a] of [
      [0, 0],
      [0.19, 0],
      [0.3, 0.14],
      [0.42, 0.08],
      [0.63, 0.09],
      [0.72, 0.18],
      [0.82, 0],
      [1, 0],
    ])
      g.addColorStop(at, 'rgba(42,8,0,' + a + ')')
    c.fillStyle = g
    c.fillRect(x, 0, 2048 / 22, 824)
  }
}

function panel(w: number, h: number, n: number, amplitude: number) {
  const coords: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i < n; i++) {
    const folds = [
      [0, 0],
      [0.175, 0],
      [0.2, -0.05],
      [0.31, -0.95],
      [0.34, -1],
      [0.66, -1],
      [0.69, -0.95],
      [0.8, -0.05],
      [0.825, 0],
      [1, 0],
    ]
    for (const [pos, z] of folds) {
      const t = (i + pos) / n,
        j = coords.length / 3
      coords.push((t - 0.5) * w, -h / 2, z * amplitude, (t - 0.5) * w, h / 2, z * amplitude)
      uv.push(t, 0, t, 1)
      if (pos !== 0) index.push(j - 2, j, j + 1, j - 2, j + 1, j - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function makeCargo() {
  const cargo = new T.Group()
  const coating = new T.MeshPhongMaterial({ color: red, specular: 0x281b13, shininess: 20 })
  const recess = new T.MeshPhongMaterial({ color: 0x991b08 })
  const seal = new T.MeshPhongMaterial({ color: 0x231f1f })
  const black = new T.MeshPhongMaterial({ color: 0x32343a, shininess: 32, specular: 0x777777 })
  const steel = new T.MeshPhongMaterial({ color: 0xb4afaa, shininess: 15, specular: 0xffffff })
  const gold = new T.MeshPhongMaterial({ color: 0xffad0d })
  const side = paint(2048, 824, sidePrint)
  const stripes = paint(256, 64, (c) => {
    c.fillStyle = '#161311'
    c.fillRect(0, 0, 256, 64)
    c.transform(1, 0, -0.6, 1, 0, 0)
    c.fillStyle = '#ffbf05'
    for (let i = 0; i < 6; i++) c.fillRect(i * 64, 0, 32, 64)
  })
  function put(
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    group = cargo,
  ) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material,
    r = 0.009,
    group = cargo,
  ) {
    return put(new RoundedBoxGeometry(w, h, d, 1, r), mat, x, y, z, group)
  }
  function pipe(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    mat: T.Material,
    group = cargo,
  ) {
    return put(new T.CylinderGeometry(r, r, h, 16), mat, x, y, z, group)
  }
  box(0, 0, 0, 5.94, 2.43, 2.28, recess)
  for (const sign of [-1, 1]) {
    const wall = new T.Group()
    cargo.add(wall)
    wall.rotation.y = sign === 1 ? 0 : Math.PI
    put(panel(5.8, 2.36, 22, 0.034), side, 0, 0, 1.203, wall)
    box(0, 1.214, 1.153, width, 0.114, 0.125, coating, 0.009, wall)
    box(0, -1.207, 1.151, width, 0.137, 0.13, coating, 0.01, wall)
    box(0, -1.163, 1.217, 5.9, 0.014, 0.009, recess, 0.003, wall)
    for (const s of [-1, 1]) {
      const x = s * 2.952
      box(x, 0, 1.148, 0.143, height - 0.06, 0.132, coating, 0.009, wall)
      box(x + s * 0.039, 0, 1.214, 0.018, 2.35, 0.012, recess, 0.003, wall)
      put(new T.PlaneGeometry(0.345, 0.085), stripes, s * 2.686, 1.216, 1.217, wall)
      box(s * 2.716, 0.918, 1.211, 0.158, 0.084, 0.055, recess, 0.015, wall)
      for (let j = 0; j < 3; j++)
        box(s * 2.716, 0.895 + j * 0.023, 1.24, 0.125, 0.011, 0.01, seal, 0.003, wall)
      for (const up of [-1, 1]) {
        box(x, up * 1.218, 1.147, 0.178, 0.149, 0.17, black, 0.017, wall)
        box(x, up * 1.22, 1.233, 0.09, 0.052, 0.01, seal, 0.005, wall)
      }
      box(s * 0.99, -1.213, 1.217, 0.33, 0.08, 0.012, seal, 0.004, wall)
      for (let j = 0; j < 10; j++)
        box(s * (0.15 + j * 0.28), -1.242, 1.222, 0.022, 0.022, 0.013, steel, 0.006, wall)
    }
    const roof = put(panel(5.86, depth - 0.2, 26, 0.026), coating, 0, sign * 1.246, 0)
    roof.rotation.x = (-sign * Math.PI) / 2
    box(sign * 2.977, 1.21, 0, 0.105, 0.125, 2.39, coating)
    box(sign * 2.977, -1.21, 0, 0.105, 0.125, 2.39, coating)
  }
  put(panel(2.29, 2.34, 9, 0.04), coating, -3.01, 0, 0).rotation.y = -Math.PI / 2

  const doors = new T.Group()
  doors.rotation.y = Math.PI / 2
  cargo.add(doors)
  box(0, 0, 2.986, 2.28, 2.34, 0.044, seal, 0.008, doors)
  for (const s of [-1, 1]) {
    const center = 0.567 * s
    box(center, 0, 3.003, 1.093, 2.254, 0.045, coating, 0.009, doors)
    for (const y of [-0.888, -0.46, -0.015, 0.43, 0.878]) {
      box(center, y, 3.029, 0.997, 0.21, 0.013, recess, 0.006, doors)
      box(center, y - 0.008, 3.037, 0.987, 0.193, 0.014, coating, 0.007, doors)
      box(s * 1.095, y, 3.039, 0.197, 0.068, 0.073, steel, 0.008, doors)
      pipe(s * 1.155, y, 3.046, 0.031, 0.124, black, doors)
    }
    for (const offset of [0.168, 0.935]) {
      const x = offset * s
      pipe(x, 0, 3.072, 0.023, 2.385, steel, doors)
      for (const y of [-1.105, -0.66, 0.17, 1.095]) {
        box(x, y, 3.06, 0.126, 0.073, 0.04, black, 0.008, doors)
        pipe(x, y, 3.076, 0.034, 0.083, steel, doors)
      }
      const y = offset > 0.5 ? -0.436 : -0.595
      box(x, y, 3.094, 0.097, 0.093, 0.055, black, 0.006, doors)
      box(
        x + (offset > 0.5 ? -1 : 1) * s * 0.18,
        y,
        3.123,
        0.395,
        0.035,
        0.036,
        steel,
        0.009,
        doors,
      )
    }
  }
  const label = paint(256, 420, (c) => {
    enamel(c)
    c.fillStyle = 'white'
    c.font = 'bold 32px monospace'
    c.fillText('VLTU 240817 6', 0, 39, 254)
    c.fillText('22G1', 0, 82)
    c.font = 'bold 21px monospace'
    ;[
      'MAX GR.  30,480 KG',
      'TARE      2,220 KG',
      'NET      28,260 KG',
      'CU. CAP.   33.2 M3',
    ].forEach((line, i) => c.fillText(line, 0, 218 + i * 43, 250))
  })
  put(new T.PlaneGeometry(0.592, 0.925), label, 0.54, 0.58, 3.05, doors)
  box(-0.57, 0.5, 3.057, 0.208, 0.208, 0.013, gold, 0.004, doors).rotation.z = Math.PI / 4
  box(-0.55, -0.899, 3.058, 0.426, 0.217, 0.017, steel, 0.006, doors)
  for (let i = 0; i < 5; i++)
    box(-0.55, -0.83 - i * 0.033, 3.07, 0.364, 0.012, 0.01, seal, 0.001, doors)

  // Wire rope, ferrules and shackles meet at a single pivot above the scene.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const foot = new T.Vector3(sx * 2.954, 1.286, sz * 1.15)
      const rig = new T.Group()
      cargo.add(rig)
      rig.position.copy(foot)
      const delta = new T.Vector3(0, 6.4, 0).sub(foot)
      rig.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize())
      const len = delta.length()
      put(new T.TorusGeometry(0.084, 0.025, 9, 24), black, 0, 0.068, 0, rig).scale.y = 1.3
      put(new T.TorusGeometry(0.045, 0.016, 9, 24), steel, 0, 0.205, 0, rig).scale.y = 1.7
      pipe(0, 0.318, 0, 0.042, 0.155, black, rig)
      pipe(0, 0.38, 0, 0.043, 0.015, steel, rig)
      pipe(0, 0.265, 0, 0.043, 0.016, gold, rig)
      pipe(0, len / 2 + 0.18, 0, 0.021, len - 0.36, black, rig)
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI * 2) / 3
        pipe(
          Math.sin(angle) * 0.016,
          len / 2 + 0.18,
          Math.cos(angle) * 0.016,
          0.008,
          len - 0.36,
          steel,
          rig,
        )
      }
    }

  // Batch stationary parts once instead of submitting hundreds of draw calls per frame.
  cargo.updateMatrixWorld(true)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  cargo.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry
    g.applyMatrix4(part.matrixWorld)
    if (!batches.has(part.material)) batches.set(part.material, [])
    batches.get(part.material)!.push(g)
  })
  cargo.clear()
  batches.forEach((geos, mat) => {
    cargo.add(new T.Mesh(mergeGeometries(geos), mat))
    geos.forEach((g) => g.dispose())
  })
  return cargo
}
