import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { countFieldPart } from './field-part-count';
import { ghostFieldContextKey, resolveFieldHtmlElement, } from './ghost-field';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'label',
    associate: 'reference',
    required: false,
    showRequired: true,
});
const context = inject(ghostFieldContextKey);
if (!context) {
    throw new Error('GhostFieldLabel must be used inside GhostField');
}
if (process.env.NODE_ENV !== 'production')
    countFieldPart(context, 'label');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveFieldHtmlElement(hostRef.value));
const isRequired = computed(() => props.required || context.required.value);
const labelAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'for') {
            rest[key] = value;
        }
    }
    const customId = attrs['id'];
    const id = typeof customId === 'string' && customId.length > 0
        ? customId
        : context.labelId.value;
    const result = {
        ...rest,
        id,
        'data-part': 'label',
    };
    if (props.associate === 'reference') {
        result['for'] = context.controlId.value;
    }
    return result;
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
const __VLS_defaults = {
    as: 'label',
    associate: 'reference',
    required: false,
    showRequired: true,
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
    __VLS_withDotValue(isRequired, {});
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(__VLS_unwrap(labelAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(__VLS_unwrap(labelAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    if (__VLS_ctx.showRequired && isRequired.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
            'data-part': "required-indicator",
        });
    }
    // @ts-ignore
    [as, labelAttrs, showRequired, isRequired,];
    var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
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
