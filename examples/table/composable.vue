<script setup lang="ts">
import {
  useGhostTable,
  useGhostTableBody,
  useGhostTableCaption,
  useGhostTableCell,
  useGhostTableFoot,
  useGhostTableHead,
  useGhostTableHeaderCell,
  useGhostTableRow,
} from '@ghostvue/vue'

const { tableProps } = useGhostTable()
const { rootProps: captionProps } = useGhostTableCaption()
const { rootProps: headProps } = useGhostTableHead()
const { rootProps: bodyProps } = useGhostTableBody()
const { rootProps: footProps } = useGhostTableFoot()
const { rootProps: rowProps } = useGhostTableRow()
const { rootProps: nameHeaderProps } = useGhostTableHeaderCell({
  scope: () => 'col',
})
const { rootProps: seatsHeaderProps } = useGhostTableHeaderCell({
  scope: () => 'col',
})
const { rootProps: totalHeaderProps } = useGhostTableHeaderCell({
  scope: () => 'row',
})
const { rootProps: cellProps } = useGhostTableCell()
</script>

<template>
  <table v-bind="tableProps">
    <caption v-bind="captionProps">
      Seats per plan
    </caption>
    <thead v-bind="headProps">
      <tr v-bind="rowProps">
        <th v-bind="nameHeaderProps">Plan</th>
        <th v-bind="seatsHeaderProps">Seats</th>
      </tr>
    </thead>
    <tbody v-bind="bodyProps">
      <tr v-bind="rowProps">
        <td v-bind="cellProps">Pro</td>
        <td v-bind="cellProps">12</td>
      </tr>
      <tr v-bind="rowProps">
        <td v-bind="cellProps">Team</td>
        <td v-bind="cellProps">30</td>
      </tr>
    </tbody>
    <tfoot v-bind="footProps">
      <tr v-bind="rowProps">
        <th v-bind="totalHeaderProps">Total</th>
        <td v-bind="cellProps">42</td>
      </tr>
    </tfoot>
  </table>
</template>
