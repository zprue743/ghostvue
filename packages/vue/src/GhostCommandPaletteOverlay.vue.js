import { useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { useDialogOverlayPart } from './dialog-shared';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import GhostPortal from './GhostPortal.vue';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
    portal: true,
    portalTo: undefined,
});
const context = injectCommandPaletteContext('GhostCommandPaletteOverlay');
const hostRef = useTemplateRef({});
// Rendered only while open and modal, exactly like GhostDialogOverlay.
const { attrs, isPresent, overlayAttrs, exposed } = useDialogOverlayPart(context.dialog, hostRef);
let __VLS_exposed;
defineExpose(exposed);
// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs();
const __VLS_defaults = {
    as: 'div',
    portal: true,
    portalTo: undefined,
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
            ref: "host", ...{ class: (['ghost-command-palette-overlay', attrs.value['class']]) }, ...({ ...__VLS_unwrap(overlayAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }));
        const __VLS_8 = __VLS_7({
            ref: "host",
            ...{ class: (['ghost-command-palette-overlay', attrs.value['class']]) },
            ...({ ...__VLS_unwrap(overlayAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_11;
        /** @type {__VLS_StyleScopedClasses['ghost-command-palette-overlay']} */ ;
        var __VLS_9;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_14 = {};
        // @ts-ignore
        [portalTo, portal, isPresent, as, attrs, overlayAttrs, consumerScopeAttrs,];
    }
    // @ts-ignore
    [];
    var __VLS_12 = __VLS_11, __VLS_15 = __VLS_14;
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
