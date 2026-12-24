import type { BarChartPoint, BarChartSeries } from '../src/ghost-bar-chart'

/*
 * Findings by severity over four scans, shared by the bar chart's model, Vue,
 * SSR and type tests. Scan 2 has a thin Critical segment, scan 3 has no
 * Critical count, and every count of scan 4 is zero.
 *
 * Totals: 14, 18, 12 (incomplete), 0.
 */

export interface ScanPoint extends BarChartPoint {
  readonly scanId: number
}

export interface SeveritySeries extends BarChartSeries {
  readonly severity: 'critical' | 'high' | 'medium'
}

export const scans: readonly ScanPoint[] = [1, 2, 3, 4].map((scanId) => ({
  key: `scan-${String(scanId)}`,
  label: `Scan ${String(scanId)}`,
  description: `Dec ${String(scanId)}`,
  scanId,
}))

const counts = [
  ['critical', 'Critical', [2, 1, undefined, 0]],
  ['high', 'High', [3, 6, 8, 0]],
  ['medium', 'Medium', [9, 11, 4, 0]],
] as const

export const severitySeries = (): SeveritySeries[] =>
  counts.map(([severity, label, values]) => ({
    key: severity,
    label,
    severity,
    values: values.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `scan-${String(i + 1)}`, value }],
    ),
  }))
