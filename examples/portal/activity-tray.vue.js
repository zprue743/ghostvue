import { ref, useId } from 'vue';
import { GhostPortal } from '@ghostvue/vue';
const reports = ['Quarterly revenue', 'Churn by plan', 'Support backlog'];
// The tray is rendered after the list in this template, so the portal sets
// `defer`: without it the selector is looked up before the tray exists.
const trayId = `activity-tray-${useId()}`;
const copied = ref(null);
const inline = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(copied, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['portal-tray__layout']} */ ;
    /** @type {__VLS_StyleScopedClasses['portal-tray__report']} */ ;
    /** @type {__VLS_StyleScopedClasses['portal-tray__report']} */ ;
    /** @type {__VLS_StyleScopedClasses['portal-tray__button']} */ ;
    /** @type {__VLS_StyleScopedClasses['portal-tray__heading']} */ ;
    /** @type {__VLS_StyleScopedClasses['portal-tray__notice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "portal-tray" },
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "portal-tray__option" },
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray__option']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(inline, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "portal-tray__layout" },
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray__layout']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "portal-tray__reports" },
        'aria-label': "Reports",
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray__reports']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(reports, {})));
    for (const [report] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (report),
            ...{ class: "portal-tray__report" },
        });
        /** @type {__VLS_StyleScopedClasses['portal-tray__report']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "portal-tray__name" },
        });
        /** @type {__VLS_StyleScopedClasses['portal-tray__name']} */ ;
        (report);
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (copied.value = report);
                    // @ts-ignore
                    [inline, reports, copied,];
                } },
            type: "button",
            ...{ class: "portal-tray__button" },
        });
        /** @type {__VLS_StyleScopedClasses['portal-tray__button']} */ ;
        if (copied.value === report) {
            let __VLS_1;
            /** @ts-ignore @type { | typeof GhostPortal | typeof GhostPortal} */
            GhostPortal;
            // @ts-ignore
            const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                // @ts-ignore
                to: (`#${__VLS_unwrap(trayId, {})}`), disabled: (__VLS_unwrap(inline, {})), defer: true,
            }));
            const __VLS_3 = __VLS_2({
                to: (`#${__VLS_unwrap(trayId, {})}`),
                disabled: (__VLS_unwrap(inline, {})),
                defer: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_2));
            var __VLS_4;
            const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "portal-tray__notice" },
            });
            /** @type {__VLS_StyleScopedClasses['portal-tray__notice']} */ ;
            (report);
            // @ts-ignore
            [inline, copied, trayId,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        id: (__VLS_unwrap(trayId, {})),
        ...{ class: "portal-tray__tray" },
        role: "region",
        'aria-label': "Activity",
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray__tray']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "portal-tray__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['portal-tray__heading']} */ ;
    // @ts-ignore
    [trayId,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
