import { ref } from 'vue';
import { GhostTransfer } from '@ghostvue/vue';
const columns = ['Name', 'Status', 'Owner', 'Due date'].map((label) => ({
    value: label,
    label,
}));
const shown = ref(['Name']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTransfer} */
    GhostTransfer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(shown, {})), ...{ class: "columns" }, items: (__VLS_unwrap(columns, {})), sourceLabel: "Hidden columns", targetLabel: "Shown columns", 'aria-label': "Table columns",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(shown, {})),
        ...{ class: "columns" },
        items: (__VLS_unwrap(columns, {})),
        sourceLabel: "Hidden columns",
        targetLabel: "Shown columns",
        'aria-label': "Table columns",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    // @ts-ignore
    [shown, columns,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
