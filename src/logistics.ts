export const modes = ['Road', 'Ocean', 'Air'] as const
export type Mode = (typeof modes)[number]
export const services = {
  Road: {
    title: 'Road freight',
    text: 'Send a single pallet or reserve an entire truck. Scheduled collections connect our European hubs directly to your receiving dock.',
    features: ['Shared and full truckloads', 'Dock-to-dock delivery', 'Up to 24,000 kg per truck'],
  },
  Ocean: {
    title: 'Ocean freight',
    text: 'Move larger loads between ports. Book part of a container for smaller shipments or a dedicated container for high-volume orders.',
    features: [
      'Shared and dedicated containers',
      '20 ft and 40 ft options',
      'Port-to-port tracking',
    ],
  },
  Air: {
    title: 'Air freight',
    text: 'Fly urgent parts, samples, and time-sensitive inventory between major airports. Choose air when a tight delivery window matters most.',
    features: ['Priority handling', 'Airport-to-airport delivery', 'Up to 3,000 kg per estimate'],
  },
}

export const hubs = {
  Rotterdam: [4.48, 51.92],
  Hamburg: [9.99, 53.55],
  Antwerp: [4.4, 51.22],
  Barcelona: [2.17, 41.39],
  Dubai: [55.27, 25.2],
  Singapore: [103.82, 1.35],
  Shanghai: [121.47, 31.23],
  Mogadishu: [45.3061, 2.039],
  Mombasa: [39.67, -4.04],
  Mumbai: [72.88, 19.08],
  'Cape Town': [18.42, -33.93],
  'Los Angeles': [-118.24, 34.05],
}
export type Hub = keyof typeof hubs
export const cities = Object.keys(hubs) as Hub[]
export const lanes: { from: Hub; to: Hub; mode: Mode }[] = [
  { from: 'Dubai', to: 'Mogadishu', mode: 'Air' },
  { from: 'Shanghai', to: 'Mogadishu', mode: 'Air' },
  { from: 'Rotterdam', to: 'Dubai', mode: 'Air' },
  { from: 'Singapore', to: 'Mombasa', mode: 'Ocean' },
  { from: 'Hamburg', to: 'Barcelona', mode: 'Road' },
]
export const limit = { Road: 24000, Ocean: 26000, Air: 3000 }

export function estimate(mode: Mode, from: Hub, to: Hub, kg: number) {
  if (from === to || !Number.isFinite(kg) || kg < 1 || kg > limit[mode]) return null
  if (mode === 'Road' && (!cities.slice(0, 4).includes(from) || !cities.slice(0, 4).includes(to)))
    return null
  const [x1, y1] = hubs[from],
    [x2, y2] = hubs[to],
    rad = Math.PI / 180
  const distance =
    6371 *
    Math.acos(
      Math.min(
        1,
        Math.cos(y1 * rad) * Math.cos(y2 * rad) * Math.cos((x2 - x1) * rad) +
          Math.sin(y1 * rad) * Math.sin(y2 * rad),
      ),
    )
  const [base, rate, factor, speed, handling] = {
    Road: [69, 0.00018, 1.26, 650, 0],
    Ocean: [240, 0.000018, 1.45, 700, 5],
    Air: [145, 0.00068, 1.08, 7000, 1],
  }[mode]
  const km = distance * factor
  const price = Math.ceil(base + Math.max(kg, mode === 'Ocean' ? 500 : 50) * km * rate)
  const days = handling + Math.ceil(km / speed)
  return { price, transit: days + '–' + (days + (mode === 'Ocean' ? 6 : 1)) + ' days' }
}

export const shipments = [
  {
    id: 'VLT-240817',
    mode: 'Ocean',
    from: 'Singapore',
    to: 'Mombasa',
    stage: 2,
    events: [
      'Collected in Singapore',
      'Loaded at the port of Singapore',
      'Crossing the Indian Ocean',
      'Arrival at Mombasa',
      'Delivered',
    ],
  },
  {
    id: 'VLT-240818',
    mode: 'Road',
    from: 'Hamburg',
    to: 'Barcelona',
    stage: 3,
    events: [
      'Collected in Hamburg',
      'Left the Hamburg depot',
      'Arrived in Barcelona',
      'Out for delivery',
      'Delivered',
    ],
  },
  {
    id: 'VLT-240819',
    mode: 'Air',
    from: 'Dubai',
    to: 'Mogadishu',
    stage: 4,
    events: [
      'Collected in Dubai',
      'Departed from Dubai',
      'Landed in Mogadishu',
      'Cleared customs in Banaadir',
      'Delivered in Hodan',
    ],
  },
]
export const getShipment = (id: string) =>
  shipments.find((s) => s.id.replace('-', '') === id.toUpperCase().replace(/[\s-]/g, ''))
