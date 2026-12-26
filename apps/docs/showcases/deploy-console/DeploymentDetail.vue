<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostProgress,
  GhostScrollArea,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/themes'

import {
  deploymentStatusTones,
  projectSettings,
  slotLabel,
  type Deployment,
  type DeploymentAction,
  type DetailTab,
} from './deployments'

const props = defineProps<{
  deployment: Deployment
  /** Rollout percentage while the deployment is Building. */
  progress: number | undefined
  /** Actions that apply now, in the order the buttons show them. */
  actions: readonly DeploymentAction[]
}>()

const tab = defineModel<DetailTab>('tab', { required: true })

const emit = defineEmits<{
  run: [action: DeploymentAction]
  copyId: []
}>()

const headingId = useId()

const actionLabels = {
  promote: 'Promote to production',
  rollback: 'Roll back',
  redeploy: 'Redeploy',
} as const satisfies Record<DeploymentAction, string>

const heading = useTemplateRef<HTMLElement>('heading')
const actionRow = useTemplateRef<HTMLElement>('actionRow')

/*
 * An action that has started, here or by someone else, no longer applies, so
 * its button goes away. Focus then moves to the name of the service instead of
 * falling back to the page.
 */
watch(
  () => props.actions,
  async () => {
    if (!actionRow.value?.contains(document.activeElement)) return
    await nextTick()
    if (document.activeElement === document.body) heading.value?.focus()
  },
)

const settings = computed(() => projectSettings[props.deployment.project])

/**
 * What serves traffic on this slot: an explicit `serving` release (during a
 * rollout or after a rollback), else the release itself once it is Live.
 * A Queued or Failed deployment serves nothing yet.
 */
const serving = computed(
  () =>
    props.deployment.serving ??
    (props.deployment.status === 'Live' ? props.deployment.release : undefined),
)
</script>

<template>
  <section class="deploy-detail" :aria-labelledby="headingId">
    <header class="deploy-detail__header">
      <div class="deploy-detail__title">
        <h3 :id="headingId" ref="heading" tabindex="-1">
          {{ deployment.project }}
          <span class="deploy-detail__slot">{{ slotLabel(deployment) }}</span>
        </h3>
        <GhostBadge
          :tone="deploymentStatusTones[deployment.status]"
          variant="soft"
          size="sm"
          >{{ deployment.status }}</GhostBadge
        >
      </div>
      <div class="deploy-detail__id">
        <code>{{ deployment.id }}</code>
        <!--
          Icon-only button: the name carries the action, and the tooltip
          shows the same words to sighted pointer and keyboard users.
        -->
        <GhostTooltip>
          <GhostTooltipTrigger
            :as="GhostButton"
            variant="ghost"
            tone="neutral"
            size="sm"
            icon-only
            aria-label="Copy deployment ID"
            @click="emit('copyId')"
          >
            <svg
              data-part="icon"
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            >
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
              <path
                d="M10.5 3.5v-1a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1"
              />
            </svg>
          </GhostTooltipTrigger>
          <GhostTooltipContent placement="top" :offset="6"
            >Copy deployment ID</GhostTooltipContent
          >
        </GhostTooltip>
      </div>
    </header>

    <!--
      While a rollout runs, the bar sits above the tabs so it stays in view
      on every tab. Completion is announced by the console's polite status
      region, not by the bar, so the reader hears one message.
    -->
    <div v-if="progress !== undefined" class="deploy-detail__progress">
      <GhostProgress
        :label="`Rolling out ${deployment.release.version} to ${slotLabel(deployment)}`"
        :value="progress"
        :max="100"
        :value-text="`${String(progress)}% rolled out`"
      />
      <span class="deploy-detail__progress-text" aria-hidden="true"
        >{{ progress }}% rolled out</span
      >
    </div>

    <GhostTabs v-model="tab">
      <div class="deploy-detail__tabs">
        <GhostTabsList aria-label="Deployment">
          <GhostTabsTrigger value="overview">Overview</GhostTabsTrigger>
          <GhostTabsTrigger value="logs">Logs</GhostTabsTrigger>
          <GhostTabsTrigger value="settings">Settings</GhostTabsTrigger>
        </GhostTabsList>

        <GhostTabsContent value="overview" class="deploy-detail__panel">
          <dl class="deploy-facts">
            <div>
              <dt>Release</dt>
              <dd>
                {{ deployment.release.version }}
                <code>{{ deployment.release.commit }}</code>
              </dd>
            </div>
            <div>
              <dt>Serving</dt>
              <dd v-if="serving">
                {{ serving.version }}
                <code>{{ serving.commit }}</code>
              </dd>
              <dd v-else>Nothing yet</dd>
            </div>
            <div>
              <dt>Previous release</dt>
              <dd>{{ deployment.previous?.version ?? 'None kept' }}</dd>
            </div>
            <div>
              <dt>Channel</dt>
              <dd>{{ deployment.channel }}</dd>
            </div>
            <div>
              <dt>Region</dt>
              <dd>{{ deployment.region }}</dd>
            </div>
            <div>
              <dt>Started</dt>
              <dd>{{ deployment.started }} by {{ deployment.author }}</dd>
            </div>
          </dl>
          <div
            v-if="actions.length"
            ref="actionRow"
            class="deploy-detail__actions"
          >
            <GhostButton
              v-for="action in actions"
              :key="action"
              :variant="action === 'promote' ? 'solid' : 'outline'"
              size="sm"
              @click="emit('run', action)"
              >{{ actionLabels[action] }}</GhostButton
            >
          </div>
        </GhostTabsContent>

        <GhostTabsContent value="logs" class="deploy-detail__panel">
          <!-- No focusable content inside, so the area is its own named tab stop. -->
          <GhostScrollArea
            :label="`Logs for ${deployment.id}`"
            class="deploy-logs"
          >
            <ol class="deploy-logs__list">
              <li v-for="(line, index) in deployment.logs" :key="index">
                {{ line }}
              </li>
            </ol>
          </GhostScrollArea>
        </GhostTabsContent>

        <GhostTabsContent value="settings" class="deploy-detail__panel">
          <dl v-if="settings" class="deploy-facts">
            <div>
              <dt>Build command</dt>
              <dd>
                <code>{{ settings.buildCommand }}</code>
              </dd>
            </div>
            <div>
              <dt>Health check</dt>
              <dd>
                <code>{{ settings.healthCheck }}</code>
              </dd>
            </div>
            <div>
              <dt>Rollback window</dt>
              <dd>{{ settings.rollbackWindow }}</dd>
            </div>
          </dl>
          <p class="deploy-detail__note">
            Settings apply to every channel of {{ deployment.project }}. This
            sample shows them read-only.
          </p>
        </GhostTabsContent>
      </div>
    </GhostTabs>
  </section>
</template>
