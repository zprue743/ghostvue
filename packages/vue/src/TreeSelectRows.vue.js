import GhostTreeGroup from './GhostTreeGroup.vue';
import GhostTreeItem from './GhostTreeItem.vue';
import GhostTreeTrigger from './GhostTreeTrigger.vue';
const { defineProps, } = {};
const props = defineProps();
const isLoading = (row) => row.expanded && row.node.item.loading === true;
/** The `item` slot of the root, or the label. */
function RowLabel({ row }) {
    const { item, level } = row.node;
    return (props.context.slots().item?.({
        item,
        level,
        selected: item.value === props.context.value.value,
        expanded: row.expanded,
        match: row.match,
    }) ?? item.label);
}
RowLabel.props = ['row'];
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
    const __VLS_0 = __VLS_tryAsConstant((__VLS_ctx.rows));
    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        const __VLS_1 = GhostTreeItem || GhostTreeItem;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (row.node.item.value), value: (row.node.item.value), disabled: (row.node.item.disabled ?? false), textValue: (row.node.item.label), 'aria-busy': (__VLS_unwrap(isLoading, {})(row) ? 'true' : undefined), dataMatch: (row.match ? '' : undefined),
        }));
        const __VLS_3 = __VLS_2({
            key: (row.node.item.value),
            value: (row.node.item.value),
            disabled: (row.node.item.disabled ?? false),
            textValue: (row.node.item.label),
            'aria-busy': (__VLS_unwrap(isLoading, {})(row) ? 'true' : undefined),
            dataMatch: (row.match ? '' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        {
            const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
            const [{ toggle }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
            const __VLS_7 = GhostTreeTrigger || GhostTreeTrigger;
            // @ts-ignore
            const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                // @ts-ignore
                action: "select",
            }));
            const __VLS_9 = __VLS_8({
                action: "select",
            }, ...__VLS_functionalComponentArgsRest(__VLS_8));
            var __VLS_10;
            const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
            if (row.node.branch) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(row.node.branch))
                                throw 0;
                            return (toggle());
                            // @ts-ignore
                            [rows, isLoading,];
                        } },
                    'data-part': "toggle",
                    'data-state': (row.expanded ? 'open' : 'closed'),
                    'aria-hidden': "true",
                });
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "label",
            });
            let __VLS_13;
            /** @ts-ignore @type { | typeof RowLabel} */
            RowLabel;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                row: (row),
            }));
            const __VLS_15 = __VLS_14({
                row: (row),
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            // @ts-ignore
            [];
            if (row.node.branch) {
                const __VLS_18 = GhostTreeGroup || GhostTreeGroup;
                // @ts-ignore
                const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                    // @ts-ignore
                    disableAnimation: (!__VLS_ctx.animated),
                }));
                const __VLS_20 = __VLS_19({
                    disableAnimation: (!__VLS_ctx.animated),
                }, ...__VLS_functionalComponentArgsRest(__VLS_19));
                var __VLS_21;
                const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
                if (row.expanded) {
                    let __VLS_24;
                    /** @ts-ignore @type { | typeof __VLS_components.TreeSelectRows} */
                    TreeSelectRows;
                    // @ts-ignore
                    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                        // @ts-ignore
                        context: (__VLS_ctx.context), rows: (row.children), animated: (__VLS_ctx.animated),
                    }));
                    const __VLS_26 = __VLS_25({
                        context: (__VLS_ctx.context),
                        rows: (row.children),
                        animated: (__VLS_ctx.animated),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
                }
                if (__VLS_unwrap(isLoading, {})(row)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        role: "none",
                        'data-part': "loading",
                    });
                    (__VLS_ctx.context.messages.value.loading);
                }
                // @ts-ignore
                [isLoading, animated, animated, context, context,];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
