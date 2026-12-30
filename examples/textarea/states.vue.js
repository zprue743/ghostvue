import { GhostTextarea } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "states" },
    });
    /** @type {__VLS_StyleScopedClasses['states']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "disabled-notes",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "disabled-notes", defaultValue: "Cannot edit", disabled: true,
    }));
    const __VLS_2 = __VLS_1({
        id: "disabled-notes",
        defaultValue: "Cannot edit",
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "readonly-notes",
    });
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        id: "readonly-notes", defaultValue: "Visible, not editable", readonly: true,
    }));
    const __VLS_7 = __VLS_6({
        id: "readonly-notes",
        defaultValue: "Visible, not editable",
        readonly: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "invalid-notes",
    });
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        id: "invalid-notes", defaultValue: "Needs a second sentence", invalid: true, required: true,
    }));
    const __VLS_12 = __VLS_11({
        id: "invalid-notes",
        defaultValue: "Needs a second sentence",
        invalid: true,
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
