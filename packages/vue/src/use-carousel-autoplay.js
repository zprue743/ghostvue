import { computed, onBeforeUnmount, onMounted, shallowRef, watch, } from 'vue';
import { prefersReducedMotion } from './reduced-motion';
/** Whether `element` is part of a slide's content, and not a slide itself. */
export function isInSlide(viewport, element) {
    return (element !== viewport &&
        element?.parentElement !== viewport &&
        Boolean(viewport?.contains(element)));
}
/**
 * Autoplay that yields to its user. It *waits* for things that pass, such as the
 * pointer over the carousel, and *stops* for good when the user takes over.
 */
export function useCarouselAutoplay(options) {
    const isStarted = shallowRef(false);
    const isPlaying = computed(() => isStarted.value && options.duration() > 0);
    const isHovered = shallowRef(false);
    const isHidden = shallowRef(false);
    const isOutOfView = shallowRef(false);
    const isWaiting = computed(() => isHovered.value || isHidden.value || isOutOfView.value);
    /** The autoplay button is being pressed, which can focus it. */
    let isPressing = false;
    let timer;
    function stop() {
        isStarted.value = false;
    }
    function toggle() {
        isPressing = false;
        if (isPlaying.value) {
            stop();
            return;
        }
        if (options.isAtEnd())
            options.restart();
        isStarted.value = true;
    }
    watch(() => [
        isPlaying.value && !isWaiting.value,
        options.duration(),
        options.current(),
    ], ([isRunning, duration]) => {
        clearTimeout(timer);
        if (!isRunning)
            return;
        const run = () => {
            // A parent that ignores the change gets another one.
            timer = setTimeout(run, duration);
            if (options.isAtEnd())
                stop();
            else
                options.advance();
        };
        timer = setTimeout(run, duration);
    }, { flush: 'post' });
    // Nothing is left to play. After the DOM update, when a parent has answered.
    watch(() => isPlaying.value && options.isAtEnd(), (isDone) => {
        if (isDone)
            stop();
    }, { flush: 'post' });
    function handleVisibility() {
        isHidden.value = document.visibilityState === 'hidden';
    }
    function handleMotionChange() {
        if (prefersReducedMotion())
            stop();
    }
    let observer;
    let motionQuery;
    onMounted(() => {
        handleVisibility();
        document.addEventListener('visibilitychange', handleVisibility);
        if (typeof window.matchMedia === 'function') {
            motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            motionQuery.addEventListener('change', handleMotionChange);
        }
        if (typeof IntersectionObserver !== 'undefined') {
            observer = new IntersectionObserver((entries) => {
                isOutOfView.value = !entries.at(-1)?.isIntersecting;
            });
        }
        watch(options.root, (element, _previous, onCleanup) => {
            if (!element)
                return;
            observer?.observe(element);
            onCleanup(() => {
                observer?.unobserve(element);
                isHovered.value = isOutOfView.value = false;
            });
        }, { immediate: true, flush: 'post' });
        // Also when the app turns it on later.
        watch(() => options.duration() > 0, (isOn) => {
            isStarted.value =
                isOn &&
                    !prefersReducedMotion() &&
                    !options.root.value?.contains(document.activeElement);
        }, { immediate: true });
    });
    onBeforeUnmount(() => {
        clearTimeout(timer);
        observer?.disconnect();
        document.removeEventListener('visibilitychange', handleVisibility);
        motionQuery?.removeEventListener('change', handleMotionChange);
    });
    return {
        isPlaying,
        toggle,
        stop,
        rootListeners: {
            pointerenter: () => {
                isHovered.value = true;
            },
            pointerleave: () => {
                isHovered.value = false;
            },
            pointerdown: (event) => {
                isPressing = Boolean(options.playButton.value?.contains(event.target));
            },
            keydown: () => {
                isPressing = false;
            },
            focusin: ({ target }) => {
                const element = target;
                if (isPressing && element === options.playButton.value)
                    return;
                if (isInSlide(options.viewport.value, element) ||
                    element.matches(':focus-visible')) {
                    stop();
                }
            },
        },
    };
}
