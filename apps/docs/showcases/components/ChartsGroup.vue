<script setup lang="ts">
import BarChartThemed from '../../../../examples/bar-chart/themed.vue'
import BulletChartRanges from '../../../../examples/bullet-chart/ranges.vue'
import ComboChartSalesAndPlan from '../../../../examples/combo-chart/sales-and-plan.vue'
import HeatmapWeekdaysByHours from '../../../../examples/heatmap/weekdays-by-hours.vue'
import LineChartThemed from '../../../../examples/line-chart/themed.vue'
import PieChartSpending from '../../../../examples/pie-chart/spending.vue'
import ScatterChartTwoGroups from '../../../../examples/scatter-chart/two-groups.vue'
import SparklineTiles from '../../../../examples/sparkline/tiles.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Line chart">
    <LineChartThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Bar chart">
    <BarChartThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Combo chart">
    <ComboChartSalesAndPlan />
  </GallerySpecimen>
  <GallerySpecimen title="Scatter chart">
    <ScatterChartTwoGroups />
  </GallerySpecimen>
  <GallerySpecimen title="Pie chart">
    <PieChartSpending />
  </GallerySpecimen>
  <GallerySpecimen title="Bullet chart">
    <BulletChartRanges />
  </GallerySpecimen>
  <GallerySpecimen title="Sparkline">
    <SparklineTiles />
  </GallerySpecimen>
  <GallerySpecimen title="Heatmap" wide>
    <HeatmapWeekdaysByHours />
  </GallerySpecimen>
</template>
