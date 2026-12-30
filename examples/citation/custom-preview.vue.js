import { ref } from 'vue';
import { GhostButton, GhostCitation, GhostLink } from '@ghostvue/themes';
const source = {
    index: 1,
    href: 'https://example.org/battery-study',
    title: 'Battery life after 1,000 charge cycles',
};
const saved = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(saved, {});
    __VLS_withDotValue(source, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['cited-custom']} */ ;
    /** @type {__VLS_StyleScopedClasses['cited-custom']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cited-custom" },
    });
    /** @type {__VLS_StyleScopedClasses['cited-custom']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCitation | typeof GhostCitation} */
    GhostCitation;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(source.value),
    }));
    const __VLS_2 = __VLS_1({
        ...(source.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { preview: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ title, host }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (host);
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({});
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-pressed': (saved.value),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            'aria-pressed': (saved.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                return (saved.value = !saved.value);
                // @ts-ignore
                [source, saved, saved, saved,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
    GhostLink;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        href: (source.value.href),
    }));
    const __VLS_17 = __VLS_16({
        href: (source.value.href),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    (source.value.title);
    // @ts-ignore
    [source, source,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
