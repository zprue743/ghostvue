import { inject, useTemplateRef } from 'vue';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
import { navigationShellContextKey, } from './ghost-navigation-shell';
const { defineProps, defineExpose, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const __VLS_props = defineProps();
    const { as = 'div' } = __VLS_props;
    if (inject(navigationShellContextKey, null) === null) {
        throw new Error('GhostNavigationShellContent must be used inside GhostNavigationShell');
    }
    const hostRef = useTemplateRef({});
    let __VLS_exposed;
    defineExpose(createDialogPartExposed(() => resolveDialogHtmlElement(hostRef.value)));
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...{ class: "ghost-navigation-shell-content" }, dataPart: "content",
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...{ class: "ghost-navigation-shell-content" },
            dataPart: "content",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_5;
        /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-content']} */ ;
        var __VLS_3;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_8 = {};
        var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
