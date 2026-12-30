import '@ghostvue/themes/recipes/board.css';
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { GhostBoard, } from '@ghostvue/vue';
/*
 * Collapsed columns and column order, on the themed board. Both are this
 * page's records: `collapsedColumns` is bound with v-model, and the order is
 * the array the page passes as `columns`. The board gives every column a
 * toggle and keeps focus where it was, also on a button whose column moves.
 */
const allColumns = [
    { id: 'triage', title: 'Triage' },
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
const defaultOrder = allColumns.map(({ id }) => id);
const issues = shallowRef([
    { id: 'crash', columnId: 'triage', title: 'Crash on save' },
    { id: 'login', columnId: 'todo', title: 'Fix login' },
    { id: 'docs', columnId: 'todo', title: 'Update docs' },
    { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
    { id: 'export', columnId: 'done', title: 'Add CSV export' },
]);
// Save these two to bring back someone's view of the board.
const order = shallowRef(defaultOrder);
const collapsed = shallowRef(['triage', 'done']);
const columns = computed(() => order.value.flatMap((id) => allColumns.filter((column) => column.id === id)));
const board = useTemplateRef('board');
const portalHost = useTemplateRef('portalHost');
function moveColumn(column, step) {
    const from = order.value.indexOf(column.id);
    const to = from + step;
    // The buttons of the first and last column are only `aria-disabled`, so the
    // pressed one keeps focus when its column reaches the edge.
    if (to < 0 || to >= order.value.length)
        return;
    const next = order.value.filter((id) => id !== column.id);
    next.splice(to, 0, column.id);
    order.value = next;
    board.value?.announce(`${column.title} is now column ${String(to + 1)} of ${String(order.value.length)}.`);
}
function resetView() {
    order.value = defaultOrder;
    collapsed.value = [];
    board.value?.announce('All columns shown in their first order.');
}
/* The board expands nothing by itself, so a link to a card does it first. */
async function showCard(id) {
    const card = issues.value.find((issue) => issue.id === id);
    collapsed.value = collapsed.value.filter((columnId) => columnId !== card?.columnId);
    await nextTick();
    board.value?.focusCard(id);
}
function requestMove(request) {
    const moving = issues.value.find((issue) => issue.id === request.cardId);
    if (!moving)
        return { status: 'rejected', message: 'This card is gone.' };
    if (moving.id === 'crash' && request.toColumnId === 'done') {
        return {
            status: 'rejected',
            message: 'Crash on save needs a fix version before it can be done.',
        };
    }
    const rest = issues.value.filter((issue) => issue !== moving);
    const { placement } = request;
    const at = placement.kind === 'before'
        ? rest.findIndex((issue) => issue.id === placement.cardId)
        : rest.length;
    issues.value = [
        ...rest.slice(0, at),
        { ...moving, columnId: request.toColumnId },
        ...rest.slice(at),
    ];
    return { status: 'accepted' };
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(order, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "columns ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "columns__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['columns__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (...[$event]) => {
            void $event;
            return (showCard('export'));
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (resetView),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ref: "board", collapsedColumns: (__VLS_unwrap(collapsed, {})), 'aria-label': "Team board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_18 = __VLS_17({
        ref: "board",
        collapsedColumns: (__VLS_unwrap(collapsed, {})),
        'aria-label': "Team board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    {
        const { columnFooter: __VLS_22 } = __VLS_nonNull(__VLS_19.slots);
        const [{ column }] = __VLS_vSlot(__VLS_nonNull(__VLS_22));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "columns__order" },
        });
        /** @type {__VLS_StyleScopedClasses['columns__order']} */ ;
        let __VLS_23;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`Move ${column.title} earlier`), 'aria-disabled': (column.id === order.value[0] ? 'true' : undefined),
        }));
        const __VLS_25 = __VLS_24({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`Move ${column.title} earlier`),
            'aria-disabled': (column.id === order.value[0] ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        let __VLS_28;
        const __VLS_29 = {
            /** @type {typeof __VLS_28.click} */
            onClick: (...[$event]) => {
                void $event;
                return (moveColumn(column, -1));
                // @ts-ignore
                [collapsed, columns, issues, portalHost, order,];
            },
        };
        void __VLS_29;
        var __VLS_26;
        var __VLS_27;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "columns__arrow" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['columns__arrow']} */ ;
        // @ts-ignore
        [];
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`Move ${column.title} later`), 'aria-disabled': (column.id === order.value.at(-1) ? 'true' : undefined),
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`Move ${column.title} later`),
            'aria-disabled': (column.id === order.value.at(-1) ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.click} */
            onClick: (...[$event]) => {
                void $event;
                return (moveColumn(column, 1));
                // @ts-ignore
                [order,];
            },
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "columns__arrow" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['columns__arrow']} */ ;
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
