import { defineComponent, h, useTemplateRef } from 'vue';
import { GhostTag as GhostUnstyledTag, } from '@ghostvue/vue';
// No scope wrapper: a `span` between a `<ul>` and its `<li>` children is invalid
// HTML and breaks the list for assistive technology.
const GhostTagComponent = defineComponent({
    name: 'GhostTag',
    inheritAttrs: false,
    props: {
        removable: Boolean,
        disabled: Boolean,
        messages: {
            type: Object,
            default: undefined,
        },
        variant: { type: String, default: 'soft' },
        tone: { type: String, default: 'neutral' },
        size: { type: String, default: 'md' },
    },
    emits: { remove: () => true },
    setup(props, { attrs, emit, expose, slots }) {
        const inner = useTemplateRef('inner');
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus() {
                inner.value?.focus();
            },
        });
        return () => h(GhostUnstyledTag, {
            ...attrs,
            ref: 'inner',
            removable: props.removable,
            disabled: props.disabled,
            messages: props.messages,
            'data-themed': '',
            // CSS treats missing attributes as the defaults (soft / neutral / md).
            'data-variant': props.variant === 'soft' ? undefined : props.variant,
            'data-tone': props.tone === 'neutral' ? undefined : props.tone,
            'data-size': props.size === 'md' ? undefined : props.size,
            onRemove: () => {
                emit('remove');
            },
        }, slots);
    },
});
/** Themed tag with the variants, tones and sizes of the themed badge. */
export const GhostTag = GhostTagComponent;
