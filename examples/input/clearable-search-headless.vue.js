import { computed, ref, useTemplateRef, watch } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldLabel, GhostInput, } from '@ghostvue/vue';
const query = ref('');
const submitted = ref('');
const group = useTemplateRef('group');
const input = useTemplateRef('input');
const canClear = computed(() => query.value !== '');
function clear() {
    query.value = '';
    // Focus before the button unmounts so focus never falls to <body>.
    input.value?.focus();
}
// Move focus to the input if the button disappears while it holds focus.
watch(canClear, (next) => {
    const active = document.activeElement;
    if (!next &&
        active !== input.value?.element &&
        group.value?.contains(active))
        input.value?.focus();
}, { flush: 'pre' });
function search(event) {
    if (!(event.currentTarget instanceof HTMLFormElement))
        return;
    const q = new FormData(event.currentTarget).get('q');
    submitted.value = typeof q === 'string' ? `q=${q}` : '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(canClear, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['doc-search__input']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__input']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__clear']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__submit']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__input']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__clear']} */ ;
    /** @type {__VLS_StyleScopedClasses['doc-search__submit']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (search) },
        role: "search",
        'aria-label': "Documents",
        ...{ class: "doc-search" },
    });
    /** @type {__VLS_StyleScopedClasses['doc-search']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "doc-search__field" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "doc-search__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['doc-search__field']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ref: "group",
            ...{ class: "doc-search__group" },
        });
        /** @type {__VLS_StyleScopedClasses['doc-search__group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "doc-search__icon" },
            'aria-hidden': "true",
            focusable: "false",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        /** @type {__VLS_StyleScopedClasses['doc-search__icon']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "7",
            cy: "7",
            r: "4.5",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m10.5 10.5 3.5 3.5",
            stroke: "currentColor",
            'stroke-width': "1.5",
            'stroke-linecap': "round",
        });
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ref: "input", ...(field), modelValue: (__VLS_unwrap(query, {})), type: "search", name: "q", ...{ class: "doc-search__input" },
        }));
        const __VLS_20 = __VLS_19({
            ref: "input",
            ...(field),
            modelValue: (__VLS_unwrap(query, {})),
            type: "search",
            name: "q",
            ...{ class: "doc-search__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        /** @type {__VLS_StyleScopedClasses['doc-search__input']} */ ;
        if (canClear.value) {
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ class: "doc-search__clear" }, 'aria-label': "Clear search",
            }));
            const __VLS_25 = __VLS_24({
                ...{ 'onClick': {} },
                ...{ class: "doc-search__clear" },
                'aria-label': "Clear search",
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            let __VLS_28;
            const __VLS_29 = {
                /** @type {typeof __VLS_28.click} */
                onClick: (clear),
            };
            void __VLS_29;
            /** @type {__VLS_StyleScopedClasses['doc-search__clear']} */ ;
            var __VLS_26;
            var __VLS_27;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            // @ts-ignore
            [query, canClear,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
        ...{ class: "doc-search__submit" },
    });
    /** @type {__VLS_StyleScopedClasses['doc-search__submit']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Submitted entries",
    });
    (__VLS_unwrap(submitted, {}));
    // @ts-ignore
    [submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
