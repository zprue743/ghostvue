import { useTemplateRef } from 'vue';
import { watchEarlyCancellation } from './click-cancellation';
import { injectDialogPartsContext, useDialogClosePart } from './dialog-shared';
import { ghostDialogContextKey, } from './ghost-dialog';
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
    const context = injectDialogPartsContext(ghostDialogContextKey, 'GhostDialogClose', 'GhostDialog');
    const hostRef = useTemplateRef({});
    const { closeAttrs, onClick, onKeydown, exposed } = useDialogClosePart(context, {
        get as() {
            return as;
        },
        get disabled() {
            return disabled;
        },
    }, hostRef);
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onVue:mounted': {} }, ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(closeAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onVue:mounted': {} },
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(closeAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.vnodeMounted} */
            onVnodeMounted: (__VLS_unwrap(watchEarlyCancellation, {})),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (__VLS_unwrap(onClick, {})),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (__VLS_unwrap(onKeydown, {})),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [closeAttrs, watchEarlyCancellation, onClick, onKeydown,];
        var __VLS_10 = __VLS_9, __VLS_13 = __VLS_12;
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
