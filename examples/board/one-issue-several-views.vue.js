import '@ghostvue/themes/recipes/bar-chart.css';
import '@ghostvue/themes/recipes/board.css';
import '@ghostvue/themes/recipes/gantt.css';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, } from 'vue';
import { GhostButton, GhostCheckbox, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { CalendarDate, GhostBarChart, GhostBoard, GhostGantt, } from '@ghostvue/vue';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    history: undefined,
});
const start = {
    address: { view: 'chart', filter: 'all' },
    selected: [],
};
const entries = shallowRef([start]);
const position = ref(0);
let moved;
const ownHistory = {
    get entry() {
        return entries.value[position.value] ?? start;
    },
    push(entry) {
        entries.value = [...entries.value.slice(0, position.value + 1), entry];
        position.value += 1;
    },
    replace(entry) {
        entries.value = entries.value.map((old, index) => index === position.value ? entry : old);
    },
    listen(callback) {
        moved = callback;
        return () => {
            moved = undefined;
        };
    },
};
const visits = props.history ?? ownHistory;
function go(delta) {
    if (!entries.value[position.value + delta])
        return;
    position.value += delta;
    moved?.();
}
/** Looks disabled, and keeps focus, which a disabled button would drop. */
const disabledIf = (isDisabled) => isDisabled ? { 'aria-disabled': 'true' } : {};
let stored = [
    // Two issues have the same title, so only the ID tells them apart.
    {
        id: 'i-1',
        title: 'Fix login',
        status: 'todo',
        mine: false,
        hours: 6,
        start: 7,
        finish: 9,
    },
    {
        id: 'i-2',
        title: 'Update docs',
        status: 'todo',
        mine: true,
        hours: 4,
        start: 8,
        finish: 10,
    },
    {
        id: 'i-3',
        title: 'Audit log',
        status: 'todo',
        mine: false,
        hours: 14,
        start: 14,
        finish: 18,
    },
    {
        id: 'i-4',
        title: 'Refactor auth',
        status: 'todo',
        mine: true,
        hours: 9,
        start: 15,
        finish: 17,
    },
    {
        id: 'i-5',
        title: 'CSV export',
        status: 'doing',
        mine: true,
        hours: 11,
        start: 9,
        finish: 14,
    },
    {
        id: 'i-6',
        title: 'Billing review',
        status: 'doing',
        mine: false,
        hours: 3,
        start: 7,
        finish: 8,
    },
    {
        id: 'i-7',
        title: 'Fix login',
        status: 'doing',
        mine: true,
        hours: 5,
        start: 16,
        finish: 18,
    },
    {
        id: 'i-8',
        title: 'Security report',
        status: 'todo',
        mine: false,
        hours: 8,
        start: 21,
        finish: 24,
        restricted: true,
    },
];
function answer({ filter, issue }, selection) {
    const allowed = stored.filter(({ restricted }) => !restricted);
    return {
        issues: allowed.filter(({ mine }) => filter === 'all' || mine),
        issue: allowed.find(({ id }) => id === issue),
        gone: selection.filter((entry) => !allowed.some(({ id }) => id === entry)),
    };
}
/* Stands in for a request. All issues take longer than a person's own. */
async function load(address, selection) {
    const result = answer(address, selection);
    await new Promise((resolve) => setTimeout(resolve, address.filter === 'all' ? 600 : 150));
    return result;
}
/* ---- Page ------------------------------------------------------------- */
/** What was asked for. The controls follow it at once. */
const asked = shallowRef(visits.entry.address);
/** What is on the screen: an address and its answer, always changed together. */
const page = shallowRef({ address: asked.value, ...answer(asked.value, []) });
const selected = shallowRef(visits.entry.selected);
const loading = ref(false);
/** The last request failed, so the page still shows an earlier answer. */
const failed = ref(false);
const heading = useTemplateRef('heading');
const content = useTemplateRef('content');
const showAll = useTemplateRef('showAll');
const chart = useTemplateRef('chart');
const board = useTemplateRef('board');
const gantt = useTemplateRef('gantt');
const viewNames = {
    chart: 'Chart',
    board: 'Board',
    schedule: 'Schedule',
};
const isHidden = computed(() => {
    const { issue, issues } = page.value;
    return issue !== undefined && !issues.includes(issue);
});
/* Removed and not allowed read the same, or the text would tell that it exists. */
const isGone = computed(() => page.value.address.issue !== undefined && !page.value.issue);
/** The part of the view that scrolls. The chart has none. */
const scroller = () => content.value?.querySelector('[data-part="region"], [data-part="treegrid"]');
/** The current entry is already another one than the page shows. */
const isBehind = computed(() => loading.value || failed.value);
/** Writes the selection and the scroll position into the current entry. */
function remember() {
    if (isBehind.value)
        return;
    const element = scroller();
    visits.replace({
        address: page.value.address,
        selected: selected.value,
        scroll: element
            ? { left: element.scrollLeft, top: element.scrollTop }
            : undefined,
    });
}
let scrollTimer;
function onScroll() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(remember, 100);
}
function select(ids) {
    selected.value = ids;
    remember();
}
let latest = 0;
let tryAgain;
/**
 * Loads what the current entry asks for, and then changes the page in one go.
 * Focus goes last, because it needs the new view on the screen.
 */
async function show(focus, back = false) {
    const { address, selected: kept, scroll } = visits.entry;
    asked.value = address;
    loading.value = true;
    latest += 1;
    const request = latest;
    const result = await load(address, back ? kept : selected.value).catch(() => undefined);
    // Another request has started since, so this answer is too late.
    if (request !== latest)
        return;
    loading.value = false;
    failed.value = !result;
    if (!result) {
        tryAgain = () => void show('move', back);
        return;
    }
    page.value = { address, ...result };
    selected.value = (back ? kept : selected.value).filter((id) => !result.gone.includes(id));
    await nextTick();
    if (request !== latest)
        return;
    // Someone may have selected issues in the old view while this one loaded.
    if (!back)
        remember();
    if (focus === 'keep')
        return;
    if (focusIssue(address))
        return;
    if (isHidden.value)
        showAll.value?.focus();
    else
        heading.value?.focus({ preventScroll: true });
    // Only now: showing the issue is worth more than the old scroll position.
    if (back && scroll)
        scroller()?.scrollTo(scroll);
}
/** `false` when the view does not have the issue. */
function focusIssue({ view, issue }) {
    if (issue === undefined)
        return false;
    const exposed = { chart, board, schedule: gantt }[view].value;
    if (!exposed)
        return false;
    if ('focusPoint' in exposed)
        return exposed.focusPoint({ seriesKey: 'hours', pointKey: issue });
    if ('focusCard' in exposed)
        return exposed.focusCard(issue);
    return exposed.focusTask(issue);
}
function open(to, focus) {
    remember();
    visits.push({
        address: { ...visits.entry.address, ...to },
        selected: selected.value,
    });
    void show(focus);
}
/**
 * Opens an issue in another view. Back returns to it in this one. Not while the
 * next view loads or has failed to: this one has then been left, so Back could
 * not return to it.
 */
function openIssue(view, issue) {
    if (isBehind.value)
        return;
    page.value = {
        ...page.value,
        address: { ...page.value.address, issue: issue.id },
        issue,
    };
    open({ view, issue: issue.id }, 'move');
}
let stopListening;
onMounted(() => {
    stopListening = visits.listen(() => void show('move', true));
    const { address, scroll } = visits.entry;
    // A link or a reload that names an issue goes to it. Otherwise focus stays.
    if (address.issue !== undefined)
        void show('move', true);
    else if (scroll)
        scroller()?.scrollTo(scroll);
});
onBeforeUnmount(() => {
    stopListening?.();
    clearTimeout(scrollTimer);
    latest += 1;
});
/* ---- The same issues for each component ------------------------------- */
const points = computed(() => page.value.issues.map(({ id, title }) => ({ key: id, label: title })));
const series = computed(() => [
    {
        key: 'hours',
        label: 'Hours left',
        values: page.value.issues.map(({ id, hours }) => ({
            pointKey: id,
            value: hours,
        })),
    },
]);
const columns = [
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
];
const cards = computed(() => page.value.issues.map((issue) => ({
    id: issue.id,
    title: issue.title,
    columnId: issue.status,
    issue,
})));
const day = (value) => new CalendarDate(2027, 6, value);
const range = { start: day(7), finish: day(25) };
const tasks = computed(() => page.value.issues.map(({ id, title, start, finish }) => ({
    id,
    title,
    schedule: { kind: 'span', start: day(start), finish: day(finish) },
})));
function openPoint(id) {
    const issue = page.value.issues.find((entry) => entry.id === id);
    if (issue)
        openIssue('board', issue);
}
function toggle(id, on) {
    const others = selected.value.filter((entry) => entry !== id);
    select(on ? [...others, id] : others);
}
/* ---- What other people do --------------------------------------------- */
function change(edit) {
    stored = edit(stored);
    void show('keep');
}
const linked = computed(() => page.value.issue);
function renameAndMove() {
    if (!linked.value)
        return;
    const { id } = linked.value;
    change((issues) => [
        ...issues.filter((issue) => issue.id !== id),
        ...issues
            .filter((issue) => issue.id === id)
            .map((issue) => ({ ...issue, title: `${issue.title} on Safari` })),
    ]);
}
function remove() {
    if (!linked.value)
        return;
    const { id } = linked.value;
    change((issues) => issues.filter((issue) => issue.id !== id));
}
const __VLS_defaults = {
    history: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(position, {});
    __VLS_withDotValue(entries, {});
    __VLS_withDotValue(asked, {});
    __VLS_withDotValue(viewNames, {});
    __VLS_withDotValue(page, {});
    __VLS_withDotValue(failed, {});
    __VLS_withDotValue(isGone, {});
    __VLS_withDotValue(isHidden, {});
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(points, {});
    __VLS_withDotValue(linked, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['views__content']} */ ;
    /** @type {__VLS_StyleScopedClasses['views__content']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "views ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['views']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    if (!__VLS_ctx.history) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "views__row" },
        });
        /** @type {__VLS_StyleScopedClasses['views__row']} */ ;
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", ...(__VLS_unwrap(disabledIf, {})(position.value === 0)),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            ...(__VLS_unwrap(disabledIf, {})(position.value === 0)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(!__VLS_ctx.history))
                    throw 0;
                return (go(-1));
                // @ts-ignore
                [history, disabledIf, position,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [];
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", ...(__VLS_unwrap(disabledIf, {})(position.value === entries.value.length - 1)),
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            ...(__VLS_unwrap(disabledIf, {})(position.value === entries.value.length - 1)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(!__VLS_ctx.history))
                    throw 0;
                return (go(1));
                // @ts-ignore
                [disabledIf, position, entries,];
            },
        };
        void __VLS_14;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
            ...{ class: "views__address" },
        });
        /** @type {__VLS_StyleScopedClasses['views__address']} */ ;
        (asked.value.view);
        (asked.value.filter);
        (asked.value.issue ? `&issue=${asked.value.issue}` : '');
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "views__row" },
    });
    /** @type {__VLS_StyleScopedClasses['views__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ...{ class: "views__row" },
        'aria-label': "Views",
    });
    /** @type {__VLS_StyleScopedClasses['views__row']} */ ;
    const __VLS_16 = __VLS_tryAsConstant((viewNames.value));
    for (const [name, view] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
            // @ts-ignore
            ...{ 'onClick': {} }, key: (view), size: "sm", variant: (asked.value.view === view ? 'solid' : 'outline'), tone: "neutral", 'aria-current': (asked.value.view === view ? 'page' : undefined),
        }));
        const __VLS_19 = __VLS_18({
            ...{ 'onClick': {} },
            key: (view),
            size: "sm",
            variant: (asked.value.view === view ? 'solid' : 'outline'),
            tone: "neutral",
            'aria-current': (asked.value.view === view ? 'page' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        let __VLS_22;
        const __VLS_23 = {
            /** @type {typeof __VLS_22.click} */
            onClick: (...[$event]) => {
                void $event;
                return (open({ view }, 'move'));
                // @ts-ignore
                [asked, asked, asked, asked, asked, asked, viewNames,];
            },
        };
        void __VLS_23;
        var __VLS_20;
        var __VLS_21;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_20.slots);
        (name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, size: "sm", 'aria-label': "Filter", modelValue: (asked.value.filter),
    }));
    const __VLS_27 = __VLS_26({
        ...{ 'onUpdate:modelValue': {} },
        size: "sm",
        'aria-label': "Filter",
        modelValue: (asked.value.filter),
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    let __VLS_30;
    const __VLS_31 = {
        /** @type {typeof __VLS_30.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (open({ filter: $event }, 'keep'));
            // @ts-ignore
            [asked,];
        },
    };
    void __VLS_31;
    var __VLS_28;
    var __VLS_29;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        value: "all",
    }));
    const __VLS_35 = __VLS_34({
        value: "all",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    // @ts-ignore
    [];
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        value: "mine",
    }));
    const __VLS_41 = __VLS_40({
        value: "mine",
    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
    var __VLS_42;
    const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ onScroll: (onScroll) },
        ref: "content",
        ...{ class: "views__content" },
        'aria-labelledby': "views-heading",
        'aria-busy': (__VLS_unwrap(loading, {})),
    });
    /** @type {__VLS_StyleScopedClasses['views__content']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "views-heading",
        ref: "heading",
        ...{ class: "views__heading" },
        tabindex: "-1",
        'aria-describedby': "views-status",
    });
    /** @type {__VLS_StyleScopedClasses['views__heading']} */ ;
    (viewNames.value[page.value.address.view]);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "views__row" },
    });
    /** @type {__VLS_StyleScopedClasses['views__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "views-status",
        ...{ class: "views__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['views__status']} */ ;
    if (failed.value) {
        (viewNames.value[page.value.address.view]);
    }
    else if (isGone.value) {
    }
    else if (isHidden.value) {
        (page.value.issue?.title);
    }
    else {
        (page.value.issues.length);
        (selected.value.length);
    }
    if (failed.value || isHidden.value) {
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            ...{ 'onClick': {} }, ref: "showAll", size: "sm", 'aria-describedby': "views-status",
        }));
        const __VLS_47 = __VLS_46({
            ...{ 'onClick': {} },
            ref: "showAll",
            size: "sm",
            'aria-describedby': "views-status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        let __VLS_50;
        const __VLS_51 = {
            /** @type {typeof __VLS_50.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(failed.value || isHidden.value))
                    throw 0;
                return (failed.value ? __VLS_unwrap(tryAgain, {})?.() : open({ filter: 'all' }, 'move'));
                // @ts-ignore
                [viewNames, viewNames, loading, page, page, page, page, failed, failed, failed, isGone, isHidden, isHidden, selected, tryAgain,];
            },
        };
        void __VLS_51;
        var __VLS_48;
        var __VLS_49;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
        (failed.value ? 'Try again' : 'Show all issues');
        // @ts-ignore
        [failed,];
    }
    if (page.value.address.view === 'chart') {
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostBarChart} */
        GhostBarChart;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            ...{ 'onActivate': {} }, ref: "chart", label: "Hours left by issue", points: (points.value), series: (__VLS_unwrap(series, {})), orientation: "horizontal", valueLabel: "Hours", activatable: (true), ...{ style: ({ '--ghost-bar-chart-rows': points.value.length }) },
        }));
        const __VLS_55 = __VLS_54({
            ...{ 'onActivate': {} },
            ref: "chart",
            label: "Hours left by issue",
            points: (points.value),
            series: (__VLS_unwrap(series, {})),
            orientation: "horizontal",
            valueLabel: "Hours",
            activatable: (true),
            ...{ style: ({ '--ghost-bar-chart-rows': points.value.length }) },
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        let __VLS_58;
        const __VLS_59 = {
            /** @type {typeof __VLS_58.activate} */
            onActivate: (...[$event]) => {
                void $event;
                if (!(page.value.address.view === 'chart'))
                    throw 0;
                return (openPoint($event.point.key));
                // @ts-ignore
                [page, points, points, series,];
            },
        };
        void __VLS_59;
        var __VLS_56;
        var __VLS_57;
    }
    else if (page.value.address.view === 'board') {
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostBoard | typeof GhostBoard} */
        GhostBoard;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            ref: "board", 'aria-label': "Issues by status", headingLevel: (3), columns: (__VLS_unwrap(columns, {})), cards: (__VLS_unwrap(cards, {})),
        }));
        const __VLS_62 = __VLS_61({
            ref: "board",
            'aria-label': "Issues by status",
            headingLevel: (3),
            columns: (__VLS_unwrap(columns, {})),
            cards: (__VLS_unwrap(cards, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        {
            const { card: __VLS_66 } = __VLS_nonNull(__VLS_63.slots);
            const [{ card }] = __VLS_vSlot(__VLS_nonNull(__VLS_66));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "views__card" },
            });
            /** @type {__VLS_StyleScopedClasses['views__card']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "views__select" },
            });
            /** @type {__VLS_StyleScopedClasses['views__select']} */ ;
            let __VLS_67;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (selected.value.includes(card.id)),
            }));
            const __VLS_69 = __VLS_68({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (selected.value.includes(card.id)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_68));
            let __VLS_72;
            const __VLS_73 = {
                /** @type {typeof __VLS_72.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!!(page.value.address.view === 'chart'))
                        throw 0;
                    if (!(page.value.address.view === 'board'))
                        throw 0;
                    return (toggle(card.id, $event === true));
                    // @ts-ignore
                    [page, selected, columns, cards,];
                },
            };
            void __VLS_73;
            var __VLS_70;
            var __VLS_71;
            (card.title);
            let __VLS_74;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral", 'aria-label': (`Show in schedule: ${card.title}`),
            }));
            const __VLS_76 = __VLS_75({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "ghost",
                tone: "neutral",
                'aria-label': (`Show in schedule: ${card.title}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_75));
            let __VLS_79;
            const __VLS_80 = {
                /** @type {typeof __VLS_79.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!!(page.value.address.view === 'chart'))
                        throw 0;
                    if (!(page.value.address.view === 'board'))
                        throw 0;
                    return (openIssue('schedule', card.issue));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_80;
            var __VLS_77;
            var __VLS_78;
            const { default: __VLS_81 } = __VLS_nonNull(__VLS_77.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    else {
        let __VLS_82;
        /** @ts-ignore @type { | typeof GhostGantt} */
        GhostGantt;
        // @ts-ignore
        const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
            // @ts-ignore
            ...{ 'onUpdate:selected': {} }, ref: "gantt", 'aria-label': "Issues by date", tasks: (__VLS_unwrap(tasks, {})), range: (__VLS_unwrap(range, {})), ...{ style: ({ '--ghost-gantt-row-height': '3.5rem' }) }, selectionMode: "multiple", selected: (selected.value),
        }));
        const __VLS_84 = __VLS_83({
            ...{ 'onUpdate:selected': {} },
            ref: "gantt",
            'aria-label': "Issues by date",
            tasks: (__VLS_unwrap(tasks, {})),
            range: (__VLS_unwrap(range, {})),
            ...{ style: ({ '--ghost-gantt-row-height': '3.5rem' }) },
            selectionMode: "multiple",
            selected: (selected.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_83));
        let __VLS_87;
        const __VLS_88 = {
            /** @type {typeof __VLS_87.'update:selected'} */
            'onUpdate:selected': (...[$event]) => {
                void $event;
                if (!!(page.value.address.view === 'chart'))
                    throw 0;
                if (!!(page.value.address.view === 'board'))
                    throw 0;
                return (select($event));
                // @ts-ignore
                [selected, tasks, range,];
            },
        };
        void __VLS_88;
        var __VLS_85;
        var __VLS_86;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "views__row" },
        role: "group",
        'aria-label': "Try what can go wrong",
    });
    /** @type {__VLS_StyleScopedClasses['views__row']} */ ;
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", ...(__VLS_unwrap(disabledIf, {})(!linked.value)),
    }));
    const __VLS_91 = __VLS_90({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
        ...(__VLS_unwrap(disabledIf, {})(!linked.value)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_90));
    let __VLS_94;
    const __VLS_95 = {
        /** @type {typeof __VLS_94.click} */
        onClick: (renameAndMove),
    };
    void __VLS_95;
    var __VLS_92;
    var __VLS_93;
    const { default: __VLS_96 } = __VLS_nonNull(__VLS_92.slots);
    // @ts-ignore
    [disabledIf, linked,];
    let __VLS_97;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", ...(__VLS_unwrap(disabledIf, {})(!linked.value)),
    }));
    const __VLS_99 = __VLS_98({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
        ...(__VLS_unwrap(disabledIf, {})(!linked.value)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_98));
    let __VLS_102;
    const __VLS_103 = {
        /** @type {typeof __VLS_102.click} */
        onClick: (remove),
    };
    void __VLS_103;
    var __VLS_100;
    var __VLS_101;
    const { default: __VLS_104 } = __VLS_nonNull(__VLS_100.slots);
    // @ts-ignore
    [disabledIf, linked,];
    let __VLS_105;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_107 = __VLS_106({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_106));
    let __VLS_110;
    const __VLS_111 = {
        /** @type {typeof __VLS_110.click} */
        onClick: (...[$event]) => {
            void $event;
            return (open({ issue: 'i-8' }, 'move'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_111;
    var __VLS_108;
    var __VLS_109;
    const { default: __VLS_112 } = __VLS_nonNull(__VLS_108.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
