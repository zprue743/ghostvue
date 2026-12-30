<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'
import '@ghostvue/themes/recipes/pie-chart.css'
import '@ghostvue/themes/recipes/sparkline.css'

import { computed, ref, shallowRef } from 'vue'

import {
  CalendarDate,
  GhostAvatar,
  GhostBadge,
  GhostButton,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
  GhostChatMessage,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuSeparator,
  GhostDropdownMenuTrigger,
  GhostIcon,
  GhostInput,
  GhostProgress,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
  useGhostToast,
  type DateValue,
} from '@ghostvue/themes'
import { GhostLineChart, GhostPieChart, GhostSparkline } from '@ghostvue/vue'

import {
  activity,
  formatDollars,
  projects,
  releases,
  rollouts,
  spending,
  stats,
  traffic,
  trafficLimits,
  type Period,
} from './overview'

const { toast } = useGhostToast()

const period = ref<Period>('14d')
const chart = computed(() => traffic(period.value))

const today = new CalendarDate(2026, 11, 18)
const selectedDay = shallowRef<DateValue>(today)
const release = computed(
  () => releases[selectedDay.value.toString()] ?? 'Nothing planned',
)

const deployOpen = ref(false)
const project = ref<string | undefined>(projects[0])

function deploy(): void {
  deployOpen.value = false
  toast({
    type: 'success',
    title: 'Deployment queued',
    description: `${project.value ?? ''} goes to staging first.`,
  })
}

const messages = ref([
  {
    id: 1,
    author: 'Priya Natarajan',
    mine: false,
    text: 'The rollout is at 60%. Errors look normal.',
  },
  { id: 2, author: 'You', mine: true, text: 'Good. Go on to 100%.' },
])
const reply = ref('')

function send(): void {
  const text = reply.value.trim()
  if (!text) return
  messages.value.push({
    id: messages.value.length + 1,
    author: 'You',
    mine: true,
    text,
  })
  reply.value = ''
}

const more = 'M5 12h.01M12 12h.01M19 12h.01'
const info = [
  'M12 11v6',
  'M12 7.5h.01',
  'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
]
</script>

<template>
  <div class="overview">
    <div class="overview__bar">
      <p>checkout-api is rolling out. media-worker failed and needs a look.</p>
      <GhostDialog v-model:open="deployOpen">
        <GhostDialogTrigger :as="GhostButton"
          >New deployment</GhostDialogTrigger
        >
        <GhostDialogOverlay />
        <GhostDialogContent>
          <form class="overview-deploy" @submit.prevent="deploy">
            <div>
              <GhostDialogTitle>New deployment</GhostDialogTitle>
              <GhostDialogDescription>
                It goes live after the checks on staging pass.
              </GhostDialogDescription>
            </div>
            <div class="overview-deploy__field">
              <span id="overview-project">Project</span>
              <GhostSelect v-model="project">
                <GhostSelectTrigger aria-labelledby="overview-project">
                  <GhostSelectValue />
                </GhostSelectTrigger>
                <GhostSelectContent :offset="6">
                  <GhostSelectOption
                    v-for="name in projects"
                    :key="name"
                    :value="name"
                    >{{ name }}</GhostSelectOption
                  >
                </GhostSelectContent>
              </GhostSelect>
            </div>
            <div class="overview-deploy__actions">
              <GhostDialogClose
                :as="GhostButton"
                variant="outline"
                tone="neutral"
                >Cancel</GhostDialogClose
              >
              <GhostButton type="submit">Deploy</GhostButton>
            </div>
          </form>
        </GhostDialogContent>
      </GhostDialog>
    </div>

    <ul class="overview__stats" role="list" aria-label="This month">
      <li v-for="stat in stats" :key="stat.label">
        <GhostCard as="div" class="overview-stat">
          <span class="overview-stat__label">{{ stat.label }}</span>
          <span class="overview-stat__value"
            ><bdi>{{ stat.value }}</bdi></span
          >
          <GhostSparkline
            class="overview-stat__trend"
            :label="`${stat.label}, last 12 months`"
            :values="stat.history"
            :format-value="stat.format"
          />
          <GhostBadge :tone="stat.tone" variant="soft" size="sm">{{
            stat.trend
          }}</GhostBadge>
        </GhostCard>
      </li>
    </ul>

    <div class="overview__grid">
      <GhostCard class="overview__traffic">
        <template #header>
          <div class="overview-card__header">
            <h2>Requests by region</h2>
            <GhostSegmentedControl
              v-model="period"
              aria-label="Period"
              size="sm"
            >
              <GhostSegmentedControlItem value="7d"
                >7 days</GhostSegmentedControlItem
              >
              <GhostSegmentedControlItem value="14d"
                >14 days</GhostSegmentedControlItem
              >
            </GhostSegmentedControl>
          </div>
        </template>
        <GhostLineChart
          label="Requests by region"
          :points="chart.points"
          :series="chart.series"
          :reference-lines="trafficLimits"
          interactive-legend
          y-label="Thousands of requests"
        />
      </GhostCard>

      <GhostCard>
        <template #header>
          <div class="overview-card__header">
            <h2>Spending</h2>
            <GhostTooltip>
              <GhostTooltipTrigger
                :as="GhostButton"
                variant="ghost"
                tone="neutral"
                size="sm"
                icon-only
                aria-label="About spending"
              >
                <GhostIcon :path="info" />
              </GhostTooltipTrigger>
              <GhostTooltipContent :offset="8">
                Updated every hour. Credits are not included.
              </GhostTooltipContent>
            </GhostTooltip>
          </div>
        </template>
        <GhostPieChart
          label="Spending in November"
          :slices="spending"
          :format-value="formatDollars"
        />
      </GhostCard>

      <div class="overview__stack">
        <GhostCard>
          <template #header>
            <div class="overview-card__header">
              <h2>Rollouts</h2>
              <GhostDropdownMenu>
                <GhostDropdownMenuTrigger
                  :as="GhostButton"
                  variant="ghost"
                  tone="neutral"
                  size="sm"
                  icon-only
                  aria-label="Rollout actions"
                >
                  <GhostIcon :path="more" />
                </GhostDropdownMenuTrigger>
                <GhostDropdownMenuContent :offset="6">
                  <GhostDropdownMenuItem
                    @select="toast({ title: 'Rollouts paused' })"
                    >Pause all</GhostDropdownMenuItem
                  >
                  <GhostDropdownMenuItem
                    @select="toast({ title: 'Status link copied' })"
                    >Copy status link</GhostDropdownMenuItem
                  >
                  <GhostDropdownMenuSeparator decorative />
                  <GhostDropdownMenuItem
                    tone="danger"
                    @select="toast({ title: 'Rollouts stopped' })"
                    >Stop all</GhostDropdownMenuItem
                  >
                </GhostDropdownMenuContent>
              </GhostDropdownMenu>
            </div>
          </template>
          <ul class="overview-list" role="list">
            <li v-for="item in rollouts" :key="item.project">
              <div class="overview-rollout">
                <span>{{ item.project }}</span>
                <GhostBadge :tone="item.tone" variant="soft" size="sm">{{
                  item.status
                }}</GhostBadge>
              </div>
              <GhostProgress
                :label="`${item.project} rollout`"
                :value="item.percent"
                :tone="item.tone"
                size="sm"
              />
            </li>
          </ul>
        </GhostCard>
        <GhostCard>
          <template #header>
            <h2>checkout-api team</h2>
          </template>
          <div role="log" aria-label="Messages">
            <ol class="overview-list" role="list">
              <li v-for="message in messages" :key="message.id">
                <GhostChatMessage :side="message.mine ? 'end' : 'start'">
                  <template #header>
                    <span>{{ message.author }}</span>
                  </template>
                  {{ message.text }}
                </GhostChatMessage>
              </li>
            </ol>
          </div>
          <template #footer>
            <form class="overview-reply" @submit.prevent="send">
              <GhostInput
                v-model="reply"
                aria-label="Message"
                placeholder="Write a message"
                block
              />
              <GhostButton type="submit" variant="soft">Send</GhostButton>
            </form>
          </template>
        </GhostCard>
      </div>

      <GhostCard>
        <template #header>
          <h2>Release days</h2>
        </template>
        <GhostCalendar v-model="selectedDay" :today="today">
          <GhostCalendarHeader>
            <GhostCalendarPrevButton />
            <GhostCalendarHeading />
            <GhostCalendarNextButton />
          </GhostCalendarHeader>
          <GhostCalendarGrid />
        </GhostCalendar>
        <template #footer>
          <p class="overview-card__note" role="status">{{ release }}</p>
        </template>
      </GhostCard>

      <GhostCard>
        <template #header>
          <h2>Activity</h2>
        </template>
        <ol class="overview-list" role="list">
          <li v-for="event in activity" :key="event.id" class="overview-event">
            <GhostAvatar :name="event.actor" size="sm" aria-hidden="true" />
            <p>
              <strong>{{ event.actor }}</strong> {{ event.text }}
              <time :datetime="event.at">{{ event.time }}</time>
            </p>
            <GhostBadge :tone="event.tone" variant="soft" size="sm">{{
              event.tag
            }}</GhostBadge>
          </li>
        </ol>
      </GhostCard>
    </div>
  </div>
</template>

<style scoped>
/* The layout follows the width of this box, not of the window. */
.overview {
  container: overview / inline-size;
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.overview__bar,
.overview-card__header,
.overview-rollout {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.overview__bar p,
.overview-card__note {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.overview h2 {
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.overview__stats,
.overview__grid,
.overview__stack {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.overview__stats,
.overview-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.overview__stack {
  align-content: start;
}

.overview__stats > li {
  display: grid;
}

.overview-stat {
  --ghost-sparkline-height: 2rem;
  --ghost-sparkline-width: 100%;
}

.overview-stat__label,
.overview-stat__value,
.overview-stat__trend {
  display: block;
}

.overview-stat__label {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.overview-stat__value {
  font-size: var(--ghost-type-size-2xl);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.overview-stat__trend {
  margin-block: var(--ghost-space-stack-sm);
}

.overview-list {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.overview-rollout {
  margin-block-end: var(--ghost-space-stack-sm);
}

.overview-event {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.overview-event time {
  color: var(--ghost-text-muted);
  font-variant-numeric: tabular-nums;
}

.overview-reply {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr) auto;
}

/* In the dialog, which opens in <body>. */
.overview-deploy,
.overview-deploy__field {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.overview-deploy {
  gap: var(--ghost-space-stack-lg);
}

.overview-deploy__field {
  font-size: var(--ghost-type-size-sm);
}

.overview-deploy__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: end;
}

/* A phone with twice the text size: the badge goes below the text. */
@container overview (max-width: 15rem) {
  .overview-event {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .overview-event :deep(.ghost-badge) {
    grid-column: 2;
    justify-self: start;
  }
}

@container overview (min-width: 32rem) {
  .overview__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container overview (min-width: 56rem) {
  .overview__stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .overview__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .overview__traffic {
    grid-column: span 2;
  }
}
</style>
