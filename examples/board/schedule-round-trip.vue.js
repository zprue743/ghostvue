import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostCheckbox, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { CalendarDate, GhostBoard, GhostGantt, GhostVisuallyHidden, } from '@ghostvue/vue';
const people = { maya: 'Maya', sam: 'Sam' };
/* The signed-in user, for the board's "Assigned to me" filter. */
const me = 'sam';
const currentSprint = 's12';
const day = (value) => new CalendarDate(2027, 6, value);
// Sprint 12 and the start of Sprint 13, so every bar is in view.
const range = { start: day(7), finish: day(25) };
const today = day(8);
const tasks = shallowRef([
    {
        id: 'task-27',
        title: 'Design review',
        sprintId: 's12',
        schedule: { kind: 'span', start: day(7), finish: day(8) },
    },
    {
        id: 'task-31',
        title: 'Fix login',
        sprintId: 's12',
        schedule: { kind: 'span', start: day(7), finish: day(9) },
    },
    {
        id: 'task-29',
        title: 'Add CSV export',
        sprintId: 's12',
        schedule: { kind: 'span', start: day(9), finish: day(14) },
    },
    {
        id: 'task-33',
        title: 'Update docs',
        sprintId: 's12',
        schedule: { kind: 'span', start: day(15), finish: day(16) },
    },
    {
        id: 'task-40',
        title: 'Audit log retention',
        sprintId: 's13',
        schedule: { kind: 'span', start: day(21), finish: day(25) },
    },
]);
/*
 * App-supplied links from a scheduled task to its board card. In an app this
 * comes from the records (for example an issue key on both); it is never
 * derived from titles.
 */
const cardForTask = new Map([
    ['task-27', 'card-212'],
    ['task-31', 'card-214'],
    ['task-29', 'card-208'],
    ['task-33', 'card-207'],
    ['task-40', 'card-220'],
]);
const columns = [
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
];
const issues = shallowRef([
    {
        id: 'card-207',
        columnId: 'todo',
        title: 'Update docs',
        assigneeId: 'sam',
        summary: 'Document the new sign-in settings.',
    },
    {
        id: 'card-214',
        columnId: 'todo',
        title: 'Fix login',
        assigneeId: 'maya',
        summary: 'Sessions expire early on Safari.',
    },
    {
        id: 'card-209',
        columnId: 'todo',
        title: 'Refactor auth',
        assigneeId: 'sam',
        summary: 'Move token refresh into one module.',
    },
    {
        id: 'card-220',
        columnId: 'todo',
        title: 'Audit log retention',
        assigneeId: 'maya',
        summary: 'Keep audit events for 400 days.',
    },
    {
        id: 'card-212',
        columnId: 'doing',
        title: 'Design review',
        assigneeId: 'maya',
        summary: 'Review the billing settings layout.',
    },
    {
        id: 'card-208',
        columnId: 'doing',
        title: 'Add CSV export',
        assigneeId: 'sam',
        summary: 'Export invoices from the billing page.',
    },
    {
        // A different card with the same title as Maya's: the link never matches it.
        id: 'card-201',
        columnId: 'done',
        title: 'Fix login',
        assigneeId: 'sam',
        summary: 'Password reset link opened the wrong page.',
    },
]);
const view = shallowRef('schedule');
const origin = shallowRef(null);
/* ---- Schedule state --------------------------------------------------- */
const scheduleFilter = shallowRef('sprint');
const selectedTasks = shallowRef([]);
const shownTasks = computed(() => scheduleFilter.value === 'sprint'
    ? tasks.value.filter((task) => task.sprintId === currentSprint)
    : tasks.value);
/*
 * The chart keeps a selected ID even when the filter hides its row, so only
 * a task that is shown can be taken to the board.
 */
const selectedTask = computed(() => shownTasks.value.find((task) => task.id === selectedTasks.value[0]));
/* ---- Board state ------------------------------------------------------ */
const boardFilter = shallowRef('mine');
/** The card this visit came to show, resolved by ID from the link. */
const linkedCardId = shallowRef(null);
/** A card shown although the filter hides it. Lives for one board visit at most. */
const revealedCardId = shallowRef(null);
const openDetails = shallowRef(new Set());
const selectedCards = shallowRef(new Set(['card-209']));
const matchesFilter = (issue) => boardFilter.value === 'all' || issue.assigneeId === me;
/*
 * The cards the board is given. A revealed card keeps its place in the full
 * order, so it appears in its actual column and position among the filtered
 * cards instead of being appended somewhere.
 */
const shownCards = computed(() => issues.value.filter((issue) => matchesFilter(issue) || issue.id === revealedCardId.value));
const linkedCard = computed(() => issues.value.find((issue) => issue.id === linkedCardId.value));
/** The linked card exists but the current filter leaves it out. */
const linkedCardHidden = computed(() => linkedCard.value !== undefined &&
    !matchesFilter(linkedCard.value) &&
    revealedCardId.value !== linkedCard.value.id);
/* The notice shows only while there is something to explain. */
const showNotice = computed(() => linkedCardId.value !== null &&
    (linkedCard.value === undefined ||
        linkedCardHidden.value ||
        revealedCardId.value !== null));
const isRevealed = (issue) => issue.id === revealedCardId.value && !matchesFilter(issue);
const filterLabel = computed(() => boardFilter.value === 'mine' ? 'Assigned to me' : 'All cards');
const gantt = useTemplateRef('gantt');
const board = useTemplateRef('board');
const boardFilterControl = useTemplateRef('boardFilterControl');
const revealButton = useTemplateRef('revealButton');
const backButton = useTemplateRef('backButton');
// The Move to… dialog and its lists teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
/* Any other filter ends a reveal; the revealed card would no longer be "outside" it. */
watch(boardFilter, () => {
    revealedCardId.value = null;
});
async function showOnBoard() {
    const task = selectedTask.value;
    if (!task)
        return;
    origin.value = { taskId: task.id, filter: scheduleFilter.value };
    linkedCardId.value = cardForTask.get(task.id) ?? null;
    // A new visit never inherits a reveal or open details from an earlier one.
    revealedCardId.value = null;
    openDetails.value = new Set();
    view.value = 'board';
    await nextTick();
    const card = linkedCard.value;
    if (card && matchesFilter(card) && board.value?.focusCard(card.id))
        return;
    // Hidden or missing: the notice explains why and holds the next step.
    if (linkedCardHidden.value)
        revealButton.value?.focus();
    else
        backButton.value?.focus();
}
async function revealCard() {
    const card = linkedCard.value;
    if (!card)
        return;
    revealedCardId.value = card.id;
    await nextTick();
    // Focuses the card's Move to… button and scrolls it into view.
    board.value?.focusCard(card.id);
}
async function endReveal() {
    revealedCardId.value = null;
    await nextTick();
    boardFilterControl.value?.focus();
}
async function backToSchedule() {
    const from = origin.value;
    revealedCardId.value = null;
    linkedCardId.value = null;
    view.value = 'schedule';
    if (!from)
        return;
    scheduleFilter.value = from.filter;
    await nextTick();
    // By ID, so a schedule reordered meanwhile still returns to the same task.
    gantt.value?.focusTask(from.taskId);
}
function toggleDetails(id) {
    const next = new Set(openDetails.value);
    if (next.has(id))
        next.delete(id);
    else
        next.add(id);
    openDetails.value = next;
}
function setCardSelected(id, selected) {
    const next = new Set(selectedCards.value);
    if (selected)
        next.add(id);
    else
        next.delete(id);
    selectedCards.value = next;
}
/*
 * The app's ordering rule over the full, unfiltered order: insert before the
 * named card, or after the last card in the column, shown or not.
 */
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
    return [
        ...rest.slice(0, at),
        { ...moving, columnId: request.toColumnId },
        ...rest.slice(at),
    ];
}
async function requestMove(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 300));
    issues.value = applyMove(issues.value, request);
    return { status: 'accepted' };
}
/* ---- Changes from other people --------------------------------------- */
const linkedTitleChanged = computed(() => issues.value.find((issue) => issue.id === 'card-214')?.title !==
    'Fix login');
/* The link is by ID, so it still resolves after the card is renamed. */
function teammateRenamesCard() {
    issues.value = issues.value.map((issue) => issue.id === 'card-214'
        ? { ...issue, title: 'Fix login on Safari' }
        : issue);
}
const scheduleReordered = computed(() => tasks.value.findIndex((task) => task.id === 'task-31') === 3);
/* Moves Fix login after Update docs while the planner is on the board. */
function teammateReordersSchedule() {
    if (scheduleReordered.value)
        return;
    const moving = tasks.value.find((task) => task.id === 'task-31');
    if (!moving)
        return;
    const rest = tasks.value.filter((task) => task.id !== 'task-31');
    const after = rest.findIndex((task) => task.id === 'task-33');
    tasks.value = [...rest.slice(0, after + 1), moving, ...rest.slice(after + 1)];
    board.value?.announce('A teammate moved Fix login after Update docs in the schedule.');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(view, {});
    __VLS_withDotValue(linkedTitleChanged, {});
    __VLS_withDotValue(selectedTask, {});
    __VLS_withDotValue(people, {});
    __VLS_withDotValue(scheduleReordered, {});
    __VLS_withDotValue(showNotice, {});
    __VLS_withDotValue(linkedCard, {});
    __VLS_withDotValue(linkedCardHidden, {});
    __VLS_withDotValue(revealedCardId, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(selectedCards, {});
    __VLS_withDotValue(openDetails, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "round-trip ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['round-trip']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    if (view.value === 'schedule') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "round-trip__view" },
            'aria-label': "Schedule",
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__view']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "round-trip__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__toolbar']} */ ;
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            modelValue: (__VLS_unwrap(scheduleFilter, {})), size: "sm", 'aria-label': "Schedule filter",
        }));
        const __VLS_2 = __VLS_1({
            modelValue: (__VLS_unwrap(scheduleFilter, {})),
            size: "sm",
            'aria-label': "Schedule filter",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            value: "sprint",
        }));
        const __VLS_8 = __VLS_7({
            value: "sprint",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        // @ts-ignore
        [view, scheduleFilter,];
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            value: "all",
        }));
        const __VLS_14 = __VLS_13({
            value: "all",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (linkedTitleChanged.value ? 'true' : undefined),
        }));
        const __VLS_20 = __VLS_19({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            size: "sm",
            'aria-disabled': (linkedTitleChanged.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        let __VLS_23;
        const __VLS_24 = {
            /** @type {typeof __VLS_23.click} */
            onClick: (teammateRenamesCard),
        };
        void __VLS_24;
        var __VLS_21;
        var __VLS_22;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_21.slots);
        // @ts-ignore
        [linkedTitleChanged,];
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
        GhostGantt;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            ref: "gantt", selected: (__VLS_unwrap(selectedTasks, {})), ...{ class: "round-trip-gantt" }, 'aria-label': "Sprint schedule", tasks: (__VLS_unwrap(shownTasks, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})),
        }));
        const __VLS_28 = __VLS_27({
            ref: "gantt",
            selected: (__VLS_unwrap(selectedTasks, {})),
            ...{ class: "round-trip-gantt" },
            'aria-label': "Sprint schedule",
            tasks: (__VLS_unwrap(shownTasks, {})),
            range: (__VLS_unwrap(range, {})),
            today: (__VLS_unwrap(today, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        /** @type {__VLS_StyleScopedClasses['round-trip-gantt']} */ ;
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        {
            const { empty: __VLS_32 } = __VLS_nonNull(__VLS_29.slots);
            // @ts-ignore
            [selectedTasks, shownTasks, range, today,];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "round-trip__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__actions']} */ ;
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", disabled: (!selectedTask.value), 'aria-describedby': "round-trip-selected-task",
        }));
        const __VLS_35 = __VLS_34({
            ...{ 'onClick': {} },
            size: "sm",
            disabled: (!selectedTask.value),
            'aria-describedby': "round-trip-selected-task",
        }, ...__VLS_functionalComponentArgsRest(__VLS_34));
        let __VLS_38;
        const __VLS_39 = {
            /** @type {typeof __VLS_38.click} */
            onClick: (showOnBoard),
        };
        void __VLS_39;
        var __VLS_36;
        var __VLS_37;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_36.slots);
        // @ts-ignore
        [selectedTask,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: "round-trip-selected-task",
            ...{ class: "round-trip__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__hint']} */ ;
        (selectedTask.value
            ? `Selected task: ${selectedTask.value.title}`
            : 'Select a task with Space to show its card.');
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "round-trip__view" },
            'aria-label': "Board",
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__view']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "round-trip__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__toolbar']} */ ;
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...{ 'onClick': {} }, ref: "backButton", variant: "outline", tone: "neutral", size: "sm",
        }));
        const __VLS_43 = __VLS_42({
            ...{ 'onClick': {} },
            ref: "backButton",
            variant: "outline",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        let __VLS_46;
        const __VLS_47 = {
            /** @type {typeof __VLS_46.click} */
            onClick: (backToSchedule),
        };
        void __VLS_47;
        var __VLS_44;
        var __VLS_45;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
        // @ts-ignore
        [selectedTask, selectedTask,];
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            ref: "boardFilterControl", modelValue: (__VLS_unwrap(boardFilter, {})), size: "sm", 'aria-label': "Board filter",
        }));
        const __VLS_51 = __VLS_50({
            ref: "boardFilterControl",
            modelValue: (__VLS_unwrap(boardFilter, {})),
            size: "sm",
            'aria-label': "Board filter",
        }, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
            // @ts-ignore
            value: "mine",
        }));
        const __VLS_57 = __VLS_56({
            value: "mine",
        }, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        // @ts-ignore
        [boardFilter,];
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
            // @ts-ignore
            value: "all",
        }));
        const __VLS_63 = __VLS_62({
            value: "all",
        }, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "round-trip__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__hint']} */ ;
        (people.value[__VLS_unwrap(me, {})]);
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (scheduleReordered.value ? 'true' : undefined),
        }));
        const __VLS_69 = __VLS_68({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            size: "sm",
            'aria-disabled': (scheduleReordered.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        let __VLS_72;
        const __VLS_73 = {
            /** @type {typeof __VLS_72.click} */
            onClick: (teammateReordersSchedule),
        };
        void __VLS_73;
        var __VLS_70;
        var __VLS_71;
        const { default: __VLS_74 } = __VLS_nonNull(__VLS_70.slots);
        // @ts-ignore
        [people, me, scheduleReordered,];
        if (showNotice.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "round-trip__notice" },
                'data-link-notice': true,
            });
            /** @type {__VLS_StyleScopedClasses['round-trip__notice']} */ ;
            if (!linkedCard.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
            }
            else if (linkedCardHidden.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    id: "round-trip-hidden",
                });
                (linkedCard.value.title);
                (people.value[linkedCard.value.assigneeId]);
                (__VLS_unwrap(filterLabel, {}));
                let __VLS_75;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                    // @ts-ignore
                    ...{ 'onClick': {} }, ref: "revealButton", size: "sm", 'aria-describedby': "round-trip-hidden",
                }));
                const __VLS_77 = __VLS_76({
                    ...{ 'onClick': {} },
                    ref: "revealButton",
                    size: "sm",
                    'aria-describedby': "round-trip-hidden",
                }, ...__VLS_functionalComponentArgsRest(__VLS_76));
                let __VLS_80;
                const __VLS_81 = {
                    /** @type {typeof __VLS_80.click} */
                    onClick: (revealCard),
                };
                void __VLS_81;
                var __VLS_78;
                var __VLS_79;
                const { default: __VLS_82 } = __VLS_nonNull(__VLS_78.slots);
                // @ts-ignore
                [people, showNotice, linkedCard, linkedCard, linkedCard, linkedCardHidden, filterLabel,];
            }
            else if (revealedCardId.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    id: "round-trip-revealed",
                });
                (linkedCard.value.title);
                (__VLS_unwrap(filterLabel, {}));
                let __VLS_83;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
                    // @ts-ignore
                    ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-describedby': "round-trip-revealed",
                }));
                const __VLS_85 = __VLS_84({
                    ...{ 'onClick': {} },
                    variant: "outline",
                    tone: "neutral",
                    size: "sm",
                    'aria-describedby': "round-trip-revealed",
                }, ...__VLS_functionalComponentArgsRest(__VLS_84));
                let __VLS_88;
                const __VLS_89 = {
                    /** @type {typeof __VLS_88.click} */
                    onClick: (endReveal),
                };
                void __VLS_89;
                var __VLS_86;
                var __VLS_87;
                const { default: __VLS_90 } = __VLS_nonNull(__VLS_86.slots);
                // @ts-ignore
                [linkedCard, filterLabel, revealedCardId,];
            }
        }
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
        GhostBoard;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            ref: "board", ...{ class: "round-trip__board" }, 'aria-label': "Team board", headingLevel: (2), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(shownCards, {})), requestMove: (requestMove), portalTo: (portalHost.value ?? 'body'),
        }));
        const __VLS_93 = __VLS_92({
            ref: "board",
            ...{ class: "round-trip__board" },
            'aria-label': "Team board",
            headingLevel: (2),
            columns: (__VLS_unwrap(columns, {})),
            cards: (__VLS_unwrap(shownCards, {})),
            requestMove: (requestMove),
            portalTo: (portalHost.value ?? 'body'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_92));
        /** @type {__VLS_StyleScopedClasses['round-trip__board']} */ ;
        var __VLS_94;
        const { default: __VLS_96 } = __VLS_nonNull(__VLS_94.slots);
        {
            const { card: __VLS_97 } = __VLS_nonNull(__VLS_94.slots);
            const [{ card }] = __VLS_vSlot(__VLS_nonNull(__VLS_97));
            let __VLS_98;
            /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
            GhostCard;
            // @ts-ignore
            const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
                // @ts-ignore
                ...{ class: "round-trip__card" }, dataRevealed: (__VLS_unwrap(isRevealed, {})(card) || undefined),
            }));
            const __VLS_100 = __VLS_99({
                ...{ class: "round-trip__card" },
                dataRevealed: (__VLS_unwrap(isRevealed, {})(card) || undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_99));
            /** @type {__VLS_StyleScopedClasses['round-trip__card']} */ ;
            var __VLS_101;
            const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "round-trip__title" },
            });
            /** @type {__VLS_StyleScopedClasses['round-trip__title']} */ ;
            (card.title);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "round-trip__meta" },
            });
            /** @type {__VLS_StyleScopedClasses['round-trip__meta']} */ ;
            let __VLS_104;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
                // @ts-ignore
                tone: "accent",
            }));
            const __VLS_106 = __VLS_105({
                tone: "accent",
            }, ...__VLS_functionalComponentArgsRest(__VLS_105));
            var __VLS_107;
            const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
            (people.value[card.assigneeId]);
            // @ts-ignore
            [people, columns, shownCards, portalHost, isRevealed,];
            if (__VLS_unwrap(isRevealed, {})(card)) {
                let __VLS_110;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                    // @ts-ignore
                    tone: "warning",
                }));
                const __VLS_112 = __VLS_111({
                    tone: "warning",
                }, ...__VLS_functionalComponentArgsRest(__VLS_111));
                var __VLS_113;
                const { default: __VLS_115 } = __VLS_nonNull(__VLS_113.slots);
                // @ts-ignore
                [isRevealed,];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "round-trip__card-actions" },
            });
            /** @type {__VLS_StyleScopedClasses['round-trip__card-actions']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "round-trip__select" },
            });
            /** @type {__VLS_StyleScopedClasses['round-trip__select']} */ ;
            let __VLS_116;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_117 = __VLS_asFunctionalComponent1(__VLS_116, new __VLS_116({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, size: "sm", modelValue: (selectedCards.value.has(card.id)),
            }));
            const __VLS_118 = __VLS_117({
                ...{ 'onUpdate:modelValue': {} },
                size: "sm",
                modelValue: (selectedCards.value.has(card.id)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_117));
            let __VLS_121;
            const __VLS_122 = {
                /** @type {typeof __VLS_121.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(view.value === 'schedule'))
                        throw 0;
                    return (setCardSelected(card.id, $event === true));
                    // @ts-ignore
                    [selectedCards,];
                },
            };
            void __VLS_122;
            var __VLS_119;
            var __VLS_120;
            let __VLS_123;
            /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
            GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
            // @ts-ignore
            }));
            const __VLS_125 = __VLS_124({}, ...__VLS_functionalComponentArgsRest(__VLS_124));
            var __VLS_126;
            const { default: __VLS_128 } = __VLS_nonNull(__VLS_126.slots);
            (card.title);
            // @ts-ignore
            [];
            let __VLS_129;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_130 = __VLS_asFunctionalComponent1(__VLS_129, new __VLS_129({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-expanded': (openDetails.value.has(card.id)), 'aria-controls': (`round-trip-details-${card.id}`),
            }));
            const __VLS_131 = __VLS_130({
                ...{ 'onClick': {} },
                variant: "ghost",
                tone: "neutral",
                size: "sm",
                'aria-expanded': (openDetails.value.has(card.id)),
                'aria-controls': (`round-trip-details-${card.id}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_130));
            let __VLS_134;
            const __VLS_135 = {
                /** @type {typeof __VLS_134.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!!(view.value === 'schedule'))
                        throw 0;
                    return (toggleDetails(card.id));
                    // @ts-ignore
                    [openDetails,];
                },
            };
            void __VLS_135;
            var __VLS_132;
            var __VLS_133;
            const { default: __VLS_136 } = __VLS_nonNull(__VLS_132.slots);
            let __VLS_137;
            /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
            GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
            // @ts-ignore
            }));
            const __VLS_139 = __VLS_138({}, ...__VLS_functionalComponentArgsRest(__VLS_138));
            var __VLS_140;
            const { default: __VLS_142 } = __VLS_nonNull(__VLS_140.slots);
            (card.title);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (`round-trip-details-${card.id}`),
                ...{ class: "round-trip__details" },
            });
            const __VLS_143 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
            __VLS_143(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (openDetails.value.has(card.id)), }, ...__VLS_directiveHookArgsRest(__VLS_143));
            /** @type {__VLS_StyleScopedClasses['round-trip__details']} */ ;
            (card.summary);
            // @ts-ignore
            [openDetails,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "round-trip__hint" },
            'data-selected-count': true,
        });
        /** @type {__VLS_StyleScopedClasses['round-trip__hint']} */ ;
        (selectedCards.value.size);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [selectedCards,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
