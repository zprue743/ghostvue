import { ref } from 'vue';
import { GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/vue';
// Consumer-owned data: the tree only reads the `id` keys passed as `value`.
const topics = [
    {
        id: 'frontend',
        label: 'Frontend',
        children: [
            { id: 'vue', label: 'Vue' },
            { id: 'css', label: 'CSS' },
            { id: 'a11y', label: 'Accessibility' },
        ],
    },
    {
        id: 'backend',
        label: 'Backend',
        children: [
            { id: 'node', label: 'Node.js' },
            { id: 'postgres', label: 'PostgreSQL' },
        ],
    },
    { id: 'design', label: 'Design' },
];
const selected = ref(['css']);
const expanded = ref(['frontend']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(expanded, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (selected.value), expanded: (expanded.value), selectionMode: "multiple", 'aria-label': "Topics",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (selected.value),
        expanded: (expanded.value),
        selectionMode: "multiple",
        'aria-label': "Topics",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(topics, {})));
    for (const [topic] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (topic.id), value: (topic.id),
        }));
        const __VLS_9 = __VLS_8({
            key: (topic.id),
            value: (topic.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        {
            const { default: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
            const [{ expanded: open, selected: checked }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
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
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            (topic.children ? (open ? '▾' : '▸') : '•');
            (checked ? '☑' : '☐');
            (topic.label);
            // @ts-ignore
            [selected, expanded, topics,];
            if (topic.children) {
                let __VLS_20;
                /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
                GhostTreeGroup;
                // @ts-ignore
                const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                }));
                const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
                var __VLS_23;
                const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
                const __VLS_26 = __VLS_tryAsConstant((topic.children));
                for (const [child] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                    let __VLS_27;
                    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                    GhostTreeItem;
                    // @ts-ignore
                    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                        // @ts-ignore
                        key: (child.id), value: (child.id),
                    }));
                    const __VLS_29 = __VLS_28({
                        key: (child.id),
                        value: (child.id),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
                    var __VLS_30;
                    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
                    {
                        const { default: __VLS_33 } = __VLS_nonNull(__VLS_30.slots);
                        const [{ selected: childChecked }] = __VLS_vSlot(__VLS_nonNull(__VLS_33));
                        let __VLS_34;
                        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                        GhostTreeTrigger;
                        // @ts-ignore
                        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
                        // @ts-ignore
                        }));
                        const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
                        var __VLS_37;
                        const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            'aria-hidden': "true",
                        });
                        (childChecked ? '☑' : '☐');
                        (child.label);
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
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tree-status" },
    });
    /** @type {__VLS_StyleScopedClasses['tree-status']} */ ;
    (Array.isArray(selected.value) ? selected.value.join(', ') : '');
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tree-status" },
    });
    /** @type {__VLS_StyleScopedClasses['tree-status']} */ ;
    (expanded.value.join(', '));
    // @ts-ignore
    [selected, selected, expanded,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
