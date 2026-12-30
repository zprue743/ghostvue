import type {
  GhostPieChartSlice,
  LineChartPoint,
  LineChartReferenceLine,
  LineChartSeries,
} from '@ghostvue/vue'

/**
 * Sample data for the Overview screen. Projects, people and status words come
 * from the Tideline demo world (docs/contributing/demo-world.md).
 */

export type Period = '7d' | '14d'

export const stats = [
  {
    label: 'Requests',
    value: '48.2M',
    trend: 'Up 12% this month',
    tone: 'success',
    history: [31, 33, 32, 36, 35, 38, 37, 41, 43, 42, 46, 48],
  },
  {
    label: 'Response time',
    value: '84 ms',
    trend: 'Same as October',
    tone: 'neutral',
    history: [86, 84, 88, 85, 83, 84, 87, 86, 84, 83, 85, 84],
  },
  {
    label: 'Error rate',
    value: '0.31%',
    trend: 'Above the 0.25% goal',
    tone: 'warning',
    history: [18, 17, 19, 18, 20, 22, 21, 24, 23, 27, 29, 31],
  },
  {
    label: 'Month so far',
    value: '$1,840',
    trend: '61% of the budget',
    tone: 'accent',
    history: [2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 18],
  },
] as const

const days = 14
const firstDay = 5

const points: LineChartPoint[] = Array.from({ length: days }, (_, i) => ({
  key: String(firstDay + i),
  label: `Nov ${String(firstDay + i)}`,
}))

const regions = [
  [
    'us-east',
    [182, 190, 176, 121, 116, 188, 201, 207, 199, 194, 131, 127, 214, 226],
  ],
  [
    'eu-west',
    [121, 126, 119, 84, 79, 128, 131, 140, 137, 129, 91, 88, 142, 151],
  ],
  ['ap-south', [64, 61, 66, 48, 45, 70, 74, 71, 78, 77, 55, 51, 82, 88]],
] as const

/** Millions of requests per day in each region. */
export function traffic(period: Period): {
  points: LineChartPoint[]
  series: LineChartSeries[]
} {
  const start = period === '7d' ? days - 7 : 0
  const shown = points.slice(start)
  return {
    points: shown,
    series: regions.map(([region, values]) => ({
      key: region,
      label: region,
      values: shown.map((point, i) => ({
        pointKey: point.key,
        value: values[start + i] ?? 0,
      })),
    })),
  }
}

export const trafficLimits: LineChartReferenceLine[] = [
  { value: 200, label: 'Plan limit' },
]

export const spending: GhostPieChartSlice[] = [
  { key: 'compute', label: 'Compute', value: 960 },
  { key: 'transfer', label: 'Data transfer', value: 420 },
  { key: 'storage', label: 'Storage', value: 280 },
  { key: 'logs', label: 'Logs', value: 180 },
]

/** Release days in November 2026, by ISO date. */
export const releases: Readonly<Record<string, string>> = {
  '2026-11-11': 'edge-gateway v1.9.2',
  '2026-11-18': 'checkout-api v2.15.0',
  '2026-11-24': 'media-worker v3.4.0',
}

export const rollouts = [
  { project: 'checkout-api', percent: 60, status: 'Building', tone: 'accent' },
  { project: 'edge-gateway', percent: 100, status: 'Live', tone: 'success' },
  { project: 'media-worker', percent: 25, status: 'Failed', tone: 'danger' },
] as const

export const activity = [
  {
    id: 'evt-1',
    actor: 'Priya Natarajan',
    text: 'promoted checkout-api v2.15.0',
    at: '2026-11-18T09:42:00Z',
    time: '09:42',
    tag: 'Live',
    tone: 'success',
  },
  {
    id: 'evt-2',
    actor: 'Daniel Reyes',
    text: 'paid INV-1048',
    at: '2026-11-18T09:10:00Z',
    time: '09:10',
    tag: 'Paid',
    tone: 'success',
  },
  {
    id: 'evt-3',
    actor: 'Tom Whitfield',
    text: 'rolled back edge-gateway v1.9.2',
    at: '2026-11-18T08:31:00Z',
    time: '08:31',
    tag: 'Rolled back',
    tone: 'warning',
  },
  {
    id: 'evt-4',
    actor: 'Elena Petrova',
    text: 'deployed media-worker v3.4.0',
    at: '2026-11-18T08:05:00Z',
    time: '08:05',
    tag: 'Failed',
    tone: 'danger',
  },
] as const

export const projects = rollouts.map((rollout) => rollout.project)
