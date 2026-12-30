import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch, } from 'vue';
import { warnUnnamedButton } from './button-name-diagnostic';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { useConfigMessages } from './ghost-config-provider';
import { useGhostClipboard } from './use-ghost-clipboard';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * A button and its status element as two roots (docs/components/
 * copy-button-spec.md, C2): inside the button the status text would become
 * part of the button's name, and a wrapper element would take the button's
 * place in a flex or grid layout.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    disabled: false,
    copiedDuration: 2000,
    messages: () => ({}),
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
// With two roots Vue gives neither the consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs();
const element = useTemplateRef('element');
const configMessages = useConfigMessages('copyButton', () => props.messages);
const { state, announcement, liveRegionProps, copy, reset } = useGhostClipboard({
    copiedDuration: () => props.copiedDuration,
    messages: () => configMessages.value,
});
// Outdates the event of an older write, as useGhostClipboard does for its state.
let latestRequest = 0;
function retire() {
    latestRequest += 1;
    reset();
}
// Runs in the caller's task up to the write, so the write starts inside the
// user gesture. An error from a `text` function rejects.
async function write() {
    if (props.disabled)
        return false;
    // Also when `text` throws: an older write must not report after that.
    retire();
    const request = latestRequest;
    const text = typeof props.text === 'function' ? props.text() : props.text;
    const ok = await copy(text);
    if (request === latestRequest)
        emit('copySettled', { text, ok });
    return ok;
}
// A button reused for another record must not say "Copied" about a value
// nobody copied. A new function is not a new text: inline arrows change on
// every parent render.
watch(() => typeof props.text === 'string' && props.text, retire);
onBeforeUnmount(retire);
if (process.env.NODE_ENV !== 'production') {
    onMounted(async () => {
        // As in GhostButton: a parent may add the name from its own mounted hook.
        await nextTick();
        await nextTick();
        if (element.value)
            warnUnnamedButton(element.value);
    });
}
function handleClick(event) {
    // Consumer listeners come first in the merged handler, so they can cancel.
    // Vue reports the rejection of a promise that a handler returns.
    return event.defaultPrevented ? undefined : write();
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
    copy: write,
});
const __VLS_defaults = {
    disabled: false,
    copiedDuration: 2000,
    messages: () => ({}),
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
    __VLS_withDotValue(configMessages, {});
    __VLS_withDotValue(announcement, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (handleClick) },
        ref: "element",
        ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }),
        type: "button",
        ...{ class: "ghost-copy-button" },
        'data-part': "button",
        'data-state': (__VLS_unwrap(state, {})),
        disabled: (__VLS_ctx.disabled),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-copy-button']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        state: (__VLS_unwrap(state, {})),
    });
    (configMessages.value?.copy ?? 'Copy');
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...(__VLS_unwrap(liveRegionProps, {})),
        ...{ class: "ghost-copy-button-status" },
        'data-part': "status",
        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-copy-button-status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        key: (announcement.value.key),
    });
    (announcement.value.text);
    // @ts-ignore
    [$attrs, scopeAttrs, state, state, disabled, configMessages, liveRegionProps, visuallyHiddenStyle, announcement, announcement,];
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
