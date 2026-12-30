import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, } from 'vue';
import { collapsibleHostAllowsAnimationShell } from './ghost-collapsible';
import { ghostTreeItemContextKey, resolveTreeHtmlElement, } from './ghost-tree';
import { useCollapsibleContentHidden } from './use-collapsible-content-hidden';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'ul',
    disableAnimation: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostTreeItemContextKey);
if (!injected) {
    throw new Error('GhostTreeGroup must be used inside GhostTreeItem');
}
const item = injected;
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveTreeHtmlElement(hostRef.value));
const groupId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : item.defaultGroupId.value;
});
// Registering in setup turns the owning item into a branch (`aria-expanded`,
// `aria-controls`) for the rest of the client lifetime.
const token = Symbol('ghost-tree-group');
item.registerGroup(token, () => groupId.value);
onBeforeUnmount(() => {
    item.unregisterGroup(token);
});
const hasDataThemed = computed(() => 'data-themed' in attrs);
const dataAnimationOff = computed(() => props.disableAnimation || attrs['data-animation'] === 'off');
const useThemedAnimationShell = computed(() => hasDataThemed.value && collapsibleHostAllowsAnimationShell(props.as));
// Same disclosure mechanics as GhostCollapsibleContent: headless groups hide
// immediately; themed groups defer `hidden` until the close transition ends.
// Navigation already excludes the children because it checks logical
// expansion, not the `hidden` attribute.
const panelHidden = useCollapsibleContentHidden({
    isOpen: () => item.expanded.value,
    host: hostRef,
    disableAnimation: () => props.disableAnimation,
    dataAnimationOff: () => dataAnimationOff.value,
    hasDataThemed: () => hasDataThemed.value,
});
const hasExplicitLabel = computed(() => typeof attrs['aria-label'] === 'string' ||
    typeof attrs['aria-labelledby'] === 'string');
const groupAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'hidden') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        id: groupId.value,
        role: 'group',
        ...(panelHidden.value ? { hidden: true } : {}),
        'data-part': 'group',
        'data-state': item.expanded.value ? 'open' : 'closed',
        ...(props.disableAnimation ? { 'data-animation': 'off' } : {}),
    };
    const labelId = item.labelTriggerId.value;
    if (!hasExplicitLabel.value && labelId !== undefined) {
        result['aria-labelledby'] = labelId;
    }
    return result;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'ul',
    disableAnimation: false,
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
    __VLS_withDotValue(useThemedAnimationShell, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...{ class: "ghost-tree-group" }, ...(__VLS_unwrap(groupAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...{ class: "ghost-tree-group" },
        ...(__VLS_unwrap(groupAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    /** @type {__VLS_StyleScopedClasses['ghost-tree-group']} */ ;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    if (useThemedAnimationShell.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "group-inner",
        });
        const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_9({});
    }
    else {
        const __VLS_11 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_11({});
    }
    // @ts-ignore
    [as, groupAttrs, useThemedAnimationShell,];
    var __VLS_6 = __VLS_5;
    // @ts-ignore
    [];
    return {
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
