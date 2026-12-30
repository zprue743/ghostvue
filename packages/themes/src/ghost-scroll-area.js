import { defineComponent, h, ref } from 'vue';
import { GhostScrollArea as GhostUnstyledScrollArea, } from '@ghostvue/vue';
const GhostScrollAreaComponent = defineComponent({
    name: 'GhostScrollArea',
    inheritAttrs: false,
    props: {
        as: { type: String, default: 'div' },
        label: { type: String, default: undefined },
        orientation: {
            type: String,
            default: 'vertical',
        },
        type: {
            type: String,
            default: 'auto',
        },
        stickToBottom: { type: Boolean, default: false },
        // `default: undefined` keeps an omitted `stuck` uncontrolled instead of
        // Vue's boolean `false` coercion.
        stuck: {
            type: Boolean,
            default: undefined,
        },
    },
    emits: {
        'update:stuck': (stuck) => typeof stuck === 'boolean',
    },
    setup(props, { attrs, emit, expose, slots }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element;
            },
            scrollToBottom(options) {
                inner.value?.scrollToBottom(options);
            },
        });
        return () => h(GhostUnstyledScrollArea, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
            ...(props.label ? { label: props.label } : {}),
            orientation: props.orientation,
            type: props.type,
            stickToBottom: props.stickToBottom,
            ...(props.stuck === undefined ? {} : { stuck: props.stuck }),
            'onUpdate:stuck': (stuck) => {
                emit('update:stuck', stuck);
            },
        }, slots);
    },
});
/**
 * Themed wrapper: `data-themed` scopes recipes without an extra layout wrapper.
 * Behavior stays on the unstyled primitive; sizing attrs fall through to the root.
 * Forwards `stickToBottom`, `v-model:stuck`, and the exposed handle so the chat
 * recipe has the full surface on the themed component.
 */
export const GhostScrollArea = GhostScrollAreaComponent;
