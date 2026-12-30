import { inject, onMounted, onUnmounted } from 'vue';
import { ghostComboboxGroupLabelKey, } from './ghost-combobox';
import { useGhostId } from './use-ghost-id';
const { defineProps, withDefaults, } = {};
const labelProps = withDefaults(defineProps(), {
    as: 'div',
});
const groupLabel = inject(ghostComboboxGroupLabelKey, null);
const labelId = useGhostId('ghost-combobox-label');
onMounted(() => {
    groupLabel?.setLabelId(labelId.value);
});
onUnmounted(() => {
    groupLabel?.setLabelId(null);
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
    const __VLS_0 = (labelProps.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: (__VLS_unwrap(labelId, {})), dataPart: "label",
    }));
    const __VLS_2 = __VLS_1({
        id: (__VLS_unwrap(labelId, {})),
        dataPart: "label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [labelId,];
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
