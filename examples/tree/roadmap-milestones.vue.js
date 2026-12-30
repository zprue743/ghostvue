import { computed, ref, useId } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostBadge, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const initiatives = [
    { id: 'reporting', name: 'Reporting' },
    { id: 'billing', name: 'Billing' },
];
// App-supplied milestones, as a roadmap service would return them.
const milestones = [
    {
        id: 'csv-export',
        initiativeId: 'reporting',
        title: 'CSV export',
        target: { kind: 'day', on: '2026-06-12' },
        actual: null,
        assessment: {
            label: 'At risk',
            reason: 'required review scheduled for June 14.',
            tone: 'danger',
        },
        workItem: {
            title: 'Export security review',
            href: 'https://tracker.example.com/work/export-security-review',
        },
    },
    {
        id: 'scheduled-reports',
        initiativeId: 'reporting',
        title: 'Scheduled reports',
        target: { kind: 'window', from: '2026-07-01', to: '2026-07-31' },
        actual: null,
        assessment: {
            label: 'On track',
            reason: 'delivery reviews are on schedule.',
            tone: 'accent',
        },
        workItem: {
            title: 'Report delivery scheduler',
            href: 'https://tracker.example.com/work/report-delivery-scheduler',
        },
    },
    {
        id: 'report-sharing',
        initiativeId: 'reporting',
        title: 'Report sharing permissions',
        target: null,
        actual: null,
        assessment: {
            label: 'Needs a date',
            reason: 'waiting on the permissions model decision.',
            tone: 'warning',
        },
        workItem: {
            title: 'Permissions model decision',
            href: 'https://tracker.example.com/work/permissions-model-decision',
        },
    },
    {
        id: 'invoice-pdf',
        initiativeId: 'billing',
        title: 'Invoice PDF redesign',
        target: { kind: 'day', on: '2026-06-12' },
        actual: '2026-06-15',
        assessment: {
            label: 'Completed',
            reason: 'shipped three days after the target.',
            tone: 'success',
        },
        workItem: null,
    },
    {
        id: 'usage-dashboard',
        initiativeId: 'billing',
        title: 'Usage dashboard beta',
        target: { kind: 'window', from: '2026-07-01', to: '2026-07-31' },
        actual: '2026-07-18',
        assessment: {
            label: 'Completed',
            reason: 'shipped inside the target window.',
            tone: 'success',
        },
        workItem: null,
    },
    {
        id: 'tax-id',
        initiativeId: 'billing',
        title: 'Tax ID validation',
        target: { kind: 'day', on: '2026-08-20' },
        actual: null,
        assessment: {
            label: 'On track',
            reason: 'no open blockers.',
            tone: 'accent',
        },
        workItem: {
            title: 'Tax ID provider integration',
            href: 'https://tracker.example.com/work/tax-id-provider',
        },
    },
];
// The timeline covers June through August 2026. Both ends are inclusive days.
const TIMELINE_START = '2026-06-01';
const TIMELINE_END = '2026-08-31';
const DAY_MS = 86_400_000;
const months = [
    { name: 'June', days: 30 },
    { name: 'July', days: 31 },
    { name: 'August', days: 31 },
];
// Days are formatted in UTC so the server, the browser and every viewer's
// time zone print the same calendar day.
const dayFormat = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
});
function dayIndex(day) {
    const [year, month, date] = day.split('-').map(Number);
    return Math.round((Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1) -
        Date.parse(`${TIMELINE_START}T00:00:00Z`)) /
        DAY_MS);
}
const timelineDays = dayIndex(TIMELINE_END) + 1;
function formatDay(day) {
    return dayFormat.format(new Date(`${day}T00:00:00Z`));
}
/** Percent of the track before a day's start, middle or end. */
function edge(day, at) {
    const shift = at === 'start' ? 0 : at === 'middle' ? 0.5 : 1;
    return `${String(((dayIndex(day) + shift) / timelineDays) * 100)}%`;
}
/** Field name and value, so the label alone says target or actual. */
function targetParts(target) {
    if (target === null)
        return { name: 'Target', value: 'No target date' };
    if (target.kind === 'day') {
        return { name: 'Target', value: formatDay(target.on) };
    }
    return {
        name: 'Target window',
        value: `${formatDay(target.from)} – ${formatDay(target.to)}`,
    };
}
/** One line per date, such as "Target: June 12" and "Actual: June 15". */
function dateLabels(milestone) {
    const target = targetParts(milestone.target);
    const labels = [
        milestone.target === null
            ? target.value
            : `${target.name}: ${target.value}`,
    ];
    if (milestone.actual !== null) {
        labels.push(`Actual: ${formatDay(milestone.actual)}`);
    }
    return labels;
}
/** "At risk · required review scheduled for June 14." */
function statusText(milestone) {
    return `${milestone.assessment.label} · ${milestone.assessment.reason}`;
}
/**
 * One accessible name for a milestone wherever it appears: title, status,
 * then each labeled date, in the order both rows show them. Built as one
 * string so assistive technology never depends on how the visible pieces are
 * spaced. Those pieces are still separated by `{{ ' ' }}` text: the template
 * compiler drops line-break whitespace between elements, and "CSV export"
 * and "At risk" would otherwise run together as on-screen text, so the name
 * would no longer contain the visible label (WCAG 2.5.3).
 */
function accessibleLabel(milestone) {
    return [
        milestone.title,
        milestone.assessment.label,
        ...dateLabels(milestone),
    ].join(', ');
}
function initiativeName(id) {
    return initiatives.find((i) => i.id === id)?.name ?? '';
}
function startOf(milestone) {
    const target = milestone.target;
    if (target === null)
        return Number.POSITIVE_INFINITY;
    return dayIndex(target.kind === 'day' ? target.on : target.from);
}
function plural(count) {
    return count === 1 ? '1 milestone' : `${String(count)} milestones`;
}
/**
 * Per initiative: dated milestones in target order, then the undated ones.
 * Undated commitments stay inside their initiative instead of a global
 * bucket, so a planner sees them next to the dates they will compete with.
 */
const lanes = computed(() => initiatives.map((initiative) => {
    const own = milestones.filter((m) => m.initiativeId === initiative.id);
    return {
        ...initiative,
        count: own.length,
        dated: own
            .filter((m) => m.target !== null)
            .sort((a, b) => startOf(a) - startOf(b)),
        undated: own.filter((m) => m.target === null),
    };
}));
// Tree values share one namespace, so group rows get prefixes that can never
// collide with a milestone id.
const initiativeValue = (id) => `initiative:${id}`;
const undatedValue = (id) => `undated:${id}`;
/** Tree selection and timeline buttons open the same milestone. */
const selected = ref();
const expanded = ref([
    ...initiatives.map((i) => initiativeValue(i.id)),
    ...initiatives
        .filter((i) => milestones.some((m) => m.initiativeId === i.id && !m.target))
        .map((i) => undatedValue(i.id)),
]);
const openMilestone = computed(() => milestones.find((m) => m.id === selected.value));
const openTarget = computed(() => openMilestone.value ? targetParts(openMilestone.value.target) : undefined);
/**
 * Opening from the timeline also opens the milestone's branches in the tree,
 * so its selected row is visible there. Focus stays on the timeline button
 * the reader pressed.
 */
function openFromTimeline(milestone) {
    selected.value = milestone.id;
    const branches = [initiativeValue(milestone.initiativeId)];
    if (milestone.target === null) {
        branches.push(undatedValue(milestone.initiativeId));
    }
    const missing = branches.filter((value) => !expanded.value.includes(value));
    if (missing.length)
        expanded.value = [...expanded.value, ...missing];
}
const treeLabelId = useId();
const detailsId = useId();
const detailsTitleId = useId();
const timelineTitleId = useId();
const laneIdPrefix = useId();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(openMilestone, {});
    __VLS_withDotValue(openTarget, {});
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['roadmap__top']} */ ;
    /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-tree']} */ ;
    /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-details__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__scale']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__rows']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__track']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__target']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__actual']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__legend']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__actual']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "roadmap" },
        'aria-label': "Roadmap milestones",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "roadmap__top" },
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__top']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "roadmap__panel" },
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(treeLabelId, {})),
        ...{ class: "roadmap__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (selected.value), expanded: (__VLS_unwrap(expanded, {})), ...{ class: "roadmap-tree" }, 'aria-labelledby': (__VLS_unwrap(treeLabelId, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (selected.value),
        expanded: (__VLS_unwrap(expanded, {})),
        ...{ class: "roadmap-tree" },
        'aria-labelledby': (__VLS_unwrap(treeLabelId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['roadmap-tree']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(lanes, {})));
    for (const [lane] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (lane.id), value: (__VLS_unwrap(initiativeValue, {})(lane.id)), textValue: (lane.name),
        }));
        const __VLS_9 = __VLS_8({
            key: (lane.id),
            value: (__VLS_unwrap(initiativeValue, {})(lane.id)),
            textValue: (lane.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        {
            const { default: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
            const [{ expanded: laneOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            }));
            const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
            var __VLS_17;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
            GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            }));
            const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            (`${lane.name}, ${plural(lane.count)}`);
            // @ts-ignore
            [treeLabelId, treeLabelId, selected, expanded, lanes, initiativeValue,];
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-tree__row" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-tree__row']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chevron" },
                'data-open': (laneOpen),
            });
            /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-tree__name" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-tree__name']} */ ;
            (lane.name);
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-tree__meta" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-tree__meta']} */ ;
            (plural(lane.count));
            // @ts-ignore
            [];
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            }));
            const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            const __VLS_32 = __VLS_tryAsConstant((lane.dated));
            for (const [milestone] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                let __VLS_33;
                /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                GhostTreeItem;
                // @ts-ignore
                const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                    // @ts-ignore
                    key: (milestone.id), value: (milestone.id), textValue: (milestone.title),
                }));
                const __VLS_35 = __VLS_34({
                    key: (milestone.id),
                    value: (milestone.id),
                    textValue: (milestone.title),
                }, ...__VLS_functionalComponentArgsRest(__VLS_34));
                var __VLS_36;
                const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                let __VLS_39;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                // @ts-ignore
                }));
                const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
                var __VLS_42;
                const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
                let __VLS_45;
                /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
                GhostVisuallyHidden;
                // @ts-ignore
                const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                }));
                const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
                var __VLS_48;
                const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
                (accessibleLabel(milestone));
                // @ts-ignore
                [];
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-tree__row" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-tree__row']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "chevron-spacer" },
                });
                /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-tree__milestone" },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-tree__milestone']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-tree__line" },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-tree__line']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-tree__name" },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-tree__name']} */ ;
                (milestone.title);
                (' ');
                let __VLS_51;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                    // @ts-ignore
                    tone: (milestone.assessment.tone), size: "sm",
                }));
                const __VLS_53 = __VLS_52({
                    tone: (milestone.assessment.tone),
                    size: "sm",
                }, ...__VLS_functionalComponentArgsRest(__VLS_52));
                var __VLS_54;
                const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
                (milestone.assessment.label);
                // @ts-ignore
                [];
                (' ');
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-tree__meta" },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-tree__meta']} */ ;
                (dateLabels(milestone).join(' · '));
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            if (lane.undated.length) {
                let __VLS_57;
                /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                GhostTreeItem;
                // @ts-ignore
                const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                    // @ts-ignore
                    value: (__VLS_unwrap(undatedValue, {})(lane.id)), textValue: "Undated",
                }));
                const __VLS_59 = __VLS_58({
                    value: (__VLS_unwrap(undatedValue, {})(lane.id)),
                    textValue: "Undated",
                }, ...__VLS_functionalComponentArgsRest(__VLS_58));
                var __VLS_60;
                const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
                {
                    const { default: __VLS_63 } = __VLS_nonNull(__VLS_60.slots);
                    const [{ expanded: undatedOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_63));
                    let __VLS_64;
                    /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                    GhostTreeTrigger;
                    // @ts-ignore
                    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                    // @ts-ignore
                    }));
                    const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
                    var __VLS_67;
                    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
                    let __VLS_70;
                    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
                    GhostVisuallyHidden;
                    // @ts-ignore
                    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                    // @ts-ignore
                    }));
                    const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
                    var __VLS_73;
                    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
                    (`Undated, ${plural(lane.undated.length)}`);
                    // @ts-ignore
                    [undatedValue,];
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "roadmap-tree__row" },
                        'aria-hidden': "true",
                    });
                    /** @type {__VLS_StyleScopedClasses['roadmap-tree__row']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "chevron" },
                        'data-open': (undatedOpen),
                    });
                    /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "roadmap-tree__name" },
                    });
                    /** @type {__VLS_StyleScopedClasses['roadmap-tree__name']} */ ;
                    (' ');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "roadmap-tree__meta" },
                    });
                    /** @type {__VLS_StyleScopedClasses['roadmap-tree__meta']} */ ;
                    (plural(lane.undated.length));
                    // @ts-ignore
                    [];
                    let __VLS_76;
                    /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
                    GhostTreeGroup;
                    // @ts-ignore
                    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
                    // @ts-ignore
                    }));
                    const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
                    var __VLS_79;
                    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
                    const __VLS_82 = __VLS_tryAsConstant((lane.undated));
                    for (const [milestone] of __VLS_vFor(__VLS_nonNull(__VLS_82))) {
                        let __VLS_83;
                        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                        GhostTreeItem;
                        // @ts-ignore
                        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
                            // @ts-ignore
                            key: (milestone.id), value: (milestone.id), textValue: (milestone.title),
                        }));
                        const __VLS_85 = __VLS_84({
                            key: (milestone.id),
                            value: (milestone.id),
                            textValue: (milestone.title),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
                        var __VLS_86;
                        const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
                        let __VLS_89;
                        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                        GhostTreeTrigger;
                        // @ts-ignore
                        const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
                        // @ts-ignore
                        }));
                        const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
                        var __VLS_92;
                        const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
                        let __VLS_95;
                        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
                        GhostVisuallyHidden;
                        // @ts-ignore
                        const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
                        // @ts-ignore
                        }));
                        const __VLS_97 = __VLS_96({}, ...__VLS_functionalComponentArgsRest(__VLS_96));
                        var __VLS_98;
                        const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
                        (accessibleLabel(milestone));
                        // @ts-ignore
                        [];
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "roadmap-tree__row" },
                            'aria-hidden': "true",
                        });
                        /** @type {__VLS_StyleScopedClasses['roadmap-tree__row']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "chevron-spacer" },
                        });
                        /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "roadmap-tree__milestone" },
                        });
                        /** @type {__VLS_StyleScopedClasses['roadmap-tree__milestone']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "roadmap-tree__line" },
                        });
                        /** @type {__VLS_StyleScopedClasses['roadmap-tree__line']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "roadmap-tree__name" },
                        });
                        /** @type {__VLS_StyleScopedClasses['roadmap-tree__name']} */ ;
                        (milestone.title);
                        (' ');
                        let __VLS_101;
                        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                        GhostBadge;
                        // @ts-ignore
                        const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
                            // @ts-ignore
                            tone: (milestone.assessment.tone), size: "sm",
                        }));
                        const __VLS_103 = __VLS_102({
                            tone: (milestone.assessment.tone),
                            size: "sm",
                        }, ...__VLS_functionalComponentArgsRest(__VLS_102));
                        var __VLS_104;
                        const { default: __VLS_106 } = __VLS_nonNull(__VLS_104.slots);
                        (milestone.assessment.label);
                        // @ts-ignore
                        [];
                        (' ');
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "roadmap-tree__meta" },
                        });
                        /** @type {__VLS_StyleScopedClasses['roadmap-tree__meta']} */ ;
                        (dateLabels(milestone).join(' · '));
                        // @ts-ignore
                        [];
                        // @ts-ignore
                        [];
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        id: (__VLS_unwrap(detailsId, {})),
        ...{ class: "roadmap__panel roadmap-details" },
        'aria-labelledby': (__VLS_unwrap(detailsTitleId, {})),
        'data-testid': "milestone-details",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-details']} */ ;
    if (openMilestone.value && openTarget.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(detailsTitleId, {})),
            ...{ class: "roadmap__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap__heading']} */ ;
        (openMilestone.value.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "roadmap-details__initiative" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-details__initiative']} */ ;
        (initiativeName(openMilestone.value.initiativeId));
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "roadmap-details__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-details__fields']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "roadmap-details__field" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        (openTarget.value.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (openTarget.value.value);
        if (openMilestone.value.actual) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "roadmap-details__field" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
            (formatDay(openMilestone.value.actual));
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "roadmap-details__field" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            'data-tone': (openMilestone.value.assessment.tone),
        });
        (statusText(openMilestone.value));
        if (openMilestone.value.workItem) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "roadmap-details__field" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-details__field']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                ...{ class: "roadmap-details__link" },
                href: (openMilestone.value.workItem.href),
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-details__link']} */ ;
            (openMilestone.value.workItem.title);
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(detailsTitleId, {})),
            ...{ class: "roadmap__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap__heading']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "roadmap-details__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-details__hint']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "roadmap__panel roadmap-timeline" },
        'aria-labelledby': (__VLS_unwrap(timelineTitleId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(timelineTitleId, {})),
        ...{ class: "roadmap__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['roadmap__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "roadmap-timeline__scale" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__scale']} */ ;
    const __VLS_107 = __VLS_tryAsConstant((__VLS_unwrap(months, {})));
    for (const [month] of __VLS_vFor(__VLS_nonNull(__VLS_107))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (month.name),
            ...{ style: ({ flexGrow: month.days }) },
        });
        (month.name);
        // @ts-ignore
        [detailsId, detailsTitleId, detailsTitleId, detailsTitleId, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openMilestone, openTarget, openTarget, openTarget, timelineTitleId, timelineTitleId, months,];
    }
    const __VLS_108 = __VLS_tryAsConstant((__VLS_unwrap(lanes, {})));
    for (const [lane] of __VLS_vFor(__VLS_nonNull(__VLS_108))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (lane.id),
            ...{ class: "roadmap-timeline__lane" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-timeline__lane']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`${__VLS_unwrap(laneIdPrefix, {})}-${lane.id}`),
            ...{ class: "roadmap-timeline__lane-name" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-timeline__lane-name']} */ ;
        (lane.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "roadmap-timeline__rows" },
            'aria-labelledby': (`${__VLS_unwrap(laneIdPrefix, {})}-${lane.id}`),
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-timeline__rows']} */ ;
        const __VLS_109 = __VLS_tryAsConstant(([...lane.dated, ...lane.undated]));
        for (const [milestone] of __VLS_vFor(__VLS_nonNull(__VLS_109))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (milestone.id),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        return (openFromTimeline(milestone));
                        // @ts-ignore
                        [lanes, laneIdPrefix, laneIdPrefix,];
                    } },
                type: "button",
                ...{ class: "roadmap-timeline__row" },
                'aria-label': (accessibleLabel(milestone)),
                'aria-controls': (__VLS_unwrap(detailsId, {})),
                'aria-current': (selected.value === milestone.id ? 'true' : undefined),
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-timeline__row-head" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-timeline__row-head']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-tree__name" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-tree__name']} */ ;
            (milestone.title);
            (' ');
            let __VLS_110;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                // @ts-ignore
                tone: (milestone.assessment.tone), size: "sm",
            }));
            const __VLS_112 = __VLS_111({
                tone: (milestone.assessment.tone),
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_111));
            var __VLS_113;
            const { default: __VLS_115 } = __VLS_nonNull(__VLS_113.slots);
            (milestone.assessment.label);
            // @ts-ignore
            [selected, detailsId,];
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-timeline__track" },
                'data-undated': (milestone.target === null || undefined),
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-timeline__track']} */ ;
            if (milestone.target?.kind === 'window') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-timeline__window" },
                    ...{ style: ({
                            insetInlineStart: edge(milestone.target.from, 'start'),
                            insetInlineEnd: `calc(100% - ${edge(milestone.target.to, 'end')})`,
                        }) },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-timeline__window']} */ ;
            }
            else if (milestone.target?.kind === 'day') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-timeline__target" },
                    ...{ style: ({
                            insetInlineStart: edge(milestone.target.on, 'middle'),
                        }) },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-timeline__target']} */ ;
            }
            if (milestone.actual) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-timeline__actual" },
                    ...{ style: ({
                            insetInlineStart: edge(milestone.actual, 'middle'),
                        }) },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-timeline__actual']} */ ;
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-timeline__dates" },
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-timeline__dates']} */ ;
            const __VLS_116 = __VLS_tryAsConstant((dateLabels(milestone)));
            for (const [label, index] of __VLS_vFor(__VLS_nonNull(__VLS_116))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (label),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: ({ 'roadmap-timeline__actual-label': index > 0 }) },
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-timeline__actual-label']} */ ;
                (label);
                (' ');
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "roadmap-timeline__legend" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__legend']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "roadmap-timeline__key" },
        'data-key': "target",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "roadmap-timeline__key" },
        'data-key': "window",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "roadmap-timeline__key" },
        'data-key': "actual",
    });
    /** @type {__VLS_StyleScopedClasses['roadmap-timeline__key']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
