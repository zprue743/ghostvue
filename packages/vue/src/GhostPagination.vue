<script setup lang="ts">
import {
  computed,
  onBeforeUpdate,
  onUpdated,
  toRefs,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { useConfigField, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostLinkElement } from './ghost-link'
import type {
  GhostPaginationControlProps,
  GhostPaginationExposed,
  GhostPaginationMessages,
} from './ghost-pagination'
import { plainLinkHost, resolvePlainLink } from './plain-link'
import { useGhostPagination } from './use-ghost-pagination'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      modelValue?: number | undefined
      defaultPage?: number
      pageCount: number
      siblingCount?: number
      boundaryCount?: number
      showEdges?: boolean
      disabled?: boolean
      /** Built-in names. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. */
      messages?: Partial<GhostPaginationMessages> | undefined
      ariaLabel?: string | undefined
      getPageLabel?: ((page: number) => string) | undefined
      /** Address of a page. When set, every control is a link instead of a button and emits nothing. */
      getPageHref?: ((page: number) => string) | undefined
      previousLabel?: string | undefined
      nextLabel?: string | undefined
      firstLabel?: string | undefined
      lastLabel?: string | undefined
      ellipsisLabel?: string | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    modelValue: undefined,
    defaultPage: 1,
    siblingCount: 1,
    boundaryCount: 1,
    showEdges: true,
    disabled: false,
    messages: undefined,
    ariaLabel: undefined,
    getPageLabel: undefined,
    getPageHref: undefined,
    previousLabel: undefined,
    nextLabel: undefined,
    firstLabel: undefined,
    lastLabel: undefined,
    ellipsisLabel: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [page: number]
}>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const list = useTemplateRef<HTMLUListElement>('list')

// The older single-string props are the more specific choice, so they win.
const messages = useConfigMessages('pagination', () => props.messages)

const {
  page,
  pageCount,
  range,
  rootProps,
  listProps,
  firstProps,
  previousProps,
  nextProps,
  lastProps,
  pageButtonProps,
  ellipsisMarkerProps,
} = useGhostPagination({
  ...toRefs(props),
  ariaLabel: () => props.ariaLabel ?? messages.value?.label,
  getPageLabel: () => props.getPageLabel ?? messages.value?.page,
  previousLabel: () => props.previousLabel ?? messages.value?.previous,
  nextLabel: () => props.nextLabel ?? messages.value?.next,
  firstLabel: () => props.firstLabel ?? messages.value?.first,
  lastLabel: () => props.lastLabel ?? messages.value?.last,
  ellipsisLabel: () => props.ellipsisLabel ?? messages.value?.ellipsis,
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})

const showEdges = computed(() => props.showEdges)

const resolveLink = useConfigField('resolveLink')

/** The button of a control, or its link when the app gives pages an address. */
function control(
  button: GhostPaginationControlProps,
  target: number,
): { as: GhostLinkElement | 'button'; attrs: Record<string, unknown> } {
  if (!props.getPageHref) return { as: 'button', attrs: { ...button } }
  const link = {
    'data-part': button['data-part'],
    'data-disabled': button['data-disabled'],
    'aria-label': button['aria-label'],
    'aria-current': button['aria-current'],
  }
  if (link['data-disabled'] === undefined) {
    const attrs = { ...link, href: props.getPageHref(target) }
    return plainLinkHost(attrs, resolvePlainLink(attrs, resolveLink.value))
  }
  // Nowhere to go: no address, so the role and the tab stop are stated.
  return {
    as: 'a',
    attrs: {
      ...link,
      role: 'link',
      'aria-disabled': 'true',
      tabindex: props.disabled ? -1 : 0,
    },
  }
}

const first = computed(() => control(firstProps.value, 1))
const previous = computed(() => control(previousProps.value, page.value - 1))
const next = computed(() => control(nextProps.value, page.value + 1))
const last = computed(() => control(lastProps.value, pageCount.value))
const entries = computed(() =>
  range.value.map((entry) =>
    entry.type === 'page'
      ? { ...entry, control: control(pageButtonProps(entry.page), entry.page) }
      : entry,
  ),
)

const navBindings = computed(() => {
  const rootBase = rootProps.value
  const extraClass = attrs.class
  return {
    ...attrs,
    ...rootBase,
    class: extraClass ? [rootBase.class, extraClass] : rootBase.class,
  }
})

function focusCurrentOrFirst(options?: FocusOptions): void {
  // A disabled link can still take focus, unlike a disabled button.
  if (props.disabled) return
  const target =
    list.value?.querySelector<HTMLElement>('[aria-current="page"]') ??
    list.value?.querySelector<HTMLElement>('[aria-label]')
  target?.focus(options)
}

/*
 * A control loses focus when the pagination is disabled, usually while a page
 * loads, and when a render removes its button. Focus then falls to the page, so
 * give it back: to the same control once it is enabled again, or to the current
 * page if the button is gone. Focus that moved elsewhere in the meantime wins.
 */
let lostControl: HTMLElement | undefined

function forgetLostControl(): void {
  lostControl = undefined
}

onBeforeUpdate(() => {
  const active = document.activeElement
  if (active instanceof HTMLElement && list.value?.contains(active)) {
    lostControl = active
  }
})

onUpdated(() => {
  if (!lostControl) return
  if (props.disabled) {
    // Removes itself at the next focus, wherever that is.
    document.addEventListener('focusin', forgetLostControl, { once: true })
    return
  }
  if (document.activeElement === document.body) {
    if (lostControl.isConnected) lostControl.focus({ preventScroll: true })
    else focusCurrentOrFirst({ preventScroll: true })
  }
  forgetLostControl()
})

defineSlots<{
  first(): unknown
  previous(): unknown
  next(): unknown
  last(): unknown
  page(props: { page: number; current: boolean }): unknown
  ellipsis(props: { placement: 'start' | 'end' }): unknown
}>()

defineExpose<GhostPaginationExposed>({
  get element() {
    return root.value
  },
  focus: focusCurrentOrFirst,
  blur() {
    const active = list.value?.querySelector(':focus')
    if (active instanceof HTMLElement) active.blur()
    root.value?.blur()
  },
})
</script>

<template>
  <nav ref="root" v-bind="navBindings">
    <ul ref="list" v-bind="listProps">
      <li v-if="showEdges" data-part="item" role="listitem">
        <component :is="first.as" v-bind="first.attrs">
          <slot name="first">«</slot>
        </component>
      </li>
      <li data-part="item" role="listitem">
        <component :is="previous.as" v-bind="previous.attrs">
          <slot name="previous">‹</slot>
        </component>
      </li>
      <template
        v-for="entry in entries"
        :key="
          entry.type === 'page'
            ? `page-${entry.page}`
            : `ellipsis-${entry.placement}`
        "
      >
        <li v-if="entry.type === 'ellipsis'" data-part="item" role="listitem">
          <span v-bind="ellipsisMarkerProps">
            <slot name="ellipsis" :placement="entry.placement">
              <span aria-hidden="true">…</span>
            </slot>
          </span>
        </li>
        <li v-else data-part="item" role="listitem">
          <component :is="entry.control.as" v-bind="entry.control.attrs">
            <slot name="page" :page="entry.page" :current="entry.page === page">
              {{ entry.page }}
            </slot>
          </component>
        </li>
      </template>
      <li data-part="item" role="listitem">
        <component :is="next.as" v-bind="next.attrs">
          <slot name="next">›</slot>
        </component>
      </li>
      <li v-if="showEdges" data-part="item" role="listitem">
        <component :is="last.as" v-bind="last.attrs">
          <slot name="last">»</slot>
        </component>
      </li>
    </ul>
  </nav>
</template>
