import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate, getShipment, lanes, shipments, modes, limit } from '../src/logistics.ts'
test('sample IDs accept alternate casing, spaces and missing hyphens', () => {
  for (const sample of shipments)
    assert.deepEqual(getShipment(' ' + sample.id.toLowerCase().replace('-', ' ') + ' '), sample)
  assert.equal(getShipment('VLT-999999'), undefined)
  assert.equal(getShipment(''), undefined)
})
test('all displayed routes return estimates in either direction', () => {
  for (const { from, to, mode } of lanes) {
    const value = estimate(mode, from, to, 500)
    assert.ok(value.price > 0)
    assert.match(value.transit, /days$/)
    assert.deepEqual(estimate(mode, to, from, 500), value)
    assert.ok(estimate(mode, from, to, 1000).price > value.price)
  }
})
test('reject unsupported road routes and identical endpoints', () => {
  assert.equal(estimate('Road', 'Hamburg', 'Dubai', 50), null)
  assert.equal(estimate('Ocean', 'Singapore', 'Singapore', 50), null)
})
test('minimum, maximum and invalid weights', () => {
  for (const mode of modes) {
    for (const weight of [0, -1, NaN, Infinity, limit[mode] + 1]) {
      assert.equal(estimate(mode, 'Hamburg', 'Antwerp', weight), null)
    }
    for (const weight of [1, limit[mode]]) assert.ok(estimate(mode, 'Hamburg', 'Antwerp', weight))
  }
})
