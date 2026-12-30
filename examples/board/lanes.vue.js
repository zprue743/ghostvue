import '@ghostvue/themes/recipes/board.css';
import { shallowRef, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { GhostBoard, } from '@ghostvue/vue';
const columns = [
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
const teams = shallowRef([
    { id: 'a', title: 'Team A' },
    { id: 'b', title: 'Team B' },
]);
const issues = shallowRef([
    { id: 'login', columnId: 'todo', teamId: 'a', title: 'Fix login' },
    { id: 'docs', columnId: 'todo', teamId: 'a', title: 'Update docs' },
    { id: 'auth', columnId: 'todo', teamId: 'b', title: 'Refactor auth' },
    { id: 'vue', columnId: 'doing', teamId: 'a', title: 'Upgrade Vue' },
    { id: 'export', columnId: 'done', teamId: 'b', title: 'Add CSV export' },
]);
const board = useTemplateRef('board');
const portalHost = useTemplateRef('portalHost');
const cardLane = (issue) => issue.teamId;
/* Team B takes three cards. The dialog, a drag and a move ask the same rule. */
function limitReason(request) {
    if (request.toLaneId !== 'b' || request.fromLaneId === 'b')
        return undefined;
    return issues.value.filter((issue) => issue.teamId === 'b').length >= 3
        ? 'Team B has no room this week.'
        : undefined;
}
function describeMove(request) {
    const message = limitReason(request);
    return message === undefined ? undefined : { tone: 'warning', message };
}
function requestMove(request) {
    const message = limitReason(request);
    if (message !== undefined)
        return { status: 'rejected', message };
    const moving = issues.value.find((issue) => issue.id === request.cardId);
    if (!moving)
        return { status: 'rejected', message: 'This card is gone.' };
    const { placement, toColumnId: columnId, toLaneId: teamId = '' } = request;
    const rest = issues.value.filter((issue) => issue !== moving);
    // The end is after the last card of this column in this lane.
    const last = rest
        .filter((issue) => issue.columnId === columnId && issue.teamId === teamId)
        .at(-1);
    const at = placement.kind === 'before'
        ? rest.findIndex((issue) => issue.id === placement.cardId)
        : last
            ? rest.indexOf(last) + 1
            : rest.length;
    issues.value = [
        ...rest.slice(0, at),
        { ...moving, columnId, teamId },
        ...rest.slice(at),
    ];
    return { status: 'accepted' };
}
/* Lanes render in the order of the array. */
function swapTeams() {
    teams.value = [...teams.value].reverse();
    board.value?.announce(`${teams.value[0]?.title ?? ''} is now first.`);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "lanes ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['lanes']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "lanes__swap" }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ class: "lanes__swap" },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (swapTeams),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['lanes__swap']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ref: "board", 'aria-label': "Work by team", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), lanes: (__VLS_unwrap(teams, {})), cardLane: (__VLS_unwrap(cardLane, {})), requestMove: (requestMove), describeMove: (describeMove), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_10 = __VLS_9({
        ref: "board",
        'aria-label': "Work by team",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        lanes: (__VLS_unwrap(teams, {})),
        cardLane: (__VLS_unwrap(cardLane, {})),
        requestMove: (requestMove),
        describeMove: (describeMove),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [columns, issues, teams, cardLane, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
