<script setup lang="ts">
import {
  computed,
  onBeforeUpdate,
  onUpdated,
  toRefs,
  useAttrs,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPaginationExposed } from './ghost-pagination'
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
      ariaLabel?: string
      getPageLabel?: ((page: number) => string) | undefined
      previousLabel?: string
      nextLabel?: string
      firstLabel?: string
      lastLabel?: string
      ellipsisLabel?: string
    } & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    modelValue: undefined,
    defaultPage: 1,
    siblingCount: 1,
    boundaryCount: 1,
    showEdges: true,
    disabled: false,
    ariaLabel: 'Pagination',
    previousLabel: 'Previous page',
    nextLabel: 'Next page',
    firstLabel: 'First page',
    lastLabel: 'Last page',
    ellipsisLabel: 'More pages',
    getPageLabel: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [page: number]
}>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const list = useTemplateRef<HTMLUListElement>('list')

const {
  page,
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
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})

const showEdges = computed(() => props.showEdges)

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
  const listElement = list.value
  if (!listElement) return
  const current = listElement.querySelector<HTMLElement>(
    'button[aria-current="page"]',
  )
  const target =
    current ?? listElement.querySelector<HTMLElement>('button:not([disabled])')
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
  page(props: { page: number; current: boolean }): unknown
  ellipsis(props: { placement: 'start' | 'end' }): unknown
}>()

defineExpose<GhostPaginationExposed>({
  get element() {
    return root.value
  },
  focus: focusCurrentOrFirst,
  blur() {
    const active = list.value?.querySelector('button:focus')
    if (active instanceof HTMLElement) active.blur()
    root.value?.blur()
  },
})
</script>

<template>
  <nav ref="root" v-bind="navBindings">
    <ul ref="list" v-bind="listProps">
      <li v-if="showEdges" data-part="item" role="listitem">
        <button v-bind="firstProps">«</button>
      </li>
      <li data-part="item" role="listitem">
        <button v-bind="previousProps">‹</button>
      </li>
      <template
        v-for="entry in range"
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
          <button v-bind="pageButtonProps(entry.page)">
            <slot name="page" :page="entry.page" :current="entry.page === page">
              {{ entry.page }}
            </slot>
          </button>
        </li>
      </template>
      <li data-part="item" role="listitem">
        <button v-bind="nextProps">›</button>
      </li>
      <li v-if="showEdges" data-part="item" role="listitem">
        <button v-bind="lastProps">»</button>
      </li>
    </ul>
  </nav>
</template>
