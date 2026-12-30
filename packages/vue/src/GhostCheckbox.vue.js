import { computed, inject, mergeProps, nextTick, onBeforeUnmount, onMounted, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { ghostCheckboxGroupContextKey } from './ghost-checkbox-group';
import { useGhostCheckbox } from './use-ghost-checkbox';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
// Attributes are merged by hand below so one non-HTML key can be dropped.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: false,
    indeterminate: false,
    disabled: false,
});
const emit = defineEmits();
const element = useTemplateRef('element');
const attrs = useAttrs();
const group = inject(ghostCheckboxGroupContextKey, null);
const memberValue = computed(() => group && typeof attrs['value'] === 'string' ? attrs['value'] : null);
const isMember = computed(() => memberValue.value !== null);
const { isChecked, isIndeterminate, rootProps, applyFormReset } = useGhostCheckbox({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    indeterminate: () => props.indeterminate,
    disabled: () => props.disabled,
    element,
    onChange: (value) => {
        emit('update:modelValue', value);
    },
});
const resolvedChecked = computed(() => group && memberValue.value !== null
    ? group.isSelected(memberValue.value)
    : isChecked.value);
const resolvedDisabled = computed(() => group && memberValue.value !== null
    ? props.disabled || group.disabled.value
    : props.disabled);
const resolvedDataState = computed(() => isIndeterminate.value
    ? 'indeterminate'
    : resolvedChecked.value
        ? 'checked'
        : undefined);
function restoreMemberDom(input) {
    if (!input.isConnected) {
        return;
    }
    if (input.checked !== resolvedChecked.value) {
        input.checked = resolvedChecked.value;
    }
    if (input.indeterminate !== isIndeterminate.value) {
        input.indeterminate = isIndeterminate.value;
    }
}
function onMemberChange(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) ||
        resolvedDisabled.value ||
        !group ||
        memberValue.value === null) {
        return;
    }
    group.setSelected(memberValue.value, input.checked);
    void nextTick(() => {
        restoreMemberDom(input);
    });
}
if (process.env.NODE_ENV !== 'production') {
    let warnedModel = false;
    let warnedDefault = false;
    let warnedForm = false;
    let lastWarnedNameKey = '';
    watch([
        isMember,
        memberValue,
        () => props.modelValue,
        () => props.defaultValue,
        () => attrs['form'],
        () => attrs['name'],
        () => group?.name.value,
    ], ([member, value, modelProp, defaultProp, formAttr, itemName, groupName,]) => {
        if (!member || value === null) {
            return;
        }
        if (!warnedModel && modelProp !== undefined) {
            warnedModel = true;
            logGhostCode('GHOST016', { value, prop: 'modelValue' });
        }
        if (!warnedDefault && defaultProp) {
            warnedDefault = true;
            logGhostCode('GHOST016', { value, prop: 'defaultValue' });
        }
        if (!warnedForm && formAttr !== undefined && formAttr !== false) {
            warnedForm = true;
            logGhostCode('GHOST015', { target: 'a GhostCheckbox member' });
        }
        if (groupName !== undefined &&
            typeof itemName === 'string' &&
            itemName !== groupName) {
            const key = `${value}\0${itemName}\0${groupName}`;
            if (key !== lastWarnedNameKey) {
                lastWarnedNameKey = key;
                logGhostCode('GHOST017', { value, itemName, groupName });
            }
        }
    }, { immediate: true });
}
const memberId = Symbol('ghost-checkbox-member');
let registered = false;
function syncMemberRegistration() {
    if (!group) {
        return;
    }
    if (isMember.value && memberValue.value !== null) {
        if (!registered) {
            group.registerMember(memberId, memberValue.value, props.disabled, () => element.value, () => {
                if (element.value) {
                    restoreMemberDom(element.value);
                }
            });
            registered = true;
        }
        else {
            group.updateMember(memberId, memberValue.value, props.disabled);
        }
    }
    else if (registered) {
        group.unregisterMember(memberId);
        registered = false;
    }
}
onMounted(() => {
    syncMemberRegistration();
    const input = element.value;
    if (!input) {
        return;
    }
    if (isMember.value) {
        restoreMemberDom(input);
    }
    else if (input.checked !== isChecked.value) {
        input.checked = isChecked.value;
    }
});
watch([isMember, memberValue, () => props.disabled], () => {
    if (registered || element.value) {
        syncMemberRegistration();
    }
});
onBeforeUnmount(() => {
    if (group && registered && element.value) {
        group.notifyMemberBeforeUnmount(memberId, element.value);
    }
});
onUnmounted(() => {
    if (group && registered) {
        group.unregisterMember(memberId);
        registered = false;
    }
});
/*
 * Native attributes and listeners still fall through, merged after the root
 * props exactly as Vue's automatic fallthrough would (class and style join,
 * listeners chain). `invalid` (from GhostFieldControl) is always dropped;
 * group members also drop `form` so submission and reset stay bound to the
 * group's ancestor form.
 */
const inputProps = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'invalid')
            continue;
        if (isMember.value && key === 'form')
            continue;
        rest[key] = value;
    }
    if (isMember.value) {
        const groupName = group?.name.value;
        if (groupName !== undefined) {
            rest['name'] = groupName;
        }
        const base = {
            class: 'ghost-checkbox',
            type: 'checkbox',
            checked: resolvedChecked.value,
            disabled: resolvedDisabled.value || undefined,
            'data-part': 'root',
            'data-state': resolvedDataState.value,
            onChange: onMemberChange,
        };
        return mergeProps(base, rest);
    }
    const base = { ...rootProps.value };
    return mergeProps(base, rest);
});
useNativeFormReset(() => element.value, () => {
    if (!isMember.value) {
        applyFormReset();
    }
});
// `indeterminate` is a DOM property, not an HTML attribute. Re-apply after
// `:checked` updates because some engines clear the property when `checked` is set.
watch([element, isIndeterminate, resolvedChecked], () => {
    const input = element.value;
    if (!input)
        return;
    input.indeterminate = isIndeterminate.value;
}, { flush: 'post' });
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
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: false,
    indeterminate: false,
    disabled: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "element",
        ...(__VLS_unwrap(inputProps, {})),
    });
    // @ts-ignore
    [inputProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
export default {};
