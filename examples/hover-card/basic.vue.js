import { GhostHoverCard, GhostHoverCardContent, GhostHoverCardTrigger, } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "hover-card-basic" },
    });
    /** @type {__VLS_StyleScopedClasses['hover-card-basic']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostHoverCard | typeof GhostHoverCard} */
    GhostHoverCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        openDelay: (300), closeDelay: (150),
    }));
    const __VLS_2 = __VLS_1({
        openDelay: (300),
        closeDelay: (150),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostHoverCardTrigger | typeof GhostHoverCardTrigger} */
    GhostHoverCardTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "hover-card-basic__trigger" }, 'aria-label': "@ghostvue profile preview",
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "hover-card-basic__trigger" },
        'aria-label': "@ghostvue profile preview",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['hover-card-basic__trigger']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostHoverCardContent | typeof GhostHoverCardContent} */
    GhostHoverCardContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "hover-card-basic__panel" }, placement: "bottom-start", offset: (8), shift: ({ padding: 16 }),
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "hover-card-basic__panel" },
        placement: "bottom-start",
        offset: (8),
        shift: ({ padding: 16 }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['hover-card-basic__panel']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "hover-card-basic__text" },
    });
    /** @type {__VLS_StyleScopedClasses['hover-card-basic__text']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...{ class: "hover-card-basic__link" },
        href: "https://github.com/zprue743/ghostvue",
    });
    /** @type {__VLS_StyleScopedClasses['hover-card-basic__link']} */ ;
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
