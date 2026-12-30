import { computed, useAttrs, useSlots } from 'vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useGhostChatMessage } from './use-ghost-chat-message';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    side: 'start',
    status: 'complete',
    typingLabel: 'Typing',
});
const slots = defineSlots();
const attrs = useAttrs();
// Untyped view of the same slots for presence checks.
const provided = useSlots();
const { rootProps, avatarProps, headerProps, bubbleProps, footerProps, typingProps, } = useGhostChatMessage({
    side: () => props.side,
    status: () => props.status,
    hasHeader: () => Boolean(provided['header']),
});
const hostAttrs = computed(() => {
    const own = { ...rootProps.value };
    // A consumer name replaces the default header name (CM4).
    if (attrs['aria-label'] != null || attrs['aria-labelledby'] != null) {
        delete own['aria-labelledby'];
    }
    return {
        ...attrs,
        ...own,
        class: [attrs.class, rootProps.value.class],
    };
});
const __VLS_defaults = {
    side: 'start',
    status: 'complete',
    typingLabel: 'Typing',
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ...(__VLS_unwrap(hostAttrs, {})),
    });
    if (slots.avatar) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(__VLS_unwrap(avatarProps, {})),
        });
        const __VLS_1 = __VLS_asFunctionalSlot(slots.avatar);
        __VLS_1({});
    }
    if (slots.header) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(__VLS_unwrap(headerProps, {})),
        });
        const __VLS_3 = __VLS_asFunctionalSlot(slots.header);
        __VLS_3({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(bubbleProps, {})),
    });
    if (__VLS_ctx.status === 'typing') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...(__VLS_unwrap(typingProps, {})),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            'data-part': "typing-dot",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            'data-part': "typing-dot",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            'data-part': "typing-dot",
            'aria-hidden': "true",
        });
        const __VLS_4 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_5 = __VLS_asFunctionalComponent1(__VLS_4, new __VLS_4({
        // @ts-ignore
        }));
        const __VLS_6 = __VLS_5({}, ...__VLS_functionalComponentArgsRest(__VLS_5));
        var __VLS_7;
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_7.slots);
        (__VLS_ctx.typingLabel);
        // @ts-ignore
        [hostAttrs, avatarProps, headerProps, bubbleProps, status, typingProps, typingLabel,];
    }
    else {
        const __VLS_11 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_11({});
    }
    if (slots.footer) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(__VLS_unwrap(footerProps, {})),
        });
        const __VLS_13 = __VLS_asFunctionalSlot(slots.footer);
        __VLS_13({});
    }
    // @ts-ignore
    [footerProps,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
