<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import { DIFF_VISIBLE_WIDTH, DiffBelowRow } from './diff-below-row'
import { useConfigMessages } from './ghost-config-provider'
import type {
  GhostDiffExposed,
  GhostDiffInputProps,
  GhostDiffMessages,
  GhostDiffSlots,
} from './ghost-diff'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  FOCUSABILITY_ATTRIBUTES,
  hasTabbableDescendants,
} from './has-tabbable-descendants'
import { measureScrollOverflow } from './measure-scroll-overflow'
import { useDiffRows } from './use-diff-rows'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Headless diff (docs/components/diff-spec.md): compares two texts line by
 * line, or takes changes that are already computed, and renders the changed
 * lines, their context and a marker for each skipped run in a native table, so screen reader table commands reach a
 * line's number, change and text (D5).
 *
 * The header and message texts sit in a `bdi`. A file name such as
 * `.gitignore` or a count such as "3 unchanged lines" starts with a character
 * that moves to the other end when the text around it runs the other way: the
 * header follows the page, and the table is always `ltr`.
 */
defineOptions({ inheritAttrs: false })

// Destructured, not `withDefaults`: that writes a `props` option beside the
// type, and TypeScript cannot infer one option from the two kinds of props.
const {
  before,
  after,
  hunks,
  afterLineCount,
  title,
  contextLines = 3,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- the manifest records it
  wrap = false,
  messages = {},
} = defineProps<
  GhostDiffInputProps & /* @vue-ignore */ GhostHostAttributes<'div', 'title'>
>()

const configMessages = useConfigMessages('diff', () => messages)

const slots = defineSlots<GhostDiffSlots>()

const attrs = useAttrs()

const defaultMessages: GhostDiffMessages = {
  label: (title) => (title ? `Changes in ${title}` : 'Changes'),
  summary: (added, removed) =>
    `${String(added)} added, ${String(removed)} removed`,
  noChanges: 'No changed lines',
  skipped: (count) =>
    count === 1 ? '1 unchanged line' : `${String(count)} unchanged lines`,
  lineEndings: (count) =>
    count === 1
      ? '1 line differs only in its line ending.'
      : `${String(count)} lines differ only in their line ending.`,
  added: 'Added',
  removed: 'Removed',
  beforeLineHeader: 'Old line',
  afterLineHeader: 'New line',
  changeHeader: 'Change',
  contentHeader: 'Text',
}

const text = computed((): GhostDiffMessages => ({
  ...defaultMessages,
  ...configMessages.value,
}))
const label = computed(() => text.value.label(title))

const { diff, rows } = useDiffRows(
  () => ({ before, after, hunks, afterLineCount }),
  () => contextLines,
)
const hasChanges = computed(() => diff.value.added + diff.value.removed > 0)

const HEADERS = [
  'beforeLineHeader',
  'afterLineHeader',
  'changeHeader',
  'contentHeader',
] as const

// Contains the visually hidden texts, which are absolutely positioned, and
// scrolls on its own so a long line never widens the page without a theme.
const VIEWPORT_STYLE: CSSProperties = {
  overflowX: 'auto',
  position: 'relative',
}

/*
 * Only line text is selectable, so a selection across rows copies the code
 * without line numbers, signs, headers or skipped-line markers. Safari needs
 * the prefixed property. Its hyphenated name is on purpose: Vue would write
 * `WebkitUserSelect` into server markup without the leading hyphen.
 */
const TABLE_STYLE: CSSProperties = {
  '-webkit-user-select': 'none',
  userSelect: 'none',
}
// Content below a line may be wider than short code, so the table fills the
// viewport for it. A diff without that slot keeps the width of its lines. Not a
// computed: `slots` is not reactive, and the slot can come and go.
const tableStyle = (): CSSProperties =>
  slots.belowLine ? { ...TABLE_STYLE, minWidth: '100%' } : TABLE_STYLE

// A blank line also holds a `<br>`: browsers leave a row with nothing to select
// out of a copied selection, and the pasted text would miss that line.
const textStyle = computed((): CSSProperties => ({
  '-webkit-user-select': 'text',
  userSelect: 'text',
  ...(wrap
    ? { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }
    : { whiteSpace: 'pre' }),
}))

const root = useTemplateRef<HTMLElement>('root')
const viewport = useTemplateRef<HTMLElement>('viewport')
const table = useTemplateRef<HTMLElement>('table')

/*
 * Same tab-stop rule as GhostCodeBlock: the viewport is a named region and a
 * tab stop only after mount, only while it overflows sideways, and only when
 * nothing inside it can be focused. The table is a box as wide as its longest
 * line, so observing its size also covers web fonts that change line widths.
 * Its markup is observed too: a component in the `line` slot can add or drop a
 * control on its own, with no update here and no change of size. The tab-stop
 * attributes sit on the viewport, outside the observed table, so measuring
 * cannot loop.
 */
const overflow = shallowRef<'none' | 'horizontal'>('none')
const tabStop = shallowRef(false)
const visibleWidth = shallowRef<number>()
let resizeObserver: ResizeObserver | undefined
let mutationObserver: MutationObserver | undefined
let frame = 0

function measure(): void {
  const element = viewport.value
  visibleWidth.value = element?.clientWidth
  overflow.value =
    element && measureScrollOverflow(element, 'horizontal') === 'horizontal'
      ? 'horizontal'
      : 'none'
  tabStop.value =
    element !== null &&
    overflow.value === 'horizontal' &&
    !hasTabbableDescendants(element)
}

function scheduleMeasure(): void {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}

onMounted(() => {
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(scheduleMeasure)
  }
  if (typeof MutationObserver === 'function') {
    mutationObserver = new MutationObserver(scheduleMeasure)
  }
  // The viewport and table come and go together with the changes.
  watch(
    [viewport, table],
    (elements) => {
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      for (const element of elements) {
        if (element) resizeObserver?.observe(element)
      }
      if (table.value) {
        mutationObserver?.observe(table.value, {
          attributeFilter: [...FOCUSABILITY_ATTRIBUTES, 'class', 'style'],
          childList: true,
          subtree: true,
        })
      }
      scheduleMeasure()
    },
    { immediate: true, flush: 'post' },
  )
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
})

const viewportStyle = (): CSSProperties =>
  slots.belowLine && visibleWidth.value !== undefined
    ? {
        ...VIEWPORT_STYLE,
        [DIFF_VISIBLE_WIDTH]: `${String(visibleWidth.value)}px`,
      }
    : VIEWPORT_STYLE

const rootBindings = computed(() => ({
  ...attrs,
  class: ['ghost-diff', attrs.class],
  'data-part': 'root',
  'data-wrap': wrap ? '' : undefined,
}))

const viewportBindings = computed(() => ({
  'data-part': 'viewport',
  dir: 'ltr',
  'data-overflow': overflow.value,
  ...(tabStop.value
    ? { tabindex: 0, role: 'region', 'aria-label': label.value }
    : {}),
}))

defineExpose<GhostDiffExposed>({
  get element() {
    return root.value
  },
  get added() {
    return diff.value.added
  },
  get removed() {
    return diff.value.removed
  },
})
</script>

<template>
  <div ref="root" v-bind="rootBindings">
    <div data-part="header">
      <span v-if="title || slots.title" data-part="title">
        <slot name="title"
          ><bdi>{{ title }}</bdi></slot
        >
      </span>
      <span data-part="summary"
        ><bdi>{{
          hasChanges ? text.summary(diff.added, diff.removed) : text.noChanges
        }}</bdi></span
      >
      <slot name="actions" />
    </div>
    <p v-if="diff.lineEndingChanges > 0" data-part="note">
      <bdi>{{ text.lineEndings(diff.lineEndingChanges) }}</bdi>
    </p>
    <div
      v-if="hasChanges"
      ref="viewport"
      v-bind="viewportBindings"
      :style="viewportStyle()"
    >
      <table
        ref="table"
        data-part="table"
        :aria-label="label"
        :style="tableStyle()"
      >
        <thead>
          <tr>
            <th v-for="header in HEADERS" :key="header" scope="col">
              <span :style="visuallyHiddenStyle">{{ text[header] }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="row in rows" :key="row.key">
            <tr v-if="row.kind === 'gap'" data-part="gap">
              <td colspan="4">
                <bdi>{{ text.skipped(row.count) }}</bdi>
              </td>
            </tr>
            <tr v-else data-part="line" :data-change="row.line.change">
              <td data-part="before-line">{{ row.line.beforeLine }}</td>
              <td data-part="after-line">{{ row.line.afterLine }}</td>
              <td data-part="change">
                <template v-if="row.line.change !== 'unchanged'"
                  ><span aria-hidden="true">{{
                    row.line.change === 'added' ? '+' : '-'
                  }}</span
                  ><span :style="visuallyHiddenStyle">{{
                    text[row.line.change]
                  }}</span></template
                >
              </td>
              <td data-part="content">
                <code data-part="text" translate="no" :style="textStyle"
                  ><slot name="line" :line="row.line">{{ row.line.text }}</slot
                  ><br v-if="row.line.text === ''"
                /></code>
              </td>
            </tr>
            <DiffBelowRow v-if="row.kind === 'line' && slots.belowLine">
              <slot
                name="belowLine"
                :line="row.line"
                :hunk="diff.hunks.get(row.line)"
              />
            </DiffBelowRow>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
