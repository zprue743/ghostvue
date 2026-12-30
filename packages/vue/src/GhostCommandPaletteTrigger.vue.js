import { computed, useAttrs, useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { useDialogTriggerPart } from './dialog-shared';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button', disabled = false } = __VLS_props;
    const context = injectCommandPaletteContext('GhostCommandPaletteTrigger');
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    // The dialog trigger mechanics read `disabled`; a disabled palette
    // disables every trigger without the consumer repeating the prop.
    const partProps = {
        get as() {
            return as;
        },
        get disabled() {
            return disabled || context.disabled.value;
        },
    };
    // The trigger is part of the widget for non-modal focus departure (C4), so
    // focus leaving it while the palette is open is reported like the content's.
    const { triggerAttrs, onClick: handleClick, onKeydown: handleKeydown, exposed, } = useDialogTriggerPart(context.dialog, partProps, hostRef);
    const attrsWithClass = computed(() => ({
        ...triggerAttrs.value,
        class: ['ghost-command-palette-trigger', attrs.class],
    }));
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
        __VLS_withDotValue(context, {});
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ...{ 'onFocusout': {} }, ref: "host", ...(__VLS_unwrap(attrsWithClass, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ...{ 'onFocusout': {} },
            ref: "host",
            ...(__VLS_unwrap(attrsWithClass, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (__VLS_unwrap(handleClick, {})),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (__VLS_unwrap(handleKeydown, {})),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (context.value.notifyFocusOut),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [attrsWithClass, handleClick, handleKeydown, context,];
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
