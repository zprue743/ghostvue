import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, provide, shallowReactive, watch, } from 'vue';
import { comboboxListExitingKey } from './combobox-held-slot';
import { comboboxRootKey, createComboboxLongLists, } from './combobox-long-lists';
import { logGhostCode } from './dev-codes';
import { ghostComboboxContextKey, } from './ghost-combobox';
import GhostComboboxOption from './GhostComboboxOption.vue';
import { useVirtualList } from './use-virtual-list';
const { defineProps, defineSlots, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), { overscan: 5 });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const injected = inject(ghostComboboxContextKey);
    const root = inject(comboboxRootKey);
    if (!injected || !root) {
        throw new Error('GhostComboboxVirtualOptions must be used inside GhostCombobox');
    }
    const context = injected;
    const { bumpRegistry, removedLabels } = root;
    const longLists = (root.longLists.value ??= createComboboxLongLists(root));
    const isExiting = inject(comboboxListExitingKey, () => false);
    const instance = getCurrentInstance();
    const itemsByValue = computed(() => new Map(props.items.map((item) => [item.value, item])));
    const disabledItems = computed(() => props.items.filter((item) => item.disabled));
    /** Ids of the mounted options, by value. */
    const mounted = shallowReactive(new Map());
    // Text of the search that the current items answer.
    let answeredSearch = context.searchValue.value;
    const values = computed(() => props.items.map((item) => item.value));
    const virtual = useVirtualList({
        keys: () => values.value,
        enabled: () => context.isOpen.value || isExiting(),
        overscan: () => props.overscan,
        active: () => context.activeOptionValue.value,
        isNewQuestion() {
            const search = context.searchValue.value;
            const changed = search !== answeredSearch;
            answeredSearch = search;
            return changed;
        },
        getElement(value) {
            const id = context.getOptionId(value);
            return id === undefined ? null : document.getElementById(id);
        },
        getItems: () => [
            ...(context.listboxElement.value?.querySelectorAll('[role="option"]') ?? []),
        ],
        onUnscrollable() {
            if (process.env.NODE_ENV !== 'production') {
                logGhostCode('GHOST275', { count: String(props.items.length) });
            }
        },
    });
    const list = {
        items: () => props.items,
        enabledCount: () => props.items.length - disabledItems.value.length,
        get(value) {
            const item = itemsByValue.value.get(value);
            return (item && {
                value,
                textValue: item.label,
                disabled: Boolean(item.disabled),
                optionId: mounted.get(value),
            });
        },
        // Vue marks the place of this part in the document, also while it is empty.
        getElement: () => instance?.proxy?.$el ?? null,
        reveal(value) {
            if (itemsByValue.value.has(value))
                virtual.reveal(value);
        },
    };
    longLists.lists.add(list);
    onMounted(() => {
        longLists.itemsChanged(new Map());
    });
    onBeforeUnmount(() => {
        longLists.lists.delete(list);
        longLists.itemsChanged(itemsByValue.value);
    });
    // An app can also disable an item in place, which leaves the values alone.
    watch([itemsByValue, disabledItems], (_items, [previous]) => {
        longLists.itemsChanged(previous);
    }, { flush: 'post' });
    /*
     * An app can go back to a value that the user just replaced. Sync, because the
     * items often change in the same update, and take the label with them.
     */
    watch(context.selectedValue, (_value, previous) => {
        for (const value of [previous ?? []].flat()) {
            const item = itemsByValue.value.get(value);
            if (item)
                removedLabels.set(value, item.label);
        }
    }, { flush: 'sync' });
    // The items of a closed list answer whatever the closed input shows.
    watch(() => context.isOpen.value, (open) => {
        if (!open)
            answeredSearch = context.searchValue.value;
    }, { flush: 'post' });
    /*
     * Options written beside this part can come, go and move without changing it,
     * which moves the list and its positions.
     */
    watch(virtual.start, (start, _previous, onCleanup) => {
        const listbox = start && context.listboxElement.value;
        if (!listbox)
            return;
        const observer = new MutationObserver((records) => {
            // Options that come or go register. Only a move has to be found here.
            const removed = new Set(records.flatMap(({ removedNodes }) => [...removedNodes]));
            if (records.some(({ addedNodes }) => [...addedNodes].some((node) => removed.has(node)))) {
                bumpRegistry();
            }
            virtual.settle();
        });
        observer.observe(listbox, { childList: true, subtree: true });
        onCleanup(() => {
            observer.disconnect();
        });
    }, { flush: 'post' });
    /*
     * The root knows these options from `items`. A mounted one only adds its id and
     * element, so scrolling neither changes nor announces anything.
     */
    provide(ghostComboboxContextKey, {
        ...context,
        registerOption(value, _text, _disabled, optionId, getElement) {
            mounted.set(value, optionId);
            virtual.setElement(value, getElement());
        },
        unregisterOption(value) {
            mounted.delete(value);
            virtual.setElement(value, null);
        },
        setOptionDisabled() {
            // `items` says which options are disabled.
        },
        setOptionTextValue() {
            // `items` has the labels.
        },
        getOptionPosition: (value) => ({
            'aria-posinset': longLists.offsetOf(list) + virtual.indexOf(value) + 1,
            'aria-setsize': context.optionCount.value,
        }),
    });
    /** The spacers and options to render, in document order. */
    const children = computed(() => virtual.rows.value.flatMap((row) => {
        if (row.type === 'space') {
            const style = { blockSize: `${String(row.size)}px` };
            return [{ key: `space:${row.key}`, style }];
        }
        const { key, index } = row;
        const item = props.items[index];
        return item ? [{ key: `option:${key}`, item, index }] : [];
    }));
    function setStart(element) {
        virtual.start.value = element;
    }
    if (process.env.NODE_ENV !== 'production') {
        let hasWarned = false;
        watch([itemsByValue, context.isOpen], () => {
            // One part speaks for the whole combobox.
            const [first] = longLists.lists;
            if (hasWarned || first !== list)
                return;
            const seen = new Set();
            for (const { value } of longLists.getOptions()) {
                if (seen.has(value)) {
                    hasWarned = true;
                    logGhostCode('GHOST276', { value });
                    return;
                }
                seen.add(value);
            }
        }, { immediate: true, flush: 'post' });
    }
    const __VLS_defaults = { overscan: 5 };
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
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(children, {})));
        for (const [child, at] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (child.key),
            });
            if ('item' in child) {
                const __VLS_1 = GhostComboboxOption || GhostComboboxOption;
                // @ts-ignore
                const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                    // @ts-ignore
                    value: (child.item.value), textValue: (child.item.label), disabled: (Boolean(child.item.disabled)),
                }));
                const __VLS_3 = __VLS_2({
                    value: (child.item.value),
                    textValue: (child.item.label),
                    disabled: (Boolean(child.item.disabled)),
                }, ...__VLS_functionalComponentArgsRest(__VLS_2));
                var __VLS_4;
                const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
                const __VLS_8 = __VLS_asFunctionalSlot(__VLS_slots['default']);
                __VLS_8({
                    item: (child.item),
                    index: (child.index),
                });
                (child.item.label);
                // @ts-ignore
                [children,];
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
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
