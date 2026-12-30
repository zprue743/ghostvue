import '@ghostvue/themes/recipes/line-chart.css';
import { computed, ref, shallowRef } from 'vue';
import { GhostButton, GhostSlider } from '@ghostvue/themes';
import { GhostLineChart, GhostSparkline, GhostVisuallyHidden, } from '@ghostvue/vue';
/*
 * The chart has no zoom of its own. It draws the points it gets, so the app
 * passes the weeks of the chosen period and the values that belong to them.
 */
/** The shortest period, in weeks. One or two points would not make a line. */
const SHORTEST = 4;
const dayName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const online = [
    298, 341, 389, 276, 212, 208, 221, 230, 226, 241, 238, 252, 260, 255, 268,
    274, 301, 322, 296, 281, 284, 290, 279, 287, 295, 288, 276, 270, 262, 258,
    249, 243, 238, 246, 251, 259, 272, 280, 291, 299, 294, 303, 312, 308, 321,
    330, 338, 352, 371, 402, 468, 521, 496, 455, 412, 318, 246, 239, 251, 262,
];
const store = [
    187, 214, 236, 158, 148, 141, 139, 144, 150, 147, 152, 149, 155, 151, 158,
    161, 170, 184, 172, 160, 163, 159, 156, 164, 171, 176, 182, 188, 193, 197,
    201, 199, 194, 190, 183, 177, 168, 162, 158, 154, 157, 153, 150, 156, 159,
    154, 160, 163, 169, 178, 204, 233, 241, 262, 249, 171, 152, 149, 155, 158,
];
// 60 weeks from Monday, December 8, 2025.
const stored = online.map((count, i) => {
    const monday = new Date(Date.UTC(2025, 11, 8 + i * 7));
    return {
        key: monday.toISOString().slice(0, 10),
        label: dayName.format(monday),
        online: count,
        store: store[i] ?? 0,
    };
});
/** The weeks that are loaded: 2026 at first. */
const weeks = shallowRef(stored.slice(4, 56));
const last = computed(() => weeks.value.length - 1);
/**
 * The chosen period by the keys of its first and last week, or `null` for
 * everything. Positions would point at other weeks as soon as weeks are added
 * or removed at the start.
 */
const chosen = ref(null);
/** First and last week shown, as positions in `weeks`. */
const shown = computed(() => {
    if (!chosen.value)
        return [0, last.value];
    const { first: firstKey, last: lastKey } = chosen.value;
    // The keys are ISO dates, which sort as text. When a chosen week is gone,
    // the period starts or ends at the nearest week inside it.
    const from = weeks.value.findIndex((week) => week.key >= firstKey);
    const after = weeks.value.findIndex((week) => week.key > lastKey);
    const start = from === -1 ? last.value : from;
    const end = after === -1 ? last.value : after - 1;
    const gap = SHORTEST - 1;
    const longEnough = Math.min(Math.max(end, start + gap), last.value);
    return [Math.max(Math.min(start, longEnough - gap), 0), longEnough];
});
const points = computed(() => weeks.value.slice(shown.value[0], shown.value[1] + 1));
const series = computed(() => [
    {
        key: 'online',
        label: 'Online',
        values: points.value.map((week) => ({
            pointKey: week.key,
            value: week.online,
        })),
    },
    {
        key: 'store',
        label: 'In store',
        values: points.value.map((week) => ({
            pointKey: week.key,
            value: week.store,
        })),
    },
]);
const status = ref('');
const weekName = (position) => weeks.value[position]?.label ?? '';
const period = computed(() => {
    const [from, to] = shown.value;
    return `Weeks of ${weekName(from)} to ${weekName(to)}, ${String(to - from + 1)} of ${String(weeks.value.length)} weeks`;
});
const atStart = computed(() => shown.value[0] === 0);
const atEnd = computed(() => shown.value[1] === last.value);
/** The part of the overview that the chart shows, in percent of its width. */
const frame = computed(() => {
    const [from, to] = shown.value;
    const percent = (steps) => `${String((steps / Math.max(last.value, 1)) * 100)}%`;
    return { insetInlineStart: percent(from), inlineSize: percent(to - from) };
});
function choose(from, to) {
    const firstWeek = weeks.value[from];
    const lastWeek = weeks.value[to];
    // Everything stays everything when weeks are added later.
    const all = from === 0 && to === last.value;
    chosen.value =
        all || !firstWeek || !lastWeek
            ? null
            : { first: firstWeek.key, last: lastWeek.key };
}
/** Holds back the thumb that moved, so the period never gets too short. */
function dragTo([from, to]) {
    const [previousFrom, previousTo] = shown.value;
    const gap = SHORTEST - 1;
    if (from === previousFrom)
        choose(from, Math.max(to, from + gap));
    else
        choose(Math.min(from, previousTo - gap), previousTo);
    // The thumb reads out its own week.
    status.value = '';
}
/** Moves by one whole period, and stops at the ends of the data. */
function move(direction) {
    const [from, to] = shown.value;
    const length = to - from + 1;
    const start = Math.min(Math.max(from + direction * length, 0), weeks.value.length - length);
    choose(start, start + length - 1);
    status.value = period.value;
}
function reset() {
    chosen.value = null;
    status.value = period.value;
}
/* ---------------------------------------------------------------------------
 * New data, as a page gets it that stays open. Only `weeks` changes.
 * ------------------------------------------------------------------------- */
const canAdd = computed(() => weeks.value[0]?.key !== stored[0]?.key ||
    weeks.value.at(-1)?.key !== stored.at(-1)?.key);
/** One more week at each end, while there are any. */
function addWeeks() {
    const firstKey = weeks.value[0]?.key ?? '';
    const lastKey = weeks.value.at(-1)?.key ?? '';
    const older = stored.filter((week) => week.key < firstKey).slice(-1);
    const newer = stored.filter((week) => week.key > lastKey).slice(0, 1);
    weeks.value = [...older, ...weeks.value, ...newer];
    status.value = period.value;
}
function removeFirstShown() {
    if (weeks.value.length <= SHORTEST)
        return;
    const key = points.value[0]?.key;
    weeks.value = weeks.value.filter((week) => week.key !== key);
    status.value = period.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(weeks, {});
    __VLS_withDotValue(atStart, {});
    __VLS_withDotValue(atEnd, {});
    __VLS_withDotValue(canAdd, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['chart-zoom__line']} */ ;
    /** @type {__VLS_StyleScopedClasses['chart-zoom__frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope chart-zoom" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    /** @type {__VLS_StyleScopedClasses['chart-zoom']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Orders by week", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), yDomain: ([0, 600]), xLabel: "Week", yLabel: "Orders",
    }));
    const __VLS_2 = __VLS_1({
        label: "Orders by week",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        yDomain: ([0, 600]),
        xLabel: "Week",
        yLabel: "Orders",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-zoom__controls" },
        role: "group",
        'aria-label': "Period",
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__controls']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "chart-zoom__period" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__period']} */ ;
    (__VLS_unwrap(period, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-zoom__overview" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__overview']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSparkline} */
    GhostSparkline;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        label: "All orders, every week", values: (weeks.value.map((week) => week.online + week.store)), ...{ class: "chart-zoom__line" },
    }));
    const __VLS_7 = __VLS_6({
        label: "All orders, every week",
        values: (weeks.value.map((week) => week.online + week.store)),
        ...{ class: "chart-zoom__line" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    /** @type {__VLS_StyleScopedClasses['chart-zoom__line']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...{ class: "chart-zoom__frame" },
        ...{ style: (__VLS_unwrap(frame, {})) },
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__frame']} */ ;
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, range: true, modelValue: (__VLS_unwrap(shown, {})), max: (__VLS_unwrap(last, {})), formatValue: (__VLS_unwrap(weekName, {})), 'aria-label': "Week", messages: ({ formatMinimumLabel: () => 'First week', formatMaximumLabel: () => 'Last week', }), ...{ style: ({ inlineSize: '100%' }) },
    }));
    const __VLS_12 = __VLS_11({
        ...{ 'onUpdate:modelValue': {} },
        range: true,
        modelValue: (__VLS_unwrap(shown, {})),
        max: (__VLS_unwrap(last, {})),
        formatValue: (__VLS_unwrap(weekName, {})),
        'aria-label': "Week",
        messages: ({
            formatMinimumLabel: () => 'First week',
            formatMaximumLabel: () => 'Last week',
        }),
        ...{ style: ({ inlineSize: '100%' }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    let __VLS_15;
    const __VLS_16 = {
        /** @type {typeof __VLS_15.'update:modelValue'} */
        'onUpdate:modelValue': (dragTo),
    };
    void __VLS_16;
    var __VLS_13;
    var __VLS_14;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-zoom__buttons" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__buttons']} */ ;
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (atStart.value ? 'true' : undefined),
    }));
    const __VLS_19 = __VLS_18({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (atStart.value ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    let __VLS_22;
    const __VLS_23 = {
        /** @type {typeof __VLS_22.click} */
        onClick: (...[$event]) => {
            void $event;
            return (move(-1));
            // @ts-ignore
            [points, series, period, weeks, frame, shown, last, weekName, atStart,];
        },
    };
    void __VLS_23;
    var __VLS_20;
    var __VLS_21;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_20.slots);
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (atEnd.value ? 'true' : undefined),
    }));
    const __VLS_27 = __VLS_26({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (atEnd.value ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    let __VLS_30;
    const __VLS_31 = {
        /** @type {typeof __VLS_30.click} */
        onClick: (...[$event]) => {
            void $event;
            return (move(1));
            // @ts-ignore
            [atEnd,];
        },
    };
    void __VLS_31;
    var __VLS_28;
    var __VLS_29;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-disabled': (atStart.value && atEnd.value ? 'true' : undefined),
    }));
    const __VLS_35 = __VLS_34({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (atStart.value && atEnd.value ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    let __VLS_38;
    const __VLS_39 = {
        /** @type {typeof __VLS_38.click} */
        onClick: (reset),
    };
    void __VLS_39;
    var __VLS_36;
    var __VLS_37;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_36.slots);
    // @ts-ignore
    [atStart, atEnd,];
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        role: "status",
    }));
    const __VLS_43 = __VLS_42({
        role: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-zoom__buttons" },
        role: "group",
        'aria-label': "Data",
    });
    /** @type {__VLS_StyleScopedClasses['chart-zoom__buttons']} */ ;
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", 'aria-disabled': (canAdd.value ? undefined : 'true'),
    }));
    const __VLS_49 = __VLS_48({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (canAdd.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    let __VLS_52;
    const __VLS_53 = {
        /** @type {typeof __VLS_52.click} */
        onClick: (addWeeks),
    };
    void __VLS_53;
    var __VLS_50;
    var __VLS_51;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_50.slots);
    // @ts-ignore
    [canAdd,];
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_57 = __VLS_56({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_56));
    let __VLS_60;
    const __VLS_61 = {
        /** @type {typeof __VLS_60.click} */
        onClick: (removeFirstShown),
    };
    void __VLS_61;
    var __VLS_58;
    var __VLS_59;
    const { default: __VLS_62 } = __VLS_nonNull(__VLS_58.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
