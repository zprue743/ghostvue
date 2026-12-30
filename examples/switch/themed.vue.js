import { GhostSwitch } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings" },
    });
    /** @type {__VLS_StyleScopedClasses['settings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "dark-mode",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "dark-mode",
    }));
    const __VLS_2 = __VLS_1({
        id: "dark-mode",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "alerts",
    });
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        id: "alerts", tone: "danger", size: "sm", defaultValue: true,
    }));
    const __VLS_7 = __VLS_6({
        id: "alerts",
        tone: "danger",
        size: "sm",
        defaultValue: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
