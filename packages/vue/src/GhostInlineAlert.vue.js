import { computed, onMounted, useAttrs, useSlots, useTemplateRef } from 'vue';
import { logGhostCode } from './dev-codes';
import { useGhostInlineAlert } from './use-ghost-inline-alert';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    headingLevel: 3,
    announce: 'off',
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const slots = useSlots();
const attrs = useAttrs();
const element = useTemplateRef('element');
const hasIcon = computed(() => Boolean(slots['icon']));
const hasTitle = computed(() => Boolean(slots['title']));
const hasMessage = computed(() => Boolean(slots['message']));
const hasActions = computed(() => Boolean(slots['actions']));
const { as, headingTag, titleId, rootProps } = useGhostInlineAlert({
    as: () => props.as,
    headingLevel: () => props.headingLevel,
    announce: () => props.announce,
    hasTitle: () => hasTitle.value,
});
const hostAttrs = computed(() => ({
    ...attrs,
    ...rootProps.value,
    class: [attrs.class, rootProps.value.class],
}));
if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
        if (slots['default']) {
            logGhostCode('GHOST290');
        }
        else if (!hasTitle.value &&
            !hasMessage.value &&
            // A live region has to exist before its text, so it may start empty. A
            // `title` attribute shows that the text was meant for the slot.
            (props.announce === 'off' || 'title' in attrs)) {
            logGhostCode('GHOST291');
        }
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    as: 'div',
    headingLevel: 3,
    announce: 'off',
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
    __VLS_withDotValue(hasIcon, {});
    __VLS_withDotValue(hasTitle, {});
    __VLS_withDotValue(hasMessage, {});
    __VLS_withDotValue(hasActions, {});
    const __VLS_0 = (__VLS_unwrap(as, {}));
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "element", ...(__VLS_unwrap(hostAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "element",
        ...(__VLS_unwrap(hostAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (hasIcon.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "icon",
            'aria-hidden': "true",
        });
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots.icon);
        __VLS_7({});
    }
    if (hasTitle.value) {
        const __VLS_8 = (__VLS_unwrap(headingTag, {}));
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            id: (__VLS_unwrap(titleId, {})), dataPart: "title",
        }));
        const __VLS_10 = __VLS_9({
            id: (__VLS_unwrap(titleId, {})),
            dataPart: "title",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        const __VLS_15 = __VLS_asFunctionalSlot(__VLS_slots.title);
        __VLS_15({});
        // @ts-ignore
        [as, hostAttrs, hasIcon, hasTitle, headingTag, titleId,];
    }
    if (hasMessage.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "message",
        });
        const __VLS_17 = __VLS_asFunctionalSlot(__VLS_slots.message);
        __VLS_17({});
    }
    if (hasActions.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "actions",
        });
        const __VLS_19 = __VLS_asFunctionalSlot(__VLS_slots.actions);
        __VLS_19({});
    }
    // @ts-ignore
    [hasMessage, hasActions,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
