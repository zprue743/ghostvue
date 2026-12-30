import { useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { useDialogContentPart } from './dialog-shared';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import GhostPortal from './GhostPortal.vue';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
    closeOnEscape: undefined,
    closeOnOutsideClick: true,
    portal: true,
    portalTo: undefined,
    focusReady: true,
    initialFocus: undefined,
    returnFocus: undefined,
});
const context = injectCommandPaletteContext('GhostCommandPaletteContent');
const hostRef = useTemplateRef({});
function resolveInput() {
    return context.inputElement.value;
}
// Getter view over the props so the shared dialog mechanics read the
// palette's defaults lazily: `role` is always `dialog`, `Escape` falls back to
// the root, and initial focus lands on the command input.
const partProps = {
    role: 'dialog',
    get closeOnEscape() {
        return props.closeOnEscape ?? context.closeOnEscape.value;
    },
    get closeOnOutsideClick() {
        return props.closeOnOutsideClick;
    },
    get portal() {
        return props.portal;
    },
    get portalTo() {
        return props.portalTo;
    },
    get focusReady() {
        return props.focusReady;
    },
    get initialFocus() {
        return props.initialFocus ?? resolveInput;
    },
    get returnFocus() {
        return props.returnFocus;
    },
};
// Focus scope, dismissable layer, scroll lock, inert isolation, title
// linking, and GHOST002 come from the shared dialog part mechanics.
const { attrs, isPresent, contentAttrs, exposed } = useDialogContentPart(context.dialog, partProps, hostRef, {
    suppressRestoreFocus: () => context.focusRestoreSuppressed.value,
});
const { liveRegionProps, announceMessage } = context;
let __VLS_exposed;
defineExpose(exposed);
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    closeOnEscape: undefined,
    closeOnOutsideClick: true,
    portal: true,
    portalTo: undefined,
    focusReady: true,
    initialFocus: undefined,
    returnFocus: undefined,
};
void __VLS_defaults;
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
    __VLS_withDotValue(isPresent, {});
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(context, {});
    const __VLS_0 = GhostPortal || GhostPortal;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        to: (__VLS_ctx.portalTo), disabled: (!__VLS_ctx.portal),
    }));
    const __VLS_2 = __VLS_1({
        to: (__VLS_ctx.portalTo),
        disabled: (!__VLS_ctx.portal),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (isPresent.value) {
        const __VLS_6 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...{ 'onFocusout': {} }, ref: "host", ...{ class: (['ghost-command-palette-content', attrs.value['class']]) }, ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ...{ 'onFocusout': {} },
            ref: "host",
            ...{ class: (['ghost-command-palette-content', attrs.value['class']]) },
            ...({ ...__VLS_unwrap(contentAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        let __VLS_11;
        const __VLS_12 = {
            /** @type {typeof __VLS_11.focusout} */
            onFocusout: (context.value.notifyFocusOut),
        };
        void __VLS_12;
        var __VLS_13;
        /** @type {__VLS_StyleScopedClasses['ghost-command-palette-content']} */ ;
        var __VLS_9;
        var __VLS_10;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_16 = {};
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(__VLS_unwrap(liveRegionProps, {})),
        });
        (__VLS_unwrap(announceMessage, {}));
        // @ts-ignore
        [portalTo, portal, isPresent, as, attrs, contentAttrs, consumerScopeAttrs, context, liveRegionProps, announceMessage,];
    }
    // @ts-ignore
    [];
    var __VLS_14 = __VLS_13, __VLS_17 = __VLS_16;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
