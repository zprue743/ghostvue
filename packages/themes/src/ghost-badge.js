import { defineComponent, h, ref } from 'vue';
import { GhostBadge as GhostUnstyledBadge, GhostVisuallyHidden, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostBadgeComponent = defineComponent({
    name: 'GhostBadge',
    inheritAttrs: false,
    props: {
        variant: { type: String, default: 'soft' },
        tone: { type: String, default: 'neutral' },
        size: { type: String, default: 'sm' },
        dot: { type: Boolean, default: false },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledBadge, {
            ref: inner,
            // CSS treats missing attributes as the defaults (soft / neutral / sm).
            'data-variant': props.variant === 'soft' ? undefined : props.variant,
            'data-tone': props.tone === 'neutral' ? undefined : props.tone,
            'data-size': props.size === 'sm' ? undefined : props.size,
            'data-dot': props.dot ? '' : undefined,
        }, 
        // The words of a dot are only for assistive technology. A dot without
        // any is decoration, so it stays empty.
        props.dot && slots['default']
            ? { default: () => h(GhostVisuallyHidden, null, slots) }
            : slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostBadge = GhostBadgeComponent;
