import { computed, inject, provide, shallowRef } from 'vue';
import { ghostSelectContextKey, } from './ghost-select';
const { defineProps, withDefaults, } = {};
const groupProps = withDefaults(defineProps(), {
    as: 'div',
});
const injectContext = inject(ghostSelectContextKey);
if (!injectContext) {
    throw new Error('GhostSelectGroup must be used inside GhostSelect');
}
const labelId = shallowRef(null);
provide('ghost-select-group-label-id', {
    setLabelId(id) {
        labelId.value = id;
    },
});
const groupAttrs = computed(() => ({
    role: 'group',
    'aria-labelledby': labelId.value ?? undefined,
    'data-part': 'group',
}));
const __VLS_defaults = {
    as: 'div',
};
void __VLS_defaults;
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
    const __VLS_0 = (groupProps.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(groupAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(groupAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [groupAttrs,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
