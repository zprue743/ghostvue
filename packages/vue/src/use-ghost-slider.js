import { computed, nextTick, onScopeDispose, shallowRef, toValue, watch, } from 'vue';
import { isInDisabledFieldset } from './disabled-fieldset';
import { useControllableState } from './use-controllable-state';
import { useTextDirection } from './text-direction';
function resolveBounds(min, max) {
    const lo = min != null && Number.isFinite(min) ? min : 0;
    const hi = max != null && Number.isFinite(max) ? max : 100;
    if (lo <= hi)
        return { min: lo, max: hi };
    return { min: hi, max: lo };
}
function resolveStep(step) {
    if (step == null || !Number.isFinite(step) || step <= 0)
        return 1;
    return step;
}
/** Decimal places in the shortest decimal form of `value`. */
function decimalPlaces(value) {
    const [mantissa = '', exponent = '0'] = String(value).split('e');
    const fraction = mantissa.split('.')[1] ?? '';
    return Math.max(0, fraction.length - Number(exponent));
}
/**
 * Removes floating-point noise such as `0.30000000000000004` from a point on
 * the step grid. A sum of `min` and whole steps has no more decimals than those
 * two, so rounding to that many keeps every digit before the decimal point: a
 * fixed count of significant digits would drop single units from integers as
 * large as millisecond timestamps. An operand with more than 12 decimals is
 * itself a computed value (`1 / 3`, `0.1 + 0.2`) whose decimals are noise, so
 * it falls back to 12 significant digits.
 */
function roundToGrid(value, min, step) {
    const places = Math.max(decimalPlaces(min), decimalPlaces(step));
    return Number(places > 12 ? value.toPrecision(12) : value.toFixed(places));
}
function snapValue(value, min, max, step) {
    const clamped = Math.min(max, Math.max(min, value));
    const steps = Math.round((clamped - min) / step);
    const snapped = min + steps * step;
    // Floating-point guard: clamp again after arithmetic.
    return Math.min(max, Math.max(min, roundToGrid(snapped, min, step)));
}
function valuesEqual(a, b) {
    if (typeof a === 'number' && typeof b === 'number')
        return Object.is(a, b);
    if (Array.isArray(a) && Array.isArray(b)) {
        return (a.length === b.length &&
            a.every((entry, index) => Object.is(entry, b[index])));
    }
    return false;
}
function defaultForRange(min, max, range) {
    return range ? [min, max] : min;
}
function normalizeSeed(seed, range, min, max, step) {
    if (seed == null)
        return defaultForRange(min, max, range);
    if (range) {
        const lowRaw = Array.isArray(seed) ? Number(seed[0]) : min;
        const highRaw = Array.isArray(seed)
            ? Number(seed[1])
            : typeof seed === 'number'
                ? seed
                : max;
        const low = snapValue(lowRaw, min, max, step);
        const high = snapValue(highRaw, min, max, step);
        return [Math.min(low, high), Math.max(low, high)];
    }
    const single = Array.isArray(seed) ? Number(seed[0]) : Number(seed);
    return snapValue(single, min, max, step);
}
/**
 * APG slider semantics, stepping, range invariants, and form hidden inputs.
 */
export function useGhostSlider(options = {}) {
    const isRange = computed(() => Boolean(toValue(options.range)));
    const bounds = computed(() => resolveBounds(toValue(options.min), toValue(options.max)));
    const step = computed(() => resolveStep(toValue(options.step)));
    const isDisabled = computed(() => Boolean(toValue(options.disabled)));
    const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
    const formId = computed(() => {
        const form = toValue(options.form);
        return form ?? undefined;
    });
    const resetBaseline = normalizeSeed(toValue(options.defaultValue), isRange.value, bounds.value.min, bounds.value.max, step.value);
    const rawModel = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: resetBaseline,
        onChange: (next) => {
            options.onChange?.(next);
        },
    });
    const value = computed({
        get() {
            const current = rawModel.value;
            return normalizeModel(current, isRange.value, bounds.value, step.value);
        },
        set(next) {
            const normalized = normalizeModel(next, isRange.value, bounds.value, step.value);
            if (valuesEqual(value.value, normalized))
                return;
            rawModel.value = normalized;
        },
    });
    watch([isRange, bounds, step], () => {
        const normalized = normalizeModel(value.value, isRange.value, bounds.value, step.value);
        if (!valuesEqual(value.value, normalized)) {
            value.value = normalized;
        }
    });
    /** The whole model after moving one thumb, snapped and kept in order. */
    function valueWithThumb(index, rawNext) {
        const { min, max } = bounds.value;
        const snapped = snapValue(rawNext, min, max, step.value);
        if (!isRange.value)
            return snapped;
        const [low, high] = value.value;
        return index === 0
            ? [Math.min(snapped, high), high]
            : [low, Math.max(snapped, low)];
    }
    // False until mount, so server markup in a disabled fieldset hydrates.
    const inDisabledFieldset = shallowRef(false);
    /**
     * The thumbs are not form controls, so a disabled fieldset does not disable
     * them, and the slot may hold other form controls, so no input speaks for the
     * slider. Reads the fieldsets again: a slider can move into one unobserved.
     */
    function ignoresInput() {
        inDisabledFieldset.value = isInDisabledFieldset(toValue(options.root));
        return isDisabled.value || inDisabledFieldset.value;
    }
    function setThumbValue(index, rawNext) {
        if (isDisabled.value)
            return;
        value.value = valueWithThumb(index, rawNext);
    }
    /**
     * The change a person is making. `heldBy` has the key or the pointers that
     * keep it going, `asked` tells whether it requested an update. `from` is
     * unknown after a form reset, until the next request.
     */
    let change;
    function holdChange(holder) {
        change ??= { from: value.value, heldBy: new Set(), asked: false };
        change.heldBy.add(holder);
    }
    function requestValue(next) {
        if (valuesEqual(value.value, next))
            return;
        if (change) {
            change.from ??= value.value;
            change.asked = true;
        }
        value.value = next;
    }
    function releaseChange(holder) {
        if (change?.heldBy.delete(holder) && change.heldBy.size === 0)
            endChange();
    }
    function endChange() {
        const from = change?.asked ? change.from : undefined;
        change = undefined;
        if (from === undefined)
            return;
        // A controlled value is only known once the parent has rendered.
        void nextTick(() => {
            if (disposed || valuesEqual(from, value.value))
                return;
            options.onCommit?.(value.value);
        });
    }
    watch(() => isDisabled.value || inDisabledFieldset.value, (disabled) => {
        if (disabled)
            endChange();
    });
    let disposed = false;
    onScopeDispose(() => {
        disposed = true;
    });
    function largeStep() {
        const { min, max } = bounds.value;
        const span = max - min;
        if (span <= 0)
            return step.value;
        return Math.max(step.value * 10, span / 10);
    }
    // The root has no `dir` prop: a `dir` attribute falls through to the element.
    const { dir, read: readDirection } = useTextDirection(options.root, undefined, { attribute: 'disabled', read: ignoresInput });
    function movementForKey(key) {
        switch (key) {
            case 'Home':
                return 'min';
            case 'End':
                return 'max';
            case 'PageUp':
                return largeStep();
            case 'PageDown':
                return -largeStep();
            case 'ArrowUp':
                return step.value;
            case 'ArrowDown':
                return -step.value;
            case 'ArrowRight':
            case 'ArrowLeft':
                return (key === 'ArrowRight') === (readDirection() !== 'rtl')
                    ? step.value
                    : -step.value;
            default:
                return undefined;
        }
    }
    function onThumbKeydown(index, event) {
        // Alt, Control and Meta combinations are browser and system shortcuts.
        if (ignoresInput() ||
            event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey) {
            return;
        }
        const move = movementForKey(event.key);
        if (move === undefined)
            return;
        event.preventDefault();
        const next = valueWithThumb(index, typeof move === 'string'
            ? bounds.value[move]
            : thumbValueAt(index) + move);
        // Only the first key holds a change: it ends when that key comes up.
        if (!change && !valuesEqual(value.value, next))
            holdChange(event.key);
        requestValue(next);
    }
    function onThumbBlur() {
        for (const holder of change?.heldBy ?? []) {
            if (typeof holder === 'string')
                releaseChange(holder);
        }
    }
    function thumbValueAt(index) {
        if (!isRange.value)
            return value.value;
        const tuple = value.value;
        return index === 0 ? tuple[0] : tuple[1];
    }
    function thumbAriaBounds(index) {
        const { min, max } = bounds.value;
        if (!isRange.value)
            return { min, max };
        const tuple = value.value;
        if (index === 0)
            return { min, max: tuple[1] };
        return { min: tuple[0], max };
    }
    function percentForThumb(index) {
        const { min, max } = bounds.value;
        const span = max - min;
        if (span <= 0)
            return 0;
        return ((thumbValueAt(index) - min) / span) * 100;
    }
    function thumbStyle(index) {
        const percent = percentForThumb(index);
        const translateX = dir.value === 'rtl' ? '50%' : '-50%';
        if (orientation.value === 'vertical') {
            return {
                position: 'absolute',
                insetBlockEnd: `${String(percent)}%`,
                insetInlineStart: '50%',
                transform: `translate(${translateX}, 50%)`,
            };
        }
        return {
            position: 'absolute',
            insetInlineStart: `${String(percent)}%`,
            insetBlockStart: '50%',
            transform: `translate(${translateX}, -50%)`,
        };
    }
    function rangeFillStyle() {
        const { min, max } = bounds.value;
        const span = max - min;
        if (span <= 0) {
            return { display: 'none' };
        }
        if (!isRange.value) {
            const end = percentForThumb(0);
            if (orientation.value === 'vertical') {
                return {
                    position: 'absolute',
                    insetInline: '0',
                    insetBlockEnd: '0',
                    blockSize: `${String(end)}%`,
                };
            }
            return {
                position: 'absolute',
                insetBlock: '0',
                insetInlineStart: '0',
                inlineSize: `${String(end)}%`,
            };
        }
        const [low, high] = value.value;
        const start = ((low - min) / span) * 100;
        const end = ((high - min) / span) * 100;
        const size = end - start;
        if (orientation.value === 'vertical') {
            return {
                position: 'absolute',
                insetInline: '0',
                insetBlockEnd: `${String(start)}%`,
                blockSize: `${String(size)}%`,
            };
        }
        return {
            position: 'absolute',
            insetBlock: '0',
            insetInlineStart: `${String(start)}%`,
            inlineSize: `${String(size)}%`,
        };
    }
    function positionFromPointer(clientX, clientY) {
        const root = toValue(options.root);
        if (!root)
            return bounds.value.min;
        const track = root.querySelector('[data-part="track"]');
        if (!(track instanceof HTMLElement))
            return bounds.value.min;
        const rect = track.getBoundingClientRect();
        const { min, max } = bounds.value;
        const span = max - min;
        if (span <= 0)
            return min;
        let ratio;
        if (orientation.value === 'vertical') {
            const usable = Math.max(rect.height, 1);
            ratio = 1 - (clientY - rect.top) / usable;
        }
        else {
            const dir = readDirection();
            const usable = Math.max(rect.width, 1);
            const fromStart = (clientX - rect.left) / usable;
            ratio = dir === 'rtl' ? 1 - fromStart : fromStart;
        }
        return snapValue(min + ratio * span, min, max, step.value);
    }
    function thumbElement(index) {
        const root = toValue(options.root);
        if (!root)
            return null;
        return root.querySelector(`[data-part="thumb"][data-thumb-index="${String(index)}"]`);
    }
    function startPointerDrag(index, event, captureTarget) {
        if (ignoresInput() || event.button !== 0)
            return;
        const fromEvent = event.currentTarget;
        const target = captureTarget ??
            (fromEvent instanceof HTMLElement ? fromEvent : undefined);
        if (!target)
            return;
        // Blocks the implicit focus too, so focus moves by hand below.
        event.preventDefault();
        if (typeof target.setPointerCapture === 'function') {
            target.setPointerCapture(event.pointerId);
        }
        focusThumb(index);
        // Thumbs that share a value: the first other value the pointer reaches picks
        // the one that can go there. Until then nothing moves.
        let stacked = isRange.value && thumbValueAt(0) === thumbValueAt(1)
            ? thumbValueAt(0)
            : undefined;
        // A controlled value stays the same until the parent's update renders, and
        // for good when the parent declines it. Comparing with the last request
        // keeps pointer jitter within one step from repeating it.
        let requested;
        const moveTo = ({ clientX, clientY }) => {
            if (ignoresInput())
                return;
            holdChange(event.pointerId);
            const position = positionFromPointer(clientX, clientY);
            if (stacked !== undefined) {
                if (position === stacked)
                    return;
                index = position > stacked ? 1 : 0;
                stacked = undefined;
                focusThumb(index);
            }
            const next = valueWithThumb(index, position);
            if (requested !== undefined && valuesEqual(requested, next))
                return;
            requested = next;
            requestValue(next);
        };
        const onUp = () => {
            target.removeEventListener('pointermove', moveTo);
            target.removeEventListener('pointerup', onUp);
            target.removeEventListener('pointercancel', onUp);
            releaseChange(event.pointerId);
            if (typeof target.releasePointerCapture === 'function') {
                try {
                    target.releasePointerCapture(event.pointerId);
                }
                catch {
                    // Already released.
                }
            }
        };
        target.addEventListener('pointermove', moveTo);
        target.addEventListener('pointerup', onUp);
        target.addEventListener('pointercancel', onUp);
        moveTo(event);
    }
    function onTrackPointerDown(event) {
        if (ignoresInput() || event.button !== 0)
            return;
        const next = positionFromPointer(event.clientX, event.clientY);
        const index = (() => {
            if (!isRange.value)
                return 0;
            const [low, high] = value.value;
            return Math.abs(next - low) <= Math.abs(next - high) ? 0 : 1;
        })();
        const thumb = thumbElement(index);
        if (thumb) {
            // Starting the drag also applies the pressed position. Setting it here
            // too would emit the same update twice.
            startPointerDrag(index, event, thumb);
        }
        else {
            holdChange(event.pointerId);
            requestValue(valueWithThumb(index, next));
            releaseChange(event.pointerId);
        }
    }
    const rootProps = computed(() => ({
        class: 'ghost-slider',
        'data-part': 'root',
        'data-orientation': orientation.value,
    }));
    const trackProps = computed(() => ({
        'data-part': 'track',
        'aria-hidden': 'true',
        onPointerdown: onTrackPointerDown,
    }));
    const rangeProps = computed(() => ({
        'data-part': 'range',
        'aria-hidden': 'true',
        // The fill is a sibling painted over the track. Presses must fall through
        // to the track, with or without a theme.
        style: { ...rangeFillStyle(), pointerEvents: 'none' },
    }));
    const thumbProps = computed(() => {
        const count = isRange.value ? 2 : 1;
        const thumbsDisabled = isDisabled.value || inDisabledFieldset.value;
        const items = [];
        for (let index = 0; index < count; index += 1) {
            const thumbIndex = index;
            const aria = thumbAriaBounds(thumbIndex);
            const customText = toValue(options.valueText);
            const thumbLabel = toValue(options.label);
            const labelledBy = toValue(options.ariaLabelledby);
            const endLabelIds = toValue(options.rangeEndLabelIds);
            const resolvedMessages = toValue(options.messages);
            const minimumText = resolvedMessages?.minimum ?? 'minimum';
            const maximumText = resolvedMessages?.maximum ?? 'maximum';
            const thumbAccessibleName = thumbLabel && isRange.value
                ? thumbIndex === 0
                    ? resolvedMessages?.formatMinimumLabel
                        ? resolvedMessages.formatMinimumLabel(thumbLabel)
                        : `${thumbLabel} ${minimumText}`
                    : resolvedMessages?.formatMaximumLabel
                        ? resolvedMessages.formatMaximumLabel(thumbLabel)
                        : `${thumbLabel} ${maximumText}`
                : thumbLabel;
            const thumbLabelledBy = labelledBy && isRange.value && endLabelIds
                ? thumbIndex === 0
                    ? `${labelledBy} ${endLabelIds.minimum}`
                    : `${labelledBy} ${endLabelIds.maximum}`
                : labelledBy;
            const formatted = options.formatValue?.(thumbValueAt(thumbIndex));
            items.push({
                'data-part': 'thumb',
                'data-thumb-index': thumbIndex === 0 ? '0' : '1',
                role: 'slider',
                tabindex: thumbsDisabled ? -1 : 0,
                'aria-valuemin': String(aria.min),
                'aria-valuemax': String(aria.max),
                'aria-valuenow': String(thumbValueAt(thumbIndex)),
                'aria-valuetext': (isRange.value ? undefined : customText) ??
                    (formatted === '' ? undefined : formatted),
                // Name and value text are separate: valuetext never substitutes for a name.
                'aria-labelledby': thumbLabelledBy,
                'aria-label': thumbLabelledBy == null ? thumbAccessibleName : undefined,
                'aria-disabled': thumbsDisabled ? 'true' : undefined,
                'aria-orientation': orientation.value === 'vertical' ? 'vertical' : undefined,
                style: thumbStyle(thumbIndex),
                onKeydown: (event) => {
                    onThumbKeydown(thumbIndex, event);
                },
                onKeyup: (event) => {
                    releaseChange(event.key);
                },
                onBlur: onThumbBlur,
                onPointerdown: (event) => {
                    startPointerDrag(thumbIndex, event);
                },
            });
        }
        return items;
    });
    const inputProps = computed(() => {
        const name = toValue(options.name);
        const nameMax = toValue(options.nameMax);
        const disabled = isDisabled.value || undefined;
        if (!isRange.value) {
            return [
                {
                    type: 'hidden',
                    name: name ?? undefined,
                    value: String(value.value),
                    form: formId.value,
                    disabled,
                },
            ];
        }
        const [low, high] = value.value;
        return [
            {
                type: 'hidden',
                name: name ?? undefined,
                value: String(low),
                form: formId.value,
                disabled,
            },
            {
                type: 'hidden',
                name: nameMax ?? undefined,
                value: String(high),
                form: formId.value,
                disabled,
            },
        ];
    });
    function applyFormReset() {
        // A reset undoes a change in progress. Moving on starts from the value the
        // parent has accepted by then, which need not be the baseline.
        if (change) {
            change.asked = false;
            change.from = undefined;
        }
        value.value = resetBaseline;
    }
    function focusThumb(index = 0) {
        const root = toValue(options.root);
        if (!root)
            return;
        const target = root.querySelector(`[data-part="thumb"][data-thumb-index="${String(index)}"]`);
        target?.focus();
    }
    function blurActiveThumb() {
        const root = toValue(options.root);
        const active = document.activeElement;
        if (root && active instanceof HTMLElement && root.contains(active)) {
            active.blur();
        }
    }
    return {
        value,
        isRange,
        isDisabled,
        orientation,
        dir,
        bounds,
        step,
        rootProps,
        trackProps,
        rangeProps,
        thumbProps,
        inputProps,
        setThumbValue,
        applyFormReset,
        focusThumb,
        blurActiveThumb,
    };
}
function normalizeModel(current, range, bounds, step) {
    const { min, max } = bounds;
    if (!range) {
        const single = Array.isArray(current) ? Number(current[0]) : Number(current);
        return snapValue(single, min, max, step);
    }
    const lowRaw = Array.isArray(current) ? Number(current[0]) : Number(current);
    const highRaw = Array.isArray(current) ? Number(current[1]) : max;
    const low = snapValue(lowRaw, min, max, step);
    const high = snapValue(highRaw, min, max, step);
    return [Math.min(low, high), Math.max(low, high)];
}
