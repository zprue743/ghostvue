import { ref } from 'vue';
import { GhostNumberInput } from '@ghostvue/vue';
const submitted = ref('');
function onSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    const entry = data.get('amount');
    submitted.value = typeof entry === 'string' ? entry : '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (onSubmit) },
        'data-testid': "amount-form",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "amount-de",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNumberInput} */
    GhostNumberInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "amount-de", defaultValue: (1234.5), locale: "de-DE", formatOptions: ({ minimumFractionDigits: 1, maximumFractionDigits: 1 }), name: "amount",
    }));
    const __VLS_2 = __VLS_1({
        id: "amount-de",
        defaultValue: (1234.5),
        locale: "de-DE",
        formatOptions: ({ minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        name: "amount",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        'data-testid': "amount-submitted",
    });
    (__VLS_unwrap(submitted, {}));
    // @ts-ignore
    [submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
