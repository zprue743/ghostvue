import { inject, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { ghostPromptComposerContextKey, } from './ghost-prompt-composer';
import GhostButton from './GhostButton.vue';
import { createHeldKeyGuard } from './held-key-guard';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({ inheritAttrs: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostPromptComposerContextKey);
if (!injected) {
    throw new Error('GhostPromptComposerSubmit must be used inside GhostPromptComposer');
}
const { canSend, canSubmit, messages } = injected;
const isDisabled = injected.disabled;
const attrs = useAttrs();
const button = useTemplateRef('button');
function handleClick(event) {
    // Before the form is asked to submit, so it does not validate either (P2).
    if (!canSubmit())
        event.preventDefault();
}
const guardHeldKey = createHeldKeyGuard();
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
    return mergeProps(attrs, {
        class: 'ghost-prompt-composer-submit',
        'data-part': 'submit',
        // Stays focusable, so sending does not drop focus (P12).
        'aria-disabled': isDisabled.value || canSend.value ? undefined : 'true',
        ...(isDisabled.value ? { disabled: true } : {}),
        onClick: handleClick,
        onKeydown: guardHeldKey,
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return button.value?.element ?? null;
    },
    focus(options) {
        button.value?.focus(options);
    },
    blur() {
        button.value?.blur();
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
    __VLS_withDotValue(messages, {});
    const __VLS_0 = GhostButton || GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "button", ...(getBindings()), type: "submit",
    }));
    const __VLS_2 = __VLS_1({
        ref: "button",
        ...(getBindings()),
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    (messages.value.send ?? 'Send');
    // @ts-ignore
    [messages,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
