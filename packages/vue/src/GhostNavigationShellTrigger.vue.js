import { computed, inject, useTemplateRef } from 'vue';
import { useDialogTriggerPart } from './dialog-shared';
import { navigationShellContextKey, } from './ghost-navigation-shell';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button', 
    // Vue already casts an absent Boolean prop to `false`; the default keeps it
    // in the manifest and docs API table.
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
    disabled = false, } = __VLS_props;
    const shell = inject(navigationShellContextKey, null);
    if (shell === null) {
        throw new Error('GhostNavigationShellTrigger must be used inside GhostNavigationShell');
    }
    const { drawer, layout, messages } = shell;
    const hostRef = useTemplateRef({});
    const isRendered = computed(() => layout.value !== 'wide');
    const { triggerAttrs, onClick, onKeydown, exposed } = useDialogTriggerPart(drawer, {
        get as() {
            return as;
        },
        get disabled() {
            return disabled;
        },
    }, hostRef, { extraAttrs: () => ({ 'data-side': drawer.side.value }) });
    let __VLS_exposed;
    defineExpose(exposed);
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
        __VLS_withDotValue(isRendered, {});
        __VLS_withDotValue(messages, {});
        if (isRendered.value) {
            const __VLS_0 = (as);
            // @ts-ignore
            const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...{ class: "ghost-navigation-shell-trigger" }, ...(__VLS_unwrap(triggerAttrs, {})),
            }));
            const __VLS_2 = __VLS_1({
                ...{ 'onClick': {} },
                ...{ 'onKeydown': {} },
                ref: "host",
                ...{ class: "ghost-navigation-shell-trigger" },
                ...(__VLS_unwrap(triggerAttrs, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_1));
            let __VLS_5;
            const __VLS_6 = {
                /** @type {typeof __VLS_5.click} */
                onClick: (__VLS_unwrap(onClick, {})),
            };
            void __VLS_6;
            const __VLS_7 = {
                /** @type {typeof __VLS_5.keydown} */
                onKeydown: (__VLS_unwrap(onKeydown, {})),
            };
            void __VLS_7;
            var __VLS_8;
            /** @type {__VLS_StyleScopedClasses['ghost-navigation-shell-trigger']} */ ;
            var __VLS_3;
            var __VLS_4;
            const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
            var __VLS_11 = {};
            (messages.value?.menu ?? 'Menu');
            // @ts-ignore
            [isRendered, triggerAttrs, onClick, onKeydown, messages,];
        }
        var __VLS_9 = __VLS_8, __VLS_12 = __VLS_11;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
