import { computed, useAttrs, useSlots, useTemplateRef } from 'vue';
import { useGhostCard } from './use-ghost-card';
import { useGhostInteractiveSurface } from './use-ghost-interactive-surface';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'article', effects = [] } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const slots = useSlots();
    const attrs = useAttrs();
    const element = useTemplateRef('element');
    const hasHeader = computed(() => Boolean(slots['header']));
    const hasContent = computed(() => Boolean(slots['default']));
    const hasFooter = computed(() => Boolean(slots['footer']));
    const spotlightActive = computed(() => effects.includes('spotlight'));
    const { as: root, rootProps: cardRootProps, isActionRoot, } = useGhostCard({
        as: () => as,
    });
    const partTag = computed(() => (isActionRoot.value ? 'span' : 'div'));
    const { rootProps: interactiveRootProps } = useGhostInteractiveSurface(element, {
        effects: () => (spotlightActive.value ? ['spotlight'] : []),
        stateAttribute: 'data-interactive-state',
    });
    const hostAttrs = computed(() => ({
        ...attrs,
        ...cardRootProps.value,
        ...interactiveRootProps.value,
        ...(as === 'button' && attrs['type'] === undefined
            ? { type: 'button' }
            : {}),
        class: [attrs.class, cardRootProps.value.class],
    }));
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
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
        __VLS_withDotValue(spotlightActive, {});
        __VLS_withDotValue(hasHeader, {});
        __VLS_withDotValue(hasContent, {});
        __VLS_withDotValue(hasFooter, {});
        const __VLS_0 = (__VLS_unwrap(root, {}));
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
        if (spotlightActive.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                'data-part': "glow",
                'aria-hidden': "true",
            });
        }
        if (hasHeader.value) {
            const __VLS_6 = (__VLS_unwrap(partTag, {}));
            // @ts-ignore
            const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
                // @ts-ignore
                dataPart: "header",
            }));
            const __VLS_8 = __VLS_7({
                dataPart: "header",
            }, ...__VLS_functionalComponentArgsRest(__VLS_7));
            var __VLS_9;
            const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
            const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots.header);
            __VLS_13({});
            // @ts-ignore
            [root, hostAttrs, spotlightActive, hasHeader, partTag,];
        }
        if (hasContent.value) {
            const __VLS_14 = (__VLS_unwrap(partTag, {}));
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                dataPart: "content",
            }));
            const __VLS_16 = __VLS_15({
                dataPart: "content",
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            var __VLS_17;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            const __VLS_21 = __VLS_asFunctionalSlot(__VLS_slots['default']);
            __VLS_21({});
            // @ts-ignore
            [partTag, hasContent,];
        }
        if (hasFooter.value) {
            const __VLS_22 = (__VLS_unwrap(partTag, {}));
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
                // @ts-ignore
                dataPart: "footer",
            }));
            const __VLS_24 = __VLS_23({
                dataPart: "footer",
            }, ...__VLS_functionalComponentArgsRest(__VLS_23));
            var __VLS_25;
            const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
            const __VLS_29 = __VLS_asFunctionalSlot(__VLS_slots.footer);
            __VLS_29({});
            // @ts-ignore
            [partTag, hasFooter,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
