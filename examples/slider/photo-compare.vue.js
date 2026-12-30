import { computed, ref, useId, useTemplateRef } from 'vue';
import { useGhostSlider } from '@ghostvue/vue';
/*
 * Two controls built on the same composable. The warmth slider keeps every
 * binding useGhostSlider returns, so it behaves like GhostSlider. The photo
 * comparison keeps the root, the thumb's role, ARIA, tabindex, keyboard
 * stepping and position, and replaces pointer input: the whole photo is the
 * drag surface, and the edited layer's clip stands in for the range fill.
 */
const warmth = ref(40);
const revealed = ref(50);
const warmthRoot = useTemplateRef('warmthRoot');
const compareRoot = useTemplateRef('compareRoot');
const warmthLabelId = useId();
const compareLabelId = useId();
const { rootProps: warmthRootProps, trackProps: warmthTrackProps, rangeProps: warmthRangeProps, thumbProps: warmthThumbProps, inputProps: warmthInputProps, } = useGhostSlider({
    modelValue: warmth,
    min: 0,
    max: 100,
    step: 5,
    name: 'warmth',
    ariaLabelledby: warmthLabelId,
    valueText: () => `${String(warmth.value)} percent`,
    root: warmthRoot,
    onChange: (next) => {
        // A single-thumb slider always reports a number; the tuple branch is
        // for range mode, which this control never enables.
        if (typeof next === 'number')
            warmth.value = next;
    },
});
const { rootProps: compareRootProps, thumbProps: compareThumbProps, dir, setThumbValue, focusThumb, } = useGhostSlider({
    modelValue: revealed,
    min: 0,
    max: 100,
    step: 1,
    ariaLabelledby: compareLabelId,
    valueText: () => `${String(revealed.value)} percent edited`,
    root: compareRoot,
    onChange: (next) => {
        if (typeof next === 'number')
            revealed.value = next;
    },
});
/*
 * The thumb's own pointerdown starts a drag that needs a `track` part and
 * blocks touch scrolling. The frame below handles pointer input for the whole
 * photo instead, so that listener is left out. Everything else is kept.
 */
const compareThumbs = computed(() => compareThumbProps.value.map((thumb) => {
    const kept = { ...thumb };
    delete kept.onPointerdown;
    return kept;
}));
/*
 * The edited photo sits on the inline-start side, so its clip and the divider
 * follow the document direction just as the thumb's inline-start position
 * does.
 */
const editedClip = computed(() => {
    const hidden = `${String(100 - revealed.value)}%`;
    return dir.value === 'rtl'
        ? `inset(0 0 0 ${hidden})`
        : `inset(0 ${hidden} 0 0)`;
});
/** The warm cast the warmth slider adds to the edited photo only. */
const warmthOpacity = computed(() => warmth.value / 250);
const original = {
    sky: '#b9c1c6',
    sun: '#e4e0d2',
    ridge: '#8d9893',
    hill: '#6f7b74',
    water: '#a2adb1',
    shore: '#7d8580',
};
const edited = {
    sky: '#6fbcec',
    sun: '#ffd257',
    ridge: '#4f9474',
    hill: '#2c7449',
    water: '#2f87c0',
    shore: '#5d6b3a',
};
const layers = [
    { name: 'original', palette: original },
    { name: 'edited', palette: edited },
];
/** Sideways travel, in CSS pixels, before a touch counts as a drag. */
const TOUCH_SLOP = 6;
let drag = null;
function moveTo(clientX) {
    const frame = compareRoot.value;
    if (!frame)
        return;
    const rect = frame.getBoundingClientRect();
    const fromStart = (clientX - rect.left) / Math.max(rect.width, 1);
    const ratio = dir.value === 'rtl' ? 1 - fromStart : fromStart;
    // setThumbValue clamps and snaps to the step, like a keyboard move.
    setThumbValue(0, ratio * 100);
}
function onFramePointerDown(event) {
    if (!event.isPrimary || event.button !== 0)
        return;
    const frame = event.currentTarget;
    if (!(frame instanceof HTMLElement))
        return;
    /*
     * A mouse press drags at once. A touch or pen press waits: the frame's
     * `touch-action: pan-y` leaves vertical pans to the browser, which then
     * sends pointercancel, and the slop keeps the few moves before that from
     * nudging the divider.
     */
    const immediate = event.pointerType === 'mouse';
    drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: immediate,
    };
    if (!immediate)
        return;
    // Stops text selection; it also stops the press from focusing, so focus
    // moves to the thumb explicitly, as GhostSlider does.
    event.preventDefault();
    frame.setPointerCapture(event.pointerId);
    focusThumb(0);
    moveTo(event.clientX);
}
function onFramePointerMove(event) {
    if (drag?.pointerId !== event.pointerId)
        return;
    if (!drag.active) {
        const dx = Math.abs(event.clientX - drag.startX);
        const dy = Math.abs(event.clientY - drag.startY);
        if (dx < TOUCH_SLOP || dx <= dy)
            return;
        drag.active = true;
        focusThumb(0);
    }
    moveTo(event.clientX);
}
function onFramePointerUp(event) {
    if (drag?.pointerId !== event.pointerId)
        return;
    // A tap that never became a drag still moves the divider to that point.
    if (!drag.active) {
        focusThumb(0);
        moveTo(event.clientX);
    }
    drag = null;
}
function onFramePointerCancel(event) {
    // The browser took the gesture, usually for vertical scrolling.
    if (drag?.pointerId === event.pointerId)
        drag = null;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['photo-compare__handle']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare__handle']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare__label-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare__thumb']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo-compare-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo-compare" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "photo-compare__figure" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__figure']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onPointerdown: (onFramePointerDown) },
        ...{ onPointermove: (onFramePointerMove) },
        ...{ onPointerup: (onFramePointerUp) },
        ...{ onPointercancel: (onFramePointerCancel) },
        ref: "compareRoot",
        ...(__VLS_unwrap(compareRootProps, {})),
        ...{ class: "photo-compare__frame" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__frame']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(layers, {})));
    for (const [{ name, palette }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            key: (name),
            ...{ class: "photo-compare__photo" },
            ...{ style: (name === 'edited' ? { clipPath: __VLS_unwrap(editedClip, {}) } : undefined) },
            'data-layer': (name),
            viewBox: "0 0 480 270",
            preserveAspectRatio: "xMidYMid slice",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['photo-compare__photo']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
            width: "480",
            height: "270",
            fill: (palette.sky),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "356",
            cy: "74",
            r: "30",
            fill: (palette.sun),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M0 170 L70 112 L128 150 L206 84 L284 146 L352 104 L430 150 L480 128 V270 H0 Z",
            fill: (palette.ridge),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M0 196 Q120 150 240 186 T480 176 V270 H0 Z",
            fill: (palette.hill),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
            y: "212",
            width: "480",
            height: "58",
            fill: (palette.water),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M0 212 Q160 202 300 212 T480 210 V218 H0 Z",
            fill: (palette.shore),
        });
        if (name === 'edited') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                width: "480",
                height: "270",
                fill: "#ff8a3c",
                opacity: (__VLS_unwrap(warmthOpacity, {})),
            });
        }
        // @ts-ignore
        [compareRootProps, layers, editedClip, warmthOpacity,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "photo-compare__tag photo-compare__tag--edited" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__tag']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare__tag--edited']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "photo-compare__tag photo-compare__tag--original" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__tag']} */ ;
    /** @type {__VLS_StyleScopedClasses['photo-compare__tag--original']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...{ class: "photo-compare__divider" },
        ...{ style: ({ insetInlineStart: `${String(__VLS_unwrap(revealed, {}))}%` }) },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__divider']} */ ;
    const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(compareThumbs, {})));
    for (const [thumb, index] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (index),
            ...(thumb),
            ...{ class: "photo-compare__handle" },
        });
        /** @type {__VLS_StyleScopedClasses['photo-compare__handle']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            viewBox: "0 0 24 24",
            'aria-hidden': "true",
            focusable: "false",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M9 6 L3 12 L9 18 M15 6 L21 12 L15 18",
        });
        // @ts-ignore
        [revealed, compareThumbs,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        id: (__VLS_unwrap(compareLabelId, {})),
        ...{ class: "photo-compare__caption" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__caption']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo-compare__control" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__control']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo-compare__label-row" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__label-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(warmthLabelId, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "photo-compare__readout" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__readout']} */ ;
    (__VLS_unwrap(warmth, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "warmthRoot",
        ...(__VLS_unwrap(warmthRootProps, {})),
        ...{ class: "photo-compare__slider" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__slider']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo-compare__rail" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__rail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(warmthTrackProps, {})),
        ...{ class: "photo-compare__track" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__track']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(warmthRangeProps, {})),
        ...{ class: "photo-compare__fill" },
    });
    /** @type {__VLS_StyleScopedClasses['photo-compare__fill']} */ ;
    const __VLS_2 = __VLS_tryAsConstant((__VLS_unwrap(warmthThumbProps, {})));
    for (const [thumb, index] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
            key: (index),
            ...(thumb),
            ...{ class: "photo-compare__thumb" },
        });
        /** @type {__VLS_StyleScopedClasses['photo-compare__thumb']} */ ;
        // @ts-ignore
        [compareLabelId, warmthLabelId, warmth, warmthRootProps, warmthTrackProps, warmthRangeProps, warmthThumbProps,];
    }
    const __VLS_3 = __VLS_tryAsConstant((__VLS_unwrap(warmthInputProps, {})));
    for (const [input, index] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            key: (index),
            ...(input),
        });
        // @ts-ignore
        [warmthInputProps,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
