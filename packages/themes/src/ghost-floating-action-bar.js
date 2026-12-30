import { defineComponent, shallowRef } from 'vue';
import { GhostFloatingActionBar as GhostUnstyledFloatingActionBar, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostFloatingActionBarComponent = defineComponent({
    name: 'GhostFloatingActionBar',
    inheritAttrs: false,
    props: {
        open: { type: Boolean, required: true },
        label: { type: String, required: true },
        returnFocus: {
            type: Function,
            default: undefined,
        },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    slots: Object,
    setup(props, { expose, slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = shallowRef(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
        });
        return () => themedScope(GhostUnstyledFloatingActionBar, { ref: inner, ...props }, slots);
    },
});
/**
 * Themed floating action bar: the headless `GhostFloatingActionBar`, kept in
 * view at the bottom of its container on a raised surface.
 */
export const GhostFloatingActionBar = GhostFloatingActionBarComponent;
