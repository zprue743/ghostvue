import { ref } from 'vue';
import { GhostButton, GhostPopover, GhostPopoverClose, GhostPopoverContent, GhostPopoverTrigger, } from '@ghostvue/vue';
const open = ref(false);
const lastUpdate = ref('');
function onOpenChange(next) {
    lastUpdate.value = `update:open → ${String(next)}`;
}
function openFromApp() {
    open.value = true;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(lastUpdate, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "controlled-popover" },
    });
    /** @type {__VLS_StyleScopedClasses['controlled-popover']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
    GhostPopover;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (open.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:open': {} },
        open: (open.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:open'} */
        'onUpdate:open': (onOpenChange),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
    GhostPopoverTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
    // @ts-ignore
    }));
    const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [open,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
    GhostPopoverContent;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ class: "controlled-popover__panel" }, placement: "bottom-start", offset: (8),
    }));
    const __VLS_16 = __VLS_15({
        ...{ class: "controlled-popover__panel" },
        placement: "bottom-start",
        offset: (8),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    /** @type {__VLS_StyleScopedClasses['controlled-popover__panel']} */ ;
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostPopoverClose | typeof GhostPopoverClose} */
    GhostPopoverClose;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        ...{ 'onClick': {} }, type: "button",
    }));
    const __VLS_28 = __VLS_27({
        ...{ 'onClick': {} },
        type: "button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    const __VLS_32 = {
        /** @type {typeof __VLS_31.click} */
        onClick: (openFromApp),
    };
    void __VLS_32;
    var __VLS_29;
    var __VLS_30;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "controlled-popover__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['controlled-popover__status']} */ ;
    (open.value ? 'open' : 'closed');
    if (lastUpdate.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (lastUpdate.value);
    }
    // @ts-ignore
    [open, lastUpdate, lastUpdate,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
