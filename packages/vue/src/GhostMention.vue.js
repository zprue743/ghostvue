import { provide } from 'vue';
import { ghostMentionContextKey, } from './ghost-mention';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
import { useMentionController } from './use-mention-controller';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
// Renders its slot and a live region, so attributes have nowhere to go.
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostMention', 'GhostMentionInput or GhostMentionContent');
}
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    triggers: undefined,
    loading: false,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const mention = useMentionController(props, {
    update(value) {
        emit('update:modelValue', value);
    },
    search(search) {
        emit('search', search);
    },
    select(selection) {
        emit('select', selection);
    },
});
const { announcement, dismiss, field, match, open } = mention;
provide(ghostMentionContextKey, mention);
let __VLS_exposed;
defineExpose({
    get element() {
        return field.value;
    },
    focus(options) {
        field.value?.focus(options);
    },
    blur() {
        field.value?.blur();
    },
    close: dismiss,
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    triggers: undefined,
    loading: false,
    messages: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(match, {});
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        open: (__VLS_unwrap(open, {})),
        trigger: (match.value?.char),
        query: (match.value?.query ?? ''),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-visually-hidden" },
        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        'aria-live': "polite",
        'aria-atomic': "true",
        'data-part': "announcer",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-visually-hidden']} */ ;
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [open, match, match, visuallyHiddenStyle, announcement,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
