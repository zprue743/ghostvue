import { ref } from 'vue';
import { GhostButton, GhostCarousel } from '@ghostvue/themes';
const colors = [
    { value: 'moss', label: 'Moss', from: '#6f8f5b', to: '#2f4a32' },
    { value: 'clay', label: 'Clay', from: '#d99a6c', to: '#8a4b32' },
    { value: 'slate', label: 'Slate', from: '#8fa3b8', to: '#3b4a5e' },
];
const color = ref('clay');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['rug__picture']} */ ;
    /** @type {__VLS_StyleScopedClasses['rug__thumbnail']} */ ;
    /** @type {__VLS_StyleScopedClasses['rug__thumbnail']} */ ;
    /** @type {__VLS_StyleScopedClasses['rug__thumbnail']} */ ;
    /** @type {__VLS_StyleScopedClasses['rug']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCarousel | typeof GhostCarousel} */
    GhostCarousel;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(color, {})), ...{ class: "rug" }, 'aria-label': "Colors of the rug", loop: true, slides: (__VLS_unwrap(colors, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(color, {})),
        ...{ class: "rug" },
        'aria-label': "Colors of the rug",
        loop: true,
        slides: (__VLS_unwrap(colors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['rug']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { controls: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ index, canPrevious, canNext, previous, next, select }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", disabled: (!canPrevious),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            disabled: (!canPrevious),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (previous),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [color, colors,];
        const __VLS_15 = __VLS_tryAsConstant((__VLS_unwrap(colors, {})));
        for (const [item, at] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        return (select(item.value));
                        // @ts-ignore
                        [colors,];
                    } },
                key: (item.value),
                type: "button",
                ...{ class: "rug__thumbnail" },
                'aria-label': (item.label),
                'aria-pressed': (at === index),
                ...{ style: ({ '--from': item.from, '--to': item.to }) },
            });
            /** @type {__VLS_StyleScopedClasses['rug__thumbnail']} */ ;
            // @ts-ignore
            [];
        }
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", disabled: (!canNext),
        }));
        const __VLS_18 = __VLS_17({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            disabled: (!canNext),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        let __VLS_21;
        const __VLS_22 = {
            /** @type {typeof __VLS_21.click} */
            onClick: (next),
        };
        void __VLS_22;
        var __VLS_19;
        var __VLS_20;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { slide: __VLS_24 } = __VLS_nonNull(__VLS_3.slots);
        const [{ slide }] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            ...{ class: "rug__picture" },
            role: "img",
            'aria-label': (`The rug in ${slide.label}`),
            ...{ style: ({ '--from': slide.from, '--to': slide.to }) },
        });
        /** @type {__VLS_StyleScopedClasses['rug__picture']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (slide.label);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
