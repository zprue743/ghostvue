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

import { DiffBelowRow, DiffBelowSides } from './diff-below-row'
import {
  DIFF_SIDES,
  selectVariable,
  sideSelection,
  toDiffSides,
  type DiffSide,
} from './diff-sides'
import { TABLE_STYLE, VIEWPORT_STYLE } from './diff-styles'
import type {
  GhostDiffExposed,
  GhostDiffSideBySideProps,
  GhostDiffSlots,
} from './ghost-diff'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useDiffMessages } from './use-diff-messages'
import { useDiffRows } from './use-diff-rows'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Headless diff with the old text beside the new one (docs/components/diff-spec.md,
 * "Side by side amendment"). A component of its own, so other diffs do not load
 * it. It draws the one column of GhostDiff itself instead of rendering a
 * GhostDiff: the header and its controls then stay in place, with their focus,
 * when the width changes the layout.
 */
defineOptions({ inheritAttrs: false })

// Destructured for the same reason as in GhostDiff.
const {
  before,
  after,
  hunks,
  afterLineCount,
  beforeStart = 1,
  afterStart = 1,
  title,
  contextLines = 3,
  minWidth = 720,
  messages = {},
} = defineProps<
  GhostDiffSideBySideProps &
    /* @vue-ignore */ GhostHostAttributes<'div', 'title'>
>()

const slots = defineSlots<GhostDiffSlots>()

const attrs = useAttrs()

const text = useDiffMessages(() => messages, {
  beforeContentHeader: 'Old text',
  afterContentHeader: 'New text',
})
const label = computed(() => text.value.label(title))

const { diff, rows } = useDiffRows(
  () => ({ before, after, hunks, afterLineCount }),
  () => contextLines,
  () => ({ beforeStart, afterStart }),
)
const sides = computed(() => toDiffSides(rows.value, diff.value.hunks))

const root = useTemplateRef<HTMLElement>('root')
const viewport = useTemplateRef<HTMLElement>('viewport')
const table = useTemplateRef<HTMLElement>('table')

/*
 * The server renders two sides. The first measurement runs in `mounted`, before
 * the browser paints, so a narrow screen never shows them.
 */
const hasSides = shallowRef(true)
/*
 * Lines wrap, but an app can put something wide below one, such as an image. The
 * viewport is then a named tab stop, also beside controls in the table: looking
 * for those, as GhostDiff does, would cost a fifth of this component.
 */
const overflows = shallowRef(false)
let resizeObserver: ResizeObserver | undefined
let mutationObserver: MutationObserver | undefined
let frame = 0

function measure(): void {
  // 0 while it is hidden, for example in a closed tab.
  const width = root.value?.offsetWidth
  // The other layout is another table. A field in this one would lose its focus
  // and what was typed, so the change waits until the focus has left.
  if (width && !table.value?.contains(document.activeElement)) {
    hasSides.value = width >= minWidth
  }
  const box = viewport.value
  // Both are rounded, so a difference of one pixel is none.
  overflows.value = !!box && box.scrollWidth > box.clientWidth + 1
}

function scheduleMeasure(): void {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}

onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'function' && root.value) {
    resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(root.value)
  }
  // Content below a line can change without an update or a new size here. No
  // attributes, so what measuring sets does not measure again.
  if (typeof MutationObserver === 'function' && root.value) {
    mutationObserver = new MutationObserver(scheduleMeasure)
    mutationObserver.observe(root.value, {
      characterData: true,
      childList: true,
      subtree: true,
    })
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
})
watch(() => minWidth, measure)

/*
 * The side a selection takes. Browsers select from the first to the last row,
 * whole rows between them, so the other side must not be selectable by the time
 * the selection starts. Two variables on the table switch it without rendering
 * the lines again.
 */
const pressedSide = shallowRef<DiffSide>()

function chooseSide(event: PointerEvent): void {
  const { left, width } = (
    event.currentTarget as HTMLElement
  ).getBoundingClientRect()
  pressedSide.value = event.clientX < left + width / 2 ? 'before' : 'after'
}

/*
 * Writes the lines of a selection that spans more than one. Content below a line
 * would otherwise get in between: Chromium also copies the line breaks of a
 * comment on the other side. A selection inside one line or one comment, one made
 * without a press, such as "select all", and one with text from around the table
 * stay the browser's.
 */
function copySide(event: ClipboardEvent): void {
  const selection = getSelection()
  if (!selection?.rangeCount || !hasSides.value || !table.value) return
  // Firefox has a range for each selectable part, in order.
  const { startContainer, startOffset } = selection.getRangeAt(0)
  const { endContainer, endOffset } = selection.getRangeAt(
    selection.rangeCount - 1,
  )
  // Its text counts, not where it ends: a drag past the last line can end at the
  // start of what follows. A range set to end before it starts is empty.
  const around = document.createRange()
  around.setStart(startContainer, startOffset)
  around.setEndBefore(table.value)
  const above = around.toString()
  around.setEnd(endContainer, endOffset)
  around.setStartAfter(table.value)
  if ((above + around.toString()).trim()) return
  const lines = [
    ...table.value.querySelectorAll(
      `[data-side='${String(pressedSide.value)}'] > [data-part='text']`,
    ),
  ].filter((line) => selection.containsNode(line, true))
  if (lines.length < 2) return
  const texts = lines.map((line) => {
    const range = document.createRange()
    range.selectNodeContents(line)
    if (line.contains(startContainer))
      range.setStart(startContainer, startOffset)
    if (line.contains(endContainer)) range.setEnd(endContainer, endOffset)
    return range.toString()
  })
  event.clipboardData?.setData('text/plain', texts.join('\n'))
  event.preventDefault()
}

const sidesStyle = computed((): CSSProperties => ({
  ...TABLE_STYLE,
  tableLayout: 'fixed',
  width: '100%',
  ...Object.fromEntries(
    DIFF_SIDES.map((side) => [
      selectVariable(side),
      (pressedSide.value ?? side) === side ? 'text' : 'none',
    ]),
  ),
}))

// As in GhostDiff. Not a computed: `slots` is not reactive.
const columnStyle = (): CSSProperties =>
  slots.belowLine ? { ...TABLE_STYLE, minWidth: '100%' } : TABLE_STYLE

// The block and the `<br>` in each line are for copying, as in GhostDiff.
const WRAP_STYLE: CSSProperties = {
  display: 'block',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
}
const COLUMN_TEXT_STYLE: CSSProperties = {
  '-webkit-user-select': 'text',
  userSelect: 'text',
  ...WRAP_STYLE,
}
const SIDE_TEXT_STYLE = {
  before: { ...sideSelection('before'), ...WRAP_STYLE },
  after: { ...sideSelection('after'), ...WRAP_STYLE },
}
// So a long address in a comment wraps like the lines.
const BELOW_STYLE: CSSProperties = { overflowWrap: 'anywhere' }
// In front of the text, which is a block.
const SIGN_STYLE: CSSProperties = { float: 'left' }

const headers = computed(() =>
  hasSides.value
    ? DIFF_SIDES.flatMap(
        (side) => [`${side}LineHeader`, `${side}ContentHeader`] as const,
      )
    : ([
        'beforeLineHeader',
        'afterLineHeader',
        'changeHeader',
        'contentHeader',
      ] as const),
)

/*
 * A fixed table takes its widths from the columns, so both sides stay equal.
 * Room for the longest number, and for the padding a theme gives it.
 */
const numberWidth = computed(() => {
  const longest = diff.value.lines.reduce(
    (most, { beforeLine, afterLine }) =>
      Math.max(most, beforeLine ?? 0, afterLine ?? 0),
    0,
  )
  return { width: `${String(String(longest).length + 3)}ch` }
})

const rootBindings = computed(() => ({
  ...attrs,
  // Belongs to GhostDiff, and an app can switch between the two.
  wrap: undefined,
  class: ['ghost-diff', attrs.class],
  // Fills its parent. A parent that shrinks to a short diff would otherwise
  // keep it narrow after growing again.
  style: [
    { boxSizing: 'border-box', width: '100%' },
    attrs.style,
  ] as CSSProperties[],
  'data-part': 'root',
  'data-wrap': '',
  'data-layout': hasSides.value ? 'side-by-side' : 'one-column',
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
          diff.added + diff.removed > 0
            ? text.summary(diff.added, diff.removed)
            : text.noChanges
        }}</bdi></span
      >
      <slot name="actions" />
    </div>
    <p v-if="diff.lineEndingChanges > 0" data-part="note">
      <bdi>{{ text.lineEndings(diff.lineEndingChanges) }}</bdi>
    </p>
    <div
      v-if="rows.length > 0"
      ref="viewport"
      data-part="viewport"
      dir="ltr"
      :data-overflow="overflows ? 'horizontal' : 'none'"
      :tabindex="overflows ? 0 : undefined"
      :role="overflows ? 'region' : undefined"
      :aria-label="overflows ? label : undefined"
      :style="VIEWPORT_STYLE"
    >
      <table
        ref="table"
        :key="String(hasSides)"
        data-part="table"
        :aria-label="label"
        :style="hasSides ? sidesStyle : columnStyle()"
        @copy="copySide"
        @focusout="scheduleMeasure"
        @pointerdown="chooseSide"
      >
        <colgroup v-if="hasSides">
          <template v-for="side in DIFF_SIDES" :key="side">
            <col :style="numberWidth" />
            <col />
          </template>
        </colgroup>
        <thead>
          <tr>
            <th v-for="header in headers" :key="header" scope="col">
              <span :style="visuallyHiddenStyle">{{ text[header] }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="row in hasSides ? sides : rows" :key="row.key">
            <tr v-if="row.kind === 'gap'" data-part="gap">
              <td colspan="4">
                <bdi>{{ text.skipped(row.count) }}</bdi>
              </td>
            </tr>
            <template v-else-if="row.kind === 'line'">
              <tr data-part="line" :data-change="row.line.change">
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
                  <code
                    data-part="text"
                    translate="no"
                    :style="COLUMN_TEXT_STYLE"
                    ><slot name="line" :line="row.line">{{
                      row.line.text
                    }}</slot
                    ><br
                  /></code>
                </td>
              </tr>
              <DiffBelowRow v-if="slots.belowLine" :style="BELOW_STYLE">
                <slot
                  name="belowLine"
                  :line="row.line"
                  :hunk="diff.hunks.get(row.line)"
                />
              </DiffBelowRow>
            </template>
            <template v-else>
              <tr data-part="line">
                <template v-for="side in DIFF_SIDES" :key="side">
                  <td v-if="!row[side]" data-part="empty" colspan="2"></td>
                  <template v-else>
                    <td
                      :data-part="`${side}-line`"
                      :data-change="row[side].change"
                    >
                      {{ row[side][`${side}Line`] }}
                    </td>
                    <td
                      data-part="content"
                      :data-side="side"
                      :data-change="row[side].change"
                    >
                      <template v-if="row[side].change !== 'unchanged'"
                        ><span
                          data-part="change"
                          aria-hidden="true"
                          :style="SIGN_STYLE"
                          >{{ side === 'after' ? '+' : '-' }}</span
                        ><span :style="visuallyHiddenStyle">{{
                          text[row[side].change]
                        }}</span></template
                      ><code
                        data-part="text"
                        translate="no"
                        :style="SIDE_TEXT_STYLE[side]"
                        ><slot name="line" :line="row[side]">{{
                          row[side].text
                        }}</slot
                        ><br
                      /></code>
                    </td>
                  </template>
                </template>
              </tr>
              <DiffBelowSides v-if="slots.belowLine" :style="BELOW_STYLE">
                <template #before
                  ><slot
                    v-if="row.before && row.before !== row.after"
                    name="belowLine"
                    :line="row.before"
                    :hunk="row.after ? undefined : row.hunk"
                /></template>
                <template #after
                  ><slot
                    v-if="row.after"
                    name="belowLine"
                    :line="row.after"
                    :hunk="row.hunk"
                /></template>
              </DiffBelowSides>
            </template>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
