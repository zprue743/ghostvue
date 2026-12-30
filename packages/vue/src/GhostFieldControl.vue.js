import { inject } from 'vue';
import { ghostFieldContextKey, } from './ghost-field';
import { useFieldControlProps } from './use-ghost-field';
const { defineSlots, defineExpose, } = {};
const context = inject(ghostFieldContextKey);
if (!context) {
    throw new Error('GhostFieldControl must be used inside GhostField');
}
const __VLS_slots = defineSlots();
void __VLS_slots;
const slotProps = useFieldControlProps(context);
let __VLS_exposed;
defineExpose({
    get element() {
        return null;
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(slotProps, {})),
    });
    // @ts-ignore
    [slotProps,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
});
const __VLS_export = {};
export default {};
