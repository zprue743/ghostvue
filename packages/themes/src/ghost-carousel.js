import { defineComponent, shallowRef, } from 'vue';
import { GhostCarousel as GhostUnstyledCarousel, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const propOptions = {
    slides: {
        type: Array,
        required: true,
    },
    modelValue: {
        type: String,
        default: undefined,
    },
    defaultValue: {
        type: String,
        default: undefined,
    },
    loop: { type: Boolean, default: false },
    autoplay: {
        type: [Number, Boolean],
        default: false,
    },
    messages: {
        type: Object,
        default: () => ({}),
    },
};
const emits = {
    'update:modelValue': (value) => typeof value === 'string',
};
// Vue infers the slide type from setup. The runtime options are attached because
// a function component signature carries none.
const Carousel = Object.assign(defineComponent((props, { slots, expose, emit }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = shallowRef(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
        previous() {
            inner.value?.previous();
        },
        next() {
            inner.value?.next();
        },
    });
    return () => themedScope(GhostUnstyledCarousel, {
        ref: inner,
        slides: props.slides,
        modelValue: props.modelValue,
        defaultValue: props.defaultValue,
        loop: props.loop,
        autoplay: props.autoplay,
        messages: props.messages,
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
    }, slots);
}, { name: 'GhostCarousel', inheritAttrs: false }), { props: propOptions, emits });
/** Themed carousel: one slide in view, with round buttons above it. */
export const GhostCarousel = Carousel;
