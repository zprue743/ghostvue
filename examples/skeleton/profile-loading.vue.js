import { ref } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostCard, GhostSkeleton, } from '@ghostvue/themes';
const loading = ref(true);
// Stand-in for the profile request settling, or starting again, so each phase
// can be inspected.
function nextStep() {
    loading.value = !loading.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(loading, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "skeleton-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['skeleton-showcase']} */ ;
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
            ...{ class: "skeleton-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__heading']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "skeleton-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "skeleton-showcase__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__status']} */ ;
        (loading.value ? 'Loading profile…' : 'Profile loaded');
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (nextStep),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        (loading.value ? 'Finish loading' : 'Reload profile');
        // @ts-ignore
        [loading, loading,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "skeleton-showcase__region" },
        'aria-busy': (loading.value ? 'true' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['skeleton-showcase__region']} */ ;
    if (loading.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__profile" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__profile']} */ ;
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            shape: "circle", ...{ class: "skeleton-showcase__avatar" },
        }));
        const __VLS_17 = __VLS_16({
            shape: "circle",
            ...{ class: "skeleton-showcase__avatar" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__avatar']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__lines" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__lines']} */ ;
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            ...{ class: "skeleton-showcase__name-bone" },
        }));
        const __VLS_22 = __VLS_21({
            ...{ class: "skeleton-showcase__name-bone" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__name-bone']} */ ;
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            ...{ class: "skeleton-showcase__role-bone" },
        }));
        const __VLS_27 = __VLS_26({
            ...{ class: "skeleton-showcase__role-bone" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__role-bone']} */ ;
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            shape: "rect", ...{ class: "skeleton-showcase__bio-bone" },
        }));
        const __VLS_32 = __VLS_31({
            shape: "rect",
            ...{ class: "skeleton-showcase__bio-bone" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__bio-bone']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__profile" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__profile']} */ ;
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            name: "Ada Lovelace", size: "md",
        }));
        const __VLS_37 = __VLS_36({
            name: "Ada Lovelace",
            size: "md",
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__identity" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__identity']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "skeleton-showcase__name-row" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__name-row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "skeleton-showcase__name" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__name']} */ ;
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            tone: "accent", variant: "soft", size: "sm",
        }));
        const __VLS_42 = __VLS_41({
            tone: "accent",
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        var __VLS_43;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
        // @ts-ignore
        [loading, loading,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "skeleton-showcase__role" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__role']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "skeleton-showcase__bio" },
        });
        /** @type {__VLS_StyleScopedClasses['skeleton-showcase__bio']} */ ;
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
