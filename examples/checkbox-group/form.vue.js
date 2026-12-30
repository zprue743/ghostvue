import { ref } from 'vue';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, } from '@ghostvue/themes';
const defaultColumns = ['id', 'total'];
const columns = ref([...defaultColumns]);
const submitted = ref(null);
function onSubmit(event) {
    const form = event.currentTarget;
    submitted.value = new FormData(form)
        .getAll('columns')
        .filter((entry) => typeof entry === 'string');
}
function onReset() {
    submitted.value = null;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (onSubmit) },
        ...{ onReset: (onReset) },
        ...{ class: "export-form" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(columns, {})), defaultValue: (__VLS_unwrap(defaultColumns, {})), name: "columns",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(columns, {})),
        defaultValue: (__VLS_unwrap(defaultColumns, {})),
        name: "columns",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "export-form__option" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form__option']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "id",
    }));
    const __VLS_8 = __VLS_7({
        value: "id",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "export-form__option" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form__option']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "customer",
    }));
    const __VLS_13 = __VLS_12({
        value: "customer",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "export-form__option" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form__option']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        value: "total",
    }));
    const __VLS_18 = __VLS_17({
        value: "total",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "export-form__option" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form__option']} */ ;
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        value: "tax",
    }));
    const __VLS_23 = __VLS_22({
        value: "tax",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    // @ts-ignore
    [columns, defaultColumns,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "export-form__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['export-form__actions']} */ ;
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        type: "reset", variant: "ghost", tone: "neutral",
    }));
    const __VLS_28 = __VLS_27({
        type: "reset",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_34 = __VLS_33({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "export-form__result" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['export-form__result']} */ ;
    (submitted.value === null
        ? `Model: ${JSON.stringify(__VLS_unwrap(columns, {}))}`
        : `Submitted getAll("columns"): ${JSON.stringify(submitted.value)}`);
    // @ts-ignore
    [columns, submitted, submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
