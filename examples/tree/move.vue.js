import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuGroup, GhostDropdownMenuItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const phases = ref([
    {
        value: 'now',
        label: 'Now',
        tasks: [
            { value: 'search', label: 'Faster search' },
            { value: 'export', label: 'CSV export' },
            { value: 'roles', label: 'Custom roles' },
        ],
    },
    {
        value: 'next',
        label: 'Next',
        tasks: [{ value: 'audit', label: 'Audit log' }],
    },
    {
        value: 'later',
        label: 'Later',
        tasks: [{ value: 'offline', label: 'Offline mode' }],
    },
]);
const selected = ref('export');
const status = ref('');
const row = computed(() => {
    const all = phases.value.flatMap((phase) => [phase, ...phase.tasks]);
    return all.find(({ value }) => value === selected.value);
});
const isTask = computed(() => phases.value.every(({ value }) => value !== selected.value));
/** Moves a phase or a task by one place among the rows beside it. */
function moveBy(value, step) {
    const lists = [phases.value, ...phases.value.map((p) => p.tasks)];
    for (const list of lists) {
        const from = list.findIndex((other) => other.value === value);
        const moved = list[from];
        if (!moved) {
            continue;
        }
        const to = from + step;
        if (to < 0 || to >= list.length) {
            status.value = `${moved.label} is already ${step < 0 ? 'first' : 'last'}`;
            return;
        }
        list.splice(from, 1);
        list.splice(to, 0, moved);
        status.value = `${moved.label} moved to position ${String(to + 1)} of ${String(list.length)}`;
    }
}
/** Moves the selected task to the end of another phase. */
function moveTo(phase) {
    const from = phases.value.find(({ tasks }) => tasks.some(({ value }) => value === selected.value));
    const task = from?.tasks.find(({ value }) => value === selected.value);
    if (!from || !task) {
        return;
    }
    from.tasks = from.tasks.filter((other) => other !== task);
    phase.tasks.push(task);
    status.value = `${task.label} moved to ${phase.label}, position ${String(phase.tasks.length)} of ${String(phase.tasks.length)}`;
}
// The tree leaves Alt chords alone, so these are free for the application.
function onKeydown(event) {
    const isMove = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if (!isMove || !event.altKey || event.ctrlKey || event.metaKey) {
        return;
    }
    const value = event.target
        .closest('[role="treeitem"]')
        ?.getAttribute('data-ghost-tree-value');
    if (value) {
        event.preventDefault();
        moveBy(value, event.key === 'ArrowUp' ? -1 : 1);
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(row, {});
    __VLS_withDotValue(isTask, {});
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['roadmap-order__mark']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "roadmap-order" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "roadmap-order" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['roadmap-order']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "roadmap-order__header" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-order__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "roadmap-order__title" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-order__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
        }));
        const __VLS_15 = __VLS_14({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (row.value?.label);
        // @ts-ignore
        [GhostButton, row,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            placement: "bottom-end",
        }));
        const __VLS_21 = __VLS_20({
            placement: "bottom-end",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
        GhostDropdownMenuGroup;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            'aria-label': "Order",
        }));
        const __VLS_27 = __VLS_26({
            'aria-label': "Order",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (moveBy(selected.value, -1));
                // @ts-ignore
                [selected,];
            },
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [];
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
                return (moveBy(selected.value, 1));
                // @ts-ignore
                [selected,];
            },
        };
        void __VLS_45;
        var __VLS_42;
        var __VLS_43;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        if (isTask.value) {
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
            GhostDropdownMenuSeparator;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            }));
            const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
            let __VLS_52;
            /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
            GhostDropdownMenuGroup;
            // @ts-ignore
            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                // @ts-ignore
                'aria-label': "Move to",
            }));
            const __VLS_54 = __VLS_53({
                'aria-label': "Move to",
            }, ...__VLS_functionalComponentArgsRest(__VLS_53));
            var __VLS_55;
            const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
            const __VLS_58 = __VLS_tryAsConstant((__VLS_unwrap(phases, {})));
            for (const [phase] of __VLS_vFor(__VLS_nonNull(__VLS_58))) {
                let __VLS_59;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                    // @ts-ignore
                    ...{ 'onSelect': {} }, key: (phase.value), disabled: (phase.tasks.some(({ value }) => value === selected.value)),
                }));
                const __VLS_61 = __VLS_60({
                    ...{ 'onSelect': {} },
                    key: (phase.value),
                    disabled: (phase.tasks.some(({ value }) => value === selected.value)),
                }, ...__VLS_functionalComponentArgsRest(__VLS_60));
                let __VLS_64;
                const __VLS_65 = {
                    /** @type {typeof __VLS_64.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(isTask.value))
                            throw 0;
                        return (moveTo(phase));
                        // @ts-ignore
                        [selected, isTask, phases,];
                    },
                };
                void __VLS_65;
                var __VLS_62;
                var __VLS_63;
                const { default: __VLS_66 } = __VLS_nonNull(__VLS_62.slots);
                (phase.label);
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
        // @ts-ignore
        [];
    }
    let __VLS_67;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        ...{ 'onKeydown': {} }, modelValue: (selected.value), defaultExpanded: (['now', 'next']), 'aria-label': "Roadmap", 'aria-describedby': "roadmap-order-keys",
    }));
    const __VLS_69 = __VLS_68({
        ...{ 'onKeydown': {} },
        modelValue: (selected.value),
        defaultExpanded: (['now', 'next']),
        'aria-label': "Roadmap",
        'aria-describedby': "roadmap-order-keys",
    }, ...__VLS_functionalComponentArgsRest(__VLS_68));
    let __VLS_72;
    const __VLS_73 = {
        /** @type {typeof __VLS_72.keydown} */
        onKeydown: (onKeydown),
    };
    void __VLS_73;
    var __VLS_70;
    var __VLS_71;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_70.slots);
    const __VLS_75 = __VLS_tryAsConstant((__VLS_unwrap(phases, {})));
    for (const [phase] of __VLS_vFor(__VLS_nonNull(__VLS_75))) {
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            key: (phase.value), value: (phase.value),
        }));
        const __VLS_78 = __VLS_77({
            key: (phase.value),
            value: (phase.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        var __VLS_79;
        {
            const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
            const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_81));
            let __VLS_82;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
            // @ts-ignore
            }));
            const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
            var __VLS_85;
            const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "roadmap-order__mark" },
                'aria-hidden': "true",
                'data-open': (expanded),
            });
            /** @type {__VLS_StyleScopedClasses['roadmap-order__mark']} */ ;
            (phase.label);
            // @ts-ignore
            [selected, phases,];
            let __VLS_88;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
            // @ts-ignore
            }));
            const __VLS_90 = __VLS_89({}, ...__VLS_functionalComponentArgsRest(__VLS_89));
            var __VLS_91;
            const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
            const __VLS_94 = __VLS_tryAsConstant((phase.tasks));
            for (const [task] of __VLS_vFor(__VLS_nonNull(__VLS_94))) {
                let __VLS_95;
                /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                GhostTreeItem;
                // @ts-ignore
                const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
                    // @ts-ignore
                    key: (task.value), value: (task.value),
                }));
                const __VLS_97 = __VLS_96({
                    key: (task.value),
                    value: (task.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_96));
                var __VLS_98;
                const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
                let __VLS_101;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
                // @ts-ignore
                }));
                const __VLS_103 = __VLS_102({}, ...__VLS_functionalComponentArgsRest(__VLS_102));
                var __VLS_104;
                const { default: __VLS_106 } = __VLS_nonNull(__VLS_104.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "roadmap-order__mark" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['roadmap-order__mark']} */ ;
                (task.label);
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
    {
        const { footer: __VLS_107 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: "roadmap-order-keys",
            ...{ class: "roadmap-order__status" },
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-order__status']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "roadmap-order__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['roadmap-order__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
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
