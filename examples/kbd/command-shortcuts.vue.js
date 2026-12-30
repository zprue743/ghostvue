import { ref } from 'vue';
import { GhostCard, GhostKbd, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
const platform = ref('apple');
const shortcuts = [
    { label: 'Command palette', keys: ['mod', 'k'] },
    { label: 'Save draft', keys: ['mod', 's'] },
    { label: 'Toggle sidebar', keys: ['mod', 'shift', 'b'] },
    { label: 'Close dialog', keys: ['esc'] },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "kbd-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['kbd-showcase']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "kbd-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['kbd-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "kbd-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['kbd-showcase__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            modelValue: (__VLS_unwrap(platform, {})), 'aria-label': "Keycap platform",
        }));
        const __VLS_9 = __VLS_8({
            modelValue: (__VLS_unwrap(platform, {})),
            'aria-label': "Keycap platform",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            value: "apple",
        }));
        const __VLS_15 = __VLS_14({
            value: "apple",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        // @ts-ignore
        [platform,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            value: "pc",
        }));
        const __VLS_21 = __VLS_20({
            value: "pc",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "kbd-showcase__list" },
    });
    /** @type {__VLS_StyleScopedClasses['kbd-showcase__list']} */ ;
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(shortcuts, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (item.label),
            ...{ class: "kbd-showcase__row" },
        });
        /** @type {__VLS_StyleScopedClasses['kbd-showcase__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "kbd-showcase__label" },
        });
        /** @type {__VLS_StyleScopedClasses['kbd-showcase__label']} */ ;
        (item.label);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostKbd} */
        GhostKbd;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            keys: (item.keys), platform: (__VLS_unwrap(platform, {})), size: "sm",
        }));
        const __VLS_28 = __VLS_27({
            keys: (item.keys),
            platform: (__VLS_unwrap(platform, {})),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        // @ts-ignore
        [platform, shortcuts,];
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
