<script setup>
/*
 * 0.8.0 components and fixes, consumed from the packed tarballs through
 * public imports only.
 *
 * - A themed GhostNavigationShell: the links are written once, and render in
 *   a side rail on a wide window or in a drawer behind a menu button on a
 *   narrow one.
 * - A themed GhostDiff of two short files, with skipped lines and an action.
 * - A headless GhostBarChart with a missing value and drill-down.
 * - GhostHoverCard and GhostTooltip triggers rendered as links, which keep
 *   the native link role.
 * - A themed GhostIcon drawn from path data, and a headless one with a name
 *   around the app's own SVG.
 * - Two GhostFileUploadDropzones, one with `click-to-open` off.
 */
import { shallowRef } from 'vue'

import {
  GhostDiff,
  GhostIcon,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
} from '@ghostvue/themes'
import {
  GhostBarChart,
  GhostFileUpload,
  GhostFileUploadDropzone,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostIcon as GhostHeadlessIcon,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'

const before = [
  'name: web',
  'region: eu',
  'replicas: 2',
  'memory: 512',
  'cpu: 1',
  'port: 80',
  'log: info',
  'tls: off',
].join('\n')
const after = before
  .replace('tls: off', 'tls: on')
  .concat('\n', 'health: /ready')

// Scan 2 never reported its fixed findings, so that value is missing, not 0.
const scans = [
  { key: 'scan-1', label: 'Scan 1' },
  { key: 'scan-2', label: 'Scan 2' },
]
const statuses = [
  {
    key: 'open',
    label: 'Open',
    values: [
      { pointKey: 'scan-1', value: 9 },
      { pointKey: 'scan-2', value: 4 },
    ],
  },
  {
    key: 'fixed',
    label: 'Fixed',
    values: [{ pointKey: 'scan-1', value: 3 }],
  },
]
// `mount.mjs` reads each activation the chart hands back.
const activations = shallowRef([])
function activate({ series, point, value }) {
  activations.value = [
    ...activations.value,
    `${series.key} ${point.key}: ${String(value)}`,
  ]
}
</script>

<template>
  <section data-smoke="shell-host">
    <GhostNavigationShell breakpoint="900px">
      <GhostNavigationShellPanel label="Docs">
        <a href="#install" aria-current="page">Install</a>
        <a href="#guides">Guides</a>
      </GhostNavigationShellPanel>
      <GhostNavigationShellContent>
        <GhostNavigationShellTrigger data-smoke="shell-trigger"
          >Menu</GhostNavigationShellTrigger
        >
        <p>Install the packages.</p>
      </GhostNavigationShellContent>
    </GhostNavigationShell>

    <GhostDiff
      :before="before"
      :after="after"
      title="deploy.yaml"
      data-smoke="diff"
    >
      <template #actions><button type="button">Accept</button></template>
    </GhostDiff>

    <GhostBarChart
      label="Findings by status"
      :points="scans"
      :series="statuses"
      point-label="Scan"
      value-label="Findings"
      activatable
      data-smoke="bar-chart"
      @activate="activate"
    />
    <ul data-smoke="bar-activations" hidden>
      <li v-for="entry in activations" :key="entry">{{ entry }}</li>
    </ul>

    <GhostHoverCard>
      <GhostHoverCardTrigger as="a" href="#ada" data-smoke="hover-card-link"
        >Ada</GhostHoverCardTrigger
      >
      <GhostHoverCardContent>Maintainer</GhostHoverCardContent>
    </GhostHoverCard>
    <GhostTooltip>
      <GhostTooltipTrigger as="a" href="#release" data-smoke="tooltip-link"
        >Release</GhostTooltipTrigger
      >
      <GhostTooltipContent>Published on Saturday</GhostTooltipContent>
    </GhostTooltip>

    <GhostIcon
      :path="['M5 12h14', 'M12 5v14']"
      stroke-width="1.5"
      data-smoke="icon-path"
    />
    <GhostHeadlessIcon aria-label="Passed" data-smoke="icon-slot">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>
    </GhostHeadlessIcon>

    <GhostFileUpload aria-label="Attachments" data-smoke="upload-default">
      <GhostFileUploadDropzone
        ><p>Drop files, or click to browse.</p></GhostFileUploadDropzone
      >
    </GhostFileUpload>
    <GhostFileUpload
      aria-label="Page attachments"
      data-smoke="upload-drop-only"
    >
      <GhostFileUploadDropzone :click-to-open="false"
        ><p>Drop files on this page.</p></GhostFileUploadDropzone
      >
    </GhostFileUpload>
  </section>
</template>
