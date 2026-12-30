import { computed, toValue, } from 'vue';
import { useComposedText } from './use-composed-text';
import { useControllableState } from './use-controllable-state';
/**
 * Native text-like input bindings: string model, disabled/readonly/invalid/
 * required, and `data-part` / `data-state`. `defaultValue` on the root is the
 * form-reset seed, not a live prop.
 */
export function useGhostInput(options = {}) {
    // Captured once so later defaultValue writes cannot retarget form reset.
    const seed = toValue(options.defaultValue) ?? '';
    const value = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: seed,
        onChange: (next) => {
            options.onChange?.(next);
        },
    });
    const isDisabled = computed(() => Boolean(toValue(options.disabled)));
    const isReadonly = computed(() => Boolean(toValue(options.readonly)));
    const isInvalid = computed(() => Boolean(toValue(options.invalid)));
    const isRequired = computed(() => Boolean(toValue(options.required)));
    const composition = useComposedText({
        isField: (target) => target instanceof HTMLInputElement,
        model: () => value.value,
        onText(field) {
            // Native disabled/readonly already block typing; skip so scripted events
            // cannot bypass those states through the model.
            if (isDisabled.value || isReadonly.value)
                return false;
            value.value = field.value;
            return true;
        },
        skipDetached: true,
    });
    function applyFormReset() {
        composition.cancel();
        value.value = seed;
        const el = toValue(options.element);
        if (!el)
            return;
        const controlled = toValue(options.modelValue) !== undefined;
        if (!controlled) {
            if (el.value !== value.value) {
                el.value = value.value;
            }
            return;
        }
        composition.reconcileAfterFlush(el);
    }
    const rootProps = computed(() => ({
        class: 'ghost-input',
        type: toValue(options.type) ?? 'text',
        value: composition.composedText.value ?? value.value,
        defaultValue: seed,
        disabled: isDisabled.value || undefined,
        readonly: isReadonly.value || undefined,
        required: isRequired.value || undefined,
        'aria-invalid': isInvalid.value ? 'true' : undefined,
        'data-part': 'root',
        // Invalid wins so a disabled/readonly error stays stylable; native
        // disabled/readonly already cover unavailability.
        'data-state': isInvalid.value
            ? 'invalid'
            : isDisabled.value
                ? 'disabled'
                : isReadonly.value
                    ? 'readonly'
                    : undefined,
        onInput: composition.onInput,
        onCompositionstart: composition.onCompositionstart,
        onCompositionend: composition.onCompositionend,
        onBlur: composition.onCompositionend,
    }));
    return {
        value,
        isDisabled,
        isReadonly,
        isInvalid,
        isRequired,
        applyFormReset,
        rootProps,
    };
}
