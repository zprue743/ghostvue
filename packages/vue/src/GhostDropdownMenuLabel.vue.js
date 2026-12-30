import { computed, useAttrs } from 'vue';
import { useGhostId } from './use-ghost-id';
const { defineProps, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'div',
});
const attrs = useAttrs();
const defaultId = useGhostId('ghost-dropdown-menu-label');
const labelId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultId.value;
});
const labelAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id') {
            rest[key] = value;
        }
    }
    return {
        ...rest,
        id: labelId.value,
        'data-part': 'label',
    };
});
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
    const __VLS_0 = (props.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(labelAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(labelAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [labelAttrs,];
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
