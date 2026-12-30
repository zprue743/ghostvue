import { computed, shallowRef, toRaw, toValue, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
/**
 * Controlled/uncontrolled state as a writable computed, matching `defineModel`
 * assignment and timing. Controlled iff `prop()` is not `undefined` (or was
 * previously defined when `allowControlledUndefined` is enabled).
 */
export function useControllableState(options) {
    const readProp = () => options.prop();
    const hadControlledProp = shallowRef(readProp() !== undefined);
    if (options.allowControlledUndefined) {
        watch(readProp, (value) => {
            if (value !== undefined) {
                hadControlledProp.value = true;
            }
        }, { flush: 'sync' });
    }
    const isControlled = computed(() => readProp() !== undefined ||
        (Boolean(options.allowControlledUndefined) && hadControlledProp.value));
    // Seed from the current prop when controlled so a later switch does not snap to default.
    // Vue's shallowRef overload uses IfAny on unconstrained generics.
    const internal = shallowRef(readSeed(readProp(), options));
    // Last value passed to `onChange` since the control mode last changed,
    // boxed so an `undefined` write is distinguishable from no write. Writes
    // made after the prop is defined but before the mode watch runs count too,
    // because a parent can apply several writes in one flush.
    let pendingChange;
    const currentValue = () => {
        const prop = readProp();
        if (prop !== undefined) {
            return prop;
        }
        if (options.allowControlledUndefined && hadControlledProp.value) {
            return undefined;
        }
        return internal.value;
    };
    watch(() => readProp(), (value) => {
        if (value !== undefined) {
            internal.value = value;
        }
    });
    // process.env.NODE_ENV stays replaceable in the library build; import.meta.env.DEV would be baked.
    if (process.env.NODE_ENV !== 'production') {
        watch(isControlled, (controlled, wasControlled) => {
            const proposed = pendingChange;
            pendingChange = undefined;
            if (controlled &&
                !wasControlled &&
                proposed !== undefined &&
                isSameWrite(readProp(), proposed.value)) {
                // The parent applied this state's own write: the `v-model` binding
                // existed from the start and only now carries a value, so the
                // consumer never switched modes.
                return;
            }
            const from = wasControlled ? 'controlled' : 'uncontrolled';
            const to = controlled ? 'controlled' : 'uncontrolled';
            logGhostCode('GHOST001', { from, to });
        });
    }
    return computed({
        get: currentValue,
        set(next) {
            if (Object.is(currentValue(), next)) {
                return;
            }
            if (!isControlled.value) {
                internal.value = next;
            }
            if (process.env.NODE_ENV !== 'production') {
                pendingChange = { value: next };
            }
            options.onChange?.(next);
        },
    });
}
/**
 * A `ref` returns an emitted array as a reactive proxy, and several roots emit
 * a copy of the array they keep, so arrays compare by their raw items.
 */
function isSameWrite(applied, written) {
    const a = toRaw(applied);
    const b = toRaw(written);
    if (!Array.isArray(a) || !Array.isArray(b))
        return Object.is(a, b);
    return (a.length === b.length &&
        a.every((item, index) => Object.is(toRaw(item), toRaw(b[index]))));
}
function readSeed(prop, options) {
    if (prop !== undefined) {
        return prop;
    }
    if (options.defaultValue === undefined) {
        return undefined;
    }
    return toValue(options.defaultValue);
}
