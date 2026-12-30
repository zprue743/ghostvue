import '@ghostvue/themes/recipes/board.css';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCheckbox, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, } from '@ghostvue/themes';
import { GhostBoard, } from '@ghostvue/vue';
/*
 * The board has no card limit, no shortcut and no selection of its own. This
 * page adds all three around it. Every way to move a card (Move to…, a drag,
 * the shortcut and the menu for selected cards) asks the same `limitReason`
 * and changes the same records, so none of them can overfill a column.
 */
const columns = [
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
/** The most cards each column takes. A column without an entry has no limit. */
const limits = { doing: 2 };
const issues = shallowRef([
    { id: 'login', columnId: 'todo', title: 'Fix login' },
    { id: 'docs', columnId: 'todo', title: 'Update docs' },
    { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
    { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
]);
const selected = shallowRef(new Set());
/** Why the last shortcut or menu move was refused. Move to… and a drag show their own reason. */
const refusal = shallowRef('');
const board = useTemplateRef('board');
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const selectedCards = computed(() => issues.value.filter((issue) => selected.value.has(issue.id)));
function cardsIn(columnId) {
    return issues.value.filter((issue) => issue.columnId === columnId);
}
function columnTitle(columnId) {
    return columns.find((column) => column.id === columnId)?.title ?? columnId;
}
function cardsText(count) {
    return `${String(count)} ${count === 1 ? 'card' : 'cards'}`;
}
function isFull(columnId) {
    const limit = limits[columnId];
    return limit !== undefined && cardsIn(columnId).length >= limit;
}
/** Why these cards can't all go to the column, or `undefined` when they fit. */
function limitReason(moving, toColumnId) {
    const limit = limits[toColumnId];
    const arriving = moving.filter((card) => card.columnId !== toColumnId).length;
    // A reorder adds nothing, so it stays possible in a full column.
    if (limit === undefined || arriving === 0)
        return undefined;
    const room = limit - cardsIn(toColumnId).length;
    if (arriving <= room)
        return undefined;
    const title = columnTitle(toColumnId);
    return room > 0
        ? `${title} has room for only ${String(room)} more. Select fewer cards.`
        : `${title} is full, with ${cardsText(limit)}. Move one out first.`;
}
/** The app's ordering rule: before the named card, or after the column's last card. */
function place(ids, toColumnId, placement) {
    const rest = issues.value.filter((issue) => !ids.has(issue.id));
    const moving = issues.value
        .filter((issue) => ids.has(issue.id))
        .map((issue) => ({ ...issue, columnId: toColumnId }));
    const anchor = placement.kind === 'before'
        ? rest.findIndex((issue) => issue.id === placement.cardId)
        : -1;
    const at = anchor >= 0
        ? anchor
        : rest.map((issue) => issue.columnId).lastIndexOf(toColumnId) + 1;
    issues.value = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
}
/* Move to… and dragging. The warning comes before the choice is confirmed. */
function describeMove(request, card) {
    const message = limitReason([card], request.toColumnId);
    return message === undefined ? undefined : { tone: 'warning', message };
}
function requestMove(request) {
    refusal.value = '';
    const card = issues.value.find((issue) => issue.id === request.cardId);
    // Checked again here: the column can fill up while the dialog is open.
    const reason = card && limitReason([card], request.toColumnId);
    if (reason !== undefined)
        return { status: 'rejected', message: reason };
    place(new Set([request.cardId]), request.toColumnId, request.placement);
    return { status: 'accepted' };
}
/** Shows and announces why the page itself refused a move. */
function refuse(reason) {
    refusal.value = reason;
    board.value?.announce(reason);
}
/*
 * Alt+Shift with an arrow key moves the card that has focus. The listener is on
 * the wrapper, and `data-card-id` says which card the key was pressed in. The
 * board keeps focus on the card by ID, so the next press moves it further.
 */
function onKeydown(event) {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey)
        return;
    if (!event.key.startsWith('Arrow'))
        return;
    const target = event.target;
    if (!(target instanceof HTMLElement))
        return;
    const element = target.closest('[data-card-id]');
    const card = issues.value.find((issue) => issue.id === element?.dataset['cardId']);
    if (!element || !card)
        return;
    event.preventDefault();
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        moveWithinColumn(card, event.key === 'ArrowUp' ? -1 : 1);
        return;
    }
    const isRtl = getComputedStyle(element).direction === 'rtl';
    moveToNextColumn(card, (event.key === 'ArrowRight') === isRtl ? -1 : 1);
}
function moveWithinColumn(card, step) {
    const siblings = cardsIn(card.columnId);
    const from = siblings.indexOf(card);
    if (!siblings[from + step])
        return;
    // Down means before the card after the next one, or at the end.
    const anchor = siblings[step === -1 ? from - 1 : from + 2];
    moveOne(card, card.columnId, anchor ? { kind: 'before', cardId: anchor.id } : { kind: 'end' });
}
function moveToNextColumn(card, step) {
    const from = columns.findIndex((column) => column.id === card.columnId);
    const to = columns[from + step];
    if (to)
        moveOne(card, to.id, { kind: 'end' });
}
function moveOne(card, toColumnId, placement) {
    const reason = limitReason([card], toColumnId);
    if (reason !== undefined) {
        refuse(reason);
        return;
    }
    refusal.value = '';
    place(new Set([card.id]), toColumnId, placement);
    const siblings = cardsIn(toColumnId);
    const position = siblings.findIndex((issue) => issue.id === card.id) + 1;
    // The board announces the moves it requested. This one is the page's.
    board.value?.announce(`${card.title} moved to ${columnTitle(toColumnId)}, ${String(position)} of ${String(siblings.length)}.`);
}
function toggleSelected(id, isSelected) {
    const next = new Set(selected.value);
    if (isSelected)
        next.add(id);
    else
        next.delete(id);
    selected.value = next;
}
/*
 * All selected cards move in one change of the records, or none does. They stay
 * selected, so the menu button keeps focus and a second move needs no new
 * selection.
 */
function moveSelected(toColumnId) {
    const moving = selectedCards.value;
    const reason = limitReason(moving, toColumnId);
    if (reason !== undefined) {
        refuse(reason);
        return;
    }
    refusal.value = '';
    place(selected.value, toColumnId, { kind: 'end' });
    board.value?.announce(`${cardsText(moving.length)} moved to ${columnTitle(toColumnId)}.`);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selectedCards, {});
    __VLS_withDotValue(refusal, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(limits, {});
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['limits__hint']} */ ;
    /** @type {__VLS_StyleScopedClasses['limits__refusal']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "limits ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['limits']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "limits__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['limits__toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "limits__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['limits__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm", disabled: (selectedCards.value.length === 0),
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
        size: "sm",
        disabled: (selectedCards.value.length === 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    (selectedCards.value.length);
    // @ts-ignore
    [GhostButton, selectedCards, selectedCards,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        placement: "bottom-end", offset: (4),
    }));
    const __VLS_14 = __VLS_13({
        placement: "bottom-end",
        offset: (4),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    const __VLS_18 = __VLS_tryAsConstant((__VLS_unwrap(columns, {})));
    for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            ...{ 'onSelect': {} }, key: (column.id),
        }));
        const __VLS_21 = __VLS_20({
            ...{ 'onSelect': {} },
            key: (column.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        let __VLS_24;
        const __VLS_25 = {
            /** @type {typeof __VLS_24.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (moveSelected(column.id));
                // @ts-ignore
                [columns,];
            },
        };
        void __VLS_25;
        var __VLS_22;
        var __VLS_23;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
        (column.title);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (refusal.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "limits__refusal" },
        });
        /** @type {__VLS_StyleScopedClasses['limits__refusal']} */ ;
        (refusal.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onKeydown: (onKeydown) },
        ...{ class: "limits__board" },
    });
    /** @type {__VLS_StyleScopedClasses['limits__board']} */ ;
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        ref: "board", 'aria-label': "Team board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove), describeMove: (describeMove), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_29 = __VLS_28({
        ref: "board",
        'aria-label': "Team board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
        describeMove: (describeMove),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    {
        const { columnHeading: __VLS_33 } = __VLS_nonNull(__VLS_30.slots);
        const [{ column, count }] = __VLS_vSlot(__VLS_nonNull(__VLS_33));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "limits__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['limits__heading']} */ ;
        (column.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "limits__count" },
        });
        /** @type {__VLS_StyleScopedClasses['limits__count']} */ ;
        (limits.value[column.id] === undefined
            ? cardsText(count)
            : `${String(count)} of ${cardsText(limits.value[column.id] ?? 0)}`);
        if (isFull(column.id)) {
            let __VLS_34;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
                // @ts-ignore
                tone: "warning",
            }));
            const __VLS_36 = __VLS_35({
                tone: "warning",
            }, ...__VLS_functionalComponentArgsRest(__VLS_35));
            var __VLS_37;
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
            // @ts-ignore
            [columns, refusal, refusal, issues, portalHost, limits, limits,];
        }
        // @ts-ignore
        [];
    }
    {
        const { card: __VLS_40 } = __VLS_nonNull(__VLS_30.slots);
        const [{ card }] = __VLS_vSlot(__VLS_nonNull(__VLS_40));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "limits__card" },
        });
        /** @type {__VLS_StyleScopedClasses['limits__card']} */ ;
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (selected.value.has(card.id)), 'aria-label': (`Select ${card.title}`),
        }));
        const __VLS_43 = __VLS_42({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (selected.value.has(card.id)),
            'aria-label': (`Select ${card.title}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        let __VLS_46;
        const __VLS_47 = {
            /** @type {typeof __VLS_46.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (toggleSelected(card.id, $event === true));
                // @ts-ignore
                [selected,];
            },
        };
        void __VLS_47;
        var __VLS_44;
        var __VLS_45;
        (card.title);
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
