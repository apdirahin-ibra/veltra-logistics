import * as T from 'three'

// Aircraft local axes: nose -X, up +Y, left wing +Z.
export function aircraft(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setSize(540, 540, false)
  const scene = new T.Scene(),
    jet = new T.Group()
  const camera = new T.OrthographicCamera(-4.6, 4.6, 4.6, -4.6, 0.1, 80)
  camera.position.z = 18
  const key = new T.DirectionalLight(0xfff9ee, 2.3)
  key.position.set(-4, 6, 4)
  scene.add(jet, key, new T.HemisphereLight(0xffffff, 0xb7c4dc, 1.9))
  const paint = (color: number) =>
    new T.MeshPhongMaterial({ color, side: T.DoubleSide, shininess: 28 })
  const white = paint(0xfafafa),
    silver = paint(0xbcc5d1),
    red = paint(0xff3916),
    black = paint(0x131d2b)
  function add(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(g, m)
    part.position.set(x, y, z)
    jet.add(part)
    return part
  }
  function round(
    x: number,
    y: number,
    z: number,
    r: number,
    rx: number,
    ry: number,
    mat: T.Material,
  ) {
    const part = add(new T.SphereGeometry(r, 32, 20), mat, x, y, z)
    part.scale.set(rx, ry, 1)
    return part
  }
  function cylinder(x: number, y: number, z: number, r: number, length: number, mat: T.Material) {
    add(new T.CylinderGeometry(r, r, length, 32), mat, x, y, z).rotation.z = Math.PI / 2
  }
  const rings = [
    [-3.97, 0],
    [-3.9, 0.18],
    [-3.75, 0.32],
    [-3.46, 0.43],
    [-3.1, 0.5],
    [-2.75, 0.51],
    [2.05, 0.51],
    [2.65, 0.42],
    [3.3, 0.25],
    [3.95, 0.085],
    [4, 0],
  ]
  const hull = new T.LatheGeometry(
    rings.map(([x, r]) => new T.Vector2(r, x)),
    48,
  )
  hull.rotateZ(-Math.PI / 2)
  const pos = hull.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, pos.getY(i) + Math.max(0, pos.getX(i) - 2) * 0.125)
  hull.computeVertexNormals()
  add(hull, white)
  round(-3.42, 0.224, 0, 0.394, 0.65, 0.46, black)
  function foil(points: number[][], m: T.Material, vertical = false) {
    const g = new T.BufferGeometry()
    const vertices: number[] = []
    const n = points.length
    const triangle = (...ids: number[]) => {
      for (const i of ids) vertices.push(...points[i % n], i < n ? 0 : 0.074)
    }
    for (let i = 1; i < n - 1; i++) {
      triangle(0, i + 1, i)
      triangle(n, n + i, n + i + 1)
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      triangle(i, j, i + n)
      triangle(i + n, j, j + n)
    }
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.computeVertexNormals()
    if (!vertical) g.rotateX(Math.PI / 2)
    return add(g, m, 0, vertical ? 0.23 : -0.045, vertical ? -0.03 : 0)
  }
  foil(
    [
      [2.3, 0],
      [3.39, 1.47],
      [3.78, 1.47],
      [3.7, 0],
    ],
    red,
    true,
  )
  for (const s of [-1, 1]) {
    foil(
      [
        [-1.25, 0],
        [0.92, 3.9 * s],
        [1.24, 3.9 * s],
        [0.8, 1.35 * s],
        [1, 0],
      ],
      white,
    )
    foil(
      [
        [0.93, 3.78 * s],
        [1.03, 4.13 * s],
        [1.26, 4.13 * s],
        [1.24, 3.78 * s],
      ],
      red,
    ).position.y += 0.04
    foil(
      [
        [2.55, 0],
        [3.37, 1.5 * s],
        [3.77, 1.5 * s],
        [3.52, 0],
      ],
      silver,
    ).position.y = 0.24
    for (const [x, z, r] of [
      [-1.01, 1.18, 0.315],
      [-0.32, 2.34, 0.262],
    ]) {
      add(new T.BoxGeometry(0.58, 0.32, 0.105), silver, x + 0.27, -0.18, s * z)
      cylinder(x, -0.37, s * z, r, 0.78, red)
      cylinder(x - 0.39, -0.37, s * z, r + 0.009, 0.08, silver)
      cylinder(x - 0.44, -0.37, s * z, r * 0.84, 0.03, black)
      cylinder(x + 0.46, -0.37, s * z, r * 0.76, 0.16, black)
      round(x - 0.465, -0.37, s * z, 0.075, 1, 1, silver)
    }
  }
  const decal = document.createElement('canvas')
  decal.width = 768
  decal.height = 192
  const ctx = decal.getContext('2d')!
  ctx.fillStyle = '#16181c'
  ctx.font = '900 178px Arial'
  ctx.fillText('Veltra', 140, 157, 620)
  ctx.fillStyle = '#f43c14'
  ctx.beginPath()
  ctx.moveTo(0, 38)
  ctx.lineTo(137, 38)
  ctx.lineTo(70, 155)
  ctx.fill()
  const texture = new T.CanvasTexture(decal)
  texture.colorSpace = T.SRGBColorSpace
  const ink = new T.MeshBasicMaterial({ map: texture, transparent: true })
  const label = new T.CylinderGeometry(0.519, 0.519, 3.47, 36, 1, true, -1.72, 1.65)
  const uv = label.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 1 - uv.getX(i))
  add(label, ink, -0.99).rotation.z = -Math.PI / 2
  return {
    draw(x: number, y: number, heading: number, t: number) {
      canvas.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
      jet.rotation.order = 'ZYX'
      jet.scale.setScalar(0.48 + 0.52 * Math.sin(Math.PI * t))
      jet.rotation.set(
        0.86 + 0.32 * Math.sin(t * Math.PI * 2),
        0.24 + 0.19 * Math.sin(t * Math.PI),
        heading,
      )
      renderer.render(scene, camera)
    },
    dispose() {
      jet.children.forEach((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose()
      })
      ;[white, silver, red, black, ink, texture].forEach((m) => m.dispose())
      renderer.dispose()
    },
  }
}
