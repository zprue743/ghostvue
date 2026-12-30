import { computed, useAttrs, useSlots, useTemplateRef } from 'vue';
import { useGhostEmptyState } from './use-ghost-empty-state';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    headingLevel: 3,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const slots = useSlots();
const attrs = useAttrs();
const element = useTemplateRef('element');
const hasVisual = computed(() => Boolean(slots['visual']));
const hasTitle = computed(() => Boolean(slots['title']));
const hasDescription = computed(() => Boolean(slots['description']));
const hasActions = computed(() => Boolean(slots['actions']));
const { as, headingTag, titleId, rootProps } = useGhostEmptyState({
    as: () => props.as,
    headingLevel: () => props.headingLevel,
    hasTitle: () => hasTitle.value,
});
const hostAttrs = computed(() => ({
    ...attrs,
    ...rootProps.value,
    class: [attrs.class, rootProps.value.class],
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    as: 'div',
    headingLevel: 3,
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
    __VLS_withDotValue(hasVisual, {});
    __VLS_withDotValue(hasTitle, {});
    __VLS_withDotValue(hasDescription, {});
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
    if (hasVisual.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "visual",
            'aria-hidden': "true",
        });
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots.visual);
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
        [as, hostAttrs, hasVisual, hasTitle, headingTag, titleId,];
    }
    if (hasDescription.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "description",
        });
        const __VLS_17 = __VLS_asFunctionalSlot(__VLS_slots.description);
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
    [hasDescription, hasActions,];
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
