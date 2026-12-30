import { computed, nextTick, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import { isInSlide, useCarouselAutoplay } from './use-carousel-autoplay';
import { useCarouselScroll } from './use-carousel-scroll';
import { useControllableState } from './use-controllable-state';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        loop: false,
        autoplay: false,
        messages: () => ({}),
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const root = useTemplateRef('root');
    const viewport = useTemplateRef('viewport');
    const playButton = useTemplateRef('playButton');
    const nextButton = useTemplateRef('nextButton');
    const configMessages = useConfigMessages('carousel', () => props.messages);
    const texts = computed(() => ({
        previous: 'Previous slide',
        next: 'Next slide',
        pause: 'Pause slides',
        play: 'Play slides',
        position: (index, count, label) => `${String(index)} of ${String(count)}: ${label}`,
        carousel: 'carousel',
        slide: 'slide',
        ...configMessages.value,
    }));
    const model = useControllableState({
        prop: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        onChange: (value) => {
            if (value !== undefined)
                emit('update:modelValue', value);
        },
    });
    /** The first slide wins when two have the same value. */
    const slides = computed(() => {
        const seen = new Set();
        return props.slides.filter(({ value }) => seen.size !== seen.add(value).size);
    });
    const count = computed(() => slides.value.length);
    const indexOf = (value) => slides.value.findIndex((slide) => slide.value === value);
    /**
     * The slide to show. The model wins when it names a slide. Otherwise the current
     * slide stays, and when it was removed, the one that took its place is next.
     */
    function findCurrent(previous, preferPrevious) {
        const candidates = [indexOf(model.value), indexOf(previous?.value)];
        if (preferPrevious)
            candidates.reverse();
        const index = candidates.find((candidate) => candidate >= 0) ??
            Math.min(previous?.index ?? 0, count.value - 1);
        const slide = slides.value[index];
        return slide && { value: slide.value, index };
    }
    const current = shallowRef(findCurrent(undefined, false));
    const index = computed(() => current.value?.index ?? 0);
    /** The slide that the user asked for, until it is current. */
    let requested;
    const announcement = shallowRef('');
    /** Sets the model. The slide follows when the parent agrees. */
    function move(value) {
        if (model.value === value) {
            // The model still has a slide that was removed and has come back.
            emit('update:modelValue', value);
            update(false);
        }
        else {
            model.value = value;
        }
        // A parent that ignores the change gets the old slide back.
        void nextTick(() => {
            align(true);
        });
    }
    function select(value) {
        player.stop();
        if (value === current.value?.value || indexOf(value) < 0)
            return;
        requested = value;
        move(value);
    }
    const canPrevious = computed(() => props.loop || index.value > 0);
    const canNext = computed(() => props.loop || index.value < count.value - 1);
    /** The slide `offset` away, around the ends. */
    function getValueAt(offset) {
        return slides.value[(index.value + offset + count.value) % count.value]?.value;
    }
    function previous() {
        const value = canPrevious.value ? getValueAt(-1) : undefined;
        if (value === undefined)
            player.stop();
        else
            select(value);
    }
    function next() {
        const value = canNext.value ? getValueAt(1) : undefined;
        if (value === undefined)
            player.stop();
        else
            select(value);
    }
    /** Milliseconds per slide. 0 without autoplay or without a second slide. */
    const duration = computed(() => count.value > 1 && props.autoplay && props.autoplay > 0 ? props.autoplay : 0);
    const player = useCarouselAutoplay({
        root,
        playButton,
        viewport,
        duration: () => duration.value,
        current: () => current.value?.value,
        isAtEnd: () => !canNext.value,
        advance: () => {
            const value = getValueAt(1);
            if (value !== undefined)
                move(value);
        },
        restart: () => {
            const first = slides.value[0];
            if (first)
                move(first.value);
        },
    });
    const { isPlaying, toggle } = player;
    const { align } = useCarouselScroll({
        viewport,
        index: () => index.value,
        // Also when the swipe comes back to the same slide.
        onScrollStart: () => {
            player.stop();
        },
        onSettle: (settled) => {
            const slide = slides.value[settled];
            if (slide && settled !== index.value)
                select(slide.value);
        },
    });
    function update(preferPrevious) {
        const before = current.value;
        const after = findCurrent(before, preferPrevious);
        const isOther = after?.value !== before?.value;
        if (!isOther && after?.index === before?.index)
            return;
        current.value = after;
        // Only a move to another slide is worth an animation, not a new order.
        const isMove = isOther && indexOf(before?.value) >= 0;
        const hadFocus = isOther && isInSlide(viewport.value, document.activeElement);
        if (isOther) {
            // Without a request, what it said is no longer true.
            announcement.value =
                after && after.value === requested ? getPosition(after.index) : '';
            requested = undefined;
        }
        void nextTick(() => {
            align(isMove);
            const active = document.activeElement;
            if (hadFocus &&
                (!active || active === document.body || viewport.value?.contains(active))) {
                ;
                (nextButton.value ?? root.value)?.focus({ preventScroll: true });
            }
        });
    }
    // Before the DOM changes, so that focus in a slide that goes is still there.
    watch([() => slides.value.map(({ value }) => value), model], (_new, [, oldModel]) => {
        update(props.modelValue === undefined && model.value === oldModel);
    });
    function getPosition(at) {
        return texts.value.position(at + 1, count.value, slides.value[at]?.label ?? '');
    }
    if (process.env.NODE_ENV !== 'production') {
        watch(() => {
            const seen = new Set();
            return props.slides.find(({ value }) => seen.size === seen.add(value).size)?.value;
        }, (value) => {
            if (value !== undefined)
                logGhostCode('GHOST219', { value });
        }, { immediate: true });
        watch(() => props.autoplay, (duration) => {
            if (duration !== false && !(duration >= 5000)) {
                logGhostCode('GHOST220', { autoplay: String(duration) });
            }
        }, { immediate: true });
        onMounted(() => {
            watch(() => count.value > 0, (hasSlides) => {
                if (hasSlides && !attrs['aria-label'] && !attrs['aria-labelledby']) {
                    logGhostCode('GHOST221');
                }
            }, { immediate: true, flush: 'post' });
        });
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return root.value ?? null;
        },
        previous,
        next,
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        loop: false,
        autoplay: false,
        messages: () => ({}),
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
        __VLS_withDotValue(texts, {});
        __VLS_withDotValue(isPlaying, {});
        __VLS_withDotValue(player, {});
        __VLS_withDotValue(canPrevious, {});
        __VLS_withDotValue(canNext, {});
        __VLS_withDotValue(index, {});
        if (__VLS_unwrap(count, {}) > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ref: "root",
                ...{ class: "ghost-carousel" },
                'data-part': "root",
                tabindex: "-1",
                'aria-roledescription': (texts.value.carousel),
                'data-playing': (isPlaying.value ? '' : undefined),
                ...{ style: ({ minInlineSize: 0 }) },
            });
            (player.value.rootListeners);
            /** @type {__VLS_StyleScopedClasses['ghost-carousel']} */ ;
            if (__VLS_unwrap(count, {}) > 1) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "ghost-carousel-controls" },
                    'data-part': "controls",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-controls']} */ ;
                if (__VLS_unwrap(duration, {}) > 0) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (__VLS_unwrap(toggle, {})) },
                        ref: "playButton",
                        type: "button",
                        ...{ class: "ghost-carousel-play" },
                        'data-part': "play",
                        'aria-label': (isPlaying.value ? texts.value.pause : texts.value.play),
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-carousel-play']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "ghost-carousel-icon" },
                        'aria-hidden': "true",
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-carousel-icon']} */ ;
                    (isPlaying.value ? '❚❚' : '▶');
                }
                const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.controls);
                __VLS_1({
                    index: (index.value),
                    count: (__VLS_unwrap(count, {})),
                    canPrevious: (canPrevious.value),
                    canNext: (canNext.value),
                    previous: (previous),
                    next: (next),
                    select: (select),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (previous) },
                    type: "button",
                    ...{ class: "ghost-carousel-previous" },
                    'data-part': "previous",
                    'aria-label': (texts.value.previous),
                    'aria-disabled': (!canPrevious.value || undefined),
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-previous']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "ghost-carousel-icon" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-icon']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (next) },
                    ref: "nextButton",
                    type: "button",
                    ...{ class: "ghost-carousel-next" },
                    'data-part': "next",
                    'aria-label': (texts.value.next),
                    'aria-disabled': (!canNext.value || undefined),
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-next']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "ghost-carousel-icon" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-icon']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "ghost-carousel-position" },
                    'data-part': "position",
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-position']} */ ;
                (index.value + 1);
                (__VLS_unwrap(count, {}));
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ref: "viewport",
                ...{ class: "ghost-carousel-viewport" },
                'data-part': "viewport",
                tabindex: "-1",
                ...{ style: ({
                        display: 'flex',
                        overflowX: 'auto',
                        overflowY: 'hidden',
                        overscrollBehaviorX: 'contain',
                        scrollSnapType: 'x mandatory',
                        scrollbarWidth: 'none',
                    }) },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-carousel-viewport']} */ ;
            const __VLS_2 = __VLS_tryAsConstant((__VLS_unwrap(slides, {})));
            for (const [slide, at] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    key: (slide.value),
                    ...{ class: "ghost-carousel-slide" },
                    'data-part': "slide",
                    role: "group",
                    tabindex: "-1",
                    'aria-roledescription': (texts.value.slide),
                    'aria-label': (getPosition(at)),
                    'data-current': (at === index.value ? '' : undefined),
                    inert: (at !== index.value || undefined),
                    ...{ style: ({
                            flex: '0 0 100%',
                            minInlineSize: 0,
                            scrollSnapAlign: 'start',
                            scrollSnapStop: 'always',
                        }) },
                });
                /** @type {__VLS_StyleScopedClasses['ghost-carousel-slide']} */ ;
                const __VLS_4 = __VLS_asFunctionalSlot(__VLS_slots.slide);
                __VLS_4({
                    slide: (slide),
                    index: (at),
                    current: (at === index.value),
                });
                // @ts-ignore
                [count, count, count, count, texts, texts, texts, texts, texts, texts, isPlaying, isPlaying, isPlaying, player, duration, toggle, index, index, index, index, index, canPrevious, canPrevious, canNext, canNext, slides,];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "ghost-carousel-status" },
                'data-part': "status",
                role: "status",
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-carousel-status']} */ ;
            (__VLS_unwrap(announcement, {}));
        }
        // @ts-ignore
        [visuallyHiddenStyle, announcement,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
