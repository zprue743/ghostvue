import { computed, inject } from 'vue';
import { comboboxListExitingKey } from './combobox-held-slot';
import { ghostComboboxContextKey, } from './ghost-combobox';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    as: 'div',
});
const injected = inject(ghostComboboxContextKey);
if (!injected) {
    throw new Error('GhostComboboxEmpty must be used inside GhostCombobox');
}
const context = injected;
const isExiting = inject(comboboxListExitingKey, () => false);
const visible = computed(() => (context.isOpen.value || isExiting()) &&
    !context.loading.value &&
    context.optionCount.value === 0);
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
        dataPart: "empty", ...{ class: "ghost-combobox-empty" },
    }));
    const __VLS_2 = __VLS_1({
        dataPart: "empty",
        ...{ class: "ghost-combobox-empty" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    const __VLS_5 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_5(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (__VLS_unwrap(visible, {})), }, ...__VLS_directiveHookArgsRest(__VLS_5));
    /** @type {__VLS_StyleScopedClasses['ghost-combobox-empty']} */ ;
    var __VLS_3;
    const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_7 = {};
    // @ts-ignore
    [visible,];
    var __VLS_8 = __VLS_7;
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
