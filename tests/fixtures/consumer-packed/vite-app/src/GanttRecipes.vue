<script setup>
/*
 * 0.6.0 GhostGantt dragging, consumed from the packed tarballs through public
 * imports only. GhostGantt is headless, so it comes from `@ghostvue/vue`
 * with its CalendarDate re-export.
 *
 * The app records every `editRequest` as text and never applies it, so the
 * chart keeps the authoritative dates. That lets `mount.mjs` compare a drag
 * with Edit dates for the same task and dates, and check that Escape cancels
 * a drag without a request.
 */
import { shallowRef } from 'vue'

import { CalendarDate, GhostGantt } from '@ghostvue/vue'

const day = (value) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(30) }
const tasks = [
  {
    id: 'design',
    title: 'Design',
    schedule: { kind: 'span', start: day(1), finish: day(3) },
    editable: true,
  },
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(6) },
    editable: true,
  },
]

const requests = shallowRef([])

function onEditRequest(request) {
  const { proposed } = request
  const dates =
    proposed.kind === 'span'
      ? `${proposed.start.toString()} to ${proposed.finish.toString()}`
      : proposed.date.toString()
  requests.value = [
    ...requests.value,
    `${request.taskId}: ${request.intent}, ${dates}`,
  ]
}
</script>

<template>
  <section data-smoke="gantt-host">
    <GhostGantt
      aria-label="Release plan"
      :tasks="tasks"
      :range="range"
      @edit-request="onEditRequest"
    />
    <ol data-smoke="gantt-requests">
      <li v-for="(line, index) in requests" :key="index">{{ line }}</li>
    </ol>
  </section>
</template>
