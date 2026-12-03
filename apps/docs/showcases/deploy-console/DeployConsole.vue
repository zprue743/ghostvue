<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
} from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteGroup,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteLabel,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteSeparator,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuLabel,
  GhostContextMenuSeparator,
  GhostContextMenuTrigger,
  GhostKbd,
  GhostMenubar,
  GhostMenubarContent,
  GhostMenubarItem,
  GhostMenubarMenu,
  GhostMenubarRadioGroup,
  GhostMenubarRadioItem,
  GhostMenubarSeparator,
  GhostMenubarTrigger,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
  useGhostToast,
  type GhostCommandPaletteCommandPayload,
  type GhostTreeValue,
} from '@ghostvue/themes'

import DeploymentDetail from './DeploymentDetail.vue'
import {
  canRun,
  deploymentStatusTones,
  initialDeployments,
  nextDeploymentId,
  productionFor,
  projects,
  slotLabel,
  workspaceName,
  type Deployment,
  type DeploymentAction,
  type DeploymentStatus,
  type DetailTab,
} from './deployments'
import './deploy-console.css'

const { toast } = useGhostToast()
const prefix = useId()
const frame = useTemplateRef<HTMLElement>('frame')

const deployments = shallowRef<readonly Deployment[]>(initialDeployments)
const selectedSlot = ref('checkout-api/production/us-east')
const expanded = ref<string[]>([...projects])
const tab = ref<DetailTab>('overview')
/*
 * Below the two-column width the service tree collapses behind the Services
 * button. CSS decides the width (a container query on the console), so this
 * flag only matters while the console is narrow.
 */
const treeOpen = ref(false)
const paletteOpen = ref(false)
const search = ref('')
const announcement = ref('')

const selected = computed(() =>
  deployments.value.find((entry) => entry.slot === selectedSlot.value),
)

function deploymentsOf(project: string): Deployment[] {
  return deployments.value.filter((entry) => entry.project === project)
}

const actionOrder = ['promote', 'rollback', 'redeploy'] as const

function actionsFor(entry: Deployment): DeploymentAction[] {
  return actionOrder.filter((action) =>
    canRun(deployments.value, entry, action),
  )
}

const selectedActions = computed(() =>
  selected.value ? actionsFor(selected.value) : [],
)

/** Visible action label for menus, which already name the deployment. */
const menuLabels = {
  promote: 'Promote to production',
  rollback: 'Roll back',
  redeploy: 'Redeploy',
} as const satisfies Record<DeploymentAction, string>

/** Palette label: the palette lists every deployment, so it names one. */
function paletteLabel(entry: Deployment, action: DeploymentAction): string {
  switch (action) {
    case 'promote':
      return `Promote ${entry.project} ${entry.release.version} to production`
    case 'rollback':
      return `Roll back ${entry.project} production to ${entry.previous?.version ?? ''}`
    case 'redeploy':
      return `Redeploy ${entry.project} ${entry.channel}`
  }
}

// ---------------------------------------------------------------------------
// Rollouts
// ---------------------------------------------------------------------------

/** Percent rolled out per slot while it is Building. */
const rollouts = ref<Record<string, number>>({})
const timers = new Map<string, ReturnType<typeof setInterval>>()
const ROLLOUT_STEP_MS = 600
const ROLLOUT_STEP_PERCENT = 20
const rolloutSteps = [
  'Build finished',
  'Starting instances',
  'Health check passed',
  'Shifting traffic',
  'Rollout complete',
] as const

function replace(slot: string, change: (entry: Deployment) => Deployment) {
  deployments.value = deployments.value.map((entry) =>
    entry.slot === slot ? change(entry) : entry,
  )
}

/** Clears the region first so a repeated message is announced again. */
async function announce(message: string): Promise<void> {
  announcement.value = ''
  await nextTick()
  announcement.value = message
}

/**
 * Advances a slot that was just set to Building in fixed steps, appending a
 * log line per step. `finish` gives the deployment its final status and
 * fields, and the polite status region then says it is done.
 */
function startRollout(
  slot: string,
  finish: (entry: Deployment) => Deployment,
  doneMessage: (entry: Deployment) => string,
): void {
  rollouts.value = { ...rollouts.value, [slot]: 0 }
  let step = 0
  const timer = setInterval(() => {
    const line = rolloutSteps[step] ?? 'Rollout complete'
    step += 1
    const percent = Math.min(100, step * ROLLOUT_STEP_PERCENT)
    replace(slot, (entry) => ({ ...entry, logs: [...entry.logs, line] }))
    if (percent < 100) {
      rollouts.value = { ...rollouts.value, [slot]: percent }
      return
    }
    clearInterval(timer)
    timers.delete(slot)
    rollouts.value = Object.fromEntries(
      Object.entries(rollouts.value).filter(([key]) => key !== slot),
    )
    replace(slot, finish)
    const done = deployments.value.find((entry) => entry.slot === slot)
    if (done) void announce(doneMessage(done))
  }, ROLLOUT_STEP_MS)
  timers.set(slot, timer)
}

function run(entry: Deployment, action: DeploymentAction): void {
  // Menus and the palette are built from the same rule, but the data can
  // change between rendering a command and choosing it.
  if (!canRun(deployments.value, entry, action)) return
  const building: DeploymentStatus = 'Building'
  if (action === 'promote') {
    const target = productionFor(deployments.value, entry)
    if (!target) return
    const release = entry.release
    replace(target.slot, (current) => ({
      ...current,
      id: nextDeploymentId(deployments.value),
      release,
      previous: current.serving ?? current.release,
      // The old release keeps serving until the rollout finishes.
      serving: current.serving ?? current.release,
      status: building,
      author: 'You',
      started: 'Just now',
      logs: [`Promoting ${release.version} from staging`],
    }))
    void announce(
      `Promoting ${entry.project} ${release.version} to ${slotLabel(target)}`,
    )
    startRollout(
      target.slot,
      (current) => ({ ...current, status: 'Live', serving: undefined }),
      (done) =>
        `${done.project} ${done.release.version} is live on ${slotLabel(done)}`,
    )
    return
  }
  if (action === 'rollback') {
    const previous = entry.previous
    if (!previous) return
    replace(entry.slot, (current) => ({
      ...current,
      status: building,
      serving: current.release,
      logs: [...current.logs, `Rolling back to ${previous.version}`],
    }))
    void announce(`Rolling back ${entry.project} to ${previous.version}`)
    startRollout(
      entry.slot,
      (current) => ({
        ...current,
        status: 'Rolled back',
        serving: previous,
        previous: undefined,
      }),
      (done) =>
        `${done.project} rolled back. ${previous.version} is serving ${slotLabel(done)}`,
    )
    return
  }
  replace(entry.slot, (current) => ({
    ...current,
    id: nextDeploymentId(deployments.value),
    status: building,
    author: 'You',
    started: 'Just now',
    logs: [`Redeploying ${current.release.version}`],
  }))
  void announce(`Redeploying ${entry.project} ${entry.channel}`)
  startRollout(
    entry.slot,
    (current) => ({ ...current, status: 'Live' }),
    (done) =>
      `${done.project} ${done.release.version} is live on ${slotLabel(done)}`,
  )
}

function runOnSelected(action: DeploymentAction): void {
  if (selected.value) run(selected.value, action)
}

onBeforeUnmount(() => {
  for (const timer of timers.values()) clearInterval(timer)
  timers.clear()
})

async function copyId(entry: Deployment | undefined): Promise<void> {
  if (!entry) return
  try {
    await navigator.clipboard.writeText(entry.id)
    toast({ title: 'Deployment ID copied', description: entry.id })
  } catch {
    toast({
      title: 'Could not copy',
      description: `The browser blocked the clipboard. The ID is ${entry.id}.`,
    })
  }
}

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

/**
 * Only deployment rows hold a selection; a project row just groups them.
 * The tree is controlled, so ignoring a project value keeps the current
 * deployment selected.
 */
function selectSlot(value: GhostTreeValue): void {
  if (typeof value !== 'string') return
  if (deployments.value.some((entry) => entry.slot === value))
    selectedSlot.value = value
}

function treeItemFor(slot: string): HTMLElement | null {
  return (
    frame.value?.querySelector<HTMLElement>(
      `[role="treeitem"][data-ghost-tree-value="${CSS.escape(slot)}"]`,
    ) ?? null
  )
}

/** Opens the tree (when narrow) with the slot's project expanded and in view. */
function revealSlot(slot: string): void {
  const entry = deployments.value.find((item) => item.slot === slot)
  if (!entry) return
  selectedSlot.value = slot
  treeOpen.value = true
  if (!expanded.value.includes(entry.project))
    expanded.value = [...expanded.value, entry.project]
}

async function focusServices(): Promise<void> {
  revealSlot(selectedSlot.value)
  await nextTick()
  treeItemFor(selectedSlot.value)?.focus()
}

function setAllExpanded(open: boolean): void {
  expanded.value = open ? [...projects] : []
}

// ---------------------------------------------------------------------------
// Command palette
// ---------------------------------------------------------------------------

interface PaletteCommand {
  id: string
  label: string
  hint?: string
  run: () => void
}

/** Slot to focus once the palette closes after a Go to command. */
let jumpTarget: string | undefined
/**
 * Set when Go > Command palette opens the palette. The menu item that
 * opened it is gone by then, so the palette would otherwise have nowhere to
 * return focus; the Go button is where the reader came from.
 */
let openedFromMenu = false

async function openPaletteFromMenu(): Promise<void> {
  // Let the menu close and hand focus back to the Go button first.
  await nextTick()
  openedFromMenu = true
  paletteOpen.value = true
}

const commandGroups = computed(() => {
  const goTo: PaletteCommand[] = deployments.value.map((entry) => ({
    id: `go:${entry.slot}`,
    label: `${entry.project} ${slotLabel(entry)}`,
    hint: entry.status,
    run: () => {
      revealSlot(entry.slot)
      jumpTarget = entry.slot
    },
  }))
  const actions: PaletteCommand[] = deployments.value.flatMap((entry) =>
    actionsFor(entry).map((action) => ({
      id: `${action}:${entry.slot}`,
      label: paletteLabel(entry, action),
      run: () => {
        run(entry, action)
      },
    })),
  )
  const view: PaletteCommand[] = (
    [
      ['overview', 'Show overview'],
      ['logs', 'Show logs'],
      ['settings', 'Show settings'],
    ] as const
  ).map(([value, label]) => ({
    id: `tab:${value}`,
    label,
    run: () => {
      tab.value = value
    },
  }))
  return [
    { id: 'actions', label: 'Actions', commands: actions },
    { id: 'go', label: 'Go to service', commands: goTo },
    { id: 'view', label: 'View', commands: view },
  ]
})

/** Every word of the query must appear in the label, in any order. */
const visibleGroups = computed(() => {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return commandGroups.value
    .map((group) => ({
      ...group,
      commands: group.commands.filter((command) => {
        const label = command.label.toLowerCase()
        return words.every((word) => label.includes(word))
      }),
    }))
    .filter((group) => group.commands.length > 0)
})

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  jumpTarget = undefined
  commandGroups.value
    .flatMap((group) => group.commands)
    .find((command) => command.id === id)
    ?.run()
}

/**
 * After a Go to command, focus lands on that service's tree row instead of
 * where the palette was opened, so Shift+F10 or the arrow keys act on it
 * next. Other commands fall back to the opener.
 */
function paletteReturnFocus(): HTMLElement | null {
  const slot = jumpTarget
  const fromMenu = openedFromMenu
  jumpTarget = undefined
  openedFromMenu = false
  if (slot) return treeItemFor(slot)
  return fromMenu ? document.getElementById(`${prefix}-go`) : null
}

/*
 * Ctrl/⌘+K opens the palette, but only while focus is inside this console.
 * The docs site binds the same keys to its search on `window` and does not
 * check `defaultPrevented`, so the console claims the press in the capture
 * phase, before any bubbling listener runs, and stops it there. Presses
 * outside the console reach the docs search unchanged.
 *
 * The palette and menus render in a layer on `<body>`, outside the console
 * element, and carry `deploy-console-layer`. A press inside them is also
 * the console's: it is swallowed so docs search never opens over the
 * console's own overlay.
 */
function onShortcut(event: KeyboardEvent): void {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.shiftKey ||
    !(event.ctrlKey || event.metaKey) ||
    event.key.toLowerCase() !== 'k'
  )
    return
  const target = event.target
  const root = frame.value
  if (!root || !(target instanceof Element)) return
  const inConsole = root.contains(target)
  if (!inConsole && !target.closest('.deploy-console-layer')) return
  event.preventDefault()
  event.stopPropagation()
  if (inConsole) paletteOpen.value = true
}

onMounted(() => {
  window.addEventListener('keydown', onShortcut, { capture: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onShortcut, { capture: true })
})

function tone(status: DeploymentStatus) {
  return deploymentStatusTones[status]
}

function setTab(value: string): void {
  if (value === 'overview' || value === 'logs' || value === 'settings')
    tab.value = value
}
</script>

<template>
  <section
    ref="frame"
    class="deploy-console"
    aria-labelledby="deploy-console-title"
  >
    <header class="deploy-console__heading">
      <div>
        <h2 id="deploy-console-title">Deploy console</h2>
        <p>{{ workspaceName }} · Promote, roll back and inspect services.</p>
      </div>
      <GhostCommandPalette
        v-model:open="paletteOpen"
        v-model:search="search"
        @command="onCommand"
      >
        <GhostCommandPaletteTrigger
          :as="GhostButton"
          variant="outline"
          size="sm"
          aria-keyshortcuts="Control+K Meta+K"
        >
          Commands
          <GhostKbd size="sm" :keys="['mod', 'k']" />
        </GhostCommandPaletteTrigger>
        <GhostCommandPaletteOverlay />
        <GhostCommandPaletteContent
          class="deploy-console-layer deploy-palette"
          :return-focus="paletteReturnFocus"
        >
          <GhostCommandPaletteTitle>Deploy commands</GhostCommandPaletteTitle>
          <GhostCommandPaletteInput placeholder="Search services and actions" />
          <GhostCommandPaletteList class="deploy-palette__list">
            <template v-for="(group, index) in visibleGroups" :key="group.id">
              <GhostCommandPaletteSeparator v-if="index > 0" />
              <GhostCommandPaletteGroup>
                <GhostCommandPaletteLabel>{{
                  group.label
                }}</GhostCommandPaletteLabel>
                <GhostCommandPaletteItem
                  v-for="command in group.commands"
                  :id="command.id"
                  :key="command.id"
                  :text-value="command.label"
                >
                  <span class="deploy-palette__label">{{ command.label }}</span>
                  <span v-if="command.hint" class="deploy-palette__hint">{{
                    command.hint
                  }}</span>
                </GhostCommandPaletteItem>
              </GhostCommandPaletteGroup>
            </template>
            <GhostCommandPaletteEmpty
              >No services or actions match. Try a project name such as
              checkout-api.</GhostCommandPaletteEmpty
            >
          </GhostCommandPaletteList>
          <div class="deploy-palette__footer">
            <span><GhostKbd keys="up" /> <GhostKbd keys="down" /> to move</span>
            <span><GhostKbd keys="enter" /> to run</span>
            <span><GhostKbd keys="esc" /> to close</span>
          </div>
        </GhostCommandPaletteContent>
      </GhostCommandPalette>
    </header>

    <div class="deploy-console__bar">
      <GhostMenubar class="deploy-menubar" aria-label="Console">
        <GhostMenubarMenu>
          <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm"
            >Deployment</GhostMenubarTrigger
          >
          <GhostMenubarContent
            class="deploy-console-layer"
            aria-label="Deployment"
            :offset="6"
          >
            <GhostMenubarItem
              :disabled="!selectedActions.includes('promote')"
              @select="runOnSelected('promote')"
              >Promote to production</GhostMenubarItem
            >
            <GhostMenubarItem
              :disabled="!selectedActions.includes('rollback')"
              @select="runOnSelected('rollback')"
              >Roll back</GhostMenubarItem
            >
            <GhostMenubarItem
              :disabled="!selectedActions.includes('redeploy')"
              @select="runOnSelected('redeploy')"
              >Redeploy</GhostMenubarItem
            >
            <GhostMenubarSeparator decorative />
            <GhostMenubarItem @select="copyId(selected)"
              >Copy deployment ID</GhostMenubarItem
            >
          </GhostMenubarContent>
        </GhostMenubarMenu>
        <GhostMenubarMenu>
          <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm"
            >View</GhostMenubarTrigger
          >
          <GhostMenubarContent
            class="deploy-console-layer"
            aria-label="View"
            :offset="6"
          >
            <GhostMenubarRadioGroup
              :model-value="tab"
              @update:model-value="setTab"
            >
              <GhostMenubarRadioItem value="overview">
                <span class="deploy-menu__indicator" aria-hidden="true">{{
                  tab === 'overview' ? '●' : ''
                }}</span>
                Overview
              </GhostMenubarRadioItem>
              <GhostMenubarRadioItem value="logs">
                <span class="deploy-menu__indicator" aria-hidden="true">{{
                  tab === 'logs' ? '●' : ''
                }}</span>
                Logs
              </GhostMenubarRadioItem>
              <GhostMenubarRadioItem value="settings">
                <span class="deploy-menu__indicator" aria-hidden="true">{{
                  tab === 'settings' ? '●' : ''
                }}</span>
                Settings
              </GhostMenubarRadioItem>
            </GhostMenubarRadioGroup>
            <GhostMenubarSeparator decorative />
            <GhostMenubarItem @select="setAllExpanded(true)"
              >Expand all services</GhostMenubarItem
            >
            <GhostMenubarItem @select="setAllExpanded(false)"
              >Collapse all services</GhostMenubarItem
            >
          </GhostMenubarContent>
        </GhostMenubarMenu>
        <GhostMenubarMenu>
          <GhostMenubarTrigger
            :id="`${prefix}-go`"
            :as="GhostButton"
            variant="ghost"
            size="sm"
            >Go</GhostMenubarTrigger
          >
          <GhostMenubarContent
            class="deploy-console-layer"
            aria-label="Go"
            :offset="6"
          >
            <GhostMenubarItem
              aria-haspopup="dialog"
              @select="openPaletteFromMenu"
            >
              <span class="deploy-menu__label">Command palette…</span>
              <GhostKbd size="sm" :keys="['mod', 'k']" />
            </GhostMenubarItem>
            <GhostMenubarItem @select="focusServices"
              >Services</GhostMenubarItem
            >
          </GhostMenubarContent>
        </GhostMenubarMenu>
      </GhostMenubar>
      <GhostButton
        class="deploy-console__services-toggle"
        variant="outline"
        tone="neutral"
        size="sm"
        :aria-expanded="treeOpen"
        :aria-controls="`${prefix}-services`"
        @click="treeOpen = !treeOpen"
        >Services</GhostButton
      >
    </div>

    <div class="deploy-console__body">
      <div
        :id="`${prefix}-services`"
        class="deploy-console__services"
        :data-open="treeOpen"
      >
        <!--
          Each deployment row is its own context-menu target: the trigger
          renders as the tree item, so the row keeps the tree's single roving
          tab stop and Shift+F10 or the Menu key opens the menu on the
          focused row, with focus returning to it on close.
        -->
        <GhostTree
          v-model:expanded="expanded"
          class="deploy-tree"
          aria-label="Services"
          :model-value="selectedSlot"
          :expand-on-click="true"
          @update:model-value="selectSlot"
        >
          <GhostTreeItem
            v-for="project in projects"
            :key="project"
            :value="project"
          >
            <template #default="{ expanded: open }">
              <GhostTreeTrigger>
                <span
                  class="deploy-tree__chevron"
                  :data-open="open"
                  aria-hidden="true"
                  >›</span
                >
                <span class="deploy-tree__project">{{ project }}</span>
              </GhostTreeTrigger>
              <GhostTreeGroup>
                <GhostContextMenu
                  v-for="entry in deploymentsOf(project)"
                  :key="entry.slot"
                >
                  <GhostContextMenuTrigger
                    :as="GhostTreeItem"
                    :value="entry.slot"
                    class="deploy-tree__deployment"
                  >
                    <GhostTreeTrigger>
                      <span class="deploy-tree__slot">{{
                        slotLabel(entry)
                      }}</span>
                      <GhostBadge
                        :tone="tone(entry.status)"
                        variant="soft"
                        size="sm"
                        >{{ entry.status }}</GhostBadge
                      >
                    </GhostTreeTrigger>
                  </GhostContextMenuTrigger>
                  <GhostContextMenuContent
                    class="deploy-console-layer"
                    :aria-label="`Actions for ${entry.project} ${slotLabel(entry)}`"
                  >
                    <GhostContextMenuLabel
                      >{{ entry.project }}
                      {{ slotLabel(entry) }}</GhostContextMenuLabel
                    >
                    <GhostContextMenuSeparator decorative />
                    <GhostContextMenuItem
                      v-for="action in actionsFor(entry)"
                      :key="action"
                      @select="run(entry, action)"
                      >{{ menuLabels[action] }}</GhostContextMenuItem
                    >
                    <GhostContextMenuItem
                      @select="
                        () => {
                          selectedSlot = entry.slot
                          tab = 'logs'
                        }
                      "
                      >View logs</GhostContextMenuItem
                    >
                    <GhostContextMenuItem @select="copyId(entry)"
                      >Copy deployment ID</GhostContextMenuItem
                    >
                  </GhostContextMenuContent>
                </GhostContextMenu>
              </GhostTreeGroup>
            </template>
          </GhostTreeItem>
        </GhostTree>
      </div>

      <DeploymentDetail
        v-if="selected"
        v-model:tab="tab"
        class="deploy-console__detail"
        :deployment="selected"
        :progress="rollouts[selected.slot]"
        :actions="selectedActions"
        @run="runOnSelected"
        @copy-id="copyId(selected)"
      />
    </div>

    <!-- Polite: rollout start and completion wait for the reader to pause. -->
    <p class="deploy-visually-hidden" role="status">{{ announcement }}</p>
  </section>
</template>
