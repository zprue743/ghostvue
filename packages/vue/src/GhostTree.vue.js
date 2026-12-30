import { computed, onMounted, onUnmounted, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostTreeContextKey, resolveTreeHtmlElement, } from './ghost-tree';
import { treeRootKey } from './tree-long-list';
import { useTreeRoot } from './use-ghost-tree';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        as: 'ul',
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        modelValue: undefined,
        defaultValue: undefined,
        expanded: undefined,
        defaultExpanded: () => [],
        checkable: false,
        expandOnClick: true,
        loop: false,
        dir: undefined,
        disabled: false,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveTreeHtmlElement(hostRef.value));
    const tree = useTreeRoot({
        selectionMode: () => props.selectionMode,
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        expanded: () => props.expanded,
        defaultExpanded: () => props.defaultExpanded,
        allowDeselect: () => props.allowDeselect,
        loop: () => props.loop,
        disabled: () => props.disabled,
        dir: () => props.dir,
        rootElement: element,
        onValueChange: (value) => {
            // Sound: `select` writes an array in multiple mode, else the value, or
            // `undefined` with `allowDeselect`.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
            emit('update:modelValue', value);
        },
        onExpandedChange: (expanded) => {
            emit('update:expanded', expanded);
        },
        onSelect: (payload) => {
            emit('select', payload);
        },
        onToggle: (payload) => {
            emit('toggle', payload);
        },
    });
    if (process.env.NODE_ENV !== 'production') {
        watch(() => props.checkable && props.selectionMode !== 'multiple', (ignored) => {
            if (ignored) {
                logGhostCode('GHOST260');
            }
        }, { immediate: true });
    }
    provide(treeRootKey, { ...tree, element, attrs: useAttrs() });
    provide(ghostTreeContextKey, {
        tree,
        checkable: computed(() => props.checkable && props.selectionMode === 'multiple'),
        expandOnClick: computed(() => props.expandOnClick),
    });
    // A long list scrolls, which makes the element a Tab stop in Firefox. It is one
    // only without items, so that focus has somewhere to stay until they arrive.
    const rootTabindex = computed(() => tree.longList.value && (tree.longList.value.isEmpty() ? 0 : -1));
    // Listeners attach after mount (SSR-safe) and after Vue's own invokers so a
    // consumer `@keydown` that calls `preventDefault()` opts out of tree handling.
    let stopListenerWatch;
    onMounted(() => {
        stopListenerWatch = watch(element, (host, _previous, onCleanup) => {
            if (!host) {
                return;
            }
            host.addEventListener('keydown', tree.handleKeydown);
            host.addEventListener('focusin', tree.handleFocusIn);
            onCleanup(() => {
                host.removeEventListener('keydown', tree.handleKeydown);
                host.removeEventListener('focusin', tree.handleFocusIn);
            });
        }, { immediate: true });
    });
    onUnmounted(() => {
        stopListenerWatch?.();
    });
    const slotProps = computed(() => ({
        modelValue: tree.modelValue.value,
        expanded: tree.expanded.value,
        focusedValue: tree.focusedValue.value,
        isSelected: tree.isSelected,
        isExpanded: tree.isExpanded,
        select: tree.select,
        toggleExpanded: tree.toggleExpanded,
        expandAllSiblings: tree.expandAllSiblings,
    }));
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            const value = tree.tabStopValue.value;
            if (value !== undefined) {
                tree.focusNode(value, options);
            }
        },
        blur() {
            element.value?.blur();
        },
    });
    const __VLS_defaults = {
        as: 'ul',
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        modelValue: undefined,
        defaultValue: undefined,
        expanded: undefined,
        defaultExpanded: () => [],
        checkable: false,
        expandOnClick: true,
        loop: false,
        dir: undefined,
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
        __VLS_withDotValue(tree, {});
        const __VLS_0 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...{ class: "ghost-tree" }, role: "tree", tabindex: (__VLS_unwrap(rootTabindex, {})), 'aria-multiselectable': (__VLS_ctx.selectionMode === 'multiple' ? 'true' : undefined), 'aria-disabled': (__VLS_ctx.disabled ? 'true' : undefined), dataPart: "root", dataGhostTree: "", dataDir: (tree.value.dir.value), dataDisabled: (__VLS_ctx.disabled ? '' : undefined),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...{ class: "ghost-tree" },
            role: "tree",
            tabindex: (__VLS_unwrap(rootTabindex, {})),
            'aria-multiselectable': (__VLS_ctx.selectionMode === 'multiple' ? 'true' : undefined),
            'aria-disabled': (__VLS_ctx.disabled ? 'true' : undefined),
            dataPart: "root",
            dataGhostTree: "",
            dataDir: (tree.value.dir.value),
            dataDisabled: (__VLS_ctx.disabled ? '' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_5;
        /** @type {__VLS_StyleScopedClasses['ghost-tree']} */ ;
        var __VLS_3;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_9({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [as, rootTabindex, selectionMode, disabled, disabled, tree, slotProps,];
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
