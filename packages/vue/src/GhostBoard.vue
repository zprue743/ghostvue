<script setup lang="ts" generic="TCard extends BoardCard">
import {
  boardCards,
  boardPosition,
  type BoardCard,
  type BoardCardId,
  type BoardColumn,
  type BoardColumnId,
  type BoardLane,
  type BoardMoveRequest,
} from '@ghostvue/core/board'
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type Slots,
} from 'vue'

import { findLane } from './board-model'
import { logGhostCode } from './dev-codes'
import type {
  BoardColumnSlotProps,
  BoardExposed,
  BoardLaneSlotProps,
  GhostBoardProps,
  GhostBoardSlots,
} from './ghost-board'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostButton from './GhostButton.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostInlineAlert from './GhostInlineAlert.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useBoardController, type BoardField } from './use-board-controller'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'

/*
 * Headless GhostBoard (docs/components/board-spec.md). App-owned columns
 * render as headed sections and their cards as ordered lists inside one
 * named, focusable scroll region (spec B4, B5). Each movable card offers a
 * native Move to… button that opens a modal dialog with Column and Position
 * fields; confirming calls `requestMove` once and the application answers
 * with an outcome (spec B2). The board never writes `columns` or `cards`.
 * With `lanes`, each lane is a headed section that holds every column (spec
 * B16), and the dialog has a Lane field first.
 *
 * `class` and `style` go to the root; every other fallthrough attribute,
 * including the required `aria-label` or `aria-labelledby`, goes to the
 * scroll region.
 *
 * Built-in controls carry the class and attributes of their standalone
 * themed component, so a theme scope styles them like that component: the
 * Move to… button and the dialog's Cancel are neutral `ghost-button`s (the
 * Move to… button small, as it sits inside a card), Confirm is the default
 * solid button, and the select triggers add `ghost-select-trigger`, which the
 * headless trigger does not set. None of them sets `data-themed`, which would
 * theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostBoardProps<TCard> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    lanes: undefined,
    cardLane: undefined,
    requestMove: undefined,
    suggestPlacement: undefined,
    describeMove: undefined,
    collapsedColumns: undefined,
    defaultCollapsedColumns: undefined,
    headingLevel: 3,
    moveTransition: undefined,
    pointerDrag: true,
    portalTo: undefined,
    messages: undefined,
  },
)

const emit = defineEmits<{
  /** The user pressed a column's toggle: the current array with one change. */
  'update:collapsedColumns': [value: readonly BoardColumnId[]]
}>()

const configMessages = useConfigMessages('board', () => props.messages)

const slots = defineSlots<GhostBoardSlots<TCard>>()

const attrs = useAttrs()
const baseId = useGhostId('ghost-board')
const root = useTemplateRef<HTMLElement>('root')
const region = useTemplateRef<HTMLElement>('region')

/*
 * Collapsed columns (spec board-additions-collapse). Either prop turns the
 * toggles on, also as an empty array. A collapsed column keeps its section,
 * heading and toggle and renders nothing else; the controller sends focus that
 * belongs to one of its cards to the toggle.
 */
const collapsedColumns = useControllableState<readonly BoardColumnId[]>({
  prop: () => props.collapsedColumns,
  defaultValue: props.defaultCollapsedColumns ?? [],
  onChange: (value) => {
    emit('update:collapsedColumns', value)
  },
})
const collapsedIds = computed(() =>
  (props.collapsedColumns ?? props.defaultCollapsedColumns)
    ? new Set(collapsedColumns.value)
    : undefined,
)

function toggleColumn(id: BoardColumnId): void {
  const current = collapsedColumns.value
  collapsedColumns.value = current.includes(id)
    ? current.filter((columnId) => columnId !== id)
    : [...current, id]
}

const board = useBoardController<TCard>({
  columns: () => props.columns,
  cards: () => props.cards,
  lanes: () =>
    props.lanes && props.cardLane
      ? { lanes: props.lanes, cardLane: props.cardLane }
      : undefined,
  requestMove: () => props.requestMove,
  suggestPlacement: () => props.suggestPlacement,
  describeMove: () => props.describeMove,
  messages: () => configMessages.value,
  moveTransition: () => props.moveTransition,
  pointerDrag: () => props.pointerDrag,
  collapsedIds,
  root,
  region,
})

const text = board.messages
const drag = board.drag

// ---- Attributes ------------------------------------------------------------------

const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))

const regionAttrs = computed(() => {
  const merged: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'class' && key !== 'style') merged[key] = value
  }
  return merged
})

/*
 * Lanes (spec board-additions-0-10-lanes). Each row renders every column: one
 * row for each lane, or a single row without an element of its own, so a board
 * without lanes keeps its markup. A row's `id` starts the IDs of its columns
 * and is the ID of its lane heading.
 */
const rows = computed<
  readonly { readonly id: string; readonly lane: BoardLane | undefined }[]
>(
  () =>
    board.index.value.lanes?.map((lane, ordinal) => ({
      id: `${baseId.value}-lane-${String(ordinal)}`,
      lane,
    })) ?? [{ id: baseId.value, lane: undefined }],
)

const NoLane = Object.assign(
  (_: unknown, context: { slots: Slots }) => context.slots['default']?.(),
  { inheritAttrs: false },
)

const laneTag = computed(() => `h${String(props.headingLevel)}`)
/* One level below the lane heading, as far as HTML has levels. */
const headingTag = computed(() =>
  board.index.value.lanes
    ? `h${String(Math.min(props.headingLevel + 1, 6))}`
    : laneTag.value,
)

/* SSR-stable IDs from record order; no measurements and no random values. */
const cardOrdinals = computed(() => {
  const ordinals = new Map<BoardCardId, number>()
  props.cards.forEach((card, ordinal) => {
    if (!ordinals.has(card.id)) ordinals.set(card.id, ordinal)
  })
  return ordinals
})

const headingId = (rowId: string, ordinal: number) =>
  `${rowId}-column-${String(ordinal)}`
const cardsId = (rowId: string, ordinal: number) =>
  `${rowId}-cards-${String(ordinal)}`
const statusId = (id: BoardCardId) =>
  `${baseId.value}-card-${String(cardOrdinals.value.get(id) ?? 'x')}-status`

const flag = (value: boolean) => (value ? '' : undefined)

function cardsOf(
  column: BoardColumn,
  lane: BoardLane | undefined,
): readonly TCard[] {
  return boardCards(board.index.value, column.id, lane?.id) ?? []
}

/*
 * Column footer (spec board-additions-footer): the last child of the column,
 * outside the `cards` list, so the list count stays the card count, and
 * outside every card, so a press on it never starts a drag and a pointer over
 * it resolves to the end of the column by the existing placement rule. Focus
 * on its controls is "in a column but outside its cards", which focus
 * continuity already restores. There is no element without the slot, so
 * existing boards render the same markup.
 */
function columnSlotProps(
  column: BoardColumn,
  lane: BoardLane | undefined,
): BoardColumnSlotProps {
  return { column, count: cardsOf(column, lane).length, ...(lane && { lane }) }
}

function laneSlotProps(lane: BoardLane): BoardLaneSlotProps {
  return {
    lane,
    count: board.index.value.columns.reduce(
      (count, column) => count + cardsOf(column, lane).length,
      0,
    ),
  }
}

/* Inferred as BoardCardSlotProps<TCard>, checked by the slot type. */
function cardSlotProps(card: TCard) {
  const position = boardPosition(board.index.value, card.id)
  return {
    card,
    // Every rendered card has a position; the fallback is never read.
    position: position ?? {
      column: { id: card.columnId, title: card.columnId },
      index: 0,
      count: 0,
    },
    pending: board.outstanding.value.has(card.id),
    moveError: board.lateErrors.value.get(card.id),
  }
}

/** The current titles of the destination, or those when the request was made. */
function pendingText(id: BoardCardId): string | undefined {
  const held = board.outstanding.value.get(id)
  if (!held) return undefined
  const { toColumnId, toLaneId }: BoardMoveRequest = held.request
  const index = board.index.value
  return text.value.pending(
    index.columnById.get(toColumnId) ?? held.toColumn,
    findLane(index, toLaneId) ?? held.toLane,
  )
}

/**
 * Pending text while a request is outstanding; during a drag of the card,
 * the move notice for its target; otherwise a late rejection.
 */
function moveStatus(card: TCard): string | undefined {
  if (drag.isDragged(card.id) && drag.dropNotice.value) {
    return drag.dropNotice.value.message
  }
  return pendingText(card.id) ?? board.lateErrors.value.get(card.id)
}

// ---- Pointer drag ----------------------------------------------------------------

/*
 * Drag listeners exist only with `pointerDrag` (spec PD1): a delegated
 * press and context menu listener on the region, the capturing click
 * filter for the click that ends a drag, and a non-passive `touchmove` on
 * each movable card. Others get none, so touch over them stays passive.
 */
const regionListeners = computed(() =>
  props.pointerDrag
    ? {
        pointerdown: drag.onPointerDown,
        contextmenu: drag.onContextMenu,
        clickCapture: drag.onClickCapture,
      }
    : {},
)

function cardListeners(card: TCard): Record<string, unknown> {
  return drag.cardStyle(card) ? { touchmove: drag.onCardTouchMove } : {}
}

/** `data-drop-*` of a column in its lane: the current changed drop target. */
function dropTarget(column: BoardColumn, lane: BoardLane | undefined) {
  const target = drag.target.value
  return target?.columnId === column.id && target.laneId === lane?.id
    ? target
    : undefined
}

function dropBefore(card: TCard): boolean {
  const placement = drag.target.value?.placement
  return placement?.kind === 'before' && placement.cardId === card.id
}

// ---- Dialog -----------------------------------------------------------------------

const dialogOpen = computed(() => board.dialog.value !== null)
const pendingOpen = computed(() => board.dialog.value?.phase === 'pending')

const dialogKey = computed(() => baseId.value)
const descriptionId = computed(() => `${baseId.value}-dialog-position`)
const noticeId = computed(() => `${baseId.value}-dialog-notice`)
const errorId = computed(() => `${baseId.value}-dialog-error`)

const dialogPosition = computed(() => {
  const state = board.dialog.value
  return state ? boardPosition(board.index.value, state.cardId) : undefined
})

const dialogDescribedBy = computed(() =>
  board.notice.value
    ? `${descriptionId.value} ${noticeId.value}`
    : descriptionId.value,
)

const confirmDescribedBy = computed(() => {
  const ids: string[] = []
  if (board.notice.value) ids.push(noticeId.value)
  if (board.dialog.value?.error !== undefined) ids.push(errorId.value)
  return ids.length > 0 ? ids.join(' ') : undefined
})

/** The field whose list is open. */
const openField = shallowRef<BoardField>()

function setFieldOpen(field: BoardField, open: boolean): void {
  if (open) openField.value = field
  else if (openField.value === field) openField.value = undefined
}

watch(dialogOpen, (open) => {
  if (!open) openField.value = undefined
})

/** The fields before Position: Lane, on a board with lanes, and Column. */
const placeFields = computed(() => {
  const state = board.dialog.value
  if (!state) return []
  const { lanes, columns } = board.index.value
  const lane = {
    name: 'lane',
    label: text.value.laneField,
    key: state.laneKey,
    value: state.laneId,
    error: state.laneError,
    options: lanes ?? [],
  } as const
  const column = {
    name: 'column',
    label: text.value.columnField,
    key: state.columnKey,
    value: state.columnId,
    error: state.columnError,
    options: columns,
  } as const
  return lanes ? [lane, column] : [column]
})
const positionValue = computed(() => {
  const placement = board.dialog.value?.placement
  if (!placement) return undefined
  return placement.kind === 'end' ? 'end' : `before:${placement.cardId}`
})

function positionLabel(value: string | undefined): string {
  return (
    board.dialogPositionOptions.value.find((option) => option.value === value)
      ?.label ?? ''
  )
}

function dialogElement(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  for (const element of document.querySelectorAll<HTMLElement>(
    '[data-board-dialog]',
  )) {
    if (element.dataset['boardDialog'] === dialogKey.value) return element
  }
  return null
}

function fieldTrigger(field: BoardField): HTMLElement | null {
  return (
    dialogElement()?.querySelector<HTMLElement>(
      `[data-board-part="${field}-field"] [data-part="trigger"]`,
    ) ?? null
  )
}

function initialFocus(): HTMLElement | null {
  if (pendingOpen.value) {
    return (
      dialogElement()?.querySelector<HTMLElement>(
        '[data-board-part="move-cancel"]',
      ) ?? null
    )
  }
  return fieldTrigger(board.index.value.lanes ? 'lane' : 'column')
}

function onDialogOpenChange(open: boolean): void {
  if (!open) board.dismissDialog()
}

// Field errors from Move, and fields re-created empty, move focus to the trigger.
watch(
  board.fieldFocusRequests,
  ({ field }) => {
    setFieldOpen(field, false)
    void nextTick(() => {
      fieldTrigger(field)?.focus()
    })
  },
  { flush: 'post' },
)

/*
 * Live options: when records remove the option that held focus in an open
 * list, focus would fall to the page. Close the list and focus its trigger.
 */
watch(
  board.index,
  () => {
    if (!dialogOpen.value || typeof document === 'undefined') return
    const active = document.activeElement
    if (active && active !== document.body) return
    const field = openField.value
    if (!field) return
    openField.value = undefined
    void nextTick(() => {
      fieldTrigger(field)?.focus()
    })
  },
  { flush: 'post' },
)

function submitMove(event: Event): void {
  event.preventDefault()
  board.confirm()
}

// ---- Development diagnostics ----------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  const warned = new Set<string>()
  const warnOnce = (key: string, report: () => void) => {
    if (warned.has(key)) return
    warned.add(key)
    report()
  }
  onMounted(() => {
    if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
      warnOnce('name', () => {
        logGhostCode('GHOST051')
      })
    }
  })
  watch(
    [
      board.index,
      () => props.cards,
      () => props.requestMove,
      () => props.lanes && !props.cardLane,
    ],
    ([idx, cards, requestMove, lanesIgnored]) => {
      if (lanesIgnored) {
        warnOnce('lanes', () => {
          logGhostCode('GHOST087')
        })
      }
      for (const id of idx.problems.duplicateLaneIds ?? []) {
        warnOnce(`lane:${id}`, () => {
          logGhostCode('GHOST052', { kind: 'lane', id })
        })
      }
      // Once for each lane that is missing, not for each of its cards.
      for (const { id, laneId } of idx.problems.unknownLanes ?? []) {
        const lane = laneId === undefined ? 'undefined' : `"${laneId}"`
        warnOnce(`unknown-lane:${lane}`, () => {
          logGhostCode('GHOST088', { id, lane })
        })
      }
      for (const id of idx.problems.duplicateColumnIds) {
        warnOnce(`column:${id}`, () => {
          logGhostCode('GHOST052', { kind: 'column', id })
        })
      }
      for (const id of idx.problems.duplicateCardIds) {
        warnOnce(`card:${id}`, () => {
          logGhostCode('GHOST052', { kind: 'card', id })
        })
      }
      for (const { id, columnId } of idx.problems.unknownColumns) {
        warnOnce(`unknown:${id}:${columnId}`, () => {
          logGhostCode('GHOST053', { id, columnId })
        })
      }
      if (!requestMove) {
        for (const card of cards) {
          if (card.movable === true) {
            warnOnce(`movable:${card.id}`, () => {
              logGhostCode('GHOST054', { id: card.id })
            })
          }
        }
      }
    },
    { immediate: true },
  )
}

defineExpose<BoardExposed>({
  focusCard: board.focusCard,
  openMove: board.openMove,
  announce: board.announce,
})
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    data-part="root"
    data-ghost-board
    :data-lanes="flag(board.index.value.lanes !== undefined)"
    :data-dragging="flag(drag.active.value)"
  >
    <div
      ref="region"
      v-bind="regionAttrs"
      role="region"
      tabindex="0"
      data-part="region"
      v-on="regionListeners"
    >
      <template v-if="board.index.value.columns.length > 0">
        <component
          :is="lane ? 'section' : NoLane"
          v-for="{ id: rowId, lane } in rows"
          :key="lane?.id"
          :aria-labelledby="rowId"
          data-part="lane"
          :data-lane-id="lane?.id"
        >
          <component
            :is="laneTag"
            v-if="lane"
            :id="rowId"
            data-part="lane-heading"
            ><slot name="laneHeading" v-bind="laneSlotProps(lane)">{{
              lane.title
            }}</slot></component
          >
          <section
            v-for="(column, columnOrdinal) in board.index.value.columns"
            :key="column.id"
            tabindex="-1"
            :aria-labelledby="
              headingId(rowId, columnOrdinal) + (lane ? ` ${rowId}` : '')
            "
            data-part="column"
            :data-column-id="column.id"
            :data-empty="flag(cardsOf(column, lane).length === 0)"
            :data-collapsed="flag(board.isCollapsed(column.id))"
            :data-drop-target="flag(dropTarget(column, lane) !== undefined)"
            :data-drop-end="
              flag(dropTarget(column, lane)?.placement.kind === 'end')
            "
            :data-drop-notice="
              dropTarget(column, lane) ? drag.dropNotice.value?.tone : undefined
            "
          >
            <component
              :is="headingTag"
              :id="headingId(rowId, columnOrdinal)"
              data-part="column-heading"
            >
              <slot name="columnHeading" v-bind="columnSlotProps(column, lane)"
                >{{ column.title }}{{ ' '
                }}<span data-part="column-count">{{
                  text.columnCount(cardsOf(column, lane).length)
                }}</span></slot
              >
            </component>
            <button
              v-if="collapsedIds"
              type="button"
              class="ghost-button"
              data-part="column-toggle"
              data-tone="neutral"
              data-size="sm"
              :aria-expanded="!board.isCollapsed(column.id)"
              :aria-controls="
                !board.isCollapsed(column.id) &&
                cardsOf(column, lane).length > 0
                  ? cardsId(rowId, columnOrdinal)
                  : undefined
              "
              @click="toggleColumn(column.id)"
            >
              {{ text.columnToggle
              }}<GhostVisuallyHidden>{{
                ' ' + text.columnToggleContext(column, lane)
              }}</GhostVisuallyHidden>
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  :d="
                    board.isCollapsed(column.id)
                      ? 'm2 4 4 4 4-4'
                      : 'm2 8 4-4 4 4'
                  "
                />
              </svg>
            </button>
            <template v-if="!board.isCollapsed(column.id)">
              <ol
                v-if="cardsOf(column, lane).length > 0"
                :id="collapsedIds ? cardsId(rowId, columnOrdinal) : undefined"
                data-part="cards"
              >
                <li
                  v-for="card in cardsOf(column, lane)"
                  :key="card.id"
                  tabindex="-1"
                  data-part="card"
                  :data-card-id="card.id"
                  :data-pending="flag(board.outstanding.value.has(card.id))"
                  :data-move-error="flag(board.lateErrors.value.has(card.id))"
                  :data-movable="flag(board.isMovable(card))"
                  :data-dragging="flag(drag.isDragged(card.id))"
                  :data-drop-before="flag(dropBefore(card))"
                  :data-drop-notice="
                    drag.isDragged(card.id)
                      ? drag.dropNotice.value?.tone
                      : undefined
                  "
                  :style="drag.cardStyle(card)"
                  v-on="cardListeners(card)"
                >
                  <div data-part="card-content">
                    <slot name="card" v-bind="cardSlotProps(card)">{{
                      card.title
                    }}</slot>
                  </div>
                  <button
                    v-if="board.isMovable(card)"
                    type="button"
                    class="ghost-button"
                    data-part="move-button"
                    data-tone="neutral"
                    data-size="sm"
                    :aria-describedby="
                      moveStatus(card) !== undefined
                        ? statusId(card.id)
                        : undefined
                    "
                    @click="board.openMove(card.id)"
                  >
                    {{ text.moveButton
                    }}<GhostVisuallyHidden>{{
                      ' ' + text.moveButtonContext(card)
                    }}</GhostVisuallyHidden>
                  </button>
                  <span
                    v-if="moveStatus(card) !== undefined"
                    :id="statusId(card.id)"
                    data-part="move-status"
                    >{{ moveStatus(card) }}</span
                  >
                </li>
              </ol>
              <div v-else data-part="column-empty">
                <slot
                  name="columnEmpty"
                  v-bind="columnSlotProps(column, lane)"
                  >{{ text.emptyColumn }}</slot
                >
              </div>
              <div v-if="slots.columnFooter" data-part="column-footer">
                <slot
                  name="columnFooter"
                  v-bind="columnSlotProps(column, lane)"
                />
              </div>
            </template>
          </section>
        </component>
      </template>
      <slot v-else-if="slots.empty" name="empty" />
    </div>
    <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">{{
      board.rootStatus.value
    }}</GhostVisuallyHidden>
    <GhostDialog :open="dialogOpen" @update:open="onDialogOpenChange">
      <GhostDialogOverlay v-if="dialogOpen" :portal-to="portalTo" />
      <GhostDialogContent
        v-if="board.dialog.value && board.dialogEntry.value"
        :portal-to="portalTo"
        :data-board-dialog="dialogKey"
        data-board-part="dialog"
        :aria-describedby="dialogDescribedBy"
        :initial-focus="initialFocus"
        :return-focus="board.dialogReturnElement"
      >
        <GhostDialogTitle>{{
          text.dialogTitle(board.dialogEntry.value.card)
        }}</GhostDialogTitle>
        <GhostDialogDescription>
          <span v-if="dialogPosition" :id="descriptionId">{{
            text.currentPosition(dialogPosition)
          }}</span>
        </GhostDialogDescription>
        <form novalidate @submit="submitMove">
          <GhostField
            v-for="field in placeFields"
            :key="`${field.name}-${String(field.key)}`"
            :invalid="field.error !== undefined"
            :data-board-part="`${field.name}-field`"
          >
            <GhostFieldLabel>{{ field.label }}</GhostFieldLabel>
            <GhostFieldControl v-slot="control">
              <GhostSelect
                :open="openField === field.name"
                :model-value="field.value"
                :disabled="pendingOpen"
                @update:open="setFieldOpen(field.name, $event)"
                @update:model-value="board.setPlace(field.name, $event)"
              >
                <GhostSelectTrigger
                  v-bind="control"
                  class="ghost-select-trigger"
                >
                  <GhostSelectValue />
                </GhostSelectTrigger>
                <GhostSelectContent
                  placement="bottom-start"
                  :offset="BUILT_IN_POPUP_OFFSET"
                  :portal-to="portalTo"
                  :data-board-list="field.name"
                >
                  <GhostSelectOption
                    v-for="option in field.options"
                    :key="option.id"
                    :value="option.id"
                    >{{ option.title }}</GhostSelectOption
                  >
                </GhostSelectContent>
              </GhostSelect>
            </GhostFieldControl>
            <GhostFieldError v-if="field.error">{{
              field.error
            }}</GhostFieldError>
          </GhostField>
          <GhostField
            :key="`position-${String(board.dialog.value.positionKey)}`"
            :invalid="board.dialog.value.positionError !== undefined"
            data-board-part="position-field"
          >
            <GhostFieldLabel>{{ text.positionField }}</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostSelect
                :open="openField === 'position'"
                :model-value="positionValue"
                :disabled="
                  pendingOpen || board.dialogPositionOptions.value.length === 0
                "
                @update:open="setFieldOpen('position', $event)"
                @update:model-value="board.setPlacement($event)"
              >
                <GhostSelectTrigger v-bind="field" class="ghost-select-trigger">
                  <!-- Options type-ahead by anchor title (textValue); the
                       trigger still shows the full option label. -->
                  <GhostSelectValue v-slot="{ values }">{{
                    positionLabel(values[0])
                  }}</GhostSelectValue>
                </GhostSelectTrigger>
                <GhostSelectContent
                  placement="bottom-start"
                  :offset="BUILT_IN_POPUP_OFFSET"
                  :portal-to="portalTo"
                  data-board-list="position"
                >
                  <GhostSelectOption
                    v-for="option in board.dialogPositionOptions.value"
                    :key="option.value"
                    :value="option.value"
                    :text-value="option.textValue"
                    :data-current="flag(option.current)"
                    >{{ option.label }}</GhostSelectOption
                  >
                </GhostSelectContent>
              </GhostSelect>
            </GhostFieldControl>
            <GhostFieldError v-if="board.dialog.value.positionError">{{
              board.dialog.value.positionError
            }}</GhostFieldError>
          </GhostField>
          <GhostInlineAlert
            v-if="board.notice.value"
            :id="noticeId"
            announce="off"
            data-board-part="move-notice"
            :data-tone="board.notice.value.tone"
          >
            <template #message>{{ board.notice.value.message }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="board.dialog.value.error !== undefined"
            :id="errorId"
            announce="off"
            data-board-part="move-error"
          >
            <template #message>{{ board.dialog.value.error }}</template>
          </GhostInlineAlert>
          <GhostButton
            type="submit"
            :loading="pendingOpen"
            :aria-describedby="confirmDescribedBy"
            data-board-part="move-confirm"
            >{{
              pendingOpen
                ? (pendingText(board.dialog.value.cardId) ?? text.confirm)
                : text.confirm
            }}</GhostButton
          >
          <GhostButton
            type="button"
            data-board-part="move-cancel"
            data-tone="neutral"
            @click="board.dismissDialog()"
            >{{ pendingOpen ? text.close : text.cancel }}</GhostButton
          >
        </form>
        <GhostVisuallyHidden
          role="status"
          aria-live="polite"
          data-part="status"
          >{{ board.dialogStatus.value }}</GhostVisuallyHidden
        >
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>
