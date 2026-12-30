import { computed, inject, provide } from 'vue';
import { ghostAccordionContextKey, ghostAccordionItemContextKey, } from './ghost-accordion';
import GhostCollapsible from './GhostCollapsible.vue';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    disabled: false,
});
const context = inject(ghostAccordionContextKey);
if (!context) {
    throw new Error('GhostAccordionItem must be used inside GhostAccordion');
}
const accordionContext = context;
const isDisabled = computed(() => props.disabled ||
    accordionContext.disabled.value ||
    accordionContext.isItemDisabled(props.value));
const isOpen = computed(() => accordionContext.isItemOpen(props.value));
function onOpenChange(open) {
    accordionContext.setItemOpen(props.value, open);
}
provide(ghostAccordionItemContextKey, {
    value: props.value,
    disabled: computed(() => props.disabled),
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const __VLS_defaults = {
    disabled: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-accordion-item" },
        'data-ghost-accordion-value': (__VLS_ctx.value),
        'data-part': "item",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-accordion-item']} */ ;
    const __VLS_0 = GhostCollapsible || GhostCollapsible;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(isOpen, {})), disabled: (__VLS_unwrap(isDisabled, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(isOpen, {})),
        disabled: (__VLS_unwrap(isDisabled, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:open'} */
        'onUpdate:open': (onOpenChange),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_9({});
    // @ts-ignore
    [value, isOpen, isDisabled,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
