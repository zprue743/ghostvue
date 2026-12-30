import { computed, inject, nextTick, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostRadioGroupContextKey, } from './ghost-radio-group';
import { trackReactiveReads } from './track-reactive-reads';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    disabled: false,
});
const injected = inject(ghostRadioGroupContextKey);
if (!injected) {
    throw new Error('GhostRadioGroupItem must be used inside GhostRadioGroup');
}
const context = injected;
const attrs = useAttrs();
const element = useTemplateRef('element');
const defaultId = useGhostId('ghost-radio-group-item');
const inputId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultId.value;
});
// One function per item: it also identifies the item when it unregisters.
const getElement = () => element.value;
watch([inputId, () => props.disabled], () => {
    context.registerItem(props.value, props.disabled, getElement);
}, { immediate: true });
watch(() => props.disabled, (disabled) => {
    context.setItemDisabled(props.value, disabled);
});
watch(() => props.value, (value) => {
    context.registerItem(value, props.disabled, getElement);
});
// After every item has registered its new value: items that trade values in one
// update (a reordered list keyed by index) must not drop each other's options.
watch(() => props.value, (_value, previous) => {
    context.unregisterItem(previous, getElement);
}, { flush: 'post' });
onUnmounted(() => {
    context.unregisterItem(props.value, getElement);
});
const selected = computed(() => {
    trackReactiveReads(context.registryVersion);
    return context.isSelected(props.value);
});
const isDisabled = computed(() => context.isItemDisabled(props.value));
watch(() => context.selectedValue.value, () => {
    context.restoreItemDom(props.value);
}, { flush: 'post' });
const inputBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'class' && key !== 'onChange') {
            rest[key] = value;
        }
    }
    return {
        ...rest,
        id: inputId.value,
        class: ['ghost-radio-group-item', attrs.class].filter(Boolean),
        type: 'radio',
        name: context.name.value,
        value: props.value,
        checked: selected.value,
        disabled: isDisabled.value || undefined,
        required: context.required.value || undefined,
        'data-part': 'item',
        'data-ghost-radio-group-value': props.value,
        'data-ghost-radio-group': '',
        'data-state': selected.value ? 'checked' : undefined,
        onChange: handleInputChange,
    };
});
function handleInputChange(event) {
    handleChange(event);
    // The radio group spec attaches listeners to the input. A consumer @change
    // runs after the item has updated the group, so it reads the new selection.
    const consumer = attrs['onChange'];
    const listeners = Array.isArray(consumer)
        ? consumer
        : [consumer];
    for (const listener of listeners) {
        if (typeof listener === 'function') {
            ;
            listener(event);
        }
    }
}
function handleChange(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || isDisabled.value) {
        return;
    }
    context.select(props.value);
    context.restoreItemDom(props.value);
    void nextTick(() => {
        context.restoreItemDom(props.value);
    });
}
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
const __VLS_defaults = {
    disabled: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(inputBindings, {})),
    });
    // @ts-ignore
    [inputBindings,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
export default {};
