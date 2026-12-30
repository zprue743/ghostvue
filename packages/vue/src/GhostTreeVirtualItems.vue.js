import { computed, inject, provide, } from 'vue';
import { ghostTreeContextKey, } from './ghost-tree';
import GhostTreeItem from './GhostTreeItem.vue';
import GhostTreeTrigger from './GhostTreeTrigger.vue';
import { treeRootKey, useTreeLongList, } from './tree-long-list';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        indeterminate: () => [],
        overscan: 5,
    });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const context = inject(ghostTreeContextKey);
    const root = inject(treeRootKey);
    if (!context || !root) {
        throw new Error('GhostTreeVirtualItems must be used inside GhostTree');
    }
    const { virtual, getRow, scrollToItem, rowMounted, rowRemoved } = useTreeLongList(root, props);
    /*
     * The root knows these items from `items`, so a mounted row adds nothing to its
     * registry, and scrolling changes nothing there.
     */
    provide(ghostTreeContextKey, {
        ...context,
        tree: {
            ...context.tree,
            registerNode: () => () => {
                // Nothing to undo.
            },
        },
        getRow,
    });
    /** A themed root passes its look on, because the app does not write the rows. */
    const themed = 'data-themed' in root.attrs ? '' : undefined;
    const partlyChecked = computed(() => new Set(props.indeterminate));
    /** The spacers and rows to render, in document order. */
    const children = computed(() => virtual.rows.value.flatMap((entry) => {
        if (entry.type === 'space') {
            const style = { blockSize: `${String(entry.size)}px` };
            return [{ key: `space:${entry.key}`, style }];
        }
        const row = getRow(entry.key);
        return row ? [{ key: `item:${entry.key}`, row }] : [];
    }));
    function setStart(element) {
        virtual.start.value = element;
    }
    // Sound: every row is made from an item of `items` or one of its descendants.
    const itemOf = (row) => 
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
    row.item;
    let __VLS_exposed;
    defineExpose({ scrollToItem });
    const __VLS_defaults = {
        indeterminate: () => [],
        overscan: 5,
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
        __VLS_withDotValue(partlyChecked, {});
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(children, {})));
        for (const [child, at] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (child.key),
            });
            if ('row' in child) {
                const __VLS_1 = GhostTreeItem || GhostTreeItem;
                // @ts-ignore
                const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                    // @ts-ignore
                    ...{ 'onVue:mounted': {} }, ...{ 'onVue:beforeUnmount': {} }, value: (child.row.value), disabled: (child.row.isDisabled()), textValue: (child.row.item.label), indeterminate: (partlyChecked.value.has(child.row.value)), 'aria-level': (child.row.level), 'aria-posinset': (child.row.position), 'aria-setsize': (child.row.siblingCount), 'aria-busy': (child.row.item.loading ? 'true' : undefined), dataThemed: (__VLS_unwrap(themed, {})),
                }));
                const __VLS_3 = __VLS_2({
                    ...{ 'onVue:mounted': {} },
                    ...{ 'onVue:beforeUnmount': {} },
                    value: (child.row.value),
                    disabled: (child.row.isDisabled()),
                    textValue: (child.row.item.label),
                    indeterminate: (partlyChecked.value.has(child.row.value)),
                    'aria-level': (child.row.level),
                    'aria-posinset': (child.row.position),
                    'aria-setsize': (child.row.siblingCount),
                    'aria-busy': (child.row.item.loading ? 'true' : undefined),
                    dataThemed: (__VLS_unwrap(themed, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_2));
                let __VLS_6;
                const __VLS_7 = {
                    /** @type {typeof __VLS_6.vnodeMounted} */
                    onVnodeMounted: ((vnode) => __VLS_unwrap(rowMounted, {})(child.row.value, vnode.el)),
                };
                void __VLS_7;
                const __VLS_8 = {
                    /** @type {typeof __VLS_6.vnodeBeforeUnmount} */
                    onVnodeBeforeUnmount: ((vnode) => __VLS_unwrap(rowRemoved, {})(child.row.value, vnode.el)),
                };
                void __VLS_8;
                var __VLS_4;
                var __VLS_5;
                {
                    const { default: __VLS_9 } = __VLS_nonNull(__VLS_4.slots);
                    const [slotProps] = __VLS_vSlot(__VLS_nonNull(__VLS_9));
                    const __VLS_11 = __VLS_asFunctionalSlot(__VLS_slots['default']);
                    __VLS_11({
                        ...(slotProps),
                        item: (__VLS_unwrap(itemOf, {})(child.row)),
                    });
                    const __VLS_12 = GhostTreeTrigger || GhostTreeTrigger;
                    // @ts-ignore
                    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                        // @ts-ignore
                        dataThemed: (__VLS_unwrap(themed, {})),
                    }));
                    const __VLS_14 = __VLS_13({
                        dataThemed: (__VLS_unwrap(themed, {})),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
                    var __VLS_15;
                    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
                    (child.row.item.label);
                    // @ts-ignore
                    [children, partlyChecked, themed, themed, rowMounted, rowRemoved, itemOf,];
                    // @ts-ignore
                    [];
                }
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li)({
                    ref: (at === 0 ? setStart : undefined),
                    'aria-hidden': "true",
                    'data-virtual-spacer': true,
                    ...{ style: (child.style) },
                });
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
