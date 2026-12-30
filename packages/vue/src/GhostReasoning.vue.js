import { computed, useAttrs, useSlots, useTemplateRef } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
import GhostCollapsible from './GhostCollapsible.vue';
import GhostCollapsibleContent from './GhostCollapsibleContent.vue';
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue';
import { useGhostReasoning } from './use-ghost-reasoning';
import { isEmptyChildren } from './vnode-content';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    status: 'complete',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    collapseOnComplete: true,
    messages: () => ({}),
});
const configMessages = useConfigMessages('reasoning', () => props.messages);
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
// Untyped view of the same slots, for the content check.
const provided = useSlots();
const root = useTemplateRef('root');
const trigger = useTemplateRef('trigger');
const content = useTemplateRef('content');
// The ids stay with GhostCollapsible, which has them on both parts from the
// first render, on the server too.
const { isOpen, toggle } = useGhostReasoning({
    status: () => props.status,
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    collapseOnComplete: () => props.collapseOnComplete,
    onOpenChange: (open) => {
        emit('update:open', open);
    },
    contentElement: () => content.value?.element,
});
const slotProps = computed(() => ({
    status: props.status,
    open: isOpen.value,
}));
const label = computed(() => props.status === 'streaming'
    ? (configMessages.value?.streaming ?? 'Reasoning in progress')
    : (configMessages.value?.complete ?? 'Reasoning'));
let hadContent = false;
/**
 * Whether to render the button (R7). Called while rendering, so an empty slot's
 * own state is tracked and brings the button in when content arrives. After
 * that the button stays, so focus on it is never lost, and the slot runs once.
 */
function hasContent() {
    if (!hadContent) {
        const nodes = provided['default']?.(slotProps.value);
        hadContent = nodes !== undefined && !isEmptyChildren(nodes);
    }
    return hadContent;
}
// The themed wrapper marks the root. The parts need the mark too: it turns on
// the animated panel, also outside a theme scope.
const partAttrs = computed(() => 'data-themed' in attrs ? { 'data-themed': '' } : {});
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    focus(options) {
        trigger.value?.focus(options);
    },
    blur() {
        trigger.value?.blur();
    },
});
const __VLS_defaults = {
    status: 'complete',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    collapseOnComplete: true,
    messages: () => ({}),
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
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(isOpen, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...({ ...attrs.value, class: ['ghost-reasoning', attrs.value.class] }),
        ref: "root",
        'data-part': "root",
        'data-status': (__VLS_ctx.status),
        'data-state': (hasContent() ? (isOpen.value ? 'open' : 'closed') : undefined),
    });
    if (hasContent()) {
        const __VLS_0 = GhostCollapsible || GhostCollapsible;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (isOpen.value),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:open': {} },
            open: (isOpen.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:open'} */
            'onUpdate:open': (__VLS_unwrap(toggle, {})),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_8 = GhostCollapsibleTrigger || GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ref: "trigger", ...(__VLS_unwrap(partAttrs, {})),
        }));
        const __VLS_10 = __VLS_9({
            ref: "trigger",
            ...(__VLS_unwrap(partAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        const __VLS_15 = __VLS_asFunctionalSlot(__VLS_slots.label);
        __VLS_15({
            ...(__VLS_unwrap(slotProps, {})),
        });
        (__VLS_unwrap(label, {}));
        // @ts-ignore
        [attrs, attrs, status, isOpen, isOpen, toggle, partAttrs, slotProps, label,];
        const __VLS_16 = GhostCollapsibleContent || GhostCollapsibleContent;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ref: "content", ...(__VLS_unwrap(partAttrs, {})),
        }));
        const __VLS_18 = __VLS_17({
            ref: "content",
            ...(__VLS_unwrap(partAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        const __VLS_23 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_23({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [partAttrs, slotProps,];
        // @ts-ignore
        [];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "label",
        });
        const __VLS_25 = __VLS_asFunctionalSlot(__VLS_slots.label);
        __VLS_25({
            ...(__VLS_unwrap(slotProps, {})),
        });
        (__VLS_unwrap(label, {}));
    }
    // @ts-ignore
    [slotProps, label,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
