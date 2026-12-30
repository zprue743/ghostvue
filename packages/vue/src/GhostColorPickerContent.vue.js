import { computed, inject, provide, shallowRef, useTemplateRef, watch, } from 'vue';
import { ghostColorPickerContextKey, } from './ghost-color-picker';
import { ghostPopoverContextKey, } from './ghost-popover';
import GhostPopoverContent from './GhostPopoverContent.vue';
import { useComboboxDialogLabel, } from './use-combobox-dialog-trigger';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_props = withDefaults(defineProps(), {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostColorPickerContextKey);
if (!context) {
    throw new Error('GhostColorPickerContent must be used inside GhostColorPicker');
}
const { isOpen, open, close, triggerElement, contentId } = context;
const openedAtMount = shallowRef(isOpen.value);
watch(isOpen, (next) => {
    if (!next)
        openedAtMount.value = false;
});
// The popover's own content, driven by the state of the color picker.
const ignore = () => undefined;
provide(ghostPopoverContextKey, {
    isOpen,
    open,
    close,
    toggle: () => {
        if (isOpen.value)
            close();
        else
            open();
    },
    defaultTriggerId: context.defaultTriggerId,
    defaultContentId: context.defaultContentId,
    triggerId: context.defaultTriggerId,
    contentId: computed(() => contentId.value ?? context.defaultContentId.value),
    triggerRegistered: computed(() => triggerElement.value !== null),
    triggerElement,
    openedAtMount,
    setTriggerElement: ignore,
    setTriggerId: ignore,
    setTriggerRegistered: ignore,
    setContentId(id) {
        contentId.value = id;
    },
});
const label = useComboboxDialogLabel(context);
// The popover would otherwise take its name from the trigger, whose text is
// the color. `null` renders nothing and still counts as a name.
const noName = { 'aria-labelledby': null };
function naming() {
    const own = label();
    return own['aria-labelledby'] ? own : { ...own, ...noName };
}
const popover = useTemplateRef('popover');
let __VLS_exposed;
defineExpose({
    get element() {
        return popover.value?.element ?? null;
    },
});
const __VLS_defaults = {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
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
    const __VLS_0 = GhostPopoverContent || GhostPopoverContent;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "popover", ...(naming()), ...{ class: "ghost-color-picker-content" }, placement: (__VLS_ctx.placement), offset: (__VLS_ctx.offset), flip: (__VLS_ctx.flip), shift: (__VLS_ctx.shift), strategy: (__VLS_ctx.strategy), portal: (__VLS_ctx.portal), portalTo: (__VLS_ctx.portalTo),
    }));
    const __VLS_2 = __VLS_1({
        ref: "popover",
        ...(naming()),
        ...{ class: "ghost-color-picker-content" },
        placement: (__VLS_ctx.placement),
        offset: (__VLS_ctx.offset),
        flip: (__VLS_ctx.flip),
        shift: (__VLS_ctx.shift),
        strategy: (__VLS_ctx.strategy),
        portal: (__VLS_ctx.portal),
        portalTo: (__VLS_ctx.portalTo),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['ghost-color-picker-content']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    // @ts-ignore
    [placement, offset, flip, shift, strategy, portal, portalTo,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
