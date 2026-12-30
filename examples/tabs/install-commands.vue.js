import { GhostCard, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
const managers = [
    { value: 'pnpm', label: 'pnpm', command: 'pnpm add @ghostvue/themes' },
    { value: 'npm', label: 'npm', command: 'npm install @ghostvue/themes' },
    { value: 'yarn', label: 'Yarn', command: 'yarn add @ghostvue/themes' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "install-commands" },
    });
    /** @type {__VLS_StyleScopedClasses['install-commands']} */ ;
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
            ...{ class: "install-commands__titles" },
        });
        /** @type {__VLS_StyleScopedClasses['install-commands__titles']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: "install-commands-title",
            ...{ class: "install-commands__title" },
        });
        /** @type {__VLS_StyleScopedClasses['install-commands__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "install-commands__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['install-commands__meta']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        defaultValue: "pnpm",
    }));
    const __VLS_9 = __VLS_8({
        defaultValue: "pnpm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "install-commands__tabs" },
    });
    /** @type {__VLS_StyleScopedClasses['install-commands__tabs']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        'aria-labelledby': "install-commands-title",
    }));
    const __VLS_15 = __VLS_14({
        'aria-labelledby': "install-commands-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(managers, {})));
    for (const [manager] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
        GhostTabsTrigger;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            key: (manager.value), value: (manager.value),
        }));
        const __VLS_22 = __VLS_21({
            key: (manager.value),
            value: (manager.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        (manager.label);
        // @ts-ignore
        [managers,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    const __VLS_26 = __VLS_tryAsConstant((__VLS_unwrap(managers, {})));
    for (const [manager] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
        GhostTabsContent;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
            // @ts-ignore
            key: (manager.value), value: (manager.value), variant: "plain",
        }));
        const __VLS_29 = __VLS_28({
            key: (manager.value),
            value: (manager.value),
            variant: "plain",
        }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        var __VLS_30;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
            ...{ class: "install-commands__command" },
        });
        /** @type {__VLS_StyleScopedClasses['install-commands__command']} */ ;
        (manager.command);
        // @ts-ignore
        [managers,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
