import { shallowRef } from 'vue';
import { GhostBoard, } from '@ghostvue/vue';
const columns = [
    { id: 'triage', title: 'Triage' },
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
const issues = shallowRef([
    { id: 'crash', columnId: 'triage', title: 'Crash on save', label: 'Bug' },
    { id: 'csv', columnId: 'triage', title: 'Add CSV export', label: 'Feature' },
    { id: 'login', columnId: 'todo', title: 'Fix login', label: 'Bug' },
    { id: 'docs', columnId: 'todo', title: 'Update docs', label: 'Docs' },
    { id: 'auth', columnId: 'todo', title: 'Refactor auth', label: 'Chore' },
    { id: 'vue', columnId: 'doing', title: 'Upgrade Vue', label: 'Chore' },
]);
/*
 * The app's own ordering: remove the card, then insert it before the named
 * card, or after the last card of the destination column for `end`. A new
 * array keeps the records immutable; the board reads whatever is supplied.
 */
function applyMove(list, request) {
    const moving = list.find((issue) => issue.id === request.cardId);
    if (!moving)
        return list;
    const rest = list.filter((issue) => issue.id !== request.cardId);
    const moved = { ...moving, columnId: request.toColumnId };
    const { placement } = request;
    let at = rest.length;
    if (placement.kind === 'before') {
        const anchor = rest.findIndex((issue) => issue.id === placement.cardId);
        if (anchor >= 0)
            at = anchor;
    }
    else {
        rest.forEach((issue, index) => {
            if (issue.columnId === request.toColumnId)
                at = index + 1;
        });
    }
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
}
const saveDelay = 400;
async function requestMove(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, saveDelay));
    if (request.cardId === 'crash' && request.toColumnId === 'done') {
        return {
            status: 'rejected',
            message: 'Crash on save needs a fix version before it can be done.',
        };
    }
    // Apply the move before answering: acceptance means the records changed.
    issues.value = applyMove(issues.value, request);
    return { status: 'accepted' };
}
/* A change from someone else: the board renders it and keeps focus by ID. */
function teammateFinishesDocs() {
    issues.value = applyMove(issues.value, {
        cardId: 'docs',
        fromColumnId: 'todo',
        toColumnId: 'done',
        placement: { kind: 'end' },
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "board-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['board-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "board-demo__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['board-demo__toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (teammateFinishesDocs) },
        type: "button",
        ...{ class: "board-demo__action" },
    });
    /** @type {__VLS_StyleScopedClasses['board-demo__action']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "board-demo__board" }, 'aria-label': "Triage board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove), pointerDrag: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "board-demo__board" },
        'aria-label': "Triage board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
        pointerDrag: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['board-demo__board']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { card: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ card }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "board-demo__title" },
        });
        /** @type {__VLS_StyleScopedClasses['board-demo__title']} */ ;
        (card.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "board-demo__label" },
        });
        /** @type {__VLS_StyleScopedClasses['board-demo__label']} */ ;
        (card.label);
        // @ts-ignore
        [columns, issues,];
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
