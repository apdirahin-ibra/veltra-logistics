// Generate evenly spaced land dots from Natural Earth 110m land polygons.
import { feature } from 'topojson-client'
import { readFileSync, writeFileSync } from 'node:fs'
const topology = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json'))
const land = feature(topology, topology.objects.land).features
const dots = []
for (let lat = -82; lat < 84; lat += 1.85) {
  const step = 1.85 / Math.cos((lat * Math.PI) / 180)
  const crossings = []
  for (const { geometry } of land) {
    const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const poly of polys)
      for (const ring of poly) {
        for (let j = 1; j < ring.length; j++) {
          const [x, y] = ring[j - 1],
            [u, v] = ring[j]
          if (y > lat !== v > lat) crossings.push(x + ((lat - y) * (u - x)) / (v - y))
        }
      }
  }
  crossings.sort((a, b) => a - b)
  for (let lon = -180; lon < 180; lon += step)
    if (crossings.filter((x) => x < lon).length % 2) dots.push([+lon.toFixed(2), +lat.toFixed(2)])
}
writeFileSync('src/land.json', JSON.stringify(dots))
console.log(dots.length + ' dots')
