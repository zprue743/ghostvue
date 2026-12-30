import { computed, nextTick, onBeforeUnmount, onDeactivated, ref, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { defaultGhostEditableMessages, } from './ghost-editable';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { isImeComposing } from './is-ime-composing';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    editing: undefined,
    defaultEditing: false,
    commitOn: 'blur',
    placeholder: undefined,
    validate: undefined,
    invalid: false,
    disabled: false,
    readonly: false,
    name: undefined,
    form: undefined,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const root = useTemplateRef('root');
const trigger = useTemplateRef('trigger');
const input = useTemplateRef('input');
const editableId = useGhostId('ghost-editable');
// Captured once, so a later defaultValue does not move the reset baseline.
const resetValue = props.defaultValue;
const value = useControllableState({
    prop: () => props.modelValue,
    defaultValue: resetValue,
    onChange: (next) => {
        emit('update:modelValue', next);
    },
});
const editing = useControllableState({
    prop: () => props.editing,
    defaultValue: props.defaultEditing,
    onChange: (next) => {
        emit('update:editing', next);
    },
});
const isLocked = computed(() => props.disabled || props.readonly);
const isOpen = computed(() => editing.value && !isLocked.value);
const configMessages = useConfigMessages('editable', () => props.messages);
const text = computed(() => ({
    ...defaultGhostEditableMessages,
    ...configMessages.value,
}));
const draft = ref(value.value);
/** The committed value that the draft started from. */
let base = value.value;
/** False once the edit ended, so the blur that closing causes does nothing. */
let isActive = isOpen.value;
const error = shallowRef();
const status = shallowRef('');
let statusTimer;
function announce(message) {
    clearTimeout(statusTimer);
    // Emptied first, so the same message is announced again.
    status.value = '';
    void nextTick(() => {
        status.value = message;
        // A heading around the control must not keep the message in its name.
        statusTimer = setTimeout(() => {
            status.value = '';
        }, 3000);
    });
}
const hasFocus = () => root.value?.contains(root.value.ownerDocument.activeElement) === true;
function start() {
    isActive = true;
    base = value.value;
    draft.value = base;
    error.value = undefined;
}
function focusField() {
    input.value?.focus();
    input.value?.select();
}
/** Leaves edit mode once. The caller handles what happens to the draft. */
function close(returnFocus) {
    isActive = false;
    error.value = undefined;
    editing.value = false;
    void nextTick(() => {
        if (isOpen.value) {
            // The parent keeps the field open, so the current value is the new draft.
            if (!isActive)
                start();
        }
        else if (returnFocus) {
            // A disabled button takes no focus, and plain text has none.
            ;
            (isLocked.value ? root.value : trigger.value)?.focus();
        }
    });
}
function save(returnFocus) {
    isActive = false;
    value.value = draft.value;
    close(returnFocus);
}
function discard(reason, returnFocus = hasFocus()) {
    if (!isActive)
        return;
    const lost = draft.value;
    close(returnFocus);
    if (lost !== value.value)
        emit('cancel', { reason, draft: lost });
}
function commit(returnFocus = hasFocus()) {
    if (!isActive)
        return true;
    const message = props.validate?.(draft.value);
    if (message) {
        error.value = message;
        announce(message);
        return false;
    }
    save(returnFocus);
    return true;
}
/** The control goes away, which counts as leaving the field. */
function leave() {
    if (!isActive)
        return;
    if (props.commitOn === 'blur' && !props.validate?.(draft.value))
        save(false);
    else
        discard('closed', false);
}
function handleInput(event) {
    draft.value = event.target.value;
    error.value = undefined;
}
function handleBlur(event) {
    if (props.commitOn !== 'blur')
        return;
    // The field stays the active element when only the window loses focus.
    const field = event.target;
    if (field.getRootNode().activeElement !== field)
        commit(false);
}
function handleEditKeydown(event) {
    if (isImeComposing(event))
        return;
    if (event.key === 'Escape') {
        event.preventDefault();
        discard('user', true);
    }
    else if (event.key === 'Enter' && event.target === input.value) {
        event.preventDefault();
        // The press that opened the field can still be held.
        if (!event.repeat)
            commit(true);
    }
}
function handleTriggerKeydown(event) {
    // The press that committed can still be held, and would open the field again.
    if (event.key === 'Enter' && event.repeat)
        event.preventDefault();
}
// One watcher, so a parent that closes the field and changes the value together
// has closed it.
watch([isOpen, value], ([open, next], [wasOpen]) => {
    if (open !== wasOpen) {
        if (open) {
            start();
            void nextTick(focusField);
        }
        else
            discard('closed');
    }
    else if (isActive && next !== base) {
        if (draft.value === base) {
            base = next;
            draft.value = next;
            return;
        }
        if (draft.value !== next)
            announce(text.value.changedElsewhere(props.label));
        discard('changed');
    }
});
onBeforeUnmount(() => {
    clearTimeout(statusTimer);
    leave();
});
onDeactivated(leave);
useNativeFormReset(() => root.value?.querySelector('input[type="hidden"]') ??
    trigger.value ??
    input.value ??
    root.value, () => {
    discard('closed');
    value.value = resetValue;
});
const isEmpty = computed(() => value.value.trim() === '');
const joinIds = (...ids) => ids.filter(Boolean).join(' ') || undefined;
/** `class`, `style` and `data-*` go to the root, and the rest to the control. */
function splitAttrs() {
    const rootAttrs = {};
    const fieldAttrs = {};
    for (const [name, attribute] of Object.entries(attrs)) {
        if (name === 'class' || name === 'style' || name.startsWith('data-'))
            rootAttrs[name] = attribute;
        // A display with a value cannot be left out, so required has no meaning.
        else if (!/^(id|required|aria-required|aria-describedby)$/.test(name))
            fieldAttrs[name] = attribute;
    }
    return {
        root: rootAttrs,
        field: fieldAttrs,
        id: attrs['id'],
        describedBy: attrs['aria-describedby'],
    };
}
let __VLS_exposed;
defineExpose({
    get element() {
        return input.value ?? trigger.value;
    },
    focus(options) {
        ;
        (input.value ?? trigger.value)?.focus(options);
    },
    edit() {
        if (!isLocked.value)
            editing.value = true;
    },
    commit: () => commit(),
    cancel() {
        discard('user');
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    editing: undefined,
    defaultEditing: false,
    commitOn: 'blur',
    placeholder: undefined,
    validate: undefined,
    invalid: false,
    disabled: false,
    readonly: false,
    name: undefined,
    form: undefined,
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
    __VLS_withDotValue(isOpen, {});
    __VLS_withDotValue(isEmpty, {});
    __VLS_withDotValue(error, {});
    __VLS_withDotValue(isLocked, {});
    __VLS_withDotValue(text, {});
    __VLS_withDotValue(editing, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ref: "root",
        ...(splitAttrs().root),
        ...{ class: "ghost-editable" },
        'data-part': "root",
        'data-state': (isOpen.value ? 'editing' : 'display'),
        'data-empty': (isEmpty.value ? '' : undefined),
        'data-invalid': (__VLS_ctx.invalid || error.value ? '' : undefined),
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
        'data-readonly': (__VLS_ctx.readonly ? '' : undefined),
        tabindex: (isLocked.value ? -1 : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-editable']} */ ;
    if (isOpen.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ...{ onInput: (handleInput) },
            ...{ onBlur: (handleBlur) },
            ...{ onKeydown: (handleEditKeydown) },
            id: (splitAttrs().id ?? `${__VLS_unwrap(editableId, {})}-input`),
            ref: "input",
            enterkeyhint: "done",
            ...(splitAttrs().field),
            type: "text",
            'data-part': "input",
            value: (__VLS_unwrap(draft, {})),
            placeholder: (__VLS_ctx.placeholder),
            'aria-label': (__VLS_ctx.label),
            'aria-invalid': (__VLS_ctx.invalid || error.value ? 'true' : __VLS_ctx.$attrs['aria-invalid']),
            'aria-describedby': (__VLS_unwrap(joinIds, {})(error.value && `${__VLS_unwrap(editableId, {})}-error`, splitAttrs().describedBy)),
        });
        if (__VLS_ctx.commitOn === 'action') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(isOpen.value))
                            throw 0;
                        if (!(__VLS_ctx.commitOn === 'action'))
                            throw 0;
                        return (commit(true));
                        // @ts-ignore
                        [isOpen, isOpen, isEmpty, invalid, invalid, error, error, error, disabled, readonly, isLocked, editableId, editableId, draft, placeholder, label, $attrs, joinIds, commitOn,];
                    } },
                ...{ onKeydown: (handleEditKeydown) },
                type: "button",
                'data-part': "save",
            });
            (text.value.save);
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(isOpen.value))
                            throw 0;
                        if (!(__VLS_ctx.commitOn === 'action'))
                            throw 0;
                        return (discard('user', true));
                        // @ts-ignore
                        [text,];
                    } },
                ...{ onKeydown: (handleEditKeydown) },
                type: "button",
                'data-part': "cancel",
            });
            (text.value.cancel);
        }
        if (error.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(editableId, {})}-error`),
                'data-part': "error",
            });
            (error.value);
        }
    }
    else {
        if (!__VLS_ctx.readonly || __VLS_ctx.disabled) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(isOpen.value))
                            throw 0;
                        if (!(!__VLS_ctx.readonly || __VLS_ctx.disabled))
                            throw 0;
                        return (editing.value = true);
                        // @ts-ignore
                        [error, error, disabled, readonly, editableId, text, editing,];
                    } },
                ...{ onKeydown: (handleTriggerKeydown) },
                id: (splitAttrs().id ?? `${__VLS_unwrap(editableId, {})}-trigger`),
                ref: "trigger",
                type: "button",
                'data-part': "trigger",
                disabled: (__VLS_ctx.disabled),
                'aria-labelledby': (`${__VLS_unwrap(editableId, {})}-display`),
                'aria-describedby': (__VLS_unwrap(joinIds, {})(`${__VLS_unwrap(editableId, {})}-edit`, splitAttrs().describedBy)),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(editableId, {})}-display`),
                'data-part': "display",
            });
            if (!isEmpty.value) {
                const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.display);
                __VLS_1({
                    value: (__VLS_unwrap(value, {})),
                });
                (__VLS_unwrap(value, {}));
            }
            else {
                (__VLS_ctx.placeholder || __VLS_ctx.label);
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (splitAttrs().id),
                'data-part': "display",
                'aria-describedby': (splitAttrs().describedBy),
            });
            if (!isEmpty.value) {
                const __VLS_3 = __VLS_asFunctionalSlot(__VLS_slots.display);
                __VLS_3({
                    value: (__VLS_unwrap(value, {})),
                });
                (__VLS_unwrap(value, {}));
            }
            else {
                (__VLS_ctx.placeholder);
            }
        }
        if (!__VLS_ctx.readonly || __VLS_ctx.disabled) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(editableId, {})}-edit`),
                hidden: true,
            });
            (text.value.edit(__VLS_ctx.label));
        }
    }
    const __VLS_4 = GhostVisuallyHidden || GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_5 = __VLS_asFunctionalComponent1(__VLS_4, new __VLS_4({
        // @ts-ignore
        role: "status",
    }));
    const __VLS_6 = __VLS_5({
        role: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_5));
    var __VLS_7;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_7.slots);
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [isEmpty, isEmpty, disabled, disabled, readonly, editableId, editableId, editableId, editableId, editableId, placeholder, placeholder, label, label, joinIds, text, value, value, value, value, status,];
    if (__VLS_ctx.name || __VLS_ctx.form) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "hidden",
            name: (__VLS_ctx.name),
            form: (__VLS_ctx.form),
            value: (__VLS_unwrap(value, {})),
            disabled: (__VLS_ctx.disabled),
        });
    }
    // @ts-ignore
    [disabled, value, name, name, form, form,];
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
