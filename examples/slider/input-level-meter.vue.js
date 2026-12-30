import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { GhostButton, GhostSlider } from '@ghostvue/themes';
/** One sample every 50 ms: 20 samples per second. */
const SAMPLE_INTERVAL_MS = 50;
/** Largest fluctuation the test source adds around the slider level. */
const FLUCTUATION = 6;
/*
 * Hysteresis: a quiet input must reach 30 to count as a signal, and a signal
 * must drop below 15 to count as quiet again. The gap is wider than the
 * source's ±6 fluctuation, so an input that stays near one level never flips
 * the status (or the polite announcement) back and forth.
 */
const SIGNAL_ON = 30;
const SIGNAL_OFF = 15;
const statusText = {
    quiet: 'Quiet',
    signal: 'Signal detected',
};
function nextStatus(previous, level) {
    if (previous === 'quiet')
        return level >= SIGNAL_ON ? 'signal' : 'quiet';
    return level < SIGNAL_OFF ? 'quiet' : 'signal';
}
/*
 * Seeded fluctuation (mulberry32) instead of Math.random, so every run, test,
 * and screenshot sees the same sequence of samples for the same inputs.
 */
function seededFluctuation(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        return (unit * 2 - 1) * FLUCTUATION;
    };
}
/*
 * The app supplies the samples. Here a test source turns the slider level
 * into a sample stream; a real app would forward readings from its own audio
 * pipeline through the same subscribe/unsubscribe shape. Subscribing emits
 * the current level at once, so a view that comes back on screen does not
 * wait a sample period for its first reading.
 */
function createTestSignal(level, seed) {
    const fluctuate = seededFluctuation(seed);
    return {
        subscribe(listener) {
            const emit = () => {
                const sample = Math.round(level() + fluctuate());
                listener(Math.min(100, Math.max(0, sample)));
            };
            emit();
            const timer = setInterval(emit, SAMPLE_INTERVAL_MS);
            return () => {
                clearInterval(timer);
            };
        },
    };
}
const sourceLevel = ref(64);
const source = createTestSignal(() => sourceLevel.value, 0x5eed);
/*
 * The first paint comes from the slider default, not from a sample, so the
 * server render and the hydrated client agree on the level and status.
 */
const initialStatus = sourceLevel.value >= SIGNAL_ON ? 'signal' : 'quiet';
const reading = shallowRef({
    level: sourceLevel.value,
    status: initialStatus,
});
const paused = ref(false);
const meter = ref(null);
/*
 * The live input and its status keep updating while the view is paused, so
 * Resume can show the current input at once. They are plain variables: only
 * `reading` drives the template, at most once per animation frame.
 */
let liveLevel = reading.value.level;
let liveStatus = reading.value.status;
let frame;
let unsubscribe;
let pageVisible = true;
let onScreen = true;
let reducedMotion = false;
let releaseListeners;
const readingText = computed(() => {
    const status = statusText[reading.value.status];
    return paused.value ? `Paused: ${status}` : status;
});
const valueText = computed(() => {
    const status = statusText[reading.value.status].toLowerCase();
    const level = `${String(reading.value.level)}%`;
    return paused.value ? `${level}, ${status}, paused` : `${level}, ${status}`;
});
/*
 * Reduced motion, or `--ghost-motion-intensity: 0` on any ancestor, keeps
 * the bar still: it moves only when the status changes. Intensity is read
 * from the meter's computed style so a subtree setting applies here too.
 */
function keepsStill() {
    if (reducedMotion)
        return true;
    if (!meter.value)
        return false;
    const intensity = Number.parseFloat(getComputedStyle(meter.value).getPropertyValue('--ghost-motion-intensity'));
    return intensity === 0;
}
function paint() {
    frame = undefined;
    reading.value = { level: liveLevel, status: liveStatus };
}
function cancelPaint() {
    if (frame === undefined)
        return;
    cancelAnimationFrame(frame);
    frame = undefined;
}
function onSample(level) {
    const status = nextStatus(liveStatus, level);
    const changed = status !== liveStatus;
    liveLevel = level;
    liveStatus = status;
    if (paused.value)
        return;
    if (!changed && keepsStill())
        return;
    // Coalesce samples: several can arrive between frames, one paint wins.
    frame ??= requestAnimationFrame(paint);
}
/*
 * Offscreen or in a hidden tab nobody can read the meter, so the sample
 * subscription and any pending paint are released and restored on return.
 * This is separate from `paused`, which only the user changes.
 */
function syncSubscription() {
    const active = pageVisible && onScreen;
    if (active && !unsubscribe) {
        unsubscribe = source.subscribe(onSample);
    }
    else if (!active && unsubscribe) {
        unsubscribe();
        unsubscribe = undefined;
        cancelPaint();
    }
}
function togglePause() {
    if (paused.value) {
        paused.value = false;
        // Show the current input immediately rather than on the next sample.
        cancelPaint();
        paint();
    }
    else {
        // Drop a paint that is already queued so the held reading is the one
        // on screen when Pause was pressed.
        cancelPaint();
        paused.value = true;
    }
}
// Browser APIs are read only after mount, so server markup never depends on
// them and hydration starts from the same reading.
onMounted(() => {
    const cleanups = [];
    const onVisibility = () => {
        pageVisible = document.visibilityState !== 'hidden';
        syncSubscription();
    };
    pageVisible = document.visibilityState !== 'hidden';
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() => {
        document.removeEventListener('visibilitychange', onVisibility);
    });
    if (typeof window.matchMedia === 'function') {
        const query = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMotion = () => {
            reducedMotion = query.matches;
        };
        reducedMotion = query.matches;
        query.addEventListener('change', onMotion);
        cleanups.push(() => {
            query.removeEventListener('change', onMotion);
        });
    }
    if (typeof IntersectionObserver === 'function' && meter.value) {
        // Wait for the first intersection report before sampling.
        onScreen = false;
        const observer = new IntersectionObserver((entries) => {
            const entry = entries.at(-1);
            if (!entry)
                return;
            onScreen = entry.isIntersecting;
            syncSubscription();
        });
        observer.observe(meter.value);
        cleanups.push(() => {
            observer.disconnect();
        });
    }
    releaseListeners = () => {
        for (const cleanup of cleanups)
            cleanup();
    };
    syncSubscription();
});
onBeforeUnmount(() => {
    releaseListeners?.();
    unsubscribe?.();
    unsubscribe = undefined;
    cancelPaint();
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reading, {});
    __VLS_withDotValue(paused, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "level-check" },
        'aria-labelledby': "level-check-title",
    });
    /** @type {__VLS_StyleScopedClasses['level-check']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "level-check__header" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "level-check-title",
        ...{ class: "level-check__title" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "level-check__lead" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__lead']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "level-check__reading" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__reading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "level-check__row" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "level-check-meter-label",
        ...{ class: "level-check__label" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "level-check__value" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['level-check__value']} */ ;
    (reading.value.level);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "meter",
        ...{ class: "level-check__meter" },
        role: "meter",
        'aria-labelledby': "level-check-meter-label",
        'aria-describedby': "level-check-status",
        'aria-valuemin': "0",
        'aria-valuemax': "100",
        'aria-valuenow': (reading.value.level),
        'aria-valuetext': (__VLS_unwrap(valueText, {})),
        'data-status': (reading.value.status),
        'data-paused': (paused.value ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['level-check__meter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...{ class: "level-check__fill" },
        ...{ style: ({ transform: `scaleX(${String(reading.value.level / 100)})` }) },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__fill']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "level-check-status",
        ...{ class: "level-check__status" },
        role: "status",
        'data-status': (reading.value.status),
        'data-paused': (paused.value ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['level-check__status']} */ ;
    (__VLS_unwrap(readingText, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "level-check__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__controls']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "level-check__row" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "level-check-source-label",
        ...{ class: "level-check__label" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "level-check__value" },
    });
    /** @type {__VLS_StyleScopedClasses['level-check__value']} */ ;
    (__VLS_unwrap(sourceLevel, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(sourceLevel, {})), min: (0), max: (100), step: (1), 'aria-labelledby': "level-check-source-label", valueText: (`${String(__VLS_unwrap(sourceLevel, {}))} percent`), ...{ style: ({ inlineSize: '100%' }) },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(sourceLevel, {})),
        min: (0),
        max: (100),
        step: (1),
        'aria-labelledby': "level-check-source-label",
        valueText: (`${String(__VLS_unwrap(sourceLevel, {}))} percent`),
        ...{ style: ({ inlineSize: '100%' }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "level-check__toggle" }, variant: "outline", tone: "neutral",
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onClick': {} },
        ...{ class: "level-check__toggle" },
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.click} */
        onClick: (togglePause),
    };
    void __VLS_11;
    /** @type {__VLS_StyleScopedClasses['level-check__toggle']} */ ;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    (paused.value ? 'Resume' : 'Pause');
    // @ts-ignore
    [reading, reading, reading, reading, reading, valueText, paused, paused, paused, readingText, sourceLevel, sourceLevel, sourceLevel,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
