import { inject, onBeforeUnmount, useAttrs, useTemplateRef, watch } from 'vue';
import { ghostTimePickerContextKey, } from './ghost-time-picker';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({ inheritAttrs: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostTimePickerContextKey);
if (!injected) {
    throw new Error('GhostTimePickerTrigger must be used inside GhostTimePicker');
}
const context = injected;
const attrs = useAttrs();
const element = useTemplateRef('element');
const OWN_ATTRS = new Set([
    'class',
    'onClick',
    'onFocusout',
    'onMousedown',
    'type',
]);
// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs() {
    const rest = Object.fromEntries(Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)));
    const isOpen = context.isOpen.value;
    return {
        // The arrow keys of the input open the same list.
        tabindex: -1,
        'aria-label': attrs['aria-labelledby'] === undefined
            ? context.messages.value.trigger
            : undefined,
        ...rest,
        type: 'button',
        'aria-expanded': String(isOpen),
        'aria-controls': context.contentId.value,
        disabled: !context.canOpen.value || undefined,
        'data-part': 'trigger',
        'data-state': isOpen ? 'open' : 'closed',
    };
}
/** Focus stays in the input, so pressing the button commits nothing. */
function handleMousedown(event) {
    invokeAttrHandler(attrs['onMousedown'], event);
    event.preventDefault();
}
function handleClick(event) {
    invokeAttrHandler(attrs['onClick'], event);
    if (event.defaultPrevented || !context.canOpen.value)
        return;
    if (context.isOpen.value)
        context.close();
    else
        context.openList();
    context.inputElement.value?.focus({ preventScroll: true });
}
function handleFocusout(event) {
    invokeAttrHandler(attrs['onFocusout'], event);
    context.handleFocusOut(event);
}
watch(element, (button) => {
    context.triggerElement.value = button;
}, { flush: 'post' });
onBeforeUnmount(() => {
    context.triggerElement.value = null;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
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
    __VLS_withDotValue(attrs, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onMousedown: (handleMousedown) },
        ...{ onClick: (handleClick) },
        ...{ onFocusout: (handleFocusout) },
        ref: "element",
        ...{ class: (['ghost-time-picker-trigger', attrs.value['class']]) },
        ...(hostAttrs()),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-time-picker-trigger']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'aria-hidden': "true",
        focusable: "false",
        width: "16",
        height: "16",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.5",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
        cx: "8",
        cy: "8",
        r: "6.25",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M8 4.5V8l2.25 1.5",
    });
    // @ts-ignore
    [attrs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
