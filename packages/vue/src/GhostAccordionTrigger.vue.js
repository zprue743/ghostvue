import { computed, inject, useTemplateRef } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { ghostAccordionContextKey, ghostAccordionItemContextKey, } from './ghost-accordion';
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button' } = __VLS_props;
    const accordionContext = inject(ghostAccordionContextKey);
    if (!accordionContext) {
        throw new Error('GhostAccordionTrigger must be used inside GhostAccordion');
    }
    const itemContext = inject(ghostAccordionItemContextKey);
    if (!itemContext) {
        throw new Error('GhostAccordionTrigger must be used inside GhostAccordionItem');
    }
    // The heading is the root, so Vue gives the consumer's `<style scoped>` id
    // only to it, while `class` lands on the button inside. Copying the id onto
    // the button lets a scoped rule on that class match, as the content parts do.
    // The heading keeps its own copy: removing it would change existing markup.
    const consumerScopeAttrs = useConsumerScopeAttrs();
    const innerRef = useTemplateRef('inner');
    const headingTag = computed(() => `h${String(accordionContext.headingLevel.value)}`);
    const expansionLocked = computed(() => accordionContext.type.value === 'single' &&
        !accordionContext.collapsible.value &&
        accordionContext.isItemOpen(itemContext.value) &&
        !itemContext.disabled.value &&
        !accordionContext.disabled.value);
    const lockedTriggerAttrs = computed(() => expansionLocked.value ? { 'aria-disabled': 'true' } : {});
    let __VLS_exposed;
    defineExpose({
        get element() {
            return innerRef.value?.element ?? null;
        },
        focus(options) {
            innerRef.value?.focus(options);
        },
        blur() {
            innerRef.value?.blur();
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
        const __VLS_0 = (__VLS_unwrap(headingTag, {}));
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ class: "ghost-accordion-header" }, dataPart: "header",
        }));
        const __VLS_2 = __VLS_1({
            ...{ class: "ghost-accordion-header" },
            dataPart: "header",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        /** @type {__VLS_StyleScopedClasses['ghost-accordion-header']} */ ;
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_6 = GhostCollapsibleTrigger || GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ref: "inner", ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(consumerScopeAttrs, {})(), ...__VLS_unwrap(lockedTriggerAttrs, {}) }), as: (as),
        }));
        const __VLS_8 = __VLS_7({
            ref: "inner",
            ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(consumerScopeAttrs, {})(), ...__VLS_unwrap(lockedTriggerAttrs, {}) }),
            as: (as),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [headingTag, $attrs, consumerScopeAttrs, lockedTriggerAttrs,];
        // @ts-ignore
        [];
        var __VLS_13 = __VLS_12;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
