import {} from 'vue';
import { isEmptyChildren } from './vnode-content';
const { defineSlots, } = {};
const slots = defineSlots();
function hasContent() {
    const nodes = slots.default?.();
    return nodes !== undefined && !isEmptyChildren(nodes);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    if (hasContent()) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "footer",
        });
        const __VLS_1 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_1({});
    }
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({});
const __VLS_export = {};
export default {};
