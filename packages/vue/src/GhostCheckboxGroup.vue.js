import { computed, mergeProps, nextTick, onBeforeUnmount, provide, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { ghostCheckboxGroupContextKey, } from './ghost-checkbox-group';
import { resolvePopoverHtmlElement } from './ghost-popover';
import { trackReactiveReads } from './track-reactive-reads';
import { useGhostCheckboxGroup } from './use-ghost-checkbox-group';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: () => [],
        name: undefined,
        disabled: false,
        invalid: false,
        as: 'fieldset',
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const rootElement = computed(() => resolvePopoverHtmlElement(hostRef.value));
    if (process.env.NODE_ENV !== 'production') {
        let warnedForm = false;
        watch(() => attrs['form'], (formAttr) => {
            if (!warnedForm && formAttr !== undefined && formAttr !== false) {
                warnedForm = true;
                logGhostCode('GHOST015', { target: 'GhostCheckboxGroup' });
            }
        }, { immediate: true });
    }
    const group = useGhostCheckboxGroup({
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        name: () => props.name,
        disabled: () => props.disabled,
        invalid: () => props.invalid,
        onValueChange: (next) => {
            emit('update:modelValue', next);
        },
    });
    useNativeFormReset(() => rootElement.value, group.applyFormReset);
    function compareDomOrder(left, right) {
        if (left === right) {
            return 0;
        }
        const position = left.compareDocumentPosition(right);
        if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
            return -1;
        }
        if (position & Node.DOCUMENT_POSITION_PRECEDING) {
            return 1;
        }
        return 0;
    }
    function getOrderedMemberRecords() {
        trackReactiveReads(group.registryVersion);
        const connected = [];
        for (const record of group._members.values()) {
            const el = record.getElement();
            if (el?.isConnected) {
                connected.push({ record, element: el });
            }
        }
        connected.sort((left, right) => compareDomOrder(left.element, right.element));
        return connected.map((entry) => entry.record);
    }
    let isGroupUnmounting = false;
    let pendingFocusRestore = null;
    onBeforeUnmount(() => {
        isGroupUnmounting = true;
        pendingFocusRestore = null;
    });
    function notifyMemberBeforeUnmount(_id, input) {
        if (isGroupUnmounting || !input.isConnected) {
            return;
        }
        const doc = input.ownerDocument;
        if (doc.activeElement !== input) {
            return;
        }
        const ordered = getOrderedMemberRecords()
            .map((record) => record.getElement())
            .filter((el) => Boolean(el?.isConnected));
        const index = ordered.indexOf(input);
        if (index === -1) {
            return;
        }
        const alreadyScheduled = pendingFocusRestore !== null;
        pendingFocusRestore = {
            after: ordered.slice(index + 1),
            before: ordered.slice(0, index).reverse(),
            doc,
        };
        if (!alreadyScheduled) {
            // Wait for Vue to finish patching this flush so newly unmounted members
            // are detached and consumer-driven focus changes take precedence.
            void nextTick(() => {
                const pending = pendingFocusRestore;
                pendingFocusRestore = null;
                if (!pending || isGroupUnmounting) {
                    return;
                }
                const root = rootElement.value;
                if (!root || !root.isConnected || group.disabled.value) {
                    return;
                }
                if (pending.doc.activeElement !== pending.doc.body &&
                    pending.doc.activeElement !== null) {
                    return;
                }
                const isEnabledMemberInput = (el) => {
                    if (!el.isConnected || el.disabled || !root.contains(el)) {
                        return false;
                    }
                    for (const record of group._members.values()) {
                        if (record.getElement() === el) {
                            return !record.disabled;
                        }
                    }
                    return false;
                };
                const target = pending.after.find(isEnabledMemberInput) ??
                    pending.before.find(isEnabledMemberInput);
                target?.focus();
            });
        }
    }
    const internalContext = {
        selectedValues: group.selectedValues,
        name: group.name,
        disabled: group.disabled,
        invalid: group.invalid,
        isSelected: group.isSelected,
        setSelected: group._setSelectedMember,
        toggle: group._toggleMember,
        registerMember: group.registerMember,
        updateMember: group.updateMember,
        unregisterMember: group.unregisterMember,
        restoreAllMemberDom: group.restoreAllMemberDom,
        applyFormReset: group.applyFormReset,
        registryVersion: group.registryVersion,
        members: group._members,
        notifyMemberBeforeUnmount,
    };
    provide(ghostCheckboxGroupContextKey, internalContext);
    const isFieldset = computed(() => props.as === 'fieldset');
    const rootBindings = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            // Drop `aria-invalid` (controlled by `invalid`), `required` (no group-level
            // native required), and `form` (unsupported external form association).
            if (key === 'aria-invalid' || key === 'required' || key === 'form') {
                continue;
            }
            rest[key] = value;
        }
        const dataState = props.invalid
            ? 'invalid'
            : props.disabled
                ? 'disabled'
                : undefined;
        const base = {
            class: 'ghost-checkbox-group',
            'data-part': 'root',
            'data-ghost-checkbox-group': '',
            'data-state': dataState,
            'aria-invalid': props.invalid ? 'true' : undefined,
        };
        if (isFieldset.value) {
            base['disabled'] = props.disabled || undefined;
        }
        else {
            base['role'] = 'group';
        }
        return mergeProps(base, rest);
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return rootElement.value;
        },
        focus(options) {
            if (group.disabled.value) {
                return;
            }
            const ordered = getOrderedMemberRecords();
            const enabled = ordered.filter((record) => {
                if (record.disabled) {
                    return false;
                }
                const el = record.getElement();
                return Boolean(el && !el.disabled);
            });
            const target = enabled.find((record) => group.isSelected(record.value)) ?? enabled[0];
            target?.getElement()?.focus(options);
        },
        blur() {
            const root = rootElement.value;
            if (!root) {
                return;
            }
            const active = root.ownerDocument.activeElement;
            if (!(active instanceof HTMLElement) || !root.contains(active)) {
                return;
            }
            for (const record of group._members.values()) {
                if (record.getElement() === active) {
                    active.blur();
                    return;
                }
            }
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: () => [],
        name: undefined,
        disabled: false,
        invalid: false,
        as: 'fieldset',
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
        const __VLS_0 = (__VLS_ctx.as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...(__VLS_unwrap(rootBindings, {})),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...(__VLS_unwrap(rootBindings, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_5;
        var __VLS_3;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_9({});
        // @ts-ignore
        [as, rootBindings,];
        var __VLS_6 = __VLS_5;
        // @ts-ignore
        [];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
