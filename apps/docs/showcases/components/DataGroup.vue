<script setup lang="ts">
import BoardTriage from '../../../../examples/board/triage.vue'
import DataGridCellControls from '../../../../examples/data-grid/cell-controls.vue'
import DataTableColumnChooser from '../../../../examples/data-table/column-chooser.vue'
import DataTableThemedInvoices from '../../../../examples/data-table/themed-invoices.vue'
import GanttReleasePlan from '../../../../examples/gantt/release-plan.vue'
import QueryBuilderThemedCustomEditor from '../../../../examples/query-builder/themed-custom-editor.vue'
import SchedulerWorkWeek from '../../../../examples/scheduler/work-week.vue'
import TableThemed from '../../../../examples/table/themed.vue'
import TreeThemed from '../../../../examples/tree/themed.vue'

import GallerySpecimen from './GallerySpecimen.vue'
</script>

<template>
  <GallerySpecimen title="Table">
    <TableThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Tree">
    <TreeThemed />
  </GallerySpecimen>
  <GallerySpecimen title="Data table" wide>
    <DataTableThemedInvoices />
    <DataTableColumnChooser />
  </GallerySpecimen>
  <GallerySpecimen title="Data grid" wide>
    <DataGridCellControls />
  </GallerySpecimen>
  <GallerySpecimen title="Query builder" wide>
    <QueryBuilderThemedCustomEditor />
  </GallerySpecimen>
  <GallerySpecimen title="Board" wide>
    <BoardTriage />
  </GallerySpecimen>
  <GallerySpecimen title="Scheduler" wide>
    <SchedulerWorkWeek />
  </GallerySpecimen>
  <GallerySpecimen title="Gantt" wide>
    <GanttReleasePlan />
  </GallerySpecimen>
</template>
