import { ref } from 'vue';
import { GhostStepper, GhostVisuallyHidden } from '@ghostvue/vue';
const steps = [
    {
        value: 'upload',
        label: 'Upload',
        hint: 'CSV or XLSX',
        icon: 'M12 16V4m0 0-4 4m4-4 4 4M4 20h16',
        completed: true,
    },
    {
        value: 'map',
        label: 'Map columns',
        hint: '12 columns',
        icon: 'M4 6h16M4 12h16M4 18h10',
    },
    {
        value: 'import',
        label: 'Import',
        hint: 'About 2 minutes',
        icon: 'M5 13l4 4L19 7',
    },
];
const current = ref('map');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['import-steps__hint']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostStepper | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(current, {})), steps: (__VLS_unwrap(steps, {})), 'aria-label': "Import steps", ...{ class: "import-steps" },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(current, {})),
        steps: (__VLS_unwrap(steps, {})),
        'aria-label': "Import steps",
        ...{ class: "import-steps" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['import-steps']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { indicator: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ step }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            viewBox: "0 0 24 24",
            width: "16",
            height: "16",
            focusable: "false",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: (step.icon),
            fill: "none",
            stroke: "currentColor",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
            'stroke-width': "2",
        });
        // @ts-ignore
        [current, steps,];
    }
    {
        const { label: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const [{ step }] = __VLS_vSlot(__VLS_nonNull(__VLS_7));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "import-steps__name" },
        });
        /** @type {__VLS_StyleScopedClasses['import-steps__name']} */ ;
        (step.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "import-steps__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['import-steps__hint']} */ ;
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        }));
        const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        // @ts-ignore
        [];
        (step.hint);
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
