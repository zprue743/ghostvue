import { ref } from 'vue';
import { GhostEditable } from '@ghostvue/themes';
const title = ref('Q3 launch plan');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['project']} */ ;
    /** @type {__VLS_StyleScopedClasses['project']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ...{ class: "project" },
    });
    /** @type {__VLS_StyleScopedClasses['project']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostEditable} */
    GhostEditable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(title, {})), label: "Project title", maxlength: "80", validate: ((text) => (text.trim() ? undefined : 'Enter a title.')),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(title, {})),
        label: "Project title",
        maxlength: "80",
        validate: ((text) => (text.trim() ? undefined : 'Enter a title.')),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    (__VLS_unwrap(title, {}));
    // @ts-ignore
    [title, title,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
