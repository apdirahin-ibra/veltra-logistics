// Build a local multiresolution raster pyramid for a single fly-in.
// USGS The National Map, USGSImageryOnly, Web Mercator x=-8238929 y=4961475.
// Each export spans 4 * 40075016.68 / 2^level projection metres.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH || 'sharp')
mkdirSync('public/zoom', { recursive: true })
for (let z = 4; z <= 18; z++) {
  let source = sharp('artwork/satellite/' + z + '.jpg')
  if (z >= 8 && z <= 12) {
    const {
      data,
      info: { width, height },
    } = await source.removeAlpha().raw().toBuffer({ resolveWithObject: true })
    // The ortho service marks offshore no-data tiles white. Feather their
    // boundary into a blue water underlay without changing the coast location.
    const size = width * height
    const distances = new Uint8Array(size).fill(255)
    for (let i = 0; i < size; i++) {
      if (data[i * 3] < 248 || data[i * 3 + 1] < 248 || data[i * 3 + 2] < 248) continue
      let count = 0
      for (let y = -2; y <= 2; y++)
        for (let x = -2; x <= 2; x++) if (data[(i + y * width + x) * 3] > 244) count++
      if (count >= 13) distances[i] = 0
    }
    for (let i = 0; i < size; i++) {
      if (i % width) distances[i] = Math.min(distances[i], distances[i - 1] + 1)
      if (i >= width) distances[i] = Math.min(distances[i], distances[i - width] + 1)
    }
    for (let i = size - 1; i >= 0; i--) {
      if (i % width !== width - 1) distances[i] = Math.min(distances[i], distances[i + 1] + 1)
      if (i < size - width) distances[i] = Math.min(distances[i], distances[i + width] + 1)
    }
    // Interpolate nearby water tones on a coarse grid across uncovered bays.
    const cell = 12,
      cols = Math.ceil(width / cell),
      rows = Math.ceil(height / cell)
    const field = new Float32Array(cols * rows * 3)
    const samples = new Uint16Array(cols * rows)
    const index = (i) => Math.floor(i / width / cell) * cols + Math.floor((i % width) / cell)
    for (let i = 0; i < size; i++) {
      if (distances[i] < 9) continue
      const [r, g, b] = [data[3 * i], data[3 * i + 1], data[3 * i + 2]]
      if (r > 79 || g > 96 || b > 110 || r > g || b < g - 14) continue
      const j = index(i)
      samples[j]++
      for (let c = 0; c < 3; c++) field[3 * j + c] += data[3 * i + c]
    }
    for (let j = 0; j < samples.length; j++) {
      for (let c = 0; c < 3; c++)
        field[3 * j + c] = samples[j] > 12 ? field[3 * j + c] / samples[j] : [26, 45, 53][c]
    }
    for (let pass = 0; pass < 400; pass++)
      for (let j = 0; j < samples.length; j++) {
        if (samples[j] > 12) continue
        for (let c = 0; c < 3; c++) {
          const k = 3 * j + c
          field[k] =
            ((field[k - cols * 3] ?? field[k]) +
              (field[k + cols * 3] ?? field[k]) +
              (j % cols ? field[k - 3] : field[k]) +
              (j % cols < cols - 1 ? field[k + 3] : field[k])) /
            4
        }
      }
    const sea = await sharp(Buffer.from(field), { raw: { width: cols, height: rows, channels: 3 } })
      .resize(width, height)
      .blur(12)
      .raw()
      .toBuffer()
    for (let i = 0; i < size; i++) {
      if (distances[i] > 54) continue
      const factor = Math.max(0, Math.min(1, (distances[i] - 7) / 47))
      for (let c = 0; c < 3; c++)
        data[3 * i + c] = Math.round(data[3 * i + c] * factor + sea[3 * i + c] * (1 - factor))
    }
    source = sharp(data, { raw: { width, height, channels: 3 } })
  }
  const info = await source
    .resize(1280)
    .webp({ quality: z < 8 ? 78 : 80 })
    .toFile('public/zoom/' + z + '.webp')
  console.log(z, info.size)
}
