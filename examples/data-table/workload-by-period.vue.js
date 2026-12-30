import { computed, nextTick, ref, shallowRef, useId, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostDataTable, GhostDataTablePreset, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostRadioGroup, GhostRadioGroupItem, GhostSegmentedControl, GhostSegmentedControlItem, defineDataTableColumns, } from '@ghostvue/themes';
const owners = [
    { id: 'maya', name: 'Maya' },
    { id: 'sam', name: 'Sam' },
    { id: 'priya', name: 'Priya' },
    { id: 'unassigned', name: 'Unassigned work' },
];
const periods = [
    {
        id: 'dec-1',
        label: 'Dec 1–12',
        availability: { maya: 12, sam: 16, priya: 12 },
    },
    {
        id: 'dec-15',
        label: 'Dec 15–26',
        availability: { maya: 8, sam: 6, priya: 10 },
    },
];
// The app's record of confirmed assignments. Rows are replaced, never
// mutated, so every summary recomputes from the same source after a save.
const assignments = shallowRef([
    {
        id: 'A-101',
        periodId: 'dec-1',
        title: 'Checkout copy review',
        ownerId: 'maya',
        estimate: 4,
    },
    {
        id: 'A-102',
        periodId: 'dec-1',
        title: 'Billing API spike',
        ownerId: 'maya',
        estimate: 6,
    },
    {
        id: 'A-103',
        periodId: 'dec-1',
        title: 'Release notes',
        ownerId: 'maya',
        estimate: 4,
    },
    {
        id: 'A-104',
        periodId: 'dec-1',
        title: 'Onboarding emails',
        ownerId: 'sam',
        estimate: 6,
    },
    {
        id: 'A-105',
        periodId: 'dec-1',
        title: 'Design QA',
        ownerId: 'priya',
        estimate: 6,
    },
    {
        id: 'A-106',
        periodId: 'dec-1',
        title: 'Search tuning',
        ownerId: 'priya',
        estimate: 4,
    },
    {
        id: 'A-107',
        periodId: 'dec-1',
        title: 'Accessibility audit',
        ownerId: 'priya',
        estimate: null,
    },
    {
        id: 'A-108',
        periodId: 'dec-1',
        title: 'Flaky test triage',
        ownerId: 'unassigned',
        estimate: 4,
    },
    {
        id: 'A-109',
        periodId: 'dec-1',
        title: 'Vendor contract review',
        ownerId: 'unassigned',
        estimate: null,
    },
    {
        id: 'A-201',
        periodId: 'dec-15',
        title: 'Release retrospective',
        ownerId: 'maya',
        estimate: 3,
    },
    {
        id: 'A-202',
        periodId: 'dec-15',
        title: 'Docs cleanup',
        ownerId: 'maya',
        estimate: 2,
    },
    {
        id: 'A-203',
        periodId: 'dec-15',
        title: 'Billing API build',
        ownerId: 'sam',
        estimate: 8,
    },
    {
        id: 'A-204',
        periodId: 'dec-15',
        title: 'Search tuning follow-up',
        ownerId: 'priya',
        estimate: 5,
    },
    {
        id: 'A-205',
        periodId: 'dec-15',
        title: 'Holiday on-call handoff',
        ownerId: 'unassigned',
        estimate: 2,
    },
]);
/*
 * The app's capacity policy. It rates known hours only: unestimated work is
 * reported as a count next to the total instead of being guessed at.
 */
function rateCapacity(known, available) {
    if (known > available) {
        return { label: `Over by ${hours(known - available)}`, tone: 'danger' };
    }
    if (known >= available * 0.8)
        return { label: 'Near limit', tone: 'warning' };
    return { label: 'Has room', tone: 'success' };
}
function hours(value) {
    return `${String(value)} h`;
}
function ownerName(id) {
    return owners.find((owner) => owner.id === id)?.name ?? String(id);
}
const periodId = ref('dec-1');
const period = computed(() => {
    const selected = periods.find((entry) => entry.id === periodId.value);
    if (!selected)
        throw new Error(`Unknown planning period ${periodId.value}`);
    return selected;
});
const rows = computed(() => owners.map(({ id, name }) => {
    const owned = assignments.value.filter((assignment) => assignment.periodId === periodId.value && assignment.ownerId === id);
    const known = owned.reduce((total, assignment) => total + (assignment.estimate ?? 0), 0);
    const available = id === 'unassigned' ? null : period.value.availability[id];
    return {
        id,
        owner: name,
        known,
        unestimated: owned.filter((assignment) => assignment.estimate === null)
            .length,
        available,
        // Unassigned work has nobody's availability to rate against.
        capacity: available === null ? null : rateCapacity(known, available),
        assignments: owned,
    };
}));
// Ratings and grouped rows have no meaningful order to sort by, and sorting
// would move the unassigned row away from the people it is balanced against.
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('owner', { header: 'Owner', enableSorting: false }),
    helper.accessorKey('known', { header: 'Known hours', enableSorting: false }),
    helper.accessorKey('unestimated', {
        header: 'Unestimated',
        enableSorting: false,
    }),
    helper.accessorKey('available', {
        header: 'Available',
        enableSorting: false,
    }),
    helper.accessorKey('capacity', { header: 'Capacity', enableSorting: false }),
];
// Row ids are owner ids, so an expanded person stays expanded when the
// period changes and the detail row shows that period's assignments.
const expandedRowIds = ref([]);
const status = ref('');
const root = useTemplateRef('root');
const ownerLabelId = useId();
const editing = ref();
const draftOwner = ref();
const editorOpen = ref(false);
const saving = ref(false);
/** Assignment whose Edit button should take focus when the editor closes. */
const focusAfterClose = ref();
function openEditor(assignment) {
    editing.value = assignment;
    draftOwner.value = assignment.ownerId;
    focusAfterClose.value = undefined;
    editorOpen.value = true;
}
function setEditorOpen(open) {
    // Keep the editor up until the app answers, so a save is never applied
    // behind a dialog the planner already dismissed.
    if (!open && saving.value)
        return;
    editorOpen.value = open;
}
function isOwnerId(value) {
    return owners.some((owner) => owner.id === value);
}
async function confirmEdit() {
    const assignment = editing.value;
    const nextOwner = draftOwner.value;
    if (!assignment || !isOwnerId(nextOwner) || saving.value)
        return;
    if (nextOwner === assignment.ownerId) {
        editorOpen.value = false;
        return;
    }
    saving.value = true;
    // Stands in for the app's request. Totals change only after it confirms.
    await new Promise((resolve) => setTimeout(resolve, 400));
    assignments.value = assignments.value.map((entry) => entry.id === assignment.id ? { ...entry, ownerId: nextOwner } : entry);
    // Show the assignment under its new owner, then return focus to it there:
    // the Edit button that opened the editor left with the old owner's list.
    if (!expandedRowIds.value.includes(nextOwner)) {
        expandedRowIds.value = [...expandedRowIds.value, nextOwner];
    }
    status.value = `${assignment.title} moved from ${ownerName(assignment.ownerId)} to ${ownerName(nextOwner)}.`;
    focusAfterClose.value = assignment.id;
    saving.value = false;
    await nextTick();
    editorOpen.value = false;
}
function editorReturnTarget() {
    const id = focusAfterClose.value;
    if (!id)
        return null;
    return (root.value?.querySelector(`[data-assignment-id="${id}"]`) ??
        null);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(period, {});
    __VLS_withDotValue(editing, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ref: "root",
        ...{ class: "workload" },
        'aria-labelledby': "workload-title",
    });
    /** @type {__VLS_StyleScopedClasses['workload']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workload__header" },
    });
    /** @type {__VLS_StyleScopedClasses['workload__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workload__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['workload__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "workload-title",
        ...{ class: "workload__title" },
    });
    /** @type {__VLS_StyleScopedClasses['workload__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workload__lead" },
    });
    /** @type {__VLS_StyleScopedClasses['workload__lead']} */ ;
    (period.value.label);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(periodId, {})), size: "sm", 'aria-label': "Planning period",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(periodId, {})),
        size: "sm",
        'aria-label': "Planning period",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(periods, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (entry.id), value: (entry.id),
        }));
        const __VLS_9 = __VLS_8({
            key: (entry.id),
            value: (entry.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (entry.label);
        // @ts-ignore
        [period, periodId, periods,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})), data: (__VLS_unwrap(rows, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableRowExpansion: true, size: "sm", variant: "card", 'aria-label': "Workload by owner",
    }));
    const __VLS_15 = __VLS_14({
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})),
        data: (__VLS_unwrap(rows, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enableRowExpansion: true,
        size: "sm",
        variant: "card",
        'aria-label': "Workload by owner",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), showGlobalFilter: (false), rowExpansionLabel: ((rowId) => `Show assignments for ${ownerName(rowId)}`), expansionHeaderLabel: "Assignments", containHorizontal: true, scrollLabel: "Workload table",
    }));
    const __VLS_21 = __VLS_20({
        columns: (__VLS_unwrap(columns, {})),
        showGlobalFilter: (false),
        rowExpansionLabel: ((rowId) => `Show assignments for ${ownerName(rowId)}`),
        expansionHeaderLabel: "Assignments",
        containHorizontal: true,
        scrollLabel: "Workload table",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    {
        const { known: __VLS_25 } = __VLS_nonNull(__VLS_22.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_25));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workload__number" },
        });
        /** @type {__VLS_StyleScopedClasses['workload__number']} */ ;
        (hours(value));
        // @ts-ignore
        [expandedRowIds, rows, columns, columns,];
    }
    {
        const { unestimated: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_26));
        (value === 0 ? 'None' : `${String(value)} unestimated`);
        // @ts-ignore
        [];
    }
    {
        const { available: __VLS_27 } = __VLS_nonNull(__VLS_22.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_27));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workload__number" },
        });
        /** @type {__VLS_StyleScopedClasses['workload__number']} */ ;
        (value === null ? '—' : hours(value));
        // @ts-ignore
        [];
    }
    {
        const { capacity: __VLS_28 } = __VLS_nonNull(__VLS_22.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_28));
        if (value) {
            let __VLS_29;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                // @ts-ignore
                tone: (value.tone), size: "sm",
            }));
            const __VLS_31 = __VLS_30({
                tone: (value.tone),
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_30));
            var __VLS_32;
            const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
            (value.label);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    {
        const { detail: __VLS_35 } = __VLS_nonNull(__VLS_22.slots);
        const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_35));
        if (row.assignments.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "workload-detail" },
                'aria-label': (`${row.owner}, ${period.value.label}`),
            });
            /** @type {__VLS_StyleScopedClasses['workload-detail']} */ ;
            const __VLS_36 = __VLS_tryAsConstant((row.assignments));
            for (const [assignment] of __VLS_vFor(__VLS_nonNull(__VLS_36))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (assignment.id),
                    ...{ class: "workload-detail__item" },
                });
                /** @type {__VLS_StyleScopedClasses['workload-detail__item']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "workload-detail__title" },
                });
                /** @type {__VLS_StyleScopedClasses['workload-detail__title']} */ ;
                (assignment.title);
                if (assignment.estimate !== null) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "workload__number" },
                    });
                    /** @type {__VLS_StyleScopedClasses['workload__number']} */ ;
                    (hours(assignment.estimate));
                }
                else {
                    let __VLS_37;
                    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                    GhostBadge;
                    // @ts-ignore
                    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                        // @ts-ignore
                        variant: "outline", size: "sm",
                    }));
                    const __VLS_39 = __VLS_38({
                        variant: "outline",
                        size: "sm",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
                    var __VLS_40;
                    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
                    // @ts-ignore
                    [period,];
                }
                let __VLS_43;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
                    // @ts-ignore
                    ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", dataAssignmentId: (assignment.id), 'aria-label': (`Edit ${assignment.title}`),
                }));
                const __VLS_45 = __VLS_44({
                    ...{ 'onClick': {} },
                    size: "sm",
                    variant: "outline",
                    tone: "neutral",
                    dataAssignmentId: (assignment.id),
                    'aria-label': (`Edit ${assignment.title}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_44));
                let __VLS_48;
                const __VLS_49 = {
                    /** @type {typeof __VLS_48.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!(row.assignments.length))
                            throw 0;
                        return (openEditor(assignment));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_49;
                var __VLS_46;
                var __VLS_47;
                const { default: __VLS_50 } = __VLS_nonNull(__VLS_46.slots);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (period.value.label);
        }
        // @ts-ignore
        [period,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workload__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['workload__status']} */ ;
    (__VLS_unwrap(status, {}));
    let __VLS_51;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(editorOpen, {})),
    }));
    const __VLS_53 = __VLS_52({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(editorOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_52));
    let __VLS_56;
    const __VLS_57 = {
        /** @type {typeof __VLS_56.'update:open'} */
        'onUpdate:open': (setEditorOpen),
    };
    void __VLS_57;
    var __VLS_54;
    var __VLS_55;
    const { default: __VLS_58 } = __VLS_nonNull(__VLS_54.slots);
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
    // @ts-ignore
    }));
    const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        returnFocus: (editorReturnTarget),
    }));
    const __VLS_66 = __VLS_65({
        returnFocus: (editorReturnTarget),
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workload-editor__header" },
    });
    /** @type {__VLS_StyleScopedClasses['workload-editor__header']} */ ;
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
    // @ts-ignore
    }));
    const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [status, editorOpen,];
    if (editing.value) {
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
        GhostDialogDescription;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
        // @ts-ignore
        }));
        const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
        var __VLS_79;
        const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
        (editing.value.title);
        (editing.value.estimate === null
            ? 'not estimated'
            : hours(editing.value.estimate));
        (period.value.label);
        // @ts-ignore
        [period, editing, editing, editing, editing,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (confirmEdit) },
        ...{ class: "workload-editor__form" },
    });
    /** @type {__VLS_StyleScopedClasses['workload-editor__form']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(ownerLabelId, {})),
        ...{ class: "workload-editor__label" },
    });
    /** @type {__VLS_StyleScopedClasses['workload-editor__label']} */ ;
    let __VLS_82;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
        // @ts-ignore
        modelValue: (__VLS_unwrap(draftOwner, {})), name: "owner", 'aria-labelledby': (__VLS_unwrap(ownerLabelId, {})), disabled: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_84 = __VLS_83({
        modelValue: (__VLS_unwrap(draftOwner, {})),
        name: "owner",
        'aria-labelledby': (__VLS_unwrap(ownerLabelId, {})),
        disabled: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_83));
    var __VLS_85;
    const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
    const __VLS_88 = __VLS_tryAsConstant((__VLS_unwrap(owners, {})));
    for (const [owner] of __VLS_vFor(__VLS_nonNull(__VLS_88))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (owner.id),
            ...{ class: "workload-editor__option" },
        });
        /** @type {__VLS_StyleScopedClasses['workload-editor__option']} */ ;
        let __VLS_89;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
            // @ts-ignore
            value: (owner.id),
        }));
        const __VLS_91 = __VLS_90({
            value: (owner.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_90));
        (owner.name);
        // @ts-ignore
        [ownerLabelId, ownerLabelId, draftOwner, saving, owners,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workload-editor__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['workload-editor__actions']} */ ;
    let __VLS_94;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral", disabled: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_96 = __VLS_95({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "soft",
        tone: "neutral",
        disabled: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_95));
    var __VLS_97;
    const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
    // @ts-ignore
    [saving, GhostButton,];
    let __VLS_100;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
        // @ts-ignore
        type: "submit", loading: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_102 = __VLS_101({
        type: "submit",
        loading: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_101));
    var __VLS_103;
    const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
    // @ts-ignore
    [saving,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
