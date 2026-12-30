import { reactive, shallowRef, useId, useTemplateRef } from 'vue';
import { GhostBoard, GhostVisuallyHidden, } from '@ghostvue/vue';
/*
 * Quick add in the `columnFooter` slot and a move shortcut, on the headless
 * board. The board creates no cards and takes no keys: this page owns the
 * records, gives each new card a stable ID, and applies one rule, In progress
 * takes two cards, to adding, to the shortcut and to Move to…. A refused
 * change leaves the records as they were and focus where it was.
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
    { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
]);
/** Typed titles and the last refusal, per column footer. */
const drafts = reactive({});
const errors = reactive({});
let lastId = 0;
// Prefix for the error IDs, unique even with two boards on one page.
const errorIdPrefix = useId();
const board = useTemplateRef('board');
function cardsIn(columnId) {
    return issues.value.filter((issue) => issue.columnId === columnId);
}
function columnTitle(columnId) {
    return columns.find((column) => column.id === columnId)?.title ?? columnId;
}
/** Why one more card can't enter the column, or `undefined` when it fits. */
function fullReason(card, toColumnId) {
    const limit = limits[toColumnId];
    // A reorder adds nothing, so it stays possible in a full column.
    if (limit === undefined || card?.columnId === toColumnId)
        return undefined;
    if (cardsIn(toColumnId).length < limit)
        return undefined;
    return `${columnTitle(toColumnId)} is full, with ${String(limit)} cards. Move one out first.`;
}
function positionText(card) {
    const siblings = cardsIn(card.columnId);
    const index = siblings.findIndex((issue) => issue.id === card.id);
    return `${String(index + 1)} of ${String(siblings.length)}`;
}
/*
 * The form keeps focus in its field, so the next card can be typed at once.
 * The new card is appended to a new array; existing records are reused as
 * they are, so every other card keeps its ID and element.
 */
function quickAdd(column) {
    const title = (drafts[column.id] ?? '').trim();
    const reason = title === '' ? 'Type a title first.' : fullReason(undefined, column.id);
    if (reason !== undefined) {
        errors[column.id] = reason;
        board.value?.announce(reason);
        return;
    }
    lastId += 1;
    const card = {
        id: `new-${String(lastId)}`,
        columnId: column.id,
        title,
    };
    issues.value = [...issues.value, card];
    drafts[column.id] = '';
    errors[column.id] = '';
    board.value?.announce(`${title} added to ${column.title}, ${positionText(card)}.`);
}
/** The app's ordering rule: before the named card, or after the column's last card. */
function place(card, toColumnId, placement) {
    const rest = issues.value.filter((issue) => issue.id !== card.id);
    const moved = { ...card, columnId: toColumnId };
    const anchor = placement.kind === 'before'
        ? rest.findIndex((issue) => issue.id === placement.cardId)
        : -1;
    const at = anchor >= 0
        ? anchor
        : rest.map((issue) => issue.columnId).lastIndexOf(toColumnId) + 1;
    issues.value = [...rest.slice(0, at), moved, ...rest.slice(at)];
    return moved;
}
/* Move to… and dragging. Checked when asked: the column can fill meanwhile. */
function requestMove(request) {
    const card = issues.value.find((issue) => issue.id === request.cardId);
    if (!card)
        return { status: 'rejected', message: 'This card is gone.' };
    const reason = fullReason(card, request.toColumnId);
    if (reason !== undefined)
        return { status: 'rejected', message: reason };
    place(card, request.toColumnId, request.placement);
    return { status: 'accepted' };
}
/*
 * Alt+Shift with an arrow key moves the card that has focus. The listener is
 * on the wrapper, and `data-card-id` says which card the key was pressed in.
 * The board keeps focus on the card by ID, so the next press moves it further.
 * A refused move changes nothing and leaves focus where it is.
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
        const siblings = cardsIn(card.columnId);
        const from = siblings.indexOf(card);
        const step = event.key === 'ArrowUp' ? -1 : 1;
        if (!siblings[from + step])
            return;
        // Down means before the card after the next one, or at the end.
        const anchor = siblings[step === -1 ? from - 1 : from + 2];
        moveOne(card, card.columnId, anchor ? { kind: 'before', cardId: anchor.id } : { kind: 'end' });
        return;
    }
    const isRtl = getComputedStyle(element).direction === 'rtl';
    const step = (event.key === 'ArrowRight') === isRtl ? -1 : 1;
    const to = columns[columns.findIndex((c) => c.id === card.columnId) + step];
    if (to)
        moveOne(card, to.id, { kind: 'end' });
}
function moveOne(card, toColumnId, placement) {
    const reason = fullReason(card, toColumnId);
    if (reason !== undefined) {
        board.value?.announce(reason);
        return;
    }
    const moved = place(card, toColumnId, placement);
    // The board announces the moves it requested. This one is the page's.
    board.value?.announce(`${card.title} moved to ${columnTitle(toColumnId)}, ${positionText(moved)}.`);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(errors, {});
    __VLS_withDotValue(drafts, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "quick-add" },
    });
    /** @type {__VLS_StyleScopedClasses['quick-add']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "quick-add__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['quick-add__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onKeydown: (onKeydown) },
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "board", ...{ class: "quick-add__board" }, 'aria-label': "Team board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove),
    }));
    const __VLS_2 = __VLS_1({
        ref: "board",
        ...{ class: "quick-add__board" },
        'aria-label': "Team board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['quick-add__board']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { columnFooter: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ column }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...{ onSubmit: (...[$event]) => {
                    void $event;
                    return (quickAdd(column));
                    // @ts-ignore
                    [columns, issues,];
                } },
            ...{ class: "quick-add__form" },
            novalidate: true,
        });
        /** @type {__VLS_StyleScopedClasses['quick-add__form']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ...{ onInput: (...[$event]) => {
                    void $event;
                    return (errors.value[column.id] = '');
                    // @ts-ignore
                    [errors,];
                } },
            ...{ class: "quick-add__field" },
            'aria-label': (`New card in ${column.title}`),
            'aria-invalid': (errors.value[column.id] ? 'true' : undefined),
            'aria-describedby': (errors.value[column.id] ? `${__VLS_unwrap(errorIdPrefix, {})}-${column.id}` : undefined),
            autocomplete: "off",
            placeholder: "New card",
        });
        (drafts.value[column.id]);
        /** @type {__VLS_StyleScopedClasses['quick-add__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
            ...{ class: "quick-add__button" },
        });
        /** @type {__VLS_StyleScopedClasses['quick-add__button']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (` to ${column.title}`);
        // @ts-ignore
        [errors, errors, errorIdPrefix, drafts,];
        if (errors.value[column.id]) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (`${__VLS_unwrap(errorIdPrefix, {})}-${column.id}`),
                ...{ class: "quick-add__error" },
            });
            /** @type {__VLS_StyleScopedClasses['quick-add__error']} */ ;
            (errors.value[column.id]);
        }
        // @ts-ignore
        [errors, errors, errorIdPrefix,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
