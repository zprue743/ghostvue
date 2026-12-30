import { computed, mergeProps, useAttrs } from 'vue';
const { defineProps, defineSlots, defineOptions, } = {};
/*
 * The anchor that GhostCitation gives GhostHoverCardTrigger as its host, with
 * and without a preview. One component in both states keeps the element, and
 * its focus, when a title arrives late. Internal.
 *
 * `linkAttrs` hold the consumer's attributes and listeners. They skip the
 * trigger, which ignores listeners while it is disabled. Consumer listeners run
 * first, so `preventDefault()` in one still stops the preview.
 */
defineOptions({ inheritAttrs: false });
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const merged = computed(() => {
    const fromTrigger = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'disabled')
            continue;
        // Without a preview nothing may say there is one. The trigger's listeners
        // stay: they do nothing while it is disabled.
        if (props.hasPreview || key.startsWith('on'))
            fromTrigger[key] = value;
    }
    return mergeProps(props.linkAttrs, fromTrigger);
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...(__VLS_unwrap(merged, {})),
        'data-part': "root",
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [merged,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
});
const __VLS_export = {};
export default {};
