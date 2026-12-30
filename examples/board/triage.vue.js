import '@ghostvue/themes/recipes/board.css';
import { shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, } from '@ghostvue/themes';
import { GhostBoard, } from '@ghostvue/vue';
const columns = [
    { id: 'triage', title: 'Triage' },
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
const issues = shallowRef([
    { id: 'crash', columnId: 'triage', title: 'Crash on save', kind: 'Bug' },
    { id: 'csv', columnId: 'triage', title: 'Add CSV export', kind: 'Feature' },
    { id: 'docs', columnId: 'todo', title: 'Update docs', kind: 'Docs' },
    { id: 'auth', columnId: 'todo', title: 'Refactor auth', kind: 'Chore' },
    { id: 'deps', columnId: 'todo', title: 'Bump dependencies', kind: 'Chore' },
    { id: 'tests', columnId: 'todo', title: 'Write e2e tests', kind: 'Chore' },
    { id: 'login', columnId: 'todo', title: 'Fix login', kind: 'Bug' },
    { id: 'vue', columnId: 'doing', title: 'Upgrade Vue', kind: 'Chore' },
]);
const tones = {
    Bug: 'danger',
    Feature: 'accent',
    Docs: 'success',
    Chore: 'neutral',
};
const board = useTemplateRef('board');
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
/* The app's ordering rule: insert before the named card, or after the column's last card. */
function applyMove(list, request) {
    const moving = list.find((issue) => issue.id === request.cardId);
    if (!moving)
        return list;
    const rest = list.filter((issue) => issue.id !== request.cardId);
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
    const moved = { ...moving, columnId: request.toColumnId };
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
}
async function requestMove(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (request.cardId === 'crash' && request.toColumnId === 'done') {
        return {
            status: 'rejected',
            message: 'Crash on save needs a fix version before it can be done.',
        };
    }
    issues.value = applyMove(issues.value, request);
    return { status: 'accepted' };
}
const workInProgressLimit = 1;
/* Guidance only: the move stays available, and the app could still reject it. */
function describeMove(request) {
    if (request.toColumnId !== 'doing' || request.fromColumnId === 'doing') {
        return undefined;
    }
    const count = issues.value.filter((issue) => issue.columnId === 'doing').length;
    if (count < workInProgressLimit)
        return undefined;
    return {
        tone: 'warning',
        message: `In progress already has ${String(count)} of ${String(workInProgressLimit)} cards.`,
    };
}
/*
 * A teammate re-ranks Fix login to fourth in To do. The board slides it from
 * wherever it is on screen, keeps focus on its Move to… button when that
 * button had focus, and the page announces the new position.
 */
function teammateRanksLogin() {
    const rest = issues.value.filter((issue) => issue.id !== 'login');
    const login = issues.value.find((issue) => issue.id === 'login');
    if (!login)
        return;
    const todo = rest.filter((issue) => issue.columnId === 'todo');
    const anchor = todo[3];
    const at = anchor ? rest.indexOf(anchor) : rest.length;
    issues.value = [
        ...rest.slice(0, at),
        { ...login, columnId: 'todo' },
        ...rest.slice(at),
    ];
    const total = todo.length + 1;
    const position = Math.min(4, total);
    board.value?.announce(`A teammate moved Fix login to To do, ${String(position)} of ${String(total)}.`);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(tones, {});
    __VLS_withDotValue(board, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "triage ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['triage']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "triage__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['triage__toolbar']} */ ;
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
        onClick: (teammateRanksLogin),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ref: "board", ...{ class: "triage__board" }, 'aria-label': "Triage board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove), describeMove: (describeMove), portalTo: (portalHost.value ?? 'body'), moveTransition: "triage-move", pointerDrag: true,
    }));
    const __VLS_10 = __VLS_9({
        ref: "board",
        ...{ class: "triage__board" },
        'aria-label': "Triage board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
        describeMove: (describeMove),
        portalTo: (portalHost.value ?? 'body'),
        moveTransition: "triage-move",
        pointerDrag: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['triage__board']} */ ;
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    {
        const { card: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
        const [{ card }] = __VLS_vSlot(__VLS_nonNull(__VLS_14));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "triage__card" },
        });
        /** @type {__VLS_StyleScopedClasses['triage__card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "triage__title" },
        });
        /** @type {__VLS_StyleScopedClasses['triage__title']} */ ;
        (card.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "triage__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['triage__meta']} */ ;
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            tone: (tones.value[card.kind]),
        }));
        const __VLS_17 = __VLS_16({
            tone: (tones.value[card.kind]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        var __VLS_18;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
        (card.kind);
        // @ts-ignore
        [columns, issues, portalHost, tones,];
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        }));
        const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
        var __VLS_24;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`More actions for ${card.title}`),
        }));
        const __VLS_29 = __VLS_28({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`More actions for ${card.title}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        var __VLS_30;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
            // @ts-ignore
            placement: "bottom-end", offset: (4),
        }));
        const __VLS_35 = __VLS_34({
            placement: "bottom-end",
            offset: (4),
        }, ...__VLS_functionalComponentArgsRest(__VLS_34));
        var __VLS_36;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        if (card.columnId !== 'done') {
            let __VLS_39;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                // @ts-ignore
                ...{ 'onSelect': {} },
            }));
            const __VLS_41 = __VLS_40({
                ...{ 'onSelect': {} },
            }, ...__VLS_functionalComponentArgsRest(__VLS_40));
            let __VLS_44;
            const __VLS_45 = {
                /** @type {typeof __VLS_44.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!(card.columnId !== 'done'))
                        throw 0;
                    return (board.value?.openMove(card.id, { toColumnId: 'done' }));
                    // @ts-ignore
                    [board,];
                },
            };
            void __VLS_45;
            var __VLS_42;
            var __VLS_43;
            const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
            // @ts-ignore
            [];
        }
        if (card.columnId !== 'triage') {
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                ...{ 'onSelect': {} },
            }));
            const __VLS_49 = __VLS_48({
                ...{ 'onSelect': {} },
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            let __VLS_52;
            const __VLS_53 = {
                /** @type {typeof __VLS_52.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!(card.columnId !== 'triage'))
                        throw 0;
                    return (board.value?.openMove(card.id, { toColumnId: 'triage' }));
                    // @ts-ignore
                    [board,];
                },
            };
            void __VLS_53;
            var __VLS_50;
            var __VLS_51;
            const { default: __VLS_54 } = __VLS_nonNull(__VLS_50.slots);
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
