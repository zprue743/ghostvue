<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostBadge,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
  type GhostBadgeTone,
  type GhostTreeValue,
} from '@ghostvue/themes'

/** Calendar day as `YYYY-MM-DD`. Days have no time of day or time zone. */
type IsoDay = `${number}-${number}-${number}`

type InitiativeId = 'reporting' | 'billing'

/** A committed date, or a window the team committed to land inside. */
type MilestoneTarget =
  { kind: 'day'; on: IsoDay } | { kind: 'window'; from: IsoDay; to: IsoDay }

/**
 * The app's own assessment. The example renders it as supplied and never
 * derives a status from dates, because only the app knows about reviews,
 * dependencies and staffing.
 */
interface MilestoneAssessment {
  label: string
  reason: string
  tone: GhostBadgeTone
}

interface Milestone {
  id: string
  initiativeId: InitiativeId
  title: string
  /** `null` while nobody has committed to a date. */
  target: MilestoneTarget | null
  /** When it actually landed. The target stays as originally committed. */
  actual: IsoDay | null
  assessment: MilestoneAssessment
  workItem: { title: string; href: string } | null
}

const initiatives: readonly { id: InitiativeId; name: string }[] = [
  { id: 'reporting', name: 'Reporting' },
  { id: 'billing', name: 'Billing' },
]

// App-supplied milestones, as a roadmap service would return them.
const milestones: readonly Milestone[] = [
  {
    id: 'csv-export',
    initiativeId: 'reporting',
    title: 'CSV export',
    target: { kind: 'day', on: '2026-06-12' },
    actual: null,
    assessment: {
      label: 'At risk',
      reason: 'required review scheduled for June 14.',
      tone: 'danger',
    },
    workItem: {
      title: 'Export security review',
      href: 'https://tracker.example.com/work/export-security-review',
    },
  },
  {
    id: 'scheduled-reports',
    initiativeId: 'reporting',
    title: 'Scheduled reports',
    target: { kind: 'window', from: '2026-07-01', to: '2026-07-31' },
    actual: null,
    assessment: {
      label: 'On track',
      reason: 'delivery reviews are on schedule.',
      tone: 'accent',
    },
    workItem: {
      title: 'Report delivery scheduler',
      href: 'https://tracker.example.com/work/report-delivery-scheduler',
    },
  },
  {
    id: 'report-sharing',
    initiativeId: 'reporting',
    title: 'Report sharing permissions',
    target: null,
    actual: null,
    assessment: {
      label: 'Needs a date',
      reason: 'waiting on the permissions model decision.',
      tone: 'warning',
    },
    workItem: {
      title: 'Permissions model decision',
      href: 'https://tracker.example.com/work/permissions-model-decision',
    },
  },
  {
    id: 'invoice-pdf',
    initiativeId: 'billing',
    title: 'Invoice PDF redesign',
    target: { kind: 'day', on: '2026-06-12' },
    actual: '2026-06-15',
    assessment: {
      label: 'Completed',
      reason: 'shipped three days after the target.',
      tone: 'success',
    },
    workItem: null,
  },
  {
    id: 'usage-dashboard',
    initiativeId: 'billing',
    title: 'Usage dashboard beta',
    target: { kind: 'window', from: '2026-07-01', to: '2026-07-31' },
    actual: '2026-07-18',
    assessment: {
      label: 'Completed',
      reason: 'shipped inside the target window.',
      tone: 'success',
    },
    workItem: null,
  },
  {
    id: 'tax-id',
    initiativeId: 'billing',
    title: 'Tax ID validation',
    target: { kind: 'day', on: '2026-08-20' },
    actual: null,
    assessment: {
      label: 'On track',
      reason: 'no open blockers.',
      tone: 'accent',
    },
    workItem: {
      title: 'Tax ID provider integration',
      href: 'https://tracker.example.com/work/tax-id-provider',
    },
  },
]

// The timeline covers June through August 2026. Both ends are inclusive days.
const TIMELINE_START: IsoDay = '2026-06-01'
const TIMELINE_END: IsoDay = '2026-08-31'
const DAY_MS = 86_400_000

const months = [
  { name: 'June', days: 30 },
  { name: 'July', days: 31 },
  { name: 'August', days: 31 },
] as const

// Days are formatted in UTC so the server, the browser and every viewer's
// time zone print the same calendar day.
const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

function dayIndex(day: IsoDay): number {
  const [year, month, date] = day.split('-').map(Number)
  return Math.round(
    (Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1) -
      Date.parse(`${TIMELINE_START}T00:00:00Z`)) /
      DAY_MS,
  )
}

const timelineDays = dayIndex(TIMELINE_END) + 1

function formatDay(day: IsoDay): string {
  return dayFormat.format(new Date(`${day}T00:00:00Z`))
}

/** Percent of the track before a day's start, middle or end. */
function edge(day: IsoDay, at: 'start' | 'middle' | 'end'): string {
  const shift = at === 'start' ? 0 : at === 'middle' ? 0.5 : 1
  return `${String(((dayIndex(day) + shift) / timelineDays) * 100)}%`
}

/** Field name and value, so the label alone says target or actual. */
function targetParts(target: MilestoneTarget | null): {
  name: string
  value: string
} {
  if (target === null) return { name: 'Target', value: 'No target date' }
  if (target.kind === 'day') {
    return { name: 'Target', value: formatDay(target.on) }
  }
  return {
    name: 'Target window',
    value: `${formatDay(target.from)} – ${formatDay(target.to)}`,
  }
}

/** One line per date, such as "Target: June 12" and "Actual: June 15". */
function dateLabels(milestone: Milestone): string[] {
  const target = targetParts(milestone.target)
  const labels = [
    milestone.target === null
      ? target.value
      : `${target.name}: ${target.value}`,
  ]
  if (milestone.actual !== null) {
    labels.push(`Actual: ${formatDay(milestone.actual)}`)
  }
  return labels
}

/** "At risk · required review scheduled for June 14." */
function statusText(milestone: Milestone): string {
  return `${milestone.assessment.label} · ${milestone.assessment.reason}`
}

/**
 * One accessible name for a milestone wherever it appears: title, status,
 * then each labeled date, in the order both rows show them. Built as one
 * string so assistive technology never depends on how the visible pieces are
 * spaced. Those pieces are still separated by `{{ ' ' }}` text: the template
 * compiler drops line-break whitespace between elements, and "CSV export"
 * and "At risk" would otherwise run together as on-screen text, so the name
 * would no longer contain the visible label (WCAG 2.5.3).
 */
function accessibleLabel(milestone: Milestone): string {
  return [
    milestone.title,
    milestone.assessment.label,
    ...dateLabels(milestone),
  ].join(', ')
}

function initiativeName(id: InitiativeId): string {
  return initiatives.find((i) => i.id === id)?.name ?? ''
}

function startOf(milestone: Milestone): number {
  const target = milestone.target
  if (target === null) return Number.POSITIVE_INFINITY
  return dayIndex(target.kind === 'day' ? target.on : target.from)
}

function plural(count: number): string {
  return count === 1 ? '1 milestone' : `${String(count)} milestones`
}

/**
 * Per initiative: dated milestones in target order, then the undated ones.
 * Undated commitments stay inside their initiative instead of a global
 * bucket, so a planner sees them next to the dates they will compete with.
 */
const lanes = computed(() =>
  initiatives.map((initiative) => {
    const own = milestones.filter((m) => m.initiativeId === initiative.id)
    return {
      ...initiative,
      count: own.length,
      dated: own
        .filter((m) => m.target !== null)
        .sort((a, b) => startOf(a) - startOf(b)),
      undated: own.filter((m) => m.target === null),
    }
  }),
)

// Tree values share one namespace, so group rows get prefixes that can never
// collide with a milestone id.
const initiativeValue = (id: InitiativeId) => `initiative:${id}`
const undatedValue = (id: InitiativeId) => `undated:${id}`

/** Tree selection and timeline buttons open the same milestone. */
const selected = ref<GhostTreeValue>()
const expanded = ref<string[]>([
  ...initiatives.map((i) => initiativeValue(i.id)),
  ...initiatives
    .filter((i) => milestones.some((m) => m.initiativeId === i.id && !m.target))
    .map((i) => undatedValue(i.id)),
])

const openMilestone = computed(() =>
  milestones.find((m) => m.id === selected.value),
)

const openTarget = computed(() =>
  openMilestone.value ? targetParts(openMilestone.value.target) : undefined,
)

/**
 * Opening from the timeline also opens the milestone's branches in the tree,
 * so its selected row is visible there. Focus stays on the timeline button
 * the reader pressed.
 */
function openFromTimeline(milestone: Milestone) {
  selected.value = milestone.id
  const branches = [initiativeValue(milestone.initiativeId)]
  if (milestone.target === null) {
    branches.push(undatedValue(milestone.initiativeId))
  }
  const missing = branches.filter((value) => !expanded.value.includes(value))
  if (missing.length) expanded.value = [...expanded.value, ...missing]
}

const treeLabelId = useId()
const detailsId = useId()
const detailsTitleId = useId()
const timelineTitleId = useId()
const laneIdPrefix = useId()
</script>

<template>
  <section class="roadmap" aria-label="Roadmap milestones">
    <div class="roadmap__top">
      <div class="roadmap__panel">
        <span :id="treeLabelId" class="roadmap__heading">
          Milestones by initiative
        </span>
        <GhostTree
          v-model="selected"
          v-model:expanded="expanded"
          class="roadmap-tree"
          :aria-labelledby="treeLabelId"
        >
          <GhostTreeItem
            v-for="lane in lanes"
            :key="lane.id"
            :value="initiativeValue(lane.id)"
            :text-value="lane.name"
          >
            <template #default="{ expanded: laneOpen }">
              <GhostTreeTrigger>
                <GhostVisuallyHidden>
                  {{ `${lane.name}, ${plural(lane.count)}` }}
                </GhostVisuallyHidden>
                <span class="roadmap-tree__row" aria-hidden="true">
                  <span class="chevron" :data-open="laneOpen"></span>
                  <span class="roadmap-tree__name">{{ lane.name }}</span>
                  {{ ' ' }}
                  <span class="roadmap-tree__meta">
                    {{ plural(lane.count) }}
                  </span>
                </span>
              </GhostTreeTrigger>
              <GhostTreeGroup>
                <GhostTreeItem
                  v-for="milestone in lane.dated"
                  :key="milestone.id"
                  :value="milestone.id"
                  :text-value="milestone.title"
                >
                  <GhostTreeTrigger>
                    <GhostVisuallyHidden>
                      {{ accessibleLabel(milestone) }}
                    </GhostVisuallyHidden>
                    <span class="roadmap-tree__row" aria-hidden="true">
                      <span class="chevron-spacer"></span>
                      <span class="roadmap-tree__milestone">
                        <span class="roadmap-tree__line">
                          <span class="roadmap-tree__name">
                            {{ milestone.title }}
                          </span>
                          {{ ' ' }}
                          <GhostBadge
                            :tone="milestone.assessment.tone"
                            size="sm"
                          >
                            {{ milestone.assessment.label }}
                          </GhostBadge>
                          {{ ' ' }}
                        </span>
                        <span class="roadmap-tree__meta">
                          {{ dateLabels(milestone).join(' · ') }}
                        </span>
                      </span>
                    </span>
                  </GhostTreeTrigger>
                </GhostTreeItem>
                <GhostTreeItem
                  v-if="lane.undated.length"
                  :value="undatedValue(lane.id)"
                  text-value="Undated"
                >
                  <template #default="{ expanded: undatedOpen }">
                    <GhostTreeTrigger>
                      <GhostVisuallyHidden>
                        {{ `Undated, ${plural(lane.undated.length)}` }}
                      </GhostVisuallyHidden>
                      <span class="roadmap-tree__row" aria-hidden="true">
                        <span class="chevron" :data-open="undatedOpen"></span>
                        <span class="roadmap-tree__name">Undated</span>
                        {{ ' ' }}
                        <span class="roadmap-tree__meta">
                          {{ plural(lane.undated.length) }}
                        </span>
                      </span>
                    </GhostTreeTrigger>
                    <GhostTreeGroup>
                      <GhostTreeItem
                        v-for="milestone in lane.undated"
                        :key="milestone.id"
                        :value="milestone.id"
                        :text-value="milestone.title"
                      >
                        <GhostTreeTrigger>
                          <GhostVisuallyHidden>
                            {{ accessibleLabel(milestone) }}
                          </GhostVisuallyHidden>
                          <span class="roadmap-tree__row" aria-hidden="true">
                            <span class="chevron-spacer"></span>
                            <span class="roadmap-tree__milestone">
                              <span class="roadmap-tree__line">
                                <span class="roadmap-tree__name">
                                  {{ milestone.title }}
                                </span>
                                {{ ' ' }}
                                <GhostBadge
                                  :tone="milestone.assessment.tone"
                                  size="sm"
                                >
                                  {{ milestone.assessment.label }}
                                </GhostBadge>
                                {{ ' ' }}
                              </span>
                              <span class="roadmap-tree__meta">
                                {{ dateLabels(milestone).join(' · ') }}
                              </span>
                            </span>
                          </span>
                        </GhostTreeTrigger>
                      </GhostTreeItem>
                    </GhostTreeGroup>
                  </template>
                </GhostTreeItem>
              </GhostTreeGroup>
            </template>
          </GhostTreeItem>
        </GhostTree>
      </div>

      <!--
        The details follow the tree in tab order, so one Tab from a selected
        milestone reaches its linked work item.
      -->
      <section
        :id="detailsId"
        class="roadmap__panel roadmap-details"
        :aria-labelledby="detailsTitleId"
        data-testid="milestone-details"
      >
        <template v-if="openMilestone && openTarget">
          <span :id="detailsTitleId" class="roadmap__heading">
            {{ openMilestone.title }}
          </span>
          <span class="roadmap-details__initiative">
            {{ initiativeName(openMilestone.initiativeId) }} initiative
          </span>
          <dl class="roadmap-details__fields">
            <div class="roadmap-details__field">
              <dt>{{ openTarget.name }}</dt>
              <dd>{{ openTarget.value }}</dd>
            </div>
            <div v-if="openMilestone.actual" class="roadmap-details__field">
              <dt>Actual</dt>
              <dd>{{ formatDay(openMilestone.actual) }}</dd>
            </div>
            <div class="roadmap-details__field">
              <dt>Status</dt>
              <dd :data-tone="openMilestone.assessment.tone">
                {{ statusText(openMilestone) }}
              </dd>
            </div>
            <div v-if="openMilestone.workItem" class="roadmap-details__field">
              <dt>Linked work</dt>
              <dd>
                <a
                  class="roadmap-details__link"
                  :href="openMilestone.workItem.href"
                >
                  {{ openMilestone.workItem.title }}
                </a>
              </dd>
            </div>
          </dl>
        </template>
        <template v-else>
          <span :id="detailsTitleId" class="roadmap__heading">
            Milestone details
          </span>
          <span class="roadmap-details__hint">
            Choose a milestone in the tree or on the timeline to see its target,
            status and linked work.
          </span>
        </template>
      </section>
    </div>

    <section
      class="roadmap__panel roadmap-timeline"
      :aria-labelledby="timelineTitleId"
    >
      <span :id="timelineTitleId" class="roadmap__heading">
        Timeline, June – August 2026
      </span>
      <!-- Month names are visual scale only; every row states its dates. -->
      <div class="roadmap-timeline__scale" aria-hidden="true">
        <span
          v-for="month in months"
          :key="month.name"
          :style="{ flexGrow: month.days }"
        >
          {{ month.name }}
        </span>
      </div>
      <div v-for="lane in lanes" :key="lane.id" class="roadmap-timeline__lane">
        <span
          :id="`${laneIdPrefix}-${lane.id}`"
          class="roadmap-timeline__lane-name"
        >
          {{ lane.name }}
        </span>
        <ul
          class="roadmap-timeline__rows"
          :aria-labelledby="`${laneIdPrefix}-${lane.id}`"
        >
          <li
            v-for="milestone in [...lane.dated, ...lane.undated]"
            :key="milestone.id"
          >
            <!--
              The name repeats the visible title, dates and status in reading
              order, so the label alone tells a target from an actual date.
            -->
            <button
              type="button"
              class="roadmap-timeline__row"
              :aria-label="accessibleLabel(milestone)"
              :aria-controls="detailsId"
              :aria-current="selected === milestone.id ? 'true' : undefined"
              @click="openFromTimeline(milestone)"
            >
              <span class="roadmap-timeline__row-head">
                <span class="roadmap-tree__name">{{ milestone.title }}</span>
                {{ ' ' }}
                <GhostBadge :tone="milestone.assessment.tone" size="sm">
                  {{ milestone.assessment.label }}
                </GhostBadge>
              </span>
              {{ ' ' }}
              <span
                class="roadmap-timeline__track"
                :data-undated="milestone.target === null || undefined"
              >
                <span
                  v-if="milestone.target?.kind === 'window'"
                  class="roadmap-timeline__window"
                  :style="{
                    insetInlineStart: edge(milestone.target.from, 'start'),
                    insetInlineEnd: `calc(100% - ${edge(milestone.target.to, 'end')})`,
                  }"
                ></span>
                <span
                  v-else-if="milestone.target?.kind === 'day'"
                  class="roadmap-timeline__target"
                  :style="{
                    insetInlineStart: edge(milestone.target.on, 'middle'),
                  }"
                ></span>
                <span
                  v-if="milestone.actual"
                  class="roadmap-timeline__actual"
                  :style="{
                    insetInlineStart: edge(milestone.actual, 'middle'),
                  }"
                ></span>
              </span>
              <span class="roadmap-timeline__dates">
                <template
                  v-for="(label, index) in dateLabels(milestone)"
                  :key="label"
                >
                  <span
                    :class="{ 'roadmap-timeline__actual-label': index > 0 }"
                  >
                    {{ label }}
                  </span>
                  {{ ' ' }}
                </template>
              </span>
            </button>
          </li>
        </ul>
      </div>
      <span class="roadmap-timeline__legend" aria-hidden="true">
        <span>
          <span class="roadmap-timeline__key" data-key="target"></span>
          Target day
        </span>
        <span>
          <span class="roadmap-timeline__key" data-key="window"></span>
          Target window
        </span>
        <span>
          <span class="roadmap-timeline__key" data-key="actual"></span>
          Actual
        </span>
      </span>
    </section>
  </section>
</template>

<style scoped>
.roadmap {
  container: roadmap / inline-size;
  display: grid;
  gap: var(--ghost-space-stack-md);
  min-inline-size: 0;
}

.roadmap__top {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

@container roadmap (min-width: 40rem) {
  .roadmap__top {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  }
}

.roadmap__panel {
  align-content: start;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  display: grid;
  gap: var(--ghost-space-stack-sm);
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
  padding: var(--ghost-space-inset-md);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.roadmap__heading {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
}

.roadmap-tree {
  inline-size: 100%;
}

.chevron,
.chevron-spacer {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.chevron[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .chevron[data-open='false'] {
  rotate: 90deg;
}

.chevron[data-open='true'] {
  rotate: 0deg;
}

.roadmap-tree__row {
  align-items: center;
  display: flex;
  flex: 1 1 auto;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.roadmap-tree__milestone {
  display: grid;
  flex: 1 1 auto;
  min-inline-size: 0;
}

.roadmap-tree__line {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.roadmap-tree__name {
  color: var(--ghost-text-default);
  overflow-wrap: anywhere;
}

.roadmap-tree__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-regular);
}

.roadmap-details__initiative,
.roadmap-details__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
}

.roadmap-details__fields {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  margin: 0;
}

.roadmap-details__field {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.roadmap-details__field dt {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-medium);
  margin: 0;
}

.roadmap-details__field dd {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.roadmap-details__field dd[data-tone='danger'] {
  color: var(--ghost-text-danger);
}

.roadmap-details__link {
  color: var(--ghost-text-primary);
  text-decoration: underline;
}

.roadmap-details__link:focus-visible {
  border-radius: var(--ghost-radius-sm);
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

/* Inset like the row buttons below, so month lines meet the track lines. */
.roadmap-timeline__scale {
  color: var(--ghost-text-muted);
  display: flex;
  font-size: var(--ghost-type-size-xs);
  padding-inline: calc(
    var(--ghost-space-inset-sm) + var(--ghost-border-hairline-width)
  );
}

.roadmap-timeline__scale > span {
  border-inline-start: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  flex-basis: 0;
  padding-inline-start: var(--ghost-space-gap-xs);
}

.roadmap-timeline__lane {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.roadmap-timeline__lane-name {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-semibold);
}

.roadmap-timeline__rows {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.roadmap-timeline__rows > li {
  margin: 0;
}

.roadmap-timeline__row {
  background: none;
  border: var(--ghost-border-hairline-width) solid transparent;
  border-radius: var(--ghost-radius-sm);
  color: inherit;
  cursor: pointer;
  display: grid;
  font: inherit;
  gap: var(--ghost-space-gap-xs);
  inline-size: 100%;
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
  text-align: start;
}

.roadmap-timeline__row:hover {
  background-color: var(--ghost-surface-muted-bg);
}

.roadmap-timeline__row[aria-current='true'] {
  border-color: var(--ghost-border-strong);
  background-color: var(--ghost-surface-muted-bg);
}

.roadmap-timeline__row:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-offset) * -1);
}

.roadmap-timeline__row-head {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}

/* Month boundaries fall after June (30 days) and July (61 days) of 92. */
.roadmap-timeline__track {
  background-image:
    linear-gradient(var(--ghost-border-default), var(--ghost-border-default)),
    linear-gradient(var(--ghost-border-default), var(--ghost-border-default)),
    linear-gradient(var(--ghost-border-muted), var(--ghost-border-muted));
  background-position:
    calc(30 / 92 * 100%) 0,
    calc(61 / 92 * 100%) 0,
    0 50%;
  background-repeat: no-repeat;
  background-size:
    var(--ghost-border-hairline-width) 100%,
    var(--ghost-border-hairline-width) 100%,
    100% var(--ghost-border-hairline-width);
  block-size: 1rem;
  position: relative;
}

.roadmap-timeline__track[data-undated] {
  background-image: none;
  border: var(--ghost-border-hairline-width) dashed var(--ghost-border-strong);
  border-radius: var(--ghost-radius-sm);
  box-sizing: border-box;
}

.roadmap-timeline__window {
  background-color: var(--ghost-surface-muted-bg);
  block-size: 0.75rem;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-strong);
  border-radius: var(--ghost-radius-sm);
  box-sizing: border-box;
  inset-block-start: 0.125rem;
  position: absolute;
}

/* A day target is a hollow diamond; an actual date is a filled circle. */
.roadmap-timeline__target,
.roadmap-timeline__actual {
  block-size: 0.625rem;
  box-sizing: border-box;
  inline-size: 0.625rem;
  inset-block-start: 0.1875rem;
  /* Half its size, so its middle sits on the day in both directions. */
  margin-inline-start: -0.3125rem;
  position: absolute;
}

.roadmap-timeline__target {
  background-color: var(--ghost-surface-bg);
  border: 2px solid var(--ghost-text-default);
  rotate: 45deg;
}

.roadmap-timeline__actual {
  background-color: var(--ghost-text-success);
  border-radius: 50%;
}

.roadmap-timeline__dates {
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-xs);
  gap: var(--ghost-space-gap-sm);
}

.roadmap-timeline__actual-label {
  color: var(--ghost-text-success);
  font-weight: var(--ghost-type-weight-medium);
}

.roadmap-timeline__legend {
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-xs);
  gap: var(--ghost-space-gap-md);
}

.roadmap-timeline__legend > span {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}

.roadmap-timeline__key {
  block-size: 0.625rem;
  box-sizing: border-box;
  display: inline-block;
  inline-size: 0.625rem;
}

.roadmap-timeline__key[data-key='target'] {
  border: 2px solid var(--ghost-text-default);
  rotate: 45deg;
}

.roadmap-timeline__key[data-key='window'] {
  background-color: var(--ghost-surface-muted-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-strong);
  inline-size: 1.25rem;
}

.roadmap-timeline__key[data-key='actual'] {
  background-color: var(--ghost-text-success);
  border-radius: 50%;
}

/* Forced colors drop backgrounds; keep markers visible as system colors. */
@media (forced-colors: active) {
  .roadmap-timeline__actual,
  .roadmap-timeline__key[data-key='actual'] {
    background-color: CanvasText;
    forced-color-adjust: none;
  }

  .roadmap-timeline__row[aria-current='true'] {
    border-color: Highlight;
  }
}
</style>
