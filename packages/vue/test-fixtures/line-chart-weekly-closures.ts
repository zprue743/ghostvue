import type { LineChartPoint, LineChartSeries } from '../src/ghost-line-chart'

/*
 * The worked fixture of docs/components/line-chart-spec.md ("Worked
 * fixture"), shared by the model, Vue, SSR and measurement tests. The
 * weekly-closures example inlines the same data, because examples are
 * self-contained SFCs.
 *
 * Points are the 52 ISO weeks of 2027 (`2027-W01` … `2027-W52`); series are
 * Platform and Design. Weeks 1–6 hold the spec's values: Platform has no
 * entry for week 3, week 4 is Platform 6 and Design 0, week 5 is a tie at 3
 * and week 6 a shared zero. Weeks 7–52 are generated values from 0 to 14.
 */

export interface WeekPoint extends LineChartPoint {
  readonly description: string
  /** ISO date of the week's Monday. */
  readonly start: string
}

export interface TeamSeries extends LineChartSeries {
  readonly teamId: string
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const DAY = 24 * 60 * 60 * 1000
const firstMonday = Date.UTC(2027, 0, 4)

export const weeks: readonly WeekPoint[] = Array.from(
  { length: 52 },
  (_, i) => {
    const start = firstMonday + i * 7 * DAY
    const end = start + 6 * DAY
    return {
      key: `2027-W${String(i + 1).padStart(2, '0')}`,
      label: `Week ${String(i + 1)}`,
      description: `${dayFormat.format(start)} to ${dayFormat.format(end)}`,
      start: new Date(start).toISOString().slice(0, 10),
    }
  },
)

const platformStart = [4, 5, undefined, 6, 3, 0]
const designStart = [2, 1, 3, 0, 3, 0]

/** Generated weekly counts from 0 to 14 for weeks 7–52. */
export function generatedValue(
  team: 'platform' | 'design',
  week: number,
): number {
  return team === 'platform' ? (week * 7) % 15 : (week * 11 + 3) % 15
}

function values(
  team: 'platform' | 'design',
  start: readonly (number | undefined)[],
) {
  return weeks.flatMap((week, i) => {
    const value = i < start.length ? start[i] : generatedValue(team, i + 1)
    return value === undefined ? [] : [{ pointKey: week.key, value }]
  })
}

export function teamSeries(): TeamSeries[] {
  return [
    {
      key: 'platform',
      label: 'Platform',
      teamId: 'T-1',
      values: values('platform', platformStart),
    },
    {
      key: 'design',
      label: 'Design',
      teamId: 'T-2',
      values: values('design', designStart),
    },
  ]
}
