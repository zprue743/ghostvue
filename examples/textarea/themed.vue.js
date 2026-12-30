import { ref } from 'vue';
import { GhostTextarea } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'lg', disabled, invalid, } = __VLS_props;
const bio = ref('');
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "themed-bio",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "themed-bio", modelValue: (__VLS_unwrap(bio, {})), size: size, disabled: disabled, invalid: invalid, placeholder: "A short bio",
    }));
    const __VLS_2 = __VLS_1({
        id: "themed-bio",
        modelValue: (__VLS_unwrap(bio, {})),
        size: size,
        disabled: disabled,
        invalid: invalid,
        placeholder: "A short bio",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [bio,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
