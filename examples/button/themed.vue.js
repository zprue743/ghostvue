import { ref } from 'vue';
import { GhostButton, } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'md', tone = 'danger', variant = 'outline', } = __VLS_props;
const saving = ref(false);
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
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        variant: variant, tone: tone, size: size, loading: (__VLS_unwrap(saving, {})),
    }));
    const __VLS_2 = __VLS_1({
        variant: variant,
        tone: tone,
        size: size,
        loading: (__VLS_unwrap(saving, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [saving,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
