import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { formatOffset } from './clock-changes';
import { ghostDateTimePickerContextKey, } from './ghost-date-time-picker';
import GhostRadioGroup from './GhostRadioGroup.vue';
import GhostRadioGroupItem from './GhostRadioGroupItem.vue';
import { invokeAttrHandler } from './invoke-attr-handler';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const injected = inject(ghostDateTimePickerContextKey);
if (!injected) {
    throw new Error('GhostDateTimePickerOccurrence must be used inside GhostDateTimePicker');
}
const context = injected;
onBeforeUnmount(context.registerOccurrence());
const attrs = useAttrs();
const group = useTemplateRef('group');
const errorId = useGhostId('ghost-date-time-picker-occurrence-error');
const options = computed(() => context.occurrences.value.map((occurrence, index) => {
    const which = index === 0 ? 'first' : 'second';
    return {
        which,
        occurrence,
        text: context.messages.value.occurrenceOption({
            which,
            time: context.occurrenceTime.value,
            offset: formatOffset(occurrence.offset),
        }),
    };
}));
/** Empty names no option, which keeps the group controlled. */
const chosen = computed(() => options.value.find(({ occurrence }) => occurrence === context.chosenOccurrence.value)?.which ?? '');
watch(() => group.value?.element ?? null, (element) => {
    context.occurrenceElement.value = element;
}, { flush: 'post' });
// Before the fieldset leaves the page, while it still holds the focus.
watch(() => options.value.length > 0, () => {
    const element = group.value?.element;
    if (element?.contains(document.activeElement))
        context.focusTime();
});
onBeforeUnmount(() => {
    context.occurrenceElement.value = null;
});
const OWN_ATTRS = new Set(['class', 'onFocusout', 'onMousedown']);
// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs() {
    const rest = Object.fromEntries(Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)));
    const descriptions = [
        attrs['aria-describedby'],
        context.occurrenceError.value ? errorId.value : undefined,
    ].filter(Boolean);
    return { ...rest, 'aria-describedby': descriptions.join(' ') || undefined };
}
/** Focus stays in the time input until the choice, so nothing is reported. */
function handleMousedown(event) {
    invokeAttrHandler(attrs['onMousedown'], event);
    event.preventDefault();
}
function handleFocusout(event) {
    invokeAttrHandler(attrs['onFocusout'], event);
    context.handleFocusOut(event);
}
function choose(which) {
    const option = options.value.find((item) => item.which === which);
    if (!option)
        return;
    // A press does not move focus by itself, see `handleMousedown`.
    group.value?.element
        ?.querySelector(`input[value="${option.which}"]`)
        ?.focus();
    context.chooseOccurrence(option.occurrence);
}
let __VLS_exposed;
defineExpose({
    get element() {
        return group.value?.element ?? null;
    },
    focus(options) {
        group.value?.focus(options);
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
    __VLS_withDotValue(options, {});
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(context, {});
    if (options.value.length > 0) {
        const __VLS_0 = GhostRadioGroup || GhostRadioGroup;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onMousedown': {} }, ...{ 'onFocusout': {} }, ref: "group", ...(hostAttrs()), ...{ class: (['ghost-date-time-picker-occurrence', attrs.value['class']]) }, modelValue: (__VLS_unwrap(chosen, {})), disabled: (context.value.isDisabled.value || context.value.isReadonly.value), invalid: (context.value.occurrenceError.value !== undefined),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onMousedown': {} },
            ...{ 'onFocusout': {} },
            ref: "group",
            ...(hostAttrs()),
            ...{ class: (['ghost-date-time-picker-occurrence', attrs.value['class']]) },
            modelValue: (__VLS_unwrap(chosen, {})),
            disabled: (context.value.isDisabled.value || context.value.isReadonly.value),
            invalid: (context.value.occurrenceError.value !== undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (choose),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.mousedown} */
            onMousedown: (handleMousedown),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.focusout} */
            onFocusout: (handleFocusout),
        };
        void __VLS_8;
        /** @type {__VLS_StyleScopedClasses['ghost-date-time-picker-occurrence']} */ ;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
            'data-part': "legend",
        });
        (context.value.messages.value.occurrence(context.value.occurrenceTime.value));
        const __VLS_10 = __VLS_tryAsConstant((options.value));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                key: (option.which),
                'data-part': "option",
            });
            const __VLS_11 = GhostRadioGroupItem;
            // @ts-ignore
            const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
                // @ts-ignore
                value: (option.which), form: "",
            }));
            const __VLS_13 = __VLS_12({
                value: (option.which),
                form: "",
            }, ...__VLS_functionalComponentArgsRest(__VLS_12));
            (option.text);
            // @ts-ignore
            [options, options, attrs, chosen, context, context, context, context, context,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(errorId, {})),
            hidden: true,
        });
        (context.value.occurrenceError.value);
        // @ts-ignore
        [context, errorId,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
export default {};
