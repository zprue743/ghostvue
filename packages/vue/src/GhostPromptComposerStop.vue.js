import { inject, mergeProps, nextTick, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostPromptComposerContextKey, } from './ghost-prompt-composer';
import GhostButton from './GhostButton.vue';
import { createHeldKeyGuard } from './held-key-guard';
import { getActiveElement } from './use-auto-disclosure';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({ inheritAttrs: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostPromptComposerContextKey);
if (!injected) {
    throw new Error('GhostPromptComposerStop must be used inside GhostPromptComposer');
}
const { busy, input, messages, stop } = injected;
const isDisabled = injected.disabled;
const attrs = useAttrs();
const button = useTemplateRef('button');
const guardHeldKey = createHeldKeyGuard();
function handleClick(event) {
    // The later clicks of a multiple click ask for nothing new (P8).
    if (!event.defaultPrevented && event.detail <= 1)
        stop();
}
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
    return mergeProps(attrs, {
        class: 'ghost-prompt-composer-stop',
        'data-part': 'stop',
        ...(isDisabled.value ? { disabled: true } : {}),
        onClick: handleClick,
        onKeydown: guardHeldKey,
    });
}
/** Keeps the repeats of a key that went down on Stop out of the draft. */
function ignoreHeldKey(target) {
    function onKey(event) {
        if (event.type === 'keydown' && event.repeat) {
            event.preventDefault();
            return;
        }
        target.removeEventListener('keydown', onKey);
        target.removeEventListener('keyup', onKey);
    }
    target.addEventListener('keydown', onKey);
    target.addEventListener('keyup', onKey);
}
/**
 * Before Stop goes away: keyboard focus on it moves to the input. After a tap
 * or click it does not, so a phone's keyboard stays closed (P12).
 */
function handOverFocus() {
    if (!button.value?.element?.matches(':focus-visible'))
        return;
    void nextTick(() => {
        const target = input.value;
        if (!target)
            return;
        // Not when the app has moved focus itself. A shadow root reports none.
        const active = getActiveElement(target);
        if (active && active !== target.ownerDocument.body)
            return;
        target.focus();
        ignoreHeldKey(target);
    });
}
watch(busy, (value) => {
    if (!value)
        handOverFocus();
});
onBeforeUnmount(handOverFocus);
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
    __VLS_withDotValue(busy, {});
    __VLS_withDotValue(messages, {});
    if (busy.value) {
        const __VLS_0 = GhostButton || GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "button", ...(getBindings()), type: "button",
        }));
        const __VLS_2 = __VLS_1({
            ref: "button",
            ...(getBindings()),
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({});
        (messages.value.stop ?? 'Stop');
        // @ts-ignore
        [busy, messages,];
    }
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
