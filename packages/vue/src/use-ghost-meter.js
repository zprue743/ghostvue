import { computed, toValue, unref, watch } from 'vue';
import { logGhostCode } from './dev-codes';
function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}
/**
 * The rules of the native `<meter>` for its three thresholds:
 * https://html.spec.whatwg.org/multipage/form-elements.html#the-meter-element
 * A value on a threshold belongs to the better of its two parts.
 */
function resolveLevel(value, low, high, optimum) {
    if (optimum < low) {
        if (value <= low)
            return 'optimum';
        return value <= high ? 'suboptimum' : 'critical';
    }
    if (optimum > high) {
        if (value >= high)
            return 'optimum';
        return value >= low ? 'suboptimum' : 'critical';
    }
    return value >= low && value <= high ? 'optimum' : 'suboptimum';
}
/**
 * A measurement inside a known range, with the semantics of `role="meter"`.
 * Use it when the app draws its own shape, or needs the level for the text
 * beside a `GhostMeter`.
 */
export function useGhostMeter(options) {
    /** A threshold that is not a finite number counts as omitted. */
    function threshold(name) {
        const value = toValue(options[name]);
        return Number.isFinite(value) ? value : undefined;
    }
    const context = computed(() => {
        const value = toValue(options.value);
        const min = toValue(options.min) ?? 0;
        const max = toValue(options.max) ?? 100;
        // Not `0`: that would report a measurement nobody made.
        if (![value, min, max].every(Number.isFinite) || max <= min)
            return null;
        const givenLow = threshold('low');
        const givenHigh = threshold('high');
        const low = clamp(givenLow ?? min, min, max);
        const high = clamp(givenHigh ?? max, low, max);
        const optimum = clamp(threshold('optimum') ?? (min + max) / 2, min, max);
        const measured = clamp(value, min, max);
        return {
            value,
            min,
            max,
            percent: ((measured - min) / (max - min)) * 100,
            level: givenLow === undefined && givenHigh === undefined
                ? null
                : resolveLevel(measured, low, high, optimum),
        };
    });
    const valueText = computed(() => {
        if (!context.value)
            return undefined;
        const custom = unref(options.valueText);
        const text = typeof custom === 'function' ? custom(context.value) : custom;
        if (text)
            return text;
        return `${String(Math.round(context.value.percent))}%`;
    });
    const rootProps = computed(() => {
        const measured = context.value;
        const shared = { class: 'ghost-meter', 'data-part': 'root' };
        if (!measured) {
            return {
                ...shared,
                'data-state': 'unknown',
                'data-level': undefined,
                role: undefined,
                'aria-valuemin': undefined,
                'aria-valuemax': undefined,
                'aria-valuenow': undefined,
                'aria-valuetext': undefined,
                // The app's name would sit on an element without a role.
                'aria-hidden': 'true',
            };
        }
        const { value, min, max, level } = measured;
        return {
            ...shared,
            'data-state': undefined,
            'data-level': level ?? undefined,
            role: 'meter',
            'aria-valuemin': String(min),
            'aria-valuemax': String(max),
            'aria-valuenow': String(clamp(value, min, max)),
            'aria-valuetext': valueText.value,
        };
    });
    const indicatorProps = computed(() => ({
        'data-part': 'indicator',
        style: { inlineSize: `${String(context.value?.percent ?? 0)}%` },
    }));
    if (process.env.NODE_ENV !== 'production') {
        watch(() => {
            const problems = ['value', 'min', 'max', 'low', 'high', 'optimum'].flatMap((name) => {
                const given = toValue(options[name]);
                const omitted = given === undefined && name !== 'value';
                return omitted || Number.isFinite(given)
                    ? []
                    : [`${name} is ${String(given)}`];
            });
            if (problems.length === 0 && !context.value) {
                problems.push('max is not above min');
            }
            return problems.join(', ');
        }, (problems) => {
            if (problems)
                logGhostCode('GHOST211', { problems });
        }, { immediate: true });
    }
    return { rootProps, indicatorProps, context };
}
