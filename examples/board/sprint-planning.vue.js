import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, } from '@ghostvue/themes';
import { GhostBoard, } from '@ghostvue/vue';
const people = { maya: 'Maya', sam: 'Sam' };
const milestones = {
    'reporting-beta': { title: 'Reporting beta', target: '2027-06-12' },
};
const sprint = {
    id: 's12',
    title: 'Sprint 12',
    ends: '2027-06-19',
    availability: { maya: 12, sam: 8 },
};
const columns = [
    { id: 'backlog', title: 'Backlog' },
    { id: sprint.id, title: sprint.title },
];
const issues = shallowRef([
    {
        id: 'csv',
        columnId: 'backlog',
        title: 'Add CSV export',
        assigneeId: 'maya',
        estimate: 4,
        milestoneId: 'reporting-beta',
    },
    {
        id: 'login',
        columnId: 'backlog',
        title: 'Fix login',
        assigneeId: 'sam',
        estimate: 3,
    },
    {
        id: 'docs',
        columnId: 'backlog',
        title: 'Update docs',
        assigneeId: null,
        estimate: 2,
    },
    {
        id: 'auth',
        columnId: sprint.id,
        title: 'Refactor auth',
        assigneeId: 'maya',
        estimate: 10,
    },
]);
/*
 * The issue that followed each card in Backlog when it left, or `null` when
 * it was last. Only the ID is kept: whether that issue is still in Backlog
 * is checked when Move to… suggests a position, not when it is remembered.
 */
const formerNeighbors = shallowRef(new Map());
const board = useTemplateRef('board');
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
});
/** "June 12". Targets are calendar days, so they are read as UTC dates. */
function formatDay(isoDay) {
    return dateFormat.format(new Date(`${isoDay}T00:00:00Z`));
}
function hoursText(value) {
    return `${String(value)} ${value === 1 ? 'hour' : 'hours'}`;
}
/*
 * A milestone that falls before the sprint ends is flagged for review. The
 * issue might still land in time, so the page shows both dates and never
 * says it will miss the milestone.
 */
function dateReview(issue) {
    if (!issue.milestoneId)
        return undefined;
    const milestone = milestones[issue.milestoneId];
    // ISO calendar days compare correctly as strings.
    if (milestone.target >= sprint.ends)
        return undefined;
    return {
        milestone: milestone.title,
        target: formatDay(milestone.target),
        ends: formatDay(sprint.ends),
    };
}
function sprintHours(list, person) {
    return list
        .filter((issue) => issue.columnId === sprint.id)
        .filter((issue) => issue.assigneeId === person)
        .reduce((total, issue) => total + issue.estimate, 0);
}
/* The sprint's workload, recomputed from the same records the board shows. */
const workload = computed(() => {
    const inSprint = issues.value.filter((issue) => issue.columnId === sprint.id);
    const rows = Object.keys(people).map((person) => ({
        id: person,
        owner: people[person],
        issues: inSprint.filter((issue) => issue.assigneeId === person),
        hours: sprintHours(issues.value, person),
        available: sprint.availability[person],
    }));
    const unassigned = inSprint.filter((issue) => issue.assigneeId === null);
    rows.push({
        id: 'unassigned',
        owner: 'Unassigned work',
        issues: unassigned,
        hours: unassigned.reduce((total, issue) => total + issue.estimate, 0),
        available: null,
    });
    return rows;
});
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
/* Remembers the Backlog neighbor of a card that leaves, and forgets it on return. */
function rememberNeighbor(request) {
    const next = new Map(formerNeighbors.value);
    if (request.toColumnId === 'backlog') {
        next.delete(request.cardId);
    }
    else if (request.fromColumnId === 'backlog') {
        const backlog = issues.value.filter((issue) => issue.columnId === 'backlog');
        const index = backlog.findIndex((issue) => issue.id === request.cardId);
        // Already gone, for example moved by a teammate while this save was
        // pending: keep the history recorded when it actually left.
        if (index < 0)
            return;
        next.set(request.cardId, backlog[index + 1]?.id ?? null);
    }
    formerNeighbors.value = next;
}
async function requestMove(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Read the neighbor from the records before the move changes them.
    rememberNeighbor(request);
    issues.value = applyMove(issues.value, request);
    return { status: 'accepted' };
}
/*
 * Returning to Backlog suggests the remembered neighbor. The board checks the
 * suggestion when it is made: a neighbor that has left Backlog, or none at
 * all, falls back to End of column. Any other column uses the board's default.
 */
function suggestPlacement({ card, toColumn, }) {
    if (toColumn.id !== 'backlog' || card.columnId === 'backlog')
        return undefined;
    const neighbor = formerNeighbors.value.get(card.id);
    return neighbor ? { kind: 'before', cardId: neighbor } : undefined;
}
/*
 * Guidance before an issue joins the sprint. Going over availability is a
 * warning, not a block: the planner may accept the overage, and Cancel leaves
 * every record as it was. Reads `issues`, so the notice follows live changes.
 */
function describeMove(request, card) {
    if (request.toColumnId !== sprint.id || request.fromColumnId === sprint.id) {
        return undefined;
    }
    const sentences = [];
    let tone = 'info';
    if (card.assigneeId === null) {
        sentences.push(`${card.title} has no assignee, so it will be listed under Unassigned work.`);
    }
    else {
        const name = people[card.assigneeId];
        const available = sprint.availability[card.assigneeId];
        const total = sprintHours(issues.value, card.assigneeId) + card.estimate;
        const over = total - available;
        if (over > 0) {
            tone = 'warning';
            sentences.push(`${name} would have ${String(total)} of ${hoursText(available)} this sprint (${hoursText(over)} over).`);
        }
        else {
            sentences.push(`${name} would have ${String(total)} of ${hoursText(available)} this sprint.`);
        }
    }
    const review = dateReview(card);
    if (review) {
        sentences.push(`Its ${review.milestone} milestone targets ${review.target}, and ${sprint.title} ends ${review.ends}. Review the dates.`);
    }
    return { tone, message: sentences.join(' ') };
}
const loginInBacklog = computed(() => issues.value.some((issue) => issue.id === 'login' && issue.columnId === 'backlog'));
/* A change from someone else: the board renders it and keeps focus by ID. */
function teammateStartsLogin() {
    const login = issues.value.find((issue) => issue.id === 'login');
    if (login?.columnId !== 'backlog')
        return;
    const request = {
        cardId: 'login',
        fromColumnId: 'backlog',
        toColumnId: sprint.id,
        placement: { kind: 'end' },
    };
    // Same history as a planner's move, so Return to backlog… can suggest it.
    rememberNeighbor(request);
    issues.value = applyMove(issues.value, request);
    board.value?.announce(`A teammate moved Fix login to ${sprint.title}.`);
}
const workloadCaption = `${sprint.title} workload, ends ${formatDay(sprint.ends)}`;
/* The card's milestone line; flagged only once the issue is in the sprint. */
function milestoneLine(issue) {
    if (!issue.milestoneId)
        return undefined;
    const milestone = milestones[issue.milestoneId];
    const review = issue.columnId === sprint.id ? dateReview(issue) : undefined;
    if (review) {
        return {
            text: `${review.milestone} targets ${review.target}; ${sprint.title} ends ${review.ends}.`,
            review: true,
        };
    }
    return {
        text: `${milestone.title} targets ${formatDay(milestone.target)}.`,
        review: false,
    };
}
function ownerText(issue) {
    return issue.assigneeId ? people[issue.assigneeId] : 'Unassigned';
}
function loadText(row) {
    return row.available === null
        ? `${String(row.hours)} h`
        : `${String(row.hours)} of ${String(row.available)} h`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(loginInBacklog, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(sprint, {});
    __VLS_withDotValue(board, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "sprint-plan ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['sprint-plan']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "sprint-plan__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['sprint-plan__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (loginInBacklog.value ? undefined : 'true'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (loginInBacklog.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (teammateStartsLogin),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [loginInBacklog,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
    GhostBoard;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ref: "board", ...{ class: "sprint-plan__board" }, 'aria-label': "Sprint planning board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(issues, {})), requestMove: (requestMove), suggestPlacement: (suggestPlacement), describeMove: (describeMove), portalTo: (portalHost.value ?? 'body'), pointerDrag: true,
    }));
    const __VLS_10 = __VLS_9({
        ref: "board",
        ...{ class: "sprint-plan__board" },
        'aria-label': "Sprint planning board",
        headingLevel: (2),
        columns: (__VLS_unwrap(columns, {})),
        cards: (__VLS_unwrap(issues, {})),
        requestMove: (requestMove),
        suggestPlacement: (suggestPlacement),
        describeMove: (describeMove),
        portalTo: (portalHost.value ?? 'body'),
        pointerDrag: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['sprint-plan__board']} */ ;
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    {
        const { card: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
        const [{ card, pending }] = __VLS_vSlot(__VLS_nonNull(__VLS_14));
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ class: "sprint-plan__card" }, dataPending: (pending || undefined),
        }));
        const __VLS_17 = __VLS_16({
            ...{ class: "sprint-plan__card" },
            dataPending: (pending || undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        /** @type {__VLS_StyleScopedClasses['sprint-plan__card']} */ ;
        var __VLS_18;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sprint-plan__title" },
        });
        /** @type {__VLS_StyleScopedClasses['sprint-plan__title']} */ ;
        (card.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sprint-plan__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['sprint-plan__meta']} */ ;
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            tone: (card.assigneeId ? 'accent' : 'neutral'),
        }));
        const __VLS_23 = __VLS_22({
            tone: (card.assigneeId ? 'accent' : 'neutral'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        var __VLS_24;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        (ownerText(card));
        // @ts-ignore
        [columns, issues, portalHost,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sprint-plan__estimate" },
        });
        /** @type {__VLS_StyleScopedClasses['sprint-plan__estimate']} */ ;
        (card.estimate);
        if (milestoneLine(card)) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "sprint-plan__dates" },
                'data-date-review': (milestoneLine(card)?.review || undefined),
            });
            /** @type {__VLS_StyleScopedClasses['sprint-plan__dates']} */ ;
            if (milestoneLine(card)?.review) {
                let __VLS_27;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                    // @ts-ignore
                    tone: "warning",
                }));
                const __VLS_29 = __VLS_28({
                    tone: "warning",
                }, ...__VLS_functionalComponentArgsRest(__VLS_28));
                var __VLS_30;
                const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
                // @ts-ignore
                [];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (milestoneLine(card)?.text);
        }
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        }));
        const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
        var __VLS_36;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`More actions for ${card.title}`),
        }));
        const __VLS_41 = __VLS_40({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`More actions for ${card.title}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            placement: "bottom-start", offset: (4),
        }));
        const __VLS_47 = __VLS_46({
            placement: "bottom-start",
            offset: (4),
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        var __VLS_48;
        const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
        if (card.columnId === sprint.value.id) {
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                ...{ 'onSelect': {} },
            }));
            const __VLS_53 = __VLS_52({
                ...{ 'onSelect': {} },
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            let __VLS_56;
            const __VLS_57 = {
                /** @type {typeof __VLS_56.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!(card.columnId === sprint.value.id))
                        throw 0;
                    return (board.value?.openMove(card.id, { toColumnId: 'backlog' }));
                    // @ts-ignore
                    [sprint, board,];
                },
            };
            void __VLS_57;
            var __VLS_54;
            var __VLS_55;
            const { default: __VLS_58 } = __VLS_nonNull(__VLS_54.slots);
            // @ts-ignore
            [];
        }
        else {
            let __VLS_59;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                // @ts-ignore
                ...{ 'onSelect': {} },
            }));
            const __VLS_61 = __VLS_60({
                ...{ 'onSelect': {} },
            }, ...__VLS_functionalComponentArgsRest(__VLS_60));
            let __VLS_64;
            const __VLS_65 = {
                /** @type {typeof __VLS_64.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!!(card.columnId === sprint.value.id))
                        throw 0;
                    return (board.value?.openMove(card.id, { toColumnId: sprint.value.id }));
                    // @ts-ignore
                    [sprint, board,];
                },
            };
            void __VLS_65;
            var __VLS_62;
            var __VLS_63;
            const { default: __VLS_66 } = __VLS_nonNull(__VLS_62.slots);
            (sprint.value.title);
            // @ts-ignore
            [sprint,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
        ...{ class: "sprint-plan__workload" },
        'data-workload': true,
    });
    /** @type {__VLS_StyleScopedClasses['sprint-plan__workload']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
    (__VLS_unwrap(workloadCaption, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
    const __VLS_67 = __VLS_tryAsConstant((__VLS_unwrap(workload, {})));
    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_67))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            key: (row.id),
            'data-owner': (row.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "row",
        });
        (row.owner);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        (row.issues.length
            ? row.issues.map((issue) => issue.title).join(', ')
            : 'None');
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sprint-plan__load" },
        });
        /** @type {__VLS_StyleScopedClasses['sprint-plan__load']} */ ;
        (loadText(row));
        if (row.available !== null && row.hours > row.available) {
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                tone: "danger",
            }));
            const __VLS_70 = __VLS_69({
                tone: "danger",
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            var __VLS_71;
            const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
            (row.hours - row.available);
            // @ts-ignore
            [workloadCaption, workload,];
        }
        // @ts-ignore
        [];
    }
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
