import { defineComponent, h, ref } from 'vue';
import { GhostDropdownMenuItem as GhostUnstyledDropdownMenuItem, } from '@ghostvue/vue';
const GhostDropdownMenuItemComponent = defineComponent({
    name: 'GhostDropdownMenuItem',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            default: 'div',
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        tone: {
            type: String,
            default: 'neutral',
        },
    },
    emits: {
        select: (event) => event instanceof Event,
    },
    setup(props, { attrs, slots, emit, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => h(GhostUnstyledDropdownMenuItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            // Always a key: Vue does not see the first attribute that is added to
            // an item without any, so a later change of `tone` would be lost.
            'data-tone': props.tone === 'danger' ? 'danger' : attrs['data-tone'],
            onSelect: (event) => {
                emit('select', event);
            },
        }, slots);
    },
});
/** Themed {@link GhostDropdownMenuItem} wrapper. */
export const GhostDropdownMenuItem = GhostDropdownMenuItemComponent;
