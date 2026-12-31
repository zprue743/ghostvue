<script setup lang="ts">
import { ref, useId } from 'vue'

import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostButton,
  GhostIcon,
  GhostSwitch,
} from '@ghostvue/themes'

import {
  passes,
  type ContrastProblem,
  type ContrastReport,
} from './contrast-report'
import type { MeasuredPair } from './measure-contrast'
import { formatRatio } from './problems'
import type { SettingId } from './settings'
import { problemCount } from './use-contrast-report'

/*
 * What is hard to see in the theme, what `defineTheme` changed, and everything
 * that was checked. WCAG decides, and APCA is only shown beside it.
 */
defineProps<{
  report: ContrastReport | undefined
  /** Whether the settings have moved on from the theme that this is about. */
  outdated: boolean
}>()
const emit = defineEmits<{
  /** Point out a problem in the preview. */
  show: [problem: ContrastProblem]
  /** `mode` is the one with the problem, for a setting with two colors. */
  goTo: [id: SettingId, mode?: ContrastProblem['mode']]
}>()

const apca = ref(false)
const apcaId = useId()

const modes = { light: 'light mode', dark: 'dark mode' } as const
const icons = {
  problem: 'M12 4 2.5 20h19L12 4ZM12 10v4.5M12 17.5v.01',
  changed: 'M4 8h14l-4-4M20 16H6l4 4',
}

function ratio({ ratio }: { ratio: number }): string {
  return `${formatRatio(ratio)}:1`
}

function lc({ apca }: { apca: number }): string {
  return `Lc ${String(Math.round(apca))}`
}

function cellOf(pair: MeasuredPair): string {
  return passes(pair) ? ratio(pair) : `${ratio(pair)}, too low`
}
</script>

<template>
  <div class="theme-contrast">
    <p v-if="!report">There is no theme to check yet.</p>
    <template v-else>
      <p v-if="outdated">This is about your last working theme.</p>
      <p>
        <strong class="theme-contrast__count">{{
          problemCount(report.problems.length)
        }}</strong>
        {{ report.passing }} of {{ report.total }} color pairs in light and dark
        mode pass <abbr title="Web Content Accessibility Guidelines">WCAG</abbr>
        AA.
      </p>

      <ul v-if="report.problems.length > 0" role="list" aria-label="Problems">
        <li
          v-for="problem in report.problems"
          :key="problem.id"
          class="theme-contrast__item"
          data-kind="problem"
        >
          <h3>
            <GhostIcon :path="icons.problem" />
            {{ problem.title }}, {{ modes[problem.mode] }}
          </h3>
          <p>Too low. It needs {{ problem.needed }}:1.</p>
          <ul role="list" :aria-label="`Where ${problem.title} is too low`">
            <li
              v-for="one in problem.cases"
              :key="one.name"
              class="theme-contrast__case"
            >
              <span
                class="theme-contrast__sample"
                aria-hidden="true"
                :style="{ background: one.background, color: one.color }"
                >{{ problem.needed < 4.5 ? '■' : 'Aa' }}</span
              >
              <span
                >{{ one.name }}
                <small
                  ><code>{{ one.color }}</code> and
                  <code>{{ one.background }}</code></small
                ></span
              >
              <span class="theme-contrast__ratio"
                >{{ ratio(one) }}<small v-if="apca">{{ lc(one) }}</small></span
              >
            </li>
          </ul>
          <p>{{ problem.advice }}</p>
          <div class="theme-contrast__actions">
            <GhostButton
              v-if="problem.preview"
              variant="outline"
              tone="neutral"
              size="sm"
              :aria-label="`Show ${problem.title}, ${modes[problem.mode]}`"
              @click="emit('show', problem)"
              >Show</GhostButton
            >
            <GhostButton
              v-for="setting in problem.settings"
              :key="setting.id"
              variant="outline"
              tone="neutral"
              size="sm"
              @click="emit('goTo', setting.id, problem.mode)"
              >Go to {{ setting.label }}</GhostButton
            >
          </div>
        </li>
      </ul>

      <ul
        v-if="report.changed.length > 0"
        role="list"
        aria-label="Changed colors"
      >
        <li
          v-for="color in report.changed"
          :key="color.id"
          class="theme-contrast__item"
          data-kind="changed"
        >
          <h3>
            <GhostIcon :path="icons.changed" />
            {{ color.label }} was changed
          </h3>
          <p>
            You chose <code>{{ color.chosen }}</code>, and white text on it is
            hard to read. {{ color.usedOn }} use
            <code>{{ color.light }}</code> in light mode and
            <code>{{ color.dark }}</code> in dark mode.
          </p>
          <div class="theme-contrast__actions">
            <GhostButton
              variant="outline"
              tone="neutral"
              size="sm"
              @click="emit('goTo', color.id)"
              >Go to {{ color.label }}</GhostButton
            >
          </div>
        </li>
      </ul>

      <div class="theme-contrast__apca">
        <GhostSwitch
          :id="apcaId"
          v-model="apca"
          size="sm"
          :aria-describedby="`${apcaId}-help`"
        />
        <label :for="apcaId">Show APCA</label>
        <p :id="`${apcaId}-help`">
          Another way to estimate contrast, as Lc values that are negative for
          light text. No published standard requires it, so it changes no result
          here.
        </p>
      </div>

      <GhostAccordion type="multiple" :heading-level="3">
        <GhostAccordionItem value="all">
          <GhostAccordionTrigger>Everything checked</GhostAccordionTrigger>
          <GhostAccordionContent lazy>
            <table class="theme-contrast__table">
              <caption>
                The lowest contrast of each, over all its backgrounds and states
              </caption>
              <thead>
                <tr>
                  <th scope="col">Colors</th>
                  <th scope="col">Light</th>
                  <th scope="col">Dark</th>
                </tr>
              </thead>
              <tbody v-for="group in report.groups" :key="group.title">
                <tr>
                  <th scope="rowgroup" colspan="3">{{ group.title }}</th>
                </tr>
                <tr v-for="row in group.rows" :key="row.subject">
                  <th scope="row">{{ row.name }}</th>
                  <td v-for="pair in [row.light, row.dark]" :key="pair.mode">
                    {{ cellOf(pair) }}<small v-if="apca">{{ lc(pair) }}</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </GhostAccordionContent>
        </GhostAccordionItem>
      </GhostAccordion>

      <p>
        Not checked: text on glass, images and decorative gradients, because its
        contrast depends on what is behind it in your app. Outline and ghost
        buttons are checked on the page color and on raised surfaces, up to
        dialogs. Soft buttons and badges are checked on the page color.
      </p>
    </template>
  </div>
</template>

<style scoped>
.theme-contrast,
.theme-contrast ul,
.theme-contrast__item {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  grid-template-columns: minmax(0, 1fr);
}

.theme-contrast {
  gap: var(--ghost-space-stack-md);
  margin-block-start: var(--ghost-space-stack-md);
}

.theme-contrast ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.theme-contrast p {
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.theme-contrast__count {
  display: block;
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
}

.theme-contrast__count::first-letter {
  text-transform: uppercase;
}

.theme-contrast__item {
  border: 1px solid var(--ghost-border-default);
  border-inline-start: 4px solid var(--_accent);
  border-radius: var(--ghost-radius-md);
  padding: var(--ghost-space-inset-sm);
}

.theme-contrast__item[data-kind='problem'] {
  --_accent: var(--ghost-action-danger-bg);
}

.theme-contrast__item[data-kind='changed'] {
  --_accent: var(--ghost-action-info-bg);
}

.theme-contrast__item h3 {
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.theme-contrast__item h3 :deep(.ghost-icon) {
  color: var(--_accent);
}

.theme-contrast__case {
  align-items: center;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.theme-contrast__sample {
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-sm);
  /* The colors are what this is about. */
  forced-color-adjust: none;
  font-weight: var(--ghost-type-weight-medium);
  padding: var(--ghost-space-inset-xs);
}

.theme-contrast small {
  color: var(--ghost-text-muted);
  display: block;
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-snug);
}

.theme-contrast__ratio,
.theme-contrast__table td {
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.theme-contrast__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.theme-contrast__apca {
  align-items: center;
  column-gap: var(--ghost-space-gap-sm);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
}

.theme-contrast__apca p {
  color: var(--ghost-text-muted);
  grid-column: 1 / -1;
}

.theme-contrast__table {
  border-collapse: collapse;
  inline-size: 100%;
}

.theme-contrast__table caption {
  color: var(--ghost-text-muted);
  padding-block-end: var(--ghost-space-inset-xs);
  text-align: start;
}

.theme-contrast__table :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default);
  font-weight: inherit;
  padding: var(--ghost-space-inset-xs) 0 var(--ghost-space-inset-xs)
    var(--ghost-space-gap-sm);
}

.theme-contrast__table th {
  overflow-wrap: anywhere;
  padding-inline-start: 0;
  text-align: start;
}

.theme-contrast__table :is(thead th, [scope='rowgroup']) {
  font-weight: var(--ghost-type-weight-semibold);
}

.theme-contrast__table thead th:not(:first-child) {
  text-align: end;
}
</style>
