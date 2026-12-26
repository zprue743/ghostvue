<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  getFormErrorBridge,
  type GhostFormSummaryHandle,
} from './control-error-bridge'
import { logGhostCode } from './dev-codes'
import {
  compareDocumentOrder,
  fieldsForPath,
  findFieldTarget,
  findLinkTarget,
} from './form-field-target'
import { useConfigMessages } from './ghost-config-provider'
import { ghostFormContextKey } from './ghost-form'
import type {
  GhostFormErrorSummaryExposed,
  GhostFormErrorSummaryHeadingLevel,
  GhostFormErrorSummaryItem,
  GhostFormErrorSummaryMessages,
  GhostFormErrorSummarySelectPayload,
  GhostFormErrorSummarySlotProps,
} from './ghost-form-error-summary'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      headingLevel?: GhostFormErrorSummaryHeadingLevel
      focusOnSubmit?: boolean
      messages?: Partial<GhostFormErrorSummaryMessages> | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'onSelect'>
  >(),
  {
    headingLevel: 2,
    focusOnSubmit: true,
    messages: undefined,
  },
)

const emit = defineEmits<{
  select: [payload: GhostFormErrorSummarySelectPayload]
}>()

defineSlots<{
  default?: (props: GhostFormErrorSummarySlotProps) => unknown
}>()

const context = inject(ghostFormContextKey, null)
if (!context) {
  throw new Error('GhostFormErrorSummary must be used inside GhostForm')
}
const bridge = getFormErrorBridge(context)

const attrs = useAttrs()
const instance = getCurrentInstance()
const element = useTemplateRef<HTMLElement>('element')
const titleId = useGhostId('ghost-form-error-summary-title')

/** The entries without links, which is all that can be known before mount. */
function readItems(): GhostFormErrorSummaryItem[] {
  if (!bridge) return []
  const items: GhostFormErrorSummaryItem[] = bridge
    .formErrors()
    .map((message) => ({
      path: null,
      message,
      messages: [message],
      href: undefined,
    }))
  if (bridge.hasSubmitted()) {
    for (const [path, messages] of Object.entries(bridge.fieldErrors())) {
      const [message = ''] = messages
      items.push({ path, message, messages, href: undefined })
    }
  }
  // GhostFieldError shows nothing for a blank message either.
  return items.filter((item) => item.message.trim())
}

/** Turns entries with an enabled, mounted control into links. */
function linkItems(
  items: readonly GhostFormErrorSummaryItem[],
): GhostFormErrorSummaryItem[] {
  const fields = bridge?.fields() ?? []
  const linked: { item: GhostFormErrorSummaryItem; target: HTMLElement }[] = []
  const rest: GhostFormErrorSummaryItem[] = []
  for (const item of items) {
    const matches = item.path === null ? [] : fieldsForPath(fields, item.path)
    const [first] = matches
      .flatMap(({ handle }) => {
        const target = findLinkTarget(handle)
        return target ? [{ target, id: target.id || handle.controlId() }] : []
      })
      .sort((a, b) => compareDocumentOrder(a.target, b.target))
    if (first) {
      linked.push({
        item: { ...item, href: `#${first.id}` },
        target: first.target,
      })
    } else {
      rest.push(item)
    }
  }
  linked.sort((a, b) => compareDocumentOrder(a.target, b.target))
  return [
    ...rest.filter((item) => item.path === null),
    ...linked.map(({ item }) => item),
    ...rest.filter((item) => item.path !== null),
  ]
}

const items = shallowRef<readonly GhostFormErrorSummaryItem[]>(readItems())

function focusItem(path: string): boolean {
  const targets = fieldsForPath(bridge?.fields() ?? [], path)
    .flatMap(({ handle }) => findFieldTarget(handle) ?? [])
    .sort(compareDocumentOrder)
  targets[0]?.focus()
  return targets.length > 0
}

function focus(options?: FocusOptions): void {
  element.value?.focus(options)
}

// Announcements. A message that a field shows is an alert there already.
const announcement = shallowRef<readonly string[]>([])
let pending: string[] = []

function messageKey(item: GhostFormErrorSummaryItem): string {
  return JSON.stringify([item.path, item.message])
}

function isShownByField(item: GhostFormErrorSummaryItem): boolean {
  return (bridge?.fields() ?? []).some(
    ({ path, handle }) => path === item.path && !handle.hidesErrors(),
  )
}

// What is there on page load is part of the page and not news.
let knownKeys = new Set(items.value.map(messageKey))

function queueNewMessages(next: readonly GhostFormErrorSummaryItem[]): void {
  const keys = new Set(next.map(messageKey))
  const current = new Set(next.map((item) => item.message))
  pending = pending.filter((message) => current.has(message))
  if (announcement.value.some((message) => !current.has(message))) {
    announcement.value = []
  }
  for (const item of next) {
    if (!knownKeys.has(messageKey(item)) && !isShownByField(item)) {
      pending.push(item.message)
    }
  }
  knownKeys = keys
}

/** Speaks what is queued, unless a submit still decides where focus goes. */
function announcePending(): void {
  if (pending.length === 0 || bridge?.isAttempting()) return
  // One summary speaks for all of them.
  if (bridge?.summaries()[0] === handle) announcement.value = pending
  pending = []
}

const handle: GhostFormSummaryHandle = {
  element: () => element.value,
  focusOnSubmit: () => props.focusOnSubmit,
  silence() {
    pending = []
  },
}

/** The entry link that has focus, found again by its address. */
function focusedLink(): HTMLElement | null {
  const root = element.value
  const active = root?.ownerDocument.activeElement as HTMLElement | null
  return active !== root && root?.contains(active) ? active : null
}

async function refresh(): Promise<void> {
  const link = focusedLink()
  const href = link?.closest('a')?.getAttribute('href')
  const path = items.value.find((item) => item.href && item.href === href)?.path
  const next = linkItems(readItems())
  items.value = next
  queueNewMessages(next)
  await nextTick()
  if (link) {
    // The browser drops focus when its element goes or moves. Someone who moved
    // on meanwhile keeps their place.
    const active = document.activeElement
    if (!active || active === document.body) {
      if (link.isConnected) link.focus()
      else if (element.value) element.value.focus()
      else if (path) focusItem(path)
    }
  }
  announcePending()
}

if (bridge) {
  watch(
    () => [
      bridge.formErrors(),
      bridge.fieldErrors(),
      bridge.hasSubmitted(),
      ...bridge.fields().flatMap((field) => [field, field.handle.disabled()]),
    ],
    refresh,
    { flush: 'post' },
  )
  watch(() => bridge.isAttempting(), announcePending, { flush: 'post' })
  // Fields do not report a control that comes, goes, moves or gets enabled.
  watch(element, (root, _previous, onCleanup) => {
    const form = root?.closest('form')
    if (!form) return
    const observer = new MutationObserver(() => {
      const next = linkItems(readItems())
      const isSame = next.every(
        ({ path, href }, index) =>
          path === items.value[index]?.path && href === items.value[index].href,
      )
      if (!isSame) void refresh()
    })
    observer.observe(form, {
      childList: true,
      subtree: true,
      attributeFilter: ['disabled', 'aria-disabled'],
    })
    onCleanup(() => {
      observer.disconnect()
    })
  })
  let unregister: (() => void) | undefined
  onMounted(() => {
    unregister = bridge.registerSummary(handle)
    void refresh()
  })
  onBeforeUnmount(() => unregister?.())
} else if (process.env.NODE_ENV !== 'production') {
  logGhostCode('GHOST173')
}

const configMessages = useConfigMessages(
  'formErrorSummary',
  () => props.messages,
)
const heading = computed(
  () =>
    configMessages.value?.title?.(items.value.length) ?? 'There is a problem',
)

/** Without a listener nothing could happen, so such an entry is plain text. */
function hasSelectListener(): boolean {
  return Boolean(instance?.vnode.props?.['onSelect'])
}

async function activate(
  event: MouseEvent,
  item: GhostFormErrorSummaryItem,
): Promise<void> {
  if (item.path === null) return
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  // The form keeps the address: no hash and no router navigation.
  event.preventDefault()
  let isPrevented = false as boolean
  emit('select', {
    item,
    preventDefault() {
      isPrevented = true
    },
  })
  if (isPrevented) return
  await nextTick()
  if (!focusItem(item.path) && process.env.NODE_ENV !== 'production') {
    logGhostCode('GHOST174', { path: item.path })
  }
}

defineExpose<GhostFormErrorSummaryExposed>({
  get element() {
    return element.value
  },
  focus,
  focusItem,
})
</script>

<template>
  <div
    v-if="items.length"
    v-bind="attrs"
    ref="element"
    class="ghost-form-error-summary"
    role="group"
    tabindex="-1"
    :aria-labelledby="titleId"
    data-part="root"
    @focusin="announcement = []"
  >
    <component :is="`h${headingLevel}`" :id="titleId" data-part="title">{{
      heading
    }}</component>
    <slot :items="items" :focus-item="focusItem">
      <ul data-part="list" role="list">
        <li
          v-for="(item, index) in items"
          :key="item.path === null ? index : `path:${item.path}`"
          data-part="item"
        >
          <a
            v-if="item.href"
            :href="item.href"
            data-part="link"
            @click="activate($event, item)"
            >{{ item.message }}</a
          >
          <button
            v-else-if="item.path !== null && hasSelectListener()"
            type="button"
            data-part="link"
            @click="activate($event, item)"
          >
            {{ item.message }}
          </button>
          <template v-else>{{ item.message }}</template>
        </li>
      </ul>
    </slot>
    <GhostVisuallyHidden as="div" role="alert">
      <p v-for="(message, index) in announcement" :key="index">{{ message }}</p>
    </GhostVisuallyHidden>
  </div>
</template>
