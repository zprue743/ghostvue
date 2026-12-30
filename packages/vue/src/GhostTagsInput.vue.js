import { computed, inject, mergeProps, nextTick, ref, useAttrs, useTemplateRef, watch, watchPostEffect, } from 'vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { ghostFieldContextKey } from './ghost-field';
import { isImeComposing } from './is-ime-composing';
import { resolveTextDirection } from './text-direction';
import { useControllableState } from './use-controllable-state';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    defaultValue: () => [],
    delimiters: () => [],
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
});
const configMessages = useConfigMessages('tagsInput', () => props.messages);
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const field = inject(ghostFieldContextKey, null);
const root = useTemplateRef('root');
const listElement = useTemplateRef('list');
const element = useTemplateRef('element');
const defaultMessages = {
    required: 'Add at least one tag.',
    removeLabel: (value) => `Remove ${value}`,
    added: (values) => values.length === 1
        ? `${values[0] ?? ''} added.`
        : `${String(values.length)} tags added.`,
    removed: (value) => `${value} removed.`,
    duplicate: (value) => `${value} already exists.`,
};
function normalize(values = []) {
    const unique = new Set();
    for (const value of values) {
        const trimmed = value.trim();
        if (trimmed)
            unique.add(trimmed);
    }
    return [...unique];
}
const initial = normalize(props.defaultValue);
const model = useControllableState({
    prop: () => props.modelValue,
    defaultValue: initial,
    onChange: (next) => {
        emit('update:modelValue', [...next]);
    },
});
const tags = computed(() => normalize(model.value));
const editable = computed(() => !props.disabled && !props.readonly);
const draft = ref('');
const composing = ref(false);
const status = ref('');
const focusedTag = ref(null);
let draftVersion = 0;
let announcementVersion = 0;
let pending = false;
let resetVersion = 0;
function updateDraft(value) {
    draftVersion++;
    draft.value = value;
}
function handleInput(event) {
    const entry = element.value;
    if (!entry)
        return;
    // Android's on-screen keyboards report no usable key name, so a separator
    // they append shows only in the text. `onEntryKey` prevents this input for
    // keyboards that do name the key.
    if ('inputType' in event &&
        event.inputType === 'insertText' &&
        !event.isComposing &&
        entry.selectionStart === entry.value.length &&
        props.delimiters.some((delimiter) => entry.value === draft.value + delimiter)) {
        // The draft never held the separator, so Vue has nothing to patch.
        entry.value = draft.value;
        commit(draft.value.trim());
    }
    else {
        updateDraft(entry.value);
    }
}
function onCompositionEnd(event) {
    composing.value = false;
    handleInput(event);
}
function canEdit() {
    return (editable.value &&
        !composing.value &&
        !!element.value &&
        !element.value.matches(':disabled'));
}
function message(key) {
    return configMessages.value?.[key] ?? defaultMessages[key];
}
function removeLabel(value) {
    return (message('removeLabel')(value).trim() || defaultMessages.removeLabel(value));
}
async function announce(text) {
    const version = ++announcementVersion;
    // A repeated duplicate needs a DOM change to be announced a second time.
    if (text && status.value === text) {
        status.value = '';
        await nextTick();
    }
    if (version === announcementVersion)
        status.value = text;
}
watchPostEffect(() => {
    const missing = props.required && editable.value && tags.value.length === 0;
    element.value?.setCustomValidity(missing ? message('required').trim() || defaultMessages.required : '');
});
async function edit(change) {
    if (pending)
        return;
    pending = true;
    const previousTags = new Set(tags.value);
    const previousDraft = draftVersion;
    const previousReset = resetVersion;
    try {
        model.value =
            'added' in change
                ? [...tags.value, ...change.added]
                : tags.value.filter((tag) => tag !== change.removed);
        // Also without a parent value: an empty `v-model` can get one right now.
        await nextTick();
        if (resetVersion !== previousReset)
            return;
        // The rendered model is authoritative. A parent can reject, transform, or
        // reorder a proposal, so any tag that is new in the list counts.
        if ('added' in change) {
            const added = tags.value.filter((tag) => !previousTags.has(tag));
            if (!added.length)
                return;
            if (draftVersion === previousDraft)
                updateDraft('');
            void announce(message('added')(added));
        }
        else if (!tags.value.includes(change.removed)) {
            void announce(message('removed')(change.removed));
        }
    }
    finally {
        pending = false;
    }
}
function commit(value) {
    if (pending || !value)
        return;
    if (tags.value.includes(value)) {
        void announce(message('duplicate')(value));
    }
    else {
        void edit({ added: [value] });
    }
}
function remove(value) {
    if (canEdit() && tags.value.includes(value))
        void edit({ removed: value });
}
function isShortcut(event) {
    return (event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        isImeComposing(event));
}
function keys() {
    const rtl = resolveTextDirection(element.value) === 'rtl';
    return {
        towardTags: rtl ? 'ArrowRight' : 'ArrowLeft',
        towardEntry: rtl ? 'ArrowLeft' : 'ArrowRight',
    };
}
function tagButtons() {
    return Array.from(listElement.value?.querySelectorAll(':scope > [data-part="tag"] > button[data-part="remove"]') ?? []);
}
function focusTag(index) {
    tagButtons()[index]?.focus();
}
function onEntryKey(event) {
    if (!canEdit() ||
        isShortcut(event) ||
        !(event.currentTarget instanceof HTMLInputElement))
        return;
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    if (event.key === 'Enter') {
        const tag = value.trim();
        if (tag) {
            event.preventDefault();
            commit(tag);
        }
    }
    else if ((event.key === ',' || event.key === ';') &&
        props.delimiters.includes(event.key) &&
        selectionStart === value.length &&
        selectionEnd === value.length) {
        event.preventDefault();
        commit(value.trim());
    }
    else if (!event.shiftKey &&
        !value &&
        selectionStart === selectionEnd &&
        tags.value.length &&
        (event.key === 'Backspace' || event.key === keys().towardTags)) {
        event.preventDefault();
        focusTag(tags.value.length - 1);
    }
}
function handlePaste(event) {
    if (event.defaultPrevented ||
        !canEdit() ||
        !(event.currentTarget instanceof HTMLInputElement))
        return;
    const text = event.clipboardData?.getData('text');
    // A native text field would turn the line breaks of a pasted list into
    // spaces. One line that only ends with a break is a copied cell.
    if (!text ||
        (text.split(/[\r\n]/).filter((line) => line.trim()).length < 2 &&
            !props.delimiters.some((delimiter) => text.includes(delimiter))))
        return;
    event.preventDefault();
    if (pending)
        return;
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    const replacement = value.slice(0, selectionStart ?? value.length) +
        text +
        value.slice(selectionEnd ?? value.length);
    // Besides line breaks, this character class holds only the two literal
    // public delimiters.
    const tokens = normalize(replacement.split(new RegExp(`[\\r\\n${props.delimiters.join('')}]`)));
    const existing = new Set(tags.value);
    const added = tokens.filter((token) => !existing.has(token));
    if (added.length) {
        void edit({ added });
    }
    else {
        const duplicate = tokens.find((token) => existing.has(token));
        if (duplicate !== undefined)
            void announce(message('duplicate')(duplicate));
    }
}
function onRemoveKey(event, value, index) {
    if (!canEdit() || isShortcut(event) || event.shiftKey)
        return;
    const { towardTags, towardEntry } = keys();
    if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        remove(value);
    }
    else if (event.key === 'Home' || event.key === towardTags) {
        event.preventDefault();
        focusTag(event.key === 'Home' ? 0 : index - 1);
    }
    else if (event.key === 'End' || event.key === towardEntry) {
        event.preventDefault();
        if (event.key === 'End' || index === tags.value.length - 1) {
            element.value?.focus();
        }
        else {
            focusTag(index + 1);
        }
    }
}
function handleFocusout(event) {
    if (!(event.relatedTarget instanceof Node) ||
        !root.value?.contains(event.relatedTarget)) {
        focusedTag.value = null;
    }
}
watch([tags, editable], async ([, canRemove], [previousTags]) => {
    const entry = element.value;
    if (!entry)
        return;
    // Capture real focus before Vue removes or moves a keyed button. Wait for
    // the entire flush, including the focusout a browser may fire during removal.
    const doc = entry.ownerDocument;
    const active = doc.activeElement;
    const index = tagButtons().findIndex((button) => button === active);
    const value = previousTags[index];
    if (value === undefined)
        return;
    await nextTick();
    if (element.value !== entry || doc.activeElement !== doc.body)
        return;
    if (entry.matches(':disabled')) {
        focusedTag.value = null;
        return;
    }
    if (!canRemove || tags.value.length === 0) {
        entry.focus();
        return;
    }
    const nextIndex = tags.value.indexOf(value);
    focusTag(nextIndex === -1 ? Math.min(index, tags.value.length - 1) : nextIndex);
});
useNativeFormReset(() => element.value, (owner) => {
    if (element.value?.form !== owner)
        return;
    resetVersion++;
    updateDraft('');
    composing.value = false;
    void announce('');
    if (tags.value.length !== initial.length ||
        tags.value.some((value, index) => value !== initial[index])) {
        model.value = [...initial];
    }
});
function inputAttrs() {
    const rest = { ...attrs };
    delete rest.class;
    delete rest.style;
    delete rest['dir'];
    // Styling hooks of the themed wrapper belong on the root.
    delete rest['data-themed'];
    delete rest['data-size'];
    const describedBy = typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : '';
    const ids = [describedBy, field?.ariaDescribedBy.value]
        .filter(Boolean)
        .join(' ')
        .trim();
    return mergeProps(rest, {
        'aria-describedby': ids
            ? [...new Set(ids.split(/\s+/))].join(' ')
            : undefined,
        'aria-invalid': props.invalid ? true : rest['aria-invalid'],
        'aria-required': props.required && editable.value ? true : undefined,
        onInput: handleInput,
        onKeydown: onEntryKey,
        onPaste: handlePaste,
        onCompositionstart: () => {
            composing.value = true;
        },
        onCompositionend: onCompositionEnd,
    });
}
function formId() {
    return typeof attrs['form'] === 'string' ? attrs['form'] : undefined;
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus() {
        element.value?.focus();
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    defaultValue: () => [],
    delimiters: () => [],
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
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
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(tags, {});
    __VLS_withDotValue(focusedTag, {});
    __VLS_withDotValue(editable, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onFocusout: (handleFocusout) },
        ref: "root",
        ...{ class: "ghost-tags-input" },
        ...{ class: (attrs.value.class) },
        ...{ style: (attrs.value.style) },
        dir: (typeof attrs.value['dir'] === 'string' ? attrs.value['dir'] : undefined),
        'data-themed': (attrs.value['data-themed']),
        'data-size': (attrs.value['data-size']),
        'data-part': "root",
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
        'data-readonly': (__VLS_ctx.readonly ? '' : undefined),
        'data-invalid': (__VLS_ctx.invalid ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-tags-input']} */ ;
    if (tags.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ref: "list",
            'data-part': "list",
            role: "list",
        });
        const __VLS_0 = __VLS_tryAsConstant((tags.value));
        for (const [tag, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (tag),
                'data-part': "tag",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.tag);
            __VLS_2({
                value: (tag),
            });
            (tag);
            if (!__VLS_ctx.readonly) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onFocus: (...[$event]) => {
                            void $event;
                            if (!(tags.value.length))
                                throw 0;
                            if (!(!__VLS_ctx.readonly))
                                throw 0;
                            return (focusedTag.value = tag);
                            // @ts-ignore
                            [attrs, attrs, attrs, attrs, attrs, attrs, disabled, readonly, readonly, invalid, tags, tags, focusedTag,];
                        } },
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(tags.value.length))
                                throw 0;
                            if (!(!__VLS_ctx.readonly))
                                throw 0;
                            return (remove(tag));
                            // @ts-ignore
                            [];
                        } },
                    ...{ onKeydown: (...[$event]) => {
                            void $event;
                            if (!(tags.value.length))
                                throw 0;
                            if (!(!__VLS_ctx.readonly))
                                throw 0;
                            return (onRemoveKey($event, tag, index));
                            // @ts-ignore
                            [];
                        } },
                    type: "button",
                    'data-part': "remove",
                    disabled: (__VLS_ctx.disabled),
                    'aria-label': (removeLabel(tag)),
                    tabindex: (focusedTag.value === tag && editable.value ? 0 : -1),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'aria-hidden': "true",
                });
            }
            // @ts-ignore
            [disabled, focusedTag, editable,];
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...{ onFocus: (...[$event]) => {
                void $event;
                return (focusedTag.value = null);
                // @ts-ignore
                [focusedTag,];
            } },
        ref: "element",
        ...(inputAttrs()),
        'data-part': "input",
        type: "text",
        value: (__VLS_unwrap(draft, {})),
        disabled: (__VLS_ctx.disabled),
        readonly: (__VLS_ctx.readonly),
        tabindex: (!editable.value || focusedTag.value === null ? 0 : -1),
    });
    if (__VLS_ctx.name) {
        const __VLS_3 = __VLS_tryAsConstant((tags.value));
        for (const [tag] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                key: (tag),
                type: "hidden",
                name: (__VLS_ctx.name),
                form: (formId()),
                value: (tag),
                disabled: (__VLS_ctx.disabled),
            });
            // @ts-ignore
            [disabled, disabled, readonly, tags, focusedTag, editable, draft, name, name,];
        }
    }
    const __VLS_4 = GhostVisuallyHidden || GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_5 = __VLS_asFunctionalComponent1(__VLS_4, new __VLS_4({
        // @ts-ignore
        dataPart: "status", role: "status", 'aria-atomic': "true",
    }));
    const __VLS_6 = __VLS_5({
        dataPart: "status",
        role: "status",
        'aria-atomic': "true",
    }, ...__VLS_functionalComponentArgsRest(__VLS_5));
    var __VLS_7;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_7.slots);
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    // @ts-ignore
    [];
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
