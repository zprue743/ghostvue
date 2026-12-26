/*
 * Types of the named export in export.vue's plain `<script lang="ts">` block,
 * for TypeScript programs that do not compile SFCs (the root project that
 * type-aware lint uses for tests). Keep it in step with the SFC: the
 * integration test runs the real function.
 */
import type { LineChartPoint, LineChartSeries } from '@ghostvue/vue'

export declare function chartToCsv(
  heading: string,
  points: readonly LineChartPoint[],
  series: readonly LineChartSeries[],
): string
