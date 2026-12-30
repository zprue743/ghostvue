import { computed, inject, mergeProps, onBeforeUnmount, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostTreeItemContextKey, resolveTreeHtmlElement, } from './ghost-tree';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'span', action = 'both', 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const injected = inject(ghostTreeItemContextKey);
    if (!injected) {
        throw new Error('GhostTreeTrigger must be used inside GhostTreeItem');
    }
    const item = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveTreeHtmlElement(hostRef.value));
    // Always called so Vue's per-instance id counter stays aligned under SSR.
    const generatedId = useGhostId('ghost-tree-trigger');
    const token = Symbol('ghost-tree-trigger');
    const claimedDefaultId = shallowRef(false);
    const triggerId = computed(() => {
        const custom = attrs['id'];
        if (typeof custom === 'string' && custom.length > 0) {
            return custom;
        }
        return claimedDefaultId.value
            ? item.defaultTriggerId.value
            : generatedId.value;
    });
    /**
     * `'toggle'` triggers are disclosure affordances (for example a chevron) and
     * never name the item; any other trigger is a labelling trigger, and the
     * first one becomes the item's `aria-labelledby` target.
     */
    function syncLabelRegistration(action) {
        item.unregisterLabelTrigger(token);
        claimedDefaultId.value = false;
        if (action !== 'toggle') {
            claimedDefaultId.value = item.registerLabelTrigger(token, () => triggerId.value);
        }
    }
    syncLabelRegistration(action);
    watch(() => action, syncLabelRegistration);
    onBeforeUnmount(() => {
        item.unregisterLabelTrigger(token);
    });
    const isDisabled = computed(() => disabled || item.disabled.value);
    function onTriggerClick(event) {
        if (event.defaultPrevented || isDisabled.value) {
            return;
        }
        item.activate(action);
    }
    const slotProps = computed(() => ({
        selected: item.selected.value,
        indeterminate: item.checked.value === 'mixed',
        expanded: item.expanded.value,
        disabled: isDisabled.value,
        expandable: item.expandable.value,
        level: item.level.value,
        select: item.select,
        toggle: item.toggle,
    }));
    // No role and no tabindex: the owning `treeitem` is the only focus target,
    // so the tree has no nested interactive controls (axe `nested-interactive`).
    const triggerAttrs = computed(() => {
        let dataState;
        if (item.expandable.value) {
            dataState = item.expanded.value ? 'open' : 'closed';
        }
        else if (item.checked.value === 'mixed') {
            dataState = 'indeterminate';
        }
        else if (item.selected.value) {
            dataState = 'checked';
        }
        return mergeProps(attrs, {
            ...disabledClickGuard(isDisabled.value),
            id: triggerId.value,
            class: 'ghost-tree-trigger',
            'data-part': 'trigger',
            'data-state': dataState,
            // For the box. A disclosure trigger, such as a chevron, has none.
            'data-checked': action === 'toggle' ? undefined : item.checked.value,
            'data-selected': item.selected.value ? '' : undefined,
            'data-disabled': isDisabled.value ? '' : undefined,
            'aria-disabled': isDisabled.value ? 'true' : undefined,
            onClick: onTriggerClick,
        });
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            item.element.value?.focus(options);
        },
        blur() {
            item.element.value?.blur();
        },
    });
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_5;
        var __VLS_3;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_9({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [triggerAttrs, slotProps,];
        var __VLS_6 = __VLS_5;
        // @ts-ignore
        [];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
