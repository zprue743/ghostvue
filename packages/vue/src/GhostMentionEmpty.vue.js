import { computed, inject, onBeforeUnmount, onMounted, onUpdated, useTemplateRef, } from 'vue';
import { ghostMentionContextKey } from './ghost-mention';
const { defineProps, defineSlots, } = {};
const __VLS_props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostMentionContextKey);
if (!injected) {
    throw new Error('GhostMentionEmpty must be used inside GhostMention');
}
const context = injected;
const host = useTemplateRef('host');
const marker = Symbol('ghost-mention-empty');
const isShown = computed(() => !context.loading.value && context.options.size === 0);
// Without content there is no reason to open a list that has no options.
function register() {
    const element = host.value;
    if (element?.childElementCount || element?.textContent.trim()) {
        context.emptyParts.add(marker);
    }
    else {
        context.emptyParts.delete(marker);
    }
}
onMounted(register);
onUpdated(register);
onBeforeUnmount(() => {
    context.emptyParts.delete(marker);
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "host",
        ...{ class: "ghost-mention-empty" },
        'data-part': "empty",
    });
    const __VLS_0 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_0(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (__VLS_unwrap(isShown, {})), }, ...__VLS_directiveHookArgsRest(__VLS_0));
    /** @type {__VLS_StyleScopedClasses['ghost-mention-empty']} */ ;
    const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_2({});
    // @ts-ignore
    [isShown,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
});
const __VLS_export = {};
export default {};
