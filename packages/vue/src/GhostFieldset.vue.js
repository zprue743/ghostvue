import { computed, inject, nextTick, onMounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { getFormErrorBridge } from './control-error-bridge';
import { logGhostCode } from './dev-codes';
import { ghostFormContextKey } from './ghost-form';
import { useFocusLeave } from './use-focus-leave';
import { fieldPartHostHasContent, fieldPartSlotHasRenderableContent, } from './use-ghost-field-part-content';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    id: undefined,
    name: undefined,
    disabled: false,
    invalid: undefined,
});
const slots = defineSlots();
const attrs = useAttrs();
const element = useTemplateRef('element');
const legend = useTemplateRef('legend');
const fieldsetId = useGhostId(undefined, () => props.id);
const descriptionId = computed(() => `${fieldsetId.value}-description`);
const errorId = computed(() => `${fieldsetId.value}-error`);
const formContext = inject(ghostFormContextKey, null);
const groupName = computed(() => formContext && props.name ? props.name : undefined);
watch(groupName, (name, _previous, onCleanup) => {
    if (!formContext || !name)
        return;
    const unregister = formContext.registerField(name);
    const unregisterHandle = getFormErrorBridge(formContext)?.registerField(name, {
        element: () => element.value,
        controlId: () => fieldsetId.value,
        disabled: () => props.disabled,
        hidesErrors: () => props.invalid === false,
    });
    onCleanup(() => {
        unregister();
        unregisterHandle?.();
    });
}, { immediate: true, flush: 'sync' });
const handleFocusout = useFocusLeave(() => element.value, () => groupName.value, (name) => {
    formContext?.blurField(name);
});
const errors = computed(() => formContext && groupName.value && props.invalid !== false
    ? formContext.getFieldErrors(groupName.value)
    : []);
const error = computed(() => errors.value[0]);
const isInvalid = computed(() => props.invalid ?? errors.value.length > 0);
// The next functions run slots, so they are called from the template and are
// not computed. One render then knows every message, also on the server.
function hasDescription() {
    return fieldPartSlotHasRenderableContent([slots.description?.()]);
}
function hasError() {
    if (!slots.error)
        return Boolean(error.value?.trim());
    return fieldPartSlotHasRenderableContent([
        slots.error({ message: error.value, errors: errors.value }),
    ]);
}
function buildHostProps(showsDescription, showsError) {
    const rest = { ...attrs };
    const describedBy = rest['aria-describedby'];
    delete rest['aria-describedby'];
    delete rest['aria-invalid'];
    const ids = new Set(typeof describedBy === 'string'
        ? describedBy.split(/\s+/).filter(Boolean)
        : []);
    // An ID of a message that is not there would point at nothing.
    ids.delete(descriptionId.value);
    ids.delete(errorId.value);
    if (showsDescription)
        ids.add(descriptionId.value);
    if (showsError)
        ids.add(errorId.value);
    return { ...rest, 'aria-describedby': [...ids].join(' ') || undefined };
}
if (process.env.NODE_ENV !== 'production') {
    onMounted(async () => {
        // As in GhostButton: a parent's mounted hook can still change the content.
        await nextTick();
        await nextTick();
        if (element.value &&
            !fieldPartHostHasContent(legend.value) &&
            !element.value.getAttribute('aria-label')?.trim() &&
            !element.value.getAttribute('aria-labelledby')?.trim()) {
            logGhostCode('GHOST172', { id: fieldsetId.value });
        }
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    id: undefined,
    name: undefined,
    disabled: false,
    invalid: undefined,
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
    __VLS_withDotValue(isInvalid, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ onFocusout: (__VLS_unwrap(handleFocusout, {})) },
        id: (__VLS_unwrap(fieldsetId, {})),
        ref: "element",
        ...{ class: "ghost-fieldset" },
        ...(buildHostProps(hasDescription(), hasError())),
        disabled: (__VLS_ctx.disabled || undefined),
        'aria-invalid': (isInvalid.value ? 'true' : undefined),
        'data-part': "root",
        'data-state': (isInvalid.value ? 'invalid' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-fieldset']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ref: "legend",
        'data-part': "legend",
    });
    const __VLS_1 = __VLS_asFunctionalSlot(slots.legend);
    __VLS_1({});
    if (hasDescription()) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(descriptionId, {})),
            'data-part': "description",
        });
        const __VLS_3 = __VLS_asFunctionalSlot(slots.description);
        __VLS_3({});
    }
    if (hasError()) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(errorId, {})),
            role: "alert",
            'data-part': "error",
        });
        const __VLS_5 = __VLS_asFunctionalSlot(slots.error);
        __VLS_5({
            message: (__VLS_unwrap(error, {})),
            errors: (__VLS_unwrap(errors, {})),
        });
        (__VLS_unwrap(error, {}));
    }
    const __VLS_7 = __VLS_asFunctionalSlot(slots['default']);
    __VLS_7({
        invalid: (isInvalid.value),
        error: (__VLS_unwrap(error, {})),
        errors: (__VLS_unwrap(errors, {})),
    });
    // @ts-ignore
    [handleFocusout, fieldsetId, disabled, isInvalid, isInvalid, isInvalid, descriptionId, errorId, error, error, error, errors, errors,];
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
