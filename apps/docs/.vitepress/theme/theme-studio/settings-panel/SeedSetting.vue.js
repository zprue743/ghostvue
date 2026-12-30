import { computed } from 'vue';
import ChoiceField from './ChoiceField.vue';
import ColorField from './ColorField.vue';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const OWN = 'own';
const LEFT_OUT = 'left-out';
/** The chosen color. A starting point can have a hue instead. */
const chosen = computed(() => typeof props.value === 'string' && props.value.startsWith('#')
    ? props.value
    : undefined);
const color = computed(() => chosen.value ?? props.colors[props.control.token]?.light);
const options = computed(() => [
    ...(props.control.alternatives ?? []).map(({ label, value }) => ({
        label,
        seed: value,
        value: value ?? LEFT_OUT,
    })),
    // It starts as the color that the theme has now.
    { label: 'Own color', seed: color.value, value: OWN },
]);
const option = computed(() => options.value.find(({ seed, value }) => value !== OWN && seed === props.value)?.value ?? OWN);
function choose(next) {
    const picked = options.value.find(({ value }) => value === next);
    if (picked)
        emit('change', picked.seed);
}
/** What the theme uses where the chosen color would be hard to read. */
const moved = computed(() => {
    const used = props.colors[props.control.token];
    return props.control.exactOn &&
        chosen.value &&
        chosen.value === props.shownValue &&
        used &&
        used.light !== chosen.value.toLowerCase()
        ? used
        : undefined;
});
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
    __VLS_withDotValue(moved, {});
    if (__VLS_ctx.control.alternatives) {
        const __VLS_0 = ChoiceField;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, options: (__VLS_unwrap(options, {})), field: (__VLS_ctx.field), labelId: (__VLS_ctx.labelId), narrow: (__VLS_ctx.narrow), modelValue: (option.value),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            options: (__VLS_unwrap(options, {})),
            field: (__VLS_ctx.field),
            labelId: (__VLS_ctx.labelId),
            narrow: (__VLS_ctx.narrow),
            modelValue: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (choose),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
    }
    if (option.value === OWN.value) {
        const __VLS_7 = ColorField;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onChange': {} }, ...(__VLS_ctx.control.alternatives ? { 'aria-label': `${__VLS_ctx.control.label}, own color`, 'aria-describedby': __VLS_ctx.field['aria-describedby'], 'aria-invalid': __VLS_ctx.field['aria-invalid'], } : { ...__VLS_ctx.field, 'aria-labelledby': __VLS_ctx.labelId }), color: (__VLS_unwrap(color, {})),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onChange': {} },
            ...(__VLS_ctx.control.alternatives
                ? {
                    'aria-label': `${__VLS_ctx.control.label}, own color`,
                    'aria-describedby': __VLS_ctx.field['aria-describedby'],
                    'aria-invalid': __VLS_ctx.field['aria-invalid'],
                }
                : { ...__VLS_ctx.field, 'aria-labelledby': __VLS_ctx.labelId }),
            color: (__VLS_unwrap(color, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.change} */
            onChange: ((next) => __VLS_unwrap(emit, {})('change', next)),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
    }
    if (moved.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "theme-setting__moved" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-setting__moved']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (__VLS_unwrap(chosen, {}));
        (__VLS_ctx.control.exactOn);
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (moved.value.light);
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (moved.value.dark);
    }
    // @ts-ignore
    [control, control, control, control, options, field, field, field, field, labelId, labelId, narrow, option, option, OWN, color, emit, moved, moved, moved, chosen,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
