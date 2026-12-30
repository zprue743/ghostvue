import { computed, inject, onUnmounted, shallowRef, useAttrs, useSlots, useTemplateRef, watch, } from 'vue';
import { countFieldPart } from './field-part-count';
import { ghostFieldContextKey, resolveFieldHtmlElement, } from './ghost-field';
import { fieldPartSlotHasRenderableContent, useFieldPartOwner, useGhostFieldPartContent, } from './use-ghost-field-part-content';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_props = withDefaults(defineProps(), {
    as: 'span',
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injectedFieldContext = inject(ghostFieldContextKey);
if (!injectedFieldContext) {
    throw new Error('GhostFieldError must be used inside GhostField');
}
const fieldContext = injectedFieldContext;
if (process.env.NODE_ENV !== 'production')
    countFieldPart(fieldContext, 'error');
const attrs = useAttrs();
const slots = useSlots();
const hostRef = useTemplateRef('host');
const element = computed(() => resolveFieldHtmlElement(hostRef.value));
const visible = shallowRef(false);
const errorMessage = computed(() => fieldContext.errorMessage?.value);
const fieldErrors = computed(() => fieldContext.fieldErrors?.value ?? []);
const errorId = computed(() => {
    const customId = attrs['id'];
    return typeof customId === 'string' && customId.length > 0
        ? customId
        : fieldContext.defaultErrorId.value;
});
const idOwner = useFieldPartOwner(fieldContext, 'error-id');
const contentOwner = useFieldPartOwner(fieldContext, 'error-content');
watch(errorId, (id) => {
    idOwner.claim();
    fieldContext.setErrorId(id === fieldContext.defaultErrorId.value ? null : id);
}, { immediate: true });
onUnmounted(() => {
    if (idOwner.isOwner())
        fieldContext.setErrorId(null);
});
useGhostFieldPartContent(element, (next) => {
    visible.value = next;
    if (next)
        contentOwner.claim();
    if (!contentOwner.isOwner())
        return;
    fieldContext.setErrorVisible(next);
    fieldContext.setErrorRegistered(next);
});
function buildErrorAttrs() {
    const slotRender = slots['default'];
    const message = errorMessage.value;
    const errors = fieldErrors.value;
    const showInMarkup = slotRender
        ? fieldPartSlotHasRenderableContent(slotRender({ message, errors }))
        : typeof message === 'string' && message.trim().length > 0;
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'hidden' && key !== 'role') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        id: errorId.value,
        'data-part': 'error',
    };
    if (showInMarkup) {
        result['role'] = 'alert';
    }
    else {
        result['hidden'] = true;
    }
    return result;
}
let __VLS_exposed;
defineExpose({
    get element() {
        return visible.value ? element.value : null;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'span',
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(buildErrorAttrs()),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(buildErrorAttrs()),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({
        message: (__VLS_unwrap(errorMessage, {})),
        errors: (__VLS_unwrap(fieldErrors, {})),
    });
    (__VLS_unwrap(errorMessage, {}));
    // @ts-ignore
    [as, errorMessage, errorMessage, fieldErrors,];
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
