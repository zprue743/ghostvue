import { computed, ref } from 'vue';
import { GhostInput } from '@ghostvue/themes';
import StudioSelect from './StudioSelect.vue';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const OWN = 'own';
const options = computed(() => [
    ...props.control.options.map(({ label }, index) => ({
        label,
        value: String(index),
    })),
    { label: 'Own font', value: OWN },
]);
const font = computed(() => typeof props.value === 'string' ? props.value : undefined);
/**
 * The last text of the field, which keeps it while its text is that of a
 * prepared font. An undo or a reset brings another font.
 */
const typed = ref();
const option = computed({
    get() {
        const index = props.control.options.findIndex(({ value }) => value === font.value);
        const own = font.value !== undefined && font.value === typed.value;
        return own || index === -1 ? OWN : String(index);
    },
    set(next) {
        if (next === OWN) {
            type(font.value ?? 'system-ui, sans-serif');
            return;
        }
        typed.value = undefined;
        emit('change', props.control.options[Number(next)]?.value);
    },
});
function type(names) {
    typed.value = names;
    emit('change', names);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(option, {});
    __VLS_withDotValue(OWN, {});
    __VLS_withDotValue(font, {});
    const __VLS_0 = StudioSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_ctx.field), modelValue: (option.value), 'aria-labelledby': (__VLS_ctx.labelId), options: (__VLS_unwrap(options, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_ctx.field),
        modelValue: (option.value),
        'aria-labelledby': (__VLS_ctx.labelId),
        options: (__VLS_unwrap(options, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    if (option.value === OWN.value) {
        let __VLS_5;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, size: "sm", block: true, autocapitalize: "off", autocomplete: "off", spellcheck: "false", 'aria-label': (`Font names for ${__VLS_ctx.control.label}`), 'aria-describedby': (__VLS_ctx.field['aria-describedby']), 'aria-invalid': (__VLS_ctx.field['aria-invalid']), modelValue: (font.value ?? ''),
        }));
        const __VLS_7 = __VLS_6({
            ...{ 'onUpdate:modelValue': {} },
            size: "sm",
            block: true,
            autocapitalize: "off",
            autocomplete: "off",
            spellcheck: "false",
            'aria-label': (`Font names for ${__VLS_ctx.control.label}`),
            'aria-describedby': (__VLS_ctx.field['aria-describedby']),
            'aria-invalid': (__VLS_ctx.field['aria-invalid']),
            modelValue: (font.value ?? ''),
        }, ...__VLS_functionalComponentArgsRest(__VLS_6));
        let __VLS_10;
        const __VLS_11 = {
            /** @type {typeof __VLS_10.'update:modelValue'} */
            'onUpdate:modelValue': ((names) => type(String(names))),
        };
        void __VLS_11;
        var __VLS_8;
        var __VLS_9;
    }
    // @ts-ignore
    [field, field, field, option, option, labelId, options, OWN, control, font,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
