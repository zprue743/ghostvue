import { boardCards, boardPosition, } from '@ghostvue/core/board';
import { computed, nextTick, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { findLane } from './board-model';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostButton from './GhostButton.vue';
import GhostDialog from './GhostDialog.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import GhostDialogDescription from './GhostDialogDescription.vue';
import GhostDialogOverlay from './GhostDialogOverlay.vue';
import GhostDialogTitle from './GhostDialogTitle.vue';
import GhostField from './GhostField.vue';
import GhostFieldControl from './GhostFieldControl.vue';
import GhostFieldError from './GhostFieldError.vue';
import GhostFieldLabel from './GhostFieldLabel.vue';
import GhostInlineAlert from './GhostInlineAlert.vue';
import GhostSelect from './GhostSelect.vue';
import GhostSelectContent from './GhostSelectContent.vue';
import GhostSelectOption from './GhostSelectOption.vue';
import GhostSelectTrigger from './GhostSelectTrigger.vue';
import GhostSelectValue from './GhostSelectValue.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useBoardController } from './use-board-controller';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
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
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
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
    });
    const emit = defineEmits();
    const configMessages = useConfigMessages('board', () => props.messages);
    const slots = defineSlots();
    const attrs = useAttrs();
    const baseId = useGhostId('ghost-board');
    const root = useTemplateRef('root');
    const region = useTemplateRef('region');
    /*
     * Collapsed columns (spec board-additions-collapse). Either prop turns the
     * toggles on, also as an empty array. A collapsed column keeps its section,
     * heading and toggle and renders nothing else; the controller sends focus that
     * belongs to one of its cards to the toggle.
     */
    const collapsedColumns = useControllableState({
        prop: () => props.collapsedColumns,
        defaultValue: props.defaultCollapsedColumns ?? [],
        onChange: (value) => {
            emit('update:collapsedColumns', value);
        },
    });
    const collapsedIds = computed(() => (props.collapsedColumns ?? props.defaultCollapsedColumns)
        ? new Set(collapsedColumns.value)
        : undefined);
    function toggleColumn(id) {
        const current = collapsedColumns.value;
        collapsedColumns.value = current.includes(id)
            ? current.filter((columnId) => columnId !== id)
            : [...current, id];
    }
    const board = useBoardController({
        columns: () => props.columns,
        cards: () => props.cards,
        lanes: () => props.lanes && props.cardLane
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
    });
    const text = board.messages;
    const drag = board.drag;
    // ---- Attributes ------------------------------------------------------------------
    const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }));
    const regionAttrs = computed(() => {
        const merged = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'class' && key !== 'style')
                merged[key] = value;
        }
        return merged;
    });
    /*
     * Lanes (spec board-additions-0-10-lanes). Each row renders every column: one
     * row for each lane, or a single row without an element of its own, so a board
     * without lanes keeps its markup. A row's `id` starts the IDs of its columns
     * and is the ID of its lane heading.
     */
    const rows = computed(() => board.index.value.lanes?.map((lane, ordinal) => ({
        id: `${baseId.value}-lane-${String(ordinal)}`,
        lane,
    })) ?? [{ id: baseId.value, lane: undefined }]);
    const NoLane = Object.assign((_, context) => context.slots['default']?.(), { inheritAttrs: false });
    const laneTag = computed(() => `h${String(props.headingLevel)}`);
    /* One level below the lane heading, as far as HTML has levels. */
    const headingTag = computed(() => board.index.value.lanes
        ? `h${String(Math.min(props.headingLevel + 1, 6))}`
        : laneTag.value);
    /* SSR-stable IDs from record order; no measurements and no random values. */
    const cardOrdinals = computed(() => {
        const ordinals = new Map();
        props.cards.forEach((card, ordinal) => {
            if (!ordinals.has(card.id))
                ordinals.set(card.id, ordinal);
        });
        return ordinals;
    });
    const headingId = (rowId, ordinal) => `${rowId}-column-${String(ordinal)}`;
    const cardsId = (rowId, ordinal) => `${rowId}-cards-${String(ordinal)}`;
    const statusId = (id) => `${baseId.value}-card-${String(cardOrdinals.value.get(id) ?? 'x')}-status`;
    const flag = (value) => (value ? '' : undefined);
    function cardsOf(column, lane) {
        return boardCards(board.index.value, column.id, lane?.id) ?? [];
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
    function columnSlotProps(column, lane) {
        return { column, count: cardsOf(column, lane).length, ...(lane && { lane }) };
    }
    function laneSlotProps(lane) {
        return {
            lane,
            count: board.index.value.columns.reduce((count, column) => count + cardsOf(column, lane).length, 0),
        };
    }
    /* Inferred as BoardCardSlotProps<TCard>, checked by the slot type. */
    function cardSlotProps(card) {
        const position = boardPosition(board.index.value, card.id);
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
        };
    }
    /** The current titles of the destination, or those when the request was made. */
    function pendingText(id) {
        const held = board.outstanding.value.get(id);
        if (!held)
            return undefined;
        const { toColumnId, toLaneId } = held.request;
        const index = board.index.value;
        return text.value.pending(index.columnById.get(toColumnId) ?? held.toColumn, findLane(index, toLaneId) ?? held.toLane);
    }
    /**
     * Pending text while a request is outstanding; during a drag of the card,
     * the move notice for its target; otherwise a late rejection.
     */
    function moveStatus(card) {
        if (drag.isDragged(card.id) && drag.dropNotice.value) {
            return drag.dropNotice.value.message;
        }
        return pendingText(card.id) ?? board.lateErrors.value.get(card.id);
    }
    // ---- Pointer drag ----------------------------------------------------------------
    /*
     * Drag listeners exist only with `pointerDrag` (spec PD1): a delegated
     * press and context menu listener on the region, the capturing click
     * filter for the click that ends a drag, and a non-passive `touchmove` on
     * each movable card. Others get none, so touch over them stays passive.
     */
    const regionListeners = computed(() => props.pointerDrag
        ? {
            pointerdown: drag.onPointerDown,
            contextmenu: drag.onContextMenu,
            clickCapture: drag.onClickCapture,
        }
        : {});
    function cardListeners(card) {
        return drag.cardStyle(card) ? { touchmove: drag.onCardTouchMove } : {};
    }
    /** `data-drop-*` of a column in its lane: the current changed drop target. */
    function dropTarget(column, lane) {
        const target = drag.target.value;
        return target?.columnId === column.id && target.laneId === lane?.id
            ? target
            : undefined;
    }
    function dropBefore(card) {
        const placement = drag.target.value?.placement;
        return placement?.kind === 'before' && placement.cardId === card.id;
    }
    // ---- Dialog -----------------------------------------------------------------------
    const dialogOpen = computed(() => board.dialog.value !== null);
    const pendingOpen = computed(() => board.dialog.value?.phase === 'pending');
    const dialogKey = computed(() => baseId.value);
    const descriptionId = computed(() => `${baseId.value}-dialog-position`);
    const noticeId = computed(() => `${baseId.value}-dialog-notice`);
    const errorId = computed(() => `${baseId.value}-dialog-error`);
    const dialogPosition = computed(() => {
        const state = board.dialog.value;
        return state ? boardPosition(board.index.value, state.cardId) : undefined;
    });
    const dialogDescribedBy = computed(() => board.notice.value
        ? `${descriptionId.value} ${noticeId.value}`
        : descriptionId.value);
    const confirmDescribedBy = computed(() => {
        const ids = [];
        if (board.notice.value)
            ids.push(noticeId.value);
        if (board.dialog.value?.error !== undefined)
            ids.push(errorId.value);
        return ids.length > 0 ? ids.join(' ') : undefined;
    });
    /** The field whose list is open. */
    const openField = shallowRef();
    function setFieldOpen(field, open) {
        if (open)
            openField.value = field;
        else if (openField.value === field)
            openField.value = undefined;
    }
    watch(dialogOpen, (open) => {
        if (!open)
            openField.value = undefined;
    });
    /** The fields before Position: Lane, on a board with lanes, and Column. */
    const placeFields = computed(() => {
        const state = board.dialog.value;
        if (!state)
            return [];
        const { lanes, columns } = board.index.value;
        const lane = {
            name: 'lane',
            label: text.value.laneField,
            key: state.laneKey,
            value: state.laneId,
            error: state.laneError,
            options: lanes ?? [],
        };
        const column = {
            name: 'column',
            label: text.value.columnField,
            key: state.columnKey,
            value: state.columnId,
            error: state.columnError,
            options: columns,
        };
        return lanes ? [lane, column] : [column];
    });
    const positionValue = computed(() => {
        const placement = board.dialog.value?.placement;
        if (!placement)
            return undefined;
        return placement.kind === 'end' ? 'end' : `before:${placement.cardId}`;
    });
    function positionLabel(value) {
        return (board.dialogPositionOptions.value.find((option) => option.value === value)
            ?.label ?? '');
    }
    function dialogElement() {
        if (typeof document === 'undefined')
            return null;
        for (const element of document.querySelectorAll('[data-board-dialog]')) {
            if (element.dataset['boardDialog'] === dialogKey.value)
                return element;
        }
        return null;
    }
    function fieldTrigger(field) {
        return (dialogElement()?.querySelector(`[data-board-part="${field}-field"] [data-part="trigger"]`) ?? null);
    }
    function initialFocus() {
        if (pendingOpen.value) {
            return (dialogElement()?.querySelector('[data-board-part="move-cancel"]') ?? null);
        }
        return fieldTrigger(board.index.value.lanes ? 'lane' : 'column');
    }
    function onDialogOpenChange(open) {
        if (!open)
            board.dismissDialog();
    }
    // Field errors from Move, and fields re-created empty, move focus to the trigger.
    watch(board.fieldFocusRequests, ({ field }) => {
        setFieldOpen(field, false);
        void nextTick(() => {
            fieldTrigger(field)?.focus();
        });
    }, { flush: 'post' });
    /*
     * Live options: when records remove the option that held focus in an open
     * list, focus would fall to the page. Close the list and focus its trigger.
     */
    watch(board.index, () => {
        if (!dialogOpen.value || typeof document === 'undefined')
            return;
        const active = document.activeElement;
        if (active && active !== document.body)
            return;
        const field = openField.value;
        if (!field)
            return;
        openField.value = undefined;
        void nextTick(() => {
            fieldTrigger(field)?.focus();
        });
    }, { flush: 'post' });
    function submitMove(event) {
        event.preventDefault();
        board.confirm();
    }
    // ---- Development diagnostics ----------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        const warned = new Set();
        const warnOnce = (key, report) => {
            if (warned.has(key))
                return;
            warned.add(key);
            report();
        };
        onMounted(() => {
            if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
                warnOnce('name', () => {
                    logGhostCode('GHOST051');
                });
            }
        });
        watch([
            board.index,
            () => props.cards,
            () => props.requestMove,
            () => props.lanes && !props.cardLane,
        ], ([idx, cards, requestMove, lanesIgnored]) => {
            if (lanesIgnored) {
                warnOnce('lanes', () => {
                    logGhostCode('GHOST087');
                });
            }
            for (const id of idx.problems.duplicateLaneIds ?? []) {
                warnOnce(`lane:${id}`, () => {
                    logGhostCode('GHOST052', { kind: 'lane', id });
                });
            }
            // Once for each lane that is missing, not for each of its cards.
            for (const { id, laneId } of idx.problems.unknownLanes ?? []) {
                const lane = laneId === undefined ? 'undefined' : `"${laneId}"`;
                warnOnce(`unknown-lane:${lane}`, () => {
                    logGhostCode('GHOST088', { id, lane });
                });
            }
            for (const id of idx.problems.duplicateColumnIds) {
                warnOnce(`column:${id}`, () => {
                    logGhostCode('GHOST052', { kind: 'column', id });
                });
            }
            for (const id of idx.problems.duplicateCardIds) {
                warnOnce(`card:${id}`, () => {
                    logGhostCode('GHOST052', { kind: 'card', id });
                });
            }
            for (const { id, columnId } of idx.problems.unknownColumns) {
                warnOnce(`unknown:${id}:${columnId}`, () => {
                    logGhostCode('GHOST053', { id, columnId });
                });
            }
            if (!requestMove) {
                for (const card of cards) {
                    if (card.movable === true) {
                        warnOnce(`movable:${card.id}`, () => {
                            logGhostCode('GHOST054', { id: card.id });
                        });
                    }
                }
            }
        }, { immediate: true });
    }
    let __VLS_exposed;
    defineExpose({
        focusCard: board.focusCard,
        openMove: board.openMove,
        announce: board.announce,
    });
    const __VLS_defaults = {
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
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(board, {});
        __VLS_withDotValue(drag, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(collapsedIds, {});
        __VLS_withDotValue(dialogOpen, {});
        __VLS_withDotValue(dialogPosition, {});
        __VLS_withDotValue(openField, {});
        __VLS_withDotValue(pendingOpen, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...(__VLS_unwrap(rootAttrs, {})),
            'data-part': "root",
            'data-ghost-board': true,
            'data-lanes': (__VLS_unwrap(flag, {})(board.value.index.value.lanes !== undefined)),
            'data-dragging': (__VLS_unwrap(flag, {})(drag.value.active.value)),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "region",
            ...(__VLS_unwrap(regionAttrs, {})),
            role: "region",
            tabindex: "0",
            'data-part': "region",
        });
        (__VLS_unwrap(regionListeners, {}));
        if (board.value.index.value.columns.length > 0) {
            const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(rows, {})));
            for (const [{ id: rowId, lane }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
                const __VLS_1 = (lane ? 'section' : __VLS_unwrap(NoLane, {}));
                // @ts-ignore
                const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                    // @ts-ignore
                    key: (lane?.id), 'aria-labelledby': (rowId), dataPart: "lane", dataLaneId: (lane?.id),
                }));
                const __VLS_3 = __VLS_2({
                    key: (lane?.id),
                    'aria-labelledby': (rowId),
                    dataPart: "lane",
                    dataLaneId: (lane?.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_2));
                var __VLS_4;
                const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
                if (lane) {
                    const __VLS_7 = (__VLS_unwrap(laneTag, {}));
                    // @ts-ignore
                    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                        // @ts-ignore
                        id: (rowId), dataPart: "lane-heading",
                    }));
                    const __VLS_9 = __VLS_8({
                        id: (rowId),
                        dataPart: "lane-heading",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
                    var __VLS_10;
                    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
                    const __VLS_14 = __VLS_asFunctionalSlot(slots.laneHeading);
                    __VLS_14({
                        ...(laneSlotProps(lane)),
                    });
                    (lane.title);
                    // @ts-ignore
                    [rootAttrs, flag, flag, board, board, drag, regionAttrs, regionListeners, rows, NoLane, laneTag,];
                }
                const __VLS_15 = __VLS_tryAsConstant((board.value.index.value.columns));
                for (const [column, columnOrdinal] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                        key: (column.id),
                        tabindex: "-1",
                        'aria-labelledby': (__VLS_unwrap(headingId, {})(rowId, columnOrdinal) + (lane ? ` ${rowId}` : '')),
                        'data-part': "column",
                        'data-column-id': (column.id),
                        'data-empty': (__VLS_unwrap(flag, {})(cardsOf(column, lane).length === 0)),
                        'data-collapsed': (__VLS_unwrap(flag, {})(board.value.isCollapsed(column.id))),
                        'data-drop-target': (__VLS_unwrap(flag, {})(dropTarget(column, lane) !== undefined)),
                        'data-drop-end': (__VLS_unwrap(flag, {})(dropTarget(column, lane)?.placement.kind === 'end')),
                        'data-drop-notice': (dropTarget(column, lane) ? drag.value.dropNotice.value?.tone : undefined),
                    });
                    const __VLS_16 = (__VLS_unwrap(headingTag, {}));
                    // @ts-ignore
                    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                        // @ts-ignore
                        id: (__VLS_unwrap(headingId, {})(rowId, columnOrdinal)), dataPart: "column-heading",
                    }));
                    const __VLS_18 = __VLS_17({
                        id: (__VLS_unwrap(headingId, {})(rowId, columnOrdinal)),
                        dataPart: "column-heading",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
                    var __VLS_19;
                    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
                    const __VLS_23 = __VLS_asFunctionalSlot(slots.columnHeading);
                    __VLS_23({
                        ...(columnSlotProps(column, lane)),
                    });
                    (column.title);
                    (' ');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'data-part': "column-count",
                    });
                    (text.value.columnCount(cardsOf(column, lane).length));
                    // @ts-ignore
                    [flag, flag, flag, flag, board, board, drag, headingId, headingId, headingTag, text,];
                    if (collapsedIds.value) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                            ...{ onClick: (...[$event]) => {
                                    void $event;
                                    if (!(board.value.index.value.columns.length > 0))
                                        throw 0;
                                    if (!(collapsedIds.value))
                                        throw 0;
                                    return (toggleColumn(column.id));
                                    // @ts-ignore
                                    [collapsedIds,];
                                } },
                            type: "button",
                            ...{ class: "ghost-button" },
                            'data-part': "column-toggle",
                            'data-tone': "neutral",
                            'data-size': "sm",
                            'aria-expanded': (!board.value.isCollapsed(column.id)),
                            'aria-controls': (!board.value.isCollapsed(column.id) &&
                                cardsOf(column, lane).length > 0
                                ? __VLS_unwrap(cardsId, {})(rowId, columnOrdinal)
                                : undefined),
                        });
                        /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                        (text.value.columnToggle);
                        const __VLS_24 = GhostVisuallyHidden || GhostVisuallyHidden;
                        // @ts-ignore
                        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                        // @ts-ignore
                        }));
                        const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
                        var __VLS_27;
                        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
                        (' ' + text.value.columnToggleContext(column, lane));
                        // @ts-ignore
                        [board, board, text, text, cardsId,];
                        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                            'aria-hidden': "true",
                            viewBox: "0 0 12 12",
                            width: "12",
                            height: "12",
                            fill: "none",
                            stroke: "currentColor",
                            'stroke-width': "2",
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            d: (board.value.isCollapsed(column.id)
                                ? 'm2 4 4 4 4-4'
                                : 'm2 8 4-4 4 4'),
                        });
                    }
                    if (!board.value.isCollapsed(column.id)) {
                        if (cardsOf(column, lane).length > 0) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
                                id: (collapsedIds.value ? __VLS_unwrap(cardsId, {})(rowId, columnOrdinal) : undefined),
                                'data-part': "cards",
                            });
                            const __VLS_30 = __VLS_tryAsConstant((cardsOf(column, lane)));
                            for (const [card] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                                    key: (card.id),
                                    tabindex: "-1",
                                    'data-part': "card",
                                    'data-card-id': (card.id),
                                    'data-pending': (__VLS_unwrap(flag, {})(board.value.outstanding.value.has(card.id))),
                                    'data-move-error': (__VLS_unwrap(flag, {})(board.value.lateErrors.value.has(card.id))),
                                    'data-movable': (__VLS_unwrap(flag, {})(board.value.isMovable(card))),
                                    'data-dragging': (__VLS_unwrap(flag, {})(drag.value.isDragged(card.id))),
                                    'data-drop-before': (__VLS_unwrap(flag, {})(dropBefore(card))),
                                    'data-drop-notice': (drag.value.isDragged(card.id)
                                        ? drag.value.dropNotice.value?.tone
                                        : undefined),
                                    ...{ style: (drag.value.cardStyle(card)) },
                                });
                                (cardListeners(card));
                                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                    'data-part': "card-content",
                                });
                                const __VLS_32 = __VLS_asFunctionalSlot(slots.card);
                                __VLS_32({
                                    ...(cardSlotProps(card)),
                                });
                                (card.title);
                                if (board.value.isMovable(card)) {
                                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                                        ...{ onClick: (...[$event]) => {
                                                void $event;
                                                if (!(board.value.index.value.columns.length > 0))
                                                    throw 0;
                                                if (!(!board.value.isCollapsed(column.id)))
                                                    throw 0;
                                                if (!(cardsOf(column, lane).length > 0))
                                                    throw 0;
                                                if (!(board.value.isMovable(card)))
                                                    throw 0;
                                                return (board.value.openMove(card.id));
                                                // @ts-ignore
                                                [flag, flag, flag, flag, flag, board, board, board, board, board, board, board, drag, drag, drag, drag, collapsedIds, cardsId,];
                                            } },
                                        type: "button",
                                        ...{ class: "ghost-button" },
                                        'data-part': "move-button",
                                        'data-tone': "neutral",
                                        'data-size': "sm",
                                        'aria-describedby': (moveStatus(card) !== undefined
                                            ? __VLS_unwrap(statusId, {})(card.id)
                                            : undefined),
                                    });
                                    /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                                    (text.value.moveButton);
                                    const __VLS_33 = GhostVisuallyHidden || GhostVisuallyHidden;
                                    // @ts-ignore
                                    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                                    // @ts-ignore
                                    }));
                                    const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
                                    var __VLS_36;
                                    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                                    (' ' + text.value.moveButtonContext(card));
                                    // @ts-ignore
                                    [text, text, statusId,];
                                }
                                if (moveStatus(card) !== undefined) {
                                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                        id: (__VLS_unwrap(statusId, {})(card.id)),
                                        'data-part': "move-status",
                                    });
                                    (moveStatus(card));
                                }
                                // @ts-ignore
                                [statusId,];
                            }
                        }
                        else {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "column-empty",
                            });
                            const __VLS_40 = __VLS_asFunctionalSlot(slots.columnEmpty);
                            __VLS_40({
                                ...(columnSlotProps(column, lane)),
                            });
                            (text.value.emptyColumn);
                        }
                        if (slots.columnFooter) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "column-footer",
                            });
                            const __VLS_42 = __VLS_asFunctionalSlot(slots.columnFooter);
                            __VLS_42({
                                ...(columnSlotProps(column, lane)),
                            });
                        }
                    }
                    // @ts-ignore
                    [text,];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
        }
        else if (slots.empty) {
            const __VLS_44 = __VLS_asFunctionalSlot(slots.empty);
            __VLS_44({});
        }
        const __VLS_45 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            role: "status", 'aria-live': "polite", dataPart: "status",
        }));
        const __VLS_47 = __VLS_46({
            role: "status",
            'aria-live': "polite",
            dataPart: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        (board.value.rootStatus.value);
        // @ts-ignore
        [board,];
        const __VLS_51 = GhostDialog || GhostDialog;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (dialogOpen.value),
        }));
        const __VLS_53 = __VLS_52({
            ...{ 'onUpdate:open': {} },
            open: (dialogOpen.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_52));
        let __VLS_56;
        const __VLS_57 = {
            /** @type {typeof __VLS_56.'update:open'} */
            'onUpdate:open': (onDialogOpenChange),
        };
        void __VLS_57;
        var __VLS_54;
        var __VLS_55;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_54.slots);
        if (dialogOpen.value) {
            const __VLS_59 = GhostDialogOverlay;
            // @ts-ignore
            const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                // @ts-ignore
                portalTo: (__VLS_ctx.portalTo),
            }));
            const __VLS_61 = __VLS_60({
                portalTo: (__VLS_ctx.portalTo),
            }, ...__VLS_functionalComponentArgsRest(__VLS_60));
        }
        if (board.value.dialog.value && board.value.dialogEntry.value) {
            const __VLS_64 = GhostDialogContent || GhostDialogContent;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                portalTo: (__VLS_ctx.portalTo), dataBoardDialog: (__VLS_unwrap(dialogKey, {})), dataBoardPart: "dialog", 'aria-describedby': (__VLS_unwrap(dialogDescribedBy, {})), initialFocus: (initialFocus), returnFocus: (board.value.dialogReturnElement),
            }));
            const __VLS_66 = __VLS_65({
                portalTo: (__VLS_ctx.portalTo),
                dataBoardDialog: (__VLS_unwrap(dialogKey, {})),
                dataBoardPart: "dialog",
                'aria-describedby': (__VLS_unwrap(dialogDescribedBy, {})),
                initialFocus: (initialFocus),
                returnFocus: (board.value.dialogReturnElement),
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            var __VLS_67;
            const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
            const __VLS_70 = GhostDialogTitle || GhostDialogTitle;
            // @ts-ignore
            const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            }));
            const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
            var __VLS_73;
            const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
            (text.value.dialogTitle(board.value.dialogEntry.value.card));
            // @ts-ignore
            [board, board, board, board, text, dialogOpen, dialogOpen, portalTo, portalTo, dialogKey, dialogDescribedBy,];
            const __VLS_76 = GhostDialogDescription || GhostDialogDescription;
            // @ts-ignore
            const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            }));
            const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
            var __VLS_79;
            const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
            if (dialogPosition.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (__VLS_unwrap(descriptionId, {})),
                });
                (text.value.currentPosition(dialogPosition.value));
            }
            // @ts-ignore
            [text, dialogPosition, dialogPosition, descriptionId,];
            __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
                ...{ onSubmit: (submitMove) },
                novalidate: true,
            });
            const __VLS_82 = __VLS_tryAsConstant((__VLS_unwrap(placeFields, {})));
            for (const [field] of __VLS_vFor(__VLS_nonNull(__VLS_82))) {
                const __VLS_83 = GhostField || GhostField;
                // @ts-ignore
                const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
                    // @ts-ignore
                    key: (`${field.name}-${String(field.key)}`), invalid: (field.error !== undefined), dataBoardPart: (`${field.name}-field`),
                }));
                const __VLS_85 = __VLS_84({
                    key: (`${field.name}-${String(field.key)}`),
                    invalid: (field.error !== undefined),
                    dataBoardPart: (`${field.name}-field`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_84));
                var __VLS_86;
                const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
                const __VLS_89 = GhostFieldLabel || GhostFieldLabel;
                // @ts-ignore
                const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
                // @ts-ignore
                }));
                const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
                var __VLS_92;
                const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
                (field.label);
                // @ts-ignore
                [placeFields,];
                const __VLS_95 = GhostFieldControl || GhostFieldControl;
                // @ts-ignore
                const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
                // @ts-ignore
                }));
                const __VLS_97 = __VLS_96({}, ...__VLS_functionalComponentArgsRest(__VLS_96));
                var __VLS_98;
                {
                    const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
                    const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_100));
                    const __VLS_101 = GhostSelect || GhostSelect;
                    // @ts-ignore
                    const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
                        // @ts-ignore
                        ...{ 'onUpdate:open': {} }, ...{ 'onUpdate:modelValue': {} }, open: (openField.value === field.name), modelValue: (field.value), disabled: (pendingOpen.value),
                    }));
                    const __VLS_103 = __VLS_102({
                        ...{ 'onUpdate:open': {} },
                        ...{ 'onUpdate:modelValue': {} },
                        open: (openField.value === field.name),
                        modelValue: (field.value),
                        disabled: (pendingOpen.value),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_102));
                    let __VLS_106;
                    const __VLS_107 = {
                        /** @type {typeof __VLS_106.'update:open'} */
                        'onUpdate:open': (...[$event]) => {
                            void $event;
                            if (!(board.value.dialog.value && board.value.dialogEntry.value))
                                throw 0;
                            return (setFieldOpen(field.name, $event));
                            // @ts-ignore
                            [openField, pendingOpen,];
                        },
                    };
                    void __VLS_107;
                    const __VLS_108 = {
                        /** @type {typeof __VLS_106.'update:modelValue'} */
                        'onUpdate:modelValue': (...[$event]) => {
                            void $event;
                            if (!(board.value.dialog.value && board.value.dialogEntry.value))
                                throw 0;
                            return (board.value.setPlace(field.name, $event));
                            // @ts-ignore
                            [board,];
                        },
                    };
                    void __VLS_108;
                    var __VLS_104;
                    var __VLS_105;
                    const { default: __VLS_109 } = __VLS_nonNull(__VLS_104.slots);
                    const __VLS_110 = GhostSelectTrigger || GhostSelectTrigger;
                    // @ts-ignore
                    const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                        // @ts-ignore
                        ...(control), ...{ class: "ghost-select-trigger" },
                    }));
                    const __VLS_112 = __VLS_111({
                        ...(control),
                        ...{ class: "ghost-select-trigger" },
                    }, ...__VLS_functionalComponentArgsRest(__VLS_111));
                    /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
                    var __VLS_113;
                    const { default: __VLS_115 } = __VLS_nonNull(__VLS_113.slots);
                    const __VLS_116 = GhostSelectValue;
                    // @ts-ignore
                    const __VLS_117 = __VLS_asFunctionalComponent1(__VLS_116, new __VLS_116({
                    // @ts-ignore
                    }));
                    const __VLS_118 = __VLS_117({}, ...__VLS_functionalComponentArgsRest(__VLS_117));
                    // @ts-ignore
                    [];
                    const __VLS_121 = GhostSelectContent || GhostSelectContent;
                    // @ts-ignore
                    const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
                        // @ts-ignore
                        portalTo: (__VLS_ctx.portalTo), dataBoardList: (field.name),
                    }));
                    const __VLS_123 = __VLS_122({
                        portalTo: (__VLS_ctx.portalTo),
                        dataBoardList: (field.name),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_122));
                    var __VLS_124;
                    const { default: __VLS_126 } = __VLS_nonNull(__VLS_124.slots);
                    const __VLS_127 = __VLS_tryAsConstant((field.options));
                    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_127))) {
                        const __VLS_128 = GhostSelectOption || GhostSelectOption;
                        // @ts-ignore
                        const __VLS_129 = __VLS_asFunctionalComponent1(__VLS_128, new __VLS_128({
                            // @ts-ignore
                            key: (option.id), value: (option.id),
                        }));
                        const __VLS_130 = __VLS_129({
                            key: (option.id),
                            value: (option.id),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_129));
                        var __VLS_131;
                        const { default: __VLS_133 } = __VLS_nonNull(__VLS_131.slots);
                        (option.title);
                        // @ts-ignore
                        [portalTo,];
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
                if (field.error) {
                    const __VLS_134 = GhostFieldError || GhostFieldError;
                    // @ts-ignore
                    const __VLS_135 = __VLS_asFunctionalComponent1(__VLS_134, new __VLS_134({
                    // @ts-ignore
                    }));
                    const __VLS_136 = __VLS_135({}, ...__VLS_functionalComponentArgsRest(__VLS_135));
                    var __VLS_137;
                    const { default: __VLS_139 } = __VLS_nonNull(__VLS_137.slots);
                    (field.error);
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            const __VLS_140 = GhostField || GhostField;
            // @ts-ignore
            const __VLS_141 = __VLS_asFunctionalComponent1(__VLS_140, new __VLS_140({
                // @ts-ignore
                key: (`position-${String(board.value.dialog.value.positionKey)}`), invalid: (board.value.dialog.value.positionError !== undefined), dataBoardPart: "position-field",
            }));
            const __VLS_142 = __VLS_141({
                key: (`position-${String(board.value.dialog.value.positionKey)}`),
                invalid: (board.value.dialog.value.positionError !== undefined),
                dataBoardPart: "position-field",
            }, ...__VLS_functionalComponentArgsRest(__VLS_141));
            var __VLS_143;
            const { default: __VLS_145 } = __VLS_nonNull(__VLS_143.slots);
            const __VLS_146 = GhostFieldLabel || GhostFieldLabel;
            // @ts-ignore
            const __VLS_147 = __VLS_asFunctionalComponent1(__VLS_146, new __VLS_146({
            // @ts-ignore
            }));
            const __VLS_148 = __VLS_147({}, ...__VLS_functionalComponentArgsRest(__VLS_147));
            var __VLS_149;
            const { default: __VLS_151 } = __VLS_nonNull(__VLS_149.slots);
            (text.value.positionField);
            // @ts-ignore
            [board, board, text,];
            const __VLS_152 = GhostFieldControl || GhostFieldControl;
            // @ts-ignore
            const __VLS_153 = __VLS_asFunctionalComponent1(__VLS_152, new __VLS_152({
            // @ts-ignore
            }));
            const __VLS_154 = __VLS_153({}, ...__VLS_functionalComponentArgsRest(__VLS_153));
            var __VLS_155;
            {
                const { default: __VLS_157 } = __VLS_nonNull(__VLS_155.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_157));
                const __VLS_158 = GhostSelect || GhostSelect;
                // @ts-ignore
                const __VLS_159 = __VLS_asFunctionalComponent1(__VLS_158, new __VLS_158({
                    // @ts-ignore
                    ...{ 'onUpdate:open': {} }, ...{ 'onUpdate:modelValue': {} }, open: (openField.value === 'position'), modelValue: (__VLS_unwrap(positionValue, {})), disabled: (pendingOpen.value || board.value.dialogPositionOptions.value.length === 0),
                }));
                const __VLS_160 = __VLS_159({
                    ...{ 'onUpdate:open': {} },
                    ...{ 'onUpdate:modelValue': {} },
                    open: (openField.value === 'position'),
                    modelValue: (__VLS_unwrap(positionValue, {})),
                    disabled: (pendingOpen.value || board.value.dialogPositionOptions.value.length === 0),
                }, ...__VLS_functionalComponentArgsRest(__VLS_159));
                let __VLS_163;
                const __VLS_164 = {
                    /** @type {typeof __VLS_163.'update:open'} */
                    'onUpdate:open': (...[$event]) => {
                        void $event;
                        if (!(board.value.dialog.value && board.value.dialogEntry.value))
                            throw 0;
                        return (setFieldOpen('position', $event));
                        // @ts-ignore
                        [board, openField, pendingOpen, positionValue,];
                    },
                };
                void __VLS_164;
                const __VLS_165 = {
                    /** @type {typeof __VLS_163.'update:modelValue'} */
                    'onUpdate:modelValue': (...[$event]) => {
                        void $event;
                        if (!(board.value.dialog.value && board.value.dialogEntry.value))
                            throw 0;
                        return (board.value.setPlacement($event));
                        // @ts-ignore
                        [board,];
                    },
                };
                void __VLS_165;
                var __VLS_161;
                var __VLS_162;
                const { default: __VLS_166 } = __VLS_nonNull(__VLS_161.slots);
                const __VLS_167 = GhostSelectTrigger || GhostSelectTrigger;
                // @ts-ignore
                const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
                    // @ts-ignore
                    ...(field), ...{ class: "ghost-select-trigger" },
                }));
                const __VLS_169 = __VLS_168({
                    ...(field),
                    ...{ class: "ghost-select-trigger" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_168));
                /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
                var __VLS_170;
                const { default: __VLS_172 } = __VLS_nonNull(__VLS_170.slots);
                const __VLS_173 = GhostSelectValue || GhostSelectValue;
                // @ts-ignore
                const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
                // @ts-ignore
                }));
                const __VLS_175 = __VLS_174({}, ...__VLS_functionalComponentArgsRest(__VLS_174));
                var __VLS_176;
                {
                    const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
                    const [{ values }] = __VLS_vSlot(__VLS_nonNull(__VLS_178));
                    (positionLabel(values[0]));
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                const __VLS_179 = GhostSelectContent || GhostSelectContent;
                // @ts-ignore
                const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
                    // @ts-ignore
                    portalTo: (__VLS_ctx.portalTo), dataBoardList: "position",
                }));
                const __VLS_181 = __VLS_180({
                    portalTo: (__VLS_ctx.portalTo),
                    dataBoardList: "position",
                }, ...__VLS_functionalComponentArgsRest(__VLS_180));
                var __VLS_182;
                const { default: __VLS_184 } = __VLS_nonNull(__VLS_182.slots);
                const __VLS_185 = __VLS_tryAsConstant((board.value.dialogPositionOptions.value));
                for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_185))) {
                    const __VLS_186 = GhostSelectOption || GhostSelectOption;
                    // @ts-ignore
                    const __VLS_187 = __VLS_asFunctionalComponent1(__VLS_186, new __VLS_186({
                        // @ts-ignore
                        key: (option.value), value: (option.value), textValue: (option.textValue), dataCurrent: (__VLS_unwrap(flag, {})(option.current)),
                    }));
                    const __VLS_188 = __VLS_187({
                        key: (option.value),
                        value: (option.value),
                        textValue: (option.textValue),
                        dataCurrent: (__VLS_unwrap(flag, {})(option.current)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_187));
                    var __VLS_189;
                    const { default: __VLS_191 } = __VLS_nonNull(__VLS_189.slots);
                    (option.label);
                    // @ts-ignore
                    [flag, board, portalTo,];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            if (board.value.dialog.value.positionError) {
                const __VLS_192 = GhostFieldError || GhostFieldError;
                // @ts-ignore
                const __VLS_193 = __VLS_asFunctionalComponent1(__VLS_192, new __VLS_192({
                // @ts-ignore
                }));
                const __VLS_194 = __VLS_193({}, ...__VLS_functionalComponentArgsRest(__VLS_193));
                var __VLS_195;
                const { default: __VLS_197 } = __VLS_nonNull(__VLS_195.slots);
                (board.value.dialog.value.positionError);
                // @ts-ignore
                [board, board,];
            }
            // @ts-ignore
            [];
            if (board.value.notice.value) {
                const __VLS_198 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_199 = __VLS_asFunctionalComponent1(__VLS_198, new __VLS_198({
                    // @ts-ignore
                    id: (__VLS_unwrap(noticeId, {})), announce: "off", dataBoardPart: "move-notice", dataTone: (board.value.notice.value.tone),
                }));
                const __VLS_200 = __VLS_199({
                    id: (__VLS_unwrap(noticeId, {})),
                    announce: "off",
                    dataBoardPart: "move-notice",
                    dataTone: (board.value.notice.value.tone),
                }, ...__VLS_functionalComponentArgsRest(__VLS_199));
                var __VLS_201;
                const { default: __VLS_203 } = __VLS_nonNull(__VLS_201.slots);
                {
                    const { message: __VLS_204 } = __VLS_nonNull(__VLS_201.slots);
                    (board.value.notice.value.message);
                    // @ts-ignore
                    [board, board, board, noticeId,];
                }
                // @ts-ignore
                [];
            }
            if (board.value.dialog.value.error !== undefined) {
                const __VLS_205 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
                    // @ts-ignore
                    id: (__VLS_unwrap(errorId, {})), announce: "off", dataBoardPart: "move-error",
                }));
                const __VLS_207 = __VLS_206({
                    id: (__VLS_unwrap(errorId, {})),
                    announce: "off",
                    dataBoardPart: "move-error",
                }, ...__VLS_functionalComponentArgsRest(__VLS_206));
                var __VLS_208;
                const { default: __VLS_210 } = __VLS_nonNull(__VLS_208.slots);
                {
                    const { message: __VLS_211 } = __VLS_nonNull(__VLS_208.slots);
                    (board.value.dialog.value.error);
                    // @ts-ignore
                    [board, board, errorId,];
                }
                // @ts-ignore
                [];
            }
            const __VLS_212 = GhostButton || GhostButton;
            // @ts-ignore
            const __VLS_213 = __VLS_asFunctionalComponent1(__VLS_212, new __VLS_212({
                // @ts-ignore
                type: "submit", loading: (pendingOpen.value), 'aria-describedby': (__VLS_unwrap(confirmDescribedBy, {})), dataBoardPart: "move-confirm",
            }));
            const __VLS_214 = __VLS_213({
                type: "submit",
                loading: (pendingOpen.value),
                'aria-describedby': (__VLS_unwrap(confirmDescribedBy, {})),
                dataBoardPart: "move-confirm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_213));
            var __VLS_215;
            const { default: __VLS_217 } = __VLS_nonNull(__VLS_215.slots);
            (pendingOpen.value
                ? (pendingText(board.value.dialog.value.cardId) ?? text.value.confirm)
                : text.value.confirm);
            // @ts-ignore
            [board, text, text, pendingOpen, pendingOpen, confirmDescribedBy,];
            const __VLS_218 = GhostButton || GhostButton;
            // @ts-ignore
            const __VLS_219 = __VLS_asFunctionalComponent1(__VLS_218, new __VLS_218({
                // @ts-ignore
                ...{ 'onClick': {} }, type: "button", dataBoardPart: "move-cancel", dataTone: "neutral",
            }));
            const __VLS_220 = __VLS_219({
                ...{ 'onClick': {} },
                type: "button",
                dataBoardPart: "move-cancel",
                dataTone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_219));
            let __VLS_223;
            const __VLS_224 = {
                /** @type {typeof __VLS_223.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(board.value.dialog.value && board.value.dialogEntry.value))
                        throw 0;
                    return (board.value.dismissDialog());
                    // @ts-ignore
                    [board,];
                },
            };
            void __VLS_224;
            var __VLS_221;
            var __VLS_222;
            const { default: __VLS_225 } = __VLS_nonNull(__VLS_221.slots);
            (pendingOpen.value ? text.value.close : text.value.cancel);
            // @ts-ignore
            [text, text, pendingOpen,];
            const __VLS_226 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_227 = __VLS_asFunctionalComponent1(__VLS_226, new __VLS_226({
                // @ts-ignore
                role: "status", 'aria-live': "polite", dataPart: "status",
            }));
            const __VLS_228 = __VLS_227({
                role: "status",
                'aria-live': "polite",
                dataPart: "status",
            }, ...__VLS_functionalComponentArgsRest(__VLS_227));
            var __VLS_229;
            const { default: __VLS_231 } = __VLS_nonNull(__VLS_229.slots);
            (board.value.dialogStatus.value);
            // @ts-ignore
            [board,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
