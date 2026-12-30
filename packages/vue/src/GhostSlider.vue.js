import { computed, useAttrs, useTemplateRef } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
import { useNativeFormReset } from './form-reset';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useGhostId } from './use-ghost-id';
import { useGhostSlider } from './use-ghost-slider';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        min: 0,
        max: 100,
        step: 1,
        orientation: 'horizontal',
        disabled: false,
        name: undefined,
        nameMax: undefined,
        form: undefined,
        valueText: undefined,
        formatValue: undefined,
        messages: undefined,
    });
    const configMessages = useConfigMessages('slider', () => props.messages);
    const emit = defineEmits();
    const root = useTemplateRef('root');
    const thumb0 = useTemplateRef('thumb0');
    const formInput0 = useTemplateRef('formInput0');
    const attrs = useAttrs();
    const minimumEndLabelId = useGhostId('ghost-slider-minimum');
    const maximumEndLabelId = useGhostId('ghost-slider-maximum');
    const thumbNamingAttrs = computed(() => {
        const ariaLabel = attrs['aria-label'];
        const ariaLabelledby = attrs['aria-labelledby'];
        return {
            label: typeof ariaLabel === 'string' && ariaLabel.length > 0
                ? ariaLabel
                : undefined,
            ariaLabelledby: typeof ariaLabelledby === 'string' && ariaLabelledby.length > 0
                ? ariaLabelledby
                : undefined,
        };
    });
    /*
     * The root has no role, so a description or validity state there reaches no
     * one. These go to every thumb instead, as the naming attributes do.
     */
    const THUMB_STATE_ATTRS = [
        'aria-describedby',
        'aria-invalid',
        'aria-required',
    ];
    const thumbStateAttrs = computed(() => {
        const state = {};
        for (const key of THUMB_STATE_ATTRS) {
            if (attrs[key] != null) {
                state[key] = attrs[key];
            }
        }
        return state;
    });
    const rangeEndLabelHints = computed(() => props.range && thumbNamingAttrs.value.ariaLabelledby
        ? {
            minimum: minimumEndLabelId.value,
            maximum: maximumEndLabelId.value,
        }
        : undefined);
    const { value, dir, rootProps, trackProps, rangeProps, thumbProps, inputProps, applyFormReset, focusThumb, blurActiveThumb, } = useGhostSlider({
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        min: () => props.min,
        max: () => props.max,
        step: () => props.step,
        range: () => props.range,
        orientation: () => props.orientation,
        disabled: () => props.disabled,
        name: () => props.name,
        nameMax: () => props.nameMax,
        form: () => props.form,
        valueText: () => props.valueText,
        formatValue: (next) => props.formatValue?.(next) ?? '',
        label: () => thumbNamingAttrs.value.label,
        ariaLabelledby: () => thumbNamingAttrs.value.ariaLabelledby,
        rangeEndLabelIds: () => rangeEndLabelHints.value,
        messages: () => configMessages.value,
        root,
        onChange: (next) => {
            // Sound narrowing: every emitted value passes through `normalizeModel`,
            // which returns a number when `range` is false and an ordered tuple when
            // it is true (see the narrowed v-model typing amendment in
            // docs/components/slider-spec.md).
            // ESLint's parser does not apply the SFC `generic` attribute to `emit`, so
            // it reports this cast as unnecessary. vue-tsc needs it.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
            emit('update:modelValue', next);
        },
        onCommit: (next) => {
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
            emit('commit', next);
        },
    });
    useNativeFormReset(() => formInput0.value ??
        root.value?.querySelector('input[type="hidden"]') ??
        null, applyFormReset);
    const railStyle = computed(() => props.orientation === 'vertical'
        ? {
            position: 'absolute',
            insetBlock: '0',
            insetInlineStart: '50%',
            transform: dir.value === 'rtl' ? 'translateX(50%)' : 'translateX(-50%)',
            inlineSize: '0.375rem',
            blockSize: '100%',
        }
        : {
            position: 'absolute',
            insetInline: '0',
            insetBlockStart: '50%',
            transform: 'translateY(-50%)',
            blockSize: '0.375rem',
            inlineSize: '100%',
        });
    const rootBindings = computed(() => {
        const base = rootProps.value;
        const extraClass = attrs.class;
        const passthrough = { ...attrs };
        delete passthrough['aria-label'];
        delete passthrough['aria-labelledby'];
        for (const key of THUMB_STATE_ATTRS) {
            Reflect.deleteProperty(passthrough, key);
        }
        // GhostFieldControl slot props that are not HTML attributes of the root.
        delete passthrough['invalid'];
        delete passthrough['required'];
        delete passthrough['class'];
        delete passthrough['style'];
        return {
            ...base,
            ...passthrough,
            class: extraClass ? [base.class, extraClass] : base.class,
            // Display and size stay out of the inline style, which outranks every
            // stylesheet rule, so an author class or media query can resize or hide
            // the root (see the author CSS amendment in
            // docs/components/slider-spec.md). Only structure is inline: the rail's
            // positioning context, and layout containment, which makes the root its
            // own formatting context whatever `display` it gets. That keeps the
            // sizing float and clear below inside the slider, so an outside float
            // neither stretches the root nor moves its contents; a `block` root sits
            // beside such a float, as the inline-block root used to. Layout
            // containment changes no size and clips nothing. Vue merges the array and
            // also parses a string consumer style in it.
            style: [
                { position: 'relative', contain: 'layout' },
                attrs.style,
            ],
        };
    });
    /*
     * The default size, given as content instead of a root size. Rail, track and
     * thumbs are absolutely positioned, so without content the root would collapse
     * to no height. Being content, the default yields to any `inline-size` or
     * `block-size` an author sets on the root, and the 100% caps keep it from
     * overflowing a root sized smaller than the default. In shrink-to-fit layouts
     * (a flex row, `inline-block`) it still gives the root the 12rem length.
     *
     * Two empty boxes split the axes so default-slot content (a visible label)
     * still starts at the top of the root and shares its box, as it did when the
     * size was inline:
     * - a zero-width float before the slot holds the block-axis default; text
     *   flows beside it, so it displaces nothing;
     * - a zero-height block after the slot holds the inline-axis default and
     *   clears the float, so an unstyled root still grows to the float's height.
     *   Layout containment on the root keeps both inside the slider: without it
     *   a `block` root would neither contain the float nor stop the clear from
     *   reaching floats outside it.
     * The themed recipe's content width (ghost-slider.css) uses the same length.
     */
    const sizerBlockStyle = computed(() => ({
        float: 'left',
        inlineSize: '0',
        blockSize: props.orientation === 'vertical' ? '12rem' : '2.5rem',
        maxBlockSize: '100%',
        pointerEvents: 'none',
    }));
    const sizerInlineStyle = computed(() => ({
        display: 'block',
        clear: 'both',
        inlineSize: props.orientation === 'vertical' ? '2.5rem' : '12rem',
        maxInlineSize: '100%',
        blockSize: '0',
        pointerEvents: 'none',
    }));
    let __VLS_exposed;
    defineExpose({
        get element() {
            return root.value;
        },
        get value() {
            return value.value;
        },
        focus(options) {
            focusThumb(0);
            if (options && thumb0.value) {
                // Honor preventScroll when callers pass it.
                thumb0.value.focus(options);
            }
        },
        blur() {
            blurActiveThumb();
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        min: 0,
        max: 100,
        step: 1,
        orientation: 'horizontal',
        disabled: false,
        name: undefined,
        nameMax: undefined,
        form: undefined,
        valueText: undefined,
        formatValue: undefined,
        messages: undefined,
    };
    void __VLS_defaults;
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
        __VLS_withDotValue(rangeEndLabelHints, {});
        __VLS_withDotValue(configMessages, {});
        __VLS_withDotValue(inputProps, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...(__VLS_unwrap(rootBindings, {})),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "rail",
            ...{ style: (__VLS_unwrap(railStyle, {})) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            ...(__VLS_unwrap(trackProps, {})),
            ...{ style: ({
                    position: 'absolute',
                    inset: '0',
                    touchAction: 'none',
                }) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            ...(__VLS_unwrap(rangeProps, {})),
        });
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(thumbProps, {})));
        for (const [thumb, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                key: (index),
                ref: (index === 0 ? 'thumb0' : undefined),
                ...({ ...__VLS_unwrap(thumbStateAttrs, {}), ...thumb }),
            });
            // @ts-ignore
            [rootBindings, railStyle, trackProps, rangeProps, thumbProps, thumbStateAttrs,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            'aria-hidden': "true",
            ...{ style: (__VLS_unwrap(sizerBlockStyle, {})) },
        });
        var __VLS_1 = {};
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            'aria-hidden': "true",
            ...{ style: (__VLS_unwrap(sizerInlineStyle, {})) },
        });
        if (rangeEndLabelHints.value) {
            const __VLS_3 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_4 = __VLS_asFunctionalComponent1(__VLS_3, new __VLS_3({
                // @ts-ignore
                id: (__VLS_unwrap(minimumEndLabelId, {})),
            }));
            const __VLS_5 = __VLS_4({
                id: (__VLS_unwrap(minimumEndLabelId, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_4));
            var __VLS_6;
            const { default: __VLS_8 } = __VLS_nonNull(__VLS_6.slots);
            (configMessages.value?.minimum ?? 'minimum');
            // @ts-ignore
            [sizerBlockStyle, sizerInlineStyle, rangeEndLabelHints, minimumEndLabelId, configMessages,];
            const __VLS_9 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                // @ts-ignore
                id: (__VLS_unwrap(maximumEndLabelId, {})),
            }));
            const __VLS_11 = __VLS_10({
                id: (__VLS_unwrap(maximumEndLabelId, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_10));
            var __VLS_12;
            const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
            (configMessages.value?.maximum ?? 'maximum');
            // @ts-ignore
            [configMessages, maximumEndLabelId,];
        }
        if (inputProps.value[0]) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ref: "formInput0",
                ...(inputProps.value[0]),
            });
        }
        if (inputProps.value[1]) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...(inputProps.value[1]),
            });
        }
        var __VLS_2 = __VLS_1;
        // @ts-ignore
        [inputProps, inputProps, inputProps, inputProps,];
        return {
            __VLS_Slots: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
