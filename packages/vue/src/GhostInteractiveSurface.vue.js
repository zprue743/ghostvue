import { computed, useTemplateRef } from 'vue';
import { useGhostInteractiveSurface } from './use-ghost-interactive-surface';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    as: 'div',
    effects: () => ['spotlight'],
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const element = useTemplateRef('element');
const { rootProps } = useGhostInteractiveSurface(element, {
    effects: () => props.effects,
});
// Read the same resolved list as the host, including its first-showcase rule.
const active = computed(() => rootProps.value['data-interactive'].split(' '));
const hasFace = computed(() => active.value.some((name) => name && name !== 'spotlight' && name !== 'edge-light'));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    as: 'div',
    effects: () => ['spotlight'],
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
    __VLS_withDotValue(active, {});
    __VLS_withDotValue(hasFace, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "element", ...(__VLS_unwrap(rootProps, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "element",
        ...(__VLS_unwrap(rootProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
        'data-part': "glow",
        'aria-hidden': "true",
        hidden: (!active.value.includes('spotlight')),
    });
    if (hasFace.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "face",
            'aria-hidden': "true",
            inert: true,
        });
        if (active.value.includes('holographic')) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                'data-part': "foil",
            });
        }
        if (active.value.includes('deep-space')) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': "background",
            });
            const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots.background);
            __VLS_7({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': "foreground",
            });
            const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots.foreground);
            __VLS_9({});
        }
    }
    if (active.value.includes('x-ray')) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "lens",
            'aria-hidden': "true",
            inert: true,
        });
        const __VLS_11 = __VLS_asFunctionalSlot(__VLS_slots.reveal);
        __VLS_11({});
    }
    if (active.value.includes('edge-light')) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            'data-part': "edge",
            'aria-hidden': "true",
            inert: true,
        });
    }
    const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_13({});
    // @ts-ignore
    [as, rootProps, active, active, active, active, active, hasFace,];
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
