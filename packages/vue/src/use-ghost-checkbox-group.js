import { computed, nextTick, shallowRef, toValue } from 'vue';
import { logGhostCode } from './dev-codes';
import { useControllableState } from './use-controllable-state';
function arraysEqual(left, right) {
    if (left.length !== right.length) {
        return false;
    }
    for (let index = 0; index < left.length; index += 1) {
        if (left[index] !== right[index]) {
            return false;
        }
    }
    return true;
}
/**
 * Selection state, member registry, and native form-reset baseline for
 * {@link GhostCheckboxGroup}. Does not install a provide/inject context.
 */
export function useGhostCheckboxGroup(options = {}) {
    // Shallow-copied once at setup so later consumer mutations or prop writes
    // cannot alter the initial uncontrolled seed or form-reset baseline.
    const resetBaseline = [
        ...(toValue(options.defaultValue) ?? []),
    ];
    const selectedValues = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => [...resetBaseline],
        onChange: (next) => {
            options.onValueChange?.([...next]);
        },
    });
    const name = computed(() => toValue(options.name));
    const disabled = computed(() => Boolean(toValue(options.disabled)));
    const invalid = computed(() => Boolean(toValue(options.invalid)));
    const members = new Map();
    const registryVersion = shallowRef(0);
    function warnIfDuplicateValue(id, value) {
        if (process.env.NODE_ENV === 'production') {
            return;
        }
        for (const [otherId, record] of members) {
            if (otherId !== id && record.value === value) {
                logGhostCode('GHOST018', { value });
                return;
            }
        }
    }
    function registerMember(id, value, memberDisabled, getElement, restoreDom) {
        warnIfDuplicateValue(id, value);
        members.set(id, {
            value,
            disabled: memberDisabled,
            getElement,
            restoreDom,
        });
        registryVersion.value += 1;
    }
    function updateMember(id, value, memberDisabled) {
        const existing = members.get(id);
        if (!existing) {
            return;
        }
        if (existing.value !== value) {
            warnIfDuplicateValue(id, value);
        }
        if (existing.value === value && existing.disabled === memberDisabled) {
            return;
        }
        existing.value = value;
        existing.disabled = memberDisabled;
        registryVersion.value += 1;
    }
    function unregisterMember(id) {
        if (members.delete(id)) {
            registryVersion.value += 1;
        }
    }
    function isSelected(value) {
        return selectedValues.value.includes(value);
    }
    function setSelected(value, checked) {
        if (disabled.value) {
            return;
        }
        const current = selectedValues.value;
        const next = checked
            ? current.includes(value)
                ? [...current]
                : [...current, value]
            : current.filter((entry) => entry !== value);
        selectedValues.value = next;
    }
    function toggle(value) {
        setSelected(value, !isSelected(value));
    }
    function restoreAllMemberDom() {
        for (const record of members.values()) {
            record.restoreDom();
        }
    }
    function applyFormReset() {
        if (!arraysEqual(selectedValues.value, resetBaseline)) {
            selectedValues.value = [...resetBaseline];
        }
        const controlled = toValue(options.modelValue) !== undefined;
        if (!controlled) {
            restoreAllMemberDom();
            return;
        }
        void nextTick(() => {
            restoreAllMemberDom();
        });
    }
    return {
        selectedValues,
        name,
        disabled,
        invalid,
        isSelected,
        setSelected,
        toggle,
        registerMember,
        updateMember,
        unregisterMember,
        restoreAllMemberDom,
        applyFormReset,
        registryVersion,
        _members: members,
        _setSelectedMember: (value, checked) => {
            setSelected(value, checked);
        },
        _toggleMember: (value) => {
            toggle(value);
        },
    };
}
