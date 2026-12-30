import { inject, useTemplateRef } from 'vue';
import { navigationMenuContextKey, } from './ghost-navigation-menu';
const { defineProps, defineSlots, defineExpose, } = {};
const __VLS_props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(navigationMenuContextKey);
if (!context) {
    throw new Error('GhostNavigationMenuList must be used inside GhostNavigationMenu');
}
const { orientation } = context;
// In the template, `role="list"` is written out because Safari drops the role of a
// list without markers.
const element = useTemplateRef('element');
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? null;
    },
});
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ref: "element",
        ...{ class: "ghost-navigation-menu-list" },
        role: "list",
        'data-part': "list",
        'data-orientation': (__VLS_unwrap(orientation, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-navigation-menu-list']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [orientation,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
