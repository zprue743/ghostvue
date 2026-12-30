import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import { measureParts, } from '../../../../packages/vue/src/xray-measure';
const { defineProps, } = {};
const props = defineProps();
const layer = useTemplateRef('layer');
const boxes = ref([]);
/*
 * Every trigger coalesces into one measurement per frame: a data table can
 * fire hundreds of mutations for one sort, and a scroll fires every frame.
 */
let frame;
/**
 * Whether anything in the demo is animating. CSS animations and transitions
 * that move a part through `transform` (an indeterminate progress bar, a
 * sliding indicator) fire no mutation or resize, and an infinite one never
 * fires `animationend`, so the layer re-measures every frame while one runs
 * and stops once they settle or X-ray unmounts.
 */
function isAnimating(target) {
    if (typeof target.getAnimations !== 'function')
        return false;
    return target
        .getAnimations({ subtree: true })
        .some((animation) => animation.playState === 'running');
}
function measure() {
    frame = undefined;
    if (!props.target || !layer.value)
        return;
    boxes.value = measureParts(props.target, layer.value.getBoundingClientRect());
    if (isAnimating(props.target))
        schedule();
}
function schedule() {
    frame ??= requestAnimationFrame(measure);
}
let resizeObserver;
let mutationObserver;
let observed = null;
/*
 * What moves a part without resizing the target: inner scrolling (a wide
 * table's scroll box), content changes (sorting, opening a panel), state
 * attributes that restyle a part, and transitions or animations. A start
 * event begins per-frame measuring for one that starts without a mutation (a
 * hover transition); an end event catches the final position. Focus changes
 * only move the solid "focused" outline. Window scroll needs nothing: the
 * layer and the parts scroll together.
 */
const passiveEvents = [
    'scroll',
    'transitionstart',
    'transitionend',
    'animationstart',
    'animationend',
    'focusin',
    'focusout',
];
function observe(target) {
    observed = target;
    if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(schedule);
        resizeObserver.observe(target);
    }
    if (typeof MutationObserver === 'function') {
        mutationObserver = new MutationObserver(schedule);
        mutationObserver.observe(target, {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
        });
    }
    for (const type of passiveEvents) {
        // Capture: scroll and focus events do not bubble from inner elements.
        target.addEventListener(type, schedule, { capture: true, passive: true });
    }
    window.addEventListener('resize', schedule, { passive: true });
}
function disconnect() {
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    if (observed) {
        for (const type of passiveEvents) {
            observed.removeEventListener(type, schedule, { capture: true });
        }
    }
    window.removeEventListener('resize', schedule);
    if (frame !== undefined)
        cancelAnimationFrame(frame);
    frame = undefined;
    observed = null;
}
onMounted(() => {
    if (!props.target)
        return;
    observe(props.target);
    measure();
});
onBeforeUnmount(disconnect);
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "layer",
        ...{ class: "ghost-xray" },
        'data-testid': "ghost-xray",
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-xray']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(boxes, {})));
    for (const [box, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (index),
            ...{ class: "ghost-xray__part" },
            'data-focused': (box.focused ? '' : undefined),
            ...{ style: ({
                    transform: `translate(${String(box.x)}px, ${String(box.y)}px)`,
                    width: `${String(box.width)}px`,
                    height: `${String(box.height)}px`,
                }) },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-xray__part']} */ ;
        if (box.showLabel) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "ghost-xray__label" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-xray__label']} */ ;
            (box.label);
        }
        // @ts-ignore
        [boxes,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
