import { computed, onMounted, onUpdated, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostSegmentedControlContextKey, resolveSegmentedControlHtmlElement, } from './ghost-segmented-control';
import { applySegmentedControlSelectionTabStops } from './sync-toggle-group-selection-tab-stops';
import GhostSegmentedControlIndicator from './GhostSegmentedControlIndicator.vue';
import { useGhostSegmentedControl } from './use-ghost-segmented-control';
import { useRovingFocus } from './use-roving-focus';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        orientation: 'horizontal',
        dir: undefined,
        as: 'div',
        disabled: false,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveSegmentedControlHtmlElement(hostRef.value));
    const group = useGhostSegmentedControl({
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        orientation: () => props.orientation,
        dir: () => props.dir,
        disabled: () => props.disabled,
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
        deselectable: () => props.deselectable,
        onValueChange: (next) => {
            // Sound: `next` is only `undefined` when `deselectable` allows it.
            emit('update:modelValue', 
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
            next);
        },
    });
    useRovingFocus(element, {
        orientation: () => group.orientation.value,
        dir: () => group.dir.value,
        loop: true,
    });
    function syncAfterDomUpdate() {
        const root = element.value;
        if (!root) {
            return;
        }
        group.reconcileItemOrderFromDom(root);
        applySegmentedControlSelectionTabStops(root, group.tabStopValue.value);
    }
    watch(() => [
        group.modelValue.value,
        group.tabStopValue.value,
        group.registryVersion.value,
    ], () => {
        syncAfterDomUpdate();
    }, { flush: 'post' });
    onMounted(() => {
        syncAfterDomUpdate();
    });
    onUpdated(() => {
        syncAfterDomUpdate();
    });
    function onFocusOut(event) {
        const root = element.value;
        if (!root) {
            return;
        }
        const related = event.relatedTarget;
        if (related instanceof Node && root.contains(related)) {
            return;
        }
        applySegmentedControlSelectionTabStops(root, group.tabStopValue.value);
    }
    const rootAttrs = computed(() => {
        const rootClass = 'ghost-segmented-control';
        const base = {
            role: 'group',
            'data-part': 'root',
            'data-ghost-segmented-control': '',
            'aria-disabled': group.groupDisabled.value ? 'true' : undefined,
            // ARIA does not allow `aria-orientation` on `role="group"` (axe
            // `aria-allowed-attr`), and a group of toggle buttons has no orientation
            // to announce. The layout axis is a styling hook only, always present so
            // recipes can select either axis without a `:not()` fallback.
            'data-orientation': group.orientation.value,
        };
        const extraClass = attrs.class;
        return {
            ...attrs,
            ...base,
            class: extraClass ? [rootClass, extraClass] : rootClass,
        };
    });
    provide(ghostSegmentedControlContextKey, {
        modelValue: group.modelValue,
        orientation: group.orientation,
        dir: group.dir,
        groupDisabled: group.groupDisabled,
        isPressed: group.isPressed,
        toggle: group.toggle,
        registerItem: group.registerItem,
        setItemDisabled: group.setItemDisabled,
        unregisterItem: group.unregisterItem,
        tabStopValue: group.tabStopValue,
        registryVersion: group.registryVersion,
        itemCount: group.itemCount,
        selectedIndex: group.selectedIndex,
        syncSelectionTabStops(groupRoot) {
            applySegmentedControlSelectionTabStops(groupRoot, group.tabStopValue.value);
        },
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            const root = element.value;
            if (!root) {
                return;
            }
            const stop = applySegmentedControlSelectionTabStops(root, group.tabStopValue.value);
            stop?.focus(options);
        },
        blur() {
            const active = document.activeElement;
            const root = element.value;
            if (root && active instanceof HTMLElement && root.contains(active)) {
                active.blur();
            }
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        orientation: 'horizontal',
        dir: undefined,
        as: 'div',
        disabled: false,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        const __VLS_0 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onFocusout': {} }, ref: "host", ...(__VLS_unwrap(rootAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onFocusout': {} },
            ref: "host",
            ...(__VLS_unwrap(rootAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (onFocusOut),
        };
        void __VLS_6;
        var __VLS_7;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_11 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_11({});
        const __VLS_12 = GhostSegmentedControlIndicator;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
        // @ts-ignore
        [as, rootAttrs,];
        var __VLS_8 = __VLS_7;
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
