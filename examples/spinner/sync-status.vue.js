import { ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostSpinner, } from '@ghostvue/themes';
const syncing = ref(true);
// Stand-in for the sync job reporting back, so each phase can be inspected.
function nextStep() {
    syncing.value = !syncing.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(syncing, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "spinner-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase']} */ ;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "spinner-showcase__row" },
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "spinner-showcase__status" },
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__status']} */ ;
    if (syncing.value) {
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostSpinner} */
        GhostSpinner;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            size: "sm", 'aria-hidden': "true",
        }));
        const __VLS_8 = __VLS_7({
            size: "sm",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    }
    else {
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            tone: "success", variant: "soft", size: "sm",
        }));
        const __VLS_13 = __VLS_12({
            tone: "success",
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        var __VLS_14;
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
        // @ts-ignore
        [syncing,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "spinner-showcase__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__copy']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "spinner-showcase__title" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__title']} */ ;
    (syncing.value
        ? 'Syncing registry manifests…'
        : 'Registry manifests synced');
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "spinner-showcase__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['spinner-showcase__meta']} */ ;
    (syncing.value
        ? 'Checking 48 component contracts against dist exports'
        : 'Verified 48 contracts at 10:42 · no drift detected');
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_19 = __VLS_18({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    let __VLS_22;
    const __VLS_23 = {
        /** @type {typeof __VLS_22.click} */
        onClick: (nextStep),
    };
    void __VLS_23;
    var __VLS_20;
    var __VLS_21;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_20.slots);
    (syncing.value ? 'Finish sync' : 'Sync again');
    // @ts-ignore
    [syncing, syncing, syncing,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
