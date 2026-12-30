import { ref } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
const announcement = ref('');
function notify(message) {
    announcement.value = message;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['vh-action-bar__button']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "vh-action-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['vh-action-bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "vh-action-bar__title" },
    });
    /** @type {__VLS_StyleScopedClasses['vh-action-bar__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "vh-action-bar__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['vh-action-bar__controls']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (notify('Downloaded Quarterly report.pdf'));
            } },
        type: "button",
        ...{ class: "vh-action-bar__button" },
    });
    /** @type {__VLS_StyleScopedClasses['vh-action-bar__button']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
        width: "16",
        height: "16",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M8 2v8m0 0-3-3m3 3 3-3M3 13h10",
        fill: "none",
        stroke: "currentColor",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        'stroke-width': "1.5",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (notify('Copied share link'));
            } },
        type: "button",
        ...{ class: "vh-action-bar__button" },
    });
    /** @type {__VLS_StyleScopedClasses['vh-action-bar__button']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
        width: "16",
        height: "16",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M6.5 9.5 9.5 6.5M5 7l-1.5 1.5a2.1 2.1 0 1 0 3 3L8 10m1-5 1.5-1.5a2.1 2.1 0 1 1 3 3L12 8",
        fill: "none",
        stroke: "currentColor",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        'stroke-width': "1.5",
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        role: "status", 'aria-live': "polite",
    }));
    const __VLS_14 = __VLS_13({
        role: "status",
        'aria-live': "polite",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [announcement,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
