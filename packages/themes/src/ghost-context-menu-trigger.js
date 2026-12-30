import { defineComponent, h, ref } from 'vue';
import { GhostContextMenuTrigger as GhostUnstyledContextMenuTrigger, } from '@ghostvue/vue';
const GhostContextMenuTriggerComponent = defineComponent({
    name: 'GhostContextMenuTrigger',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            // Matches the headless default so switching the import between
            // `@ghostvue/vue` and `@ghostvue/themes` keeps the rendered element. The
            // trigger is a context target, not a menu button; a native button would
            // also pick up user-agent button styling and an extra Tab stop in
            // descendant mode.
            default: 'span',
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        // Declared here rather than left to fall through: the polymorphic cast
        // below types the wrapper's own props plus the `as` target's attributes,
        // so a prop only the unstyled trigger declares would drop out of the
        // public type. The default matches the unstyled trigger's.
        longPressDelay: {
            type: Number,
            default: 500,
        },
        focusTarget: {
            type: String,
            default: 'self',
        },
    },
    setup(props, { attrs, slots, expose }) {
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
        return () => h(GhostUnstyledContextMenuTrigger, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
            longPressDelay: props.longPressDelay,
            focusTarget: props.focusTarget,
        }, slots);
    },
});
/** Themed {@link GhostContextMenuTrigger} wrapper. */
export const GhostContextMenuTrigger = GhostContextMenuTriggerComponent;
