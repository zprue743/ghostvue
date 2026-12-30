import { defineComponent, h, ref } from 'vue';
import { GhostButton as GhostUnstyledButton, useGhostInteractiveSurface, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostButtonComponent = defineComponent({
    name: 'GhostButton',
    inheritAttrs: false,
    props: {
        type: { type: String, default: 'button' },
        disabled: { type: Boolean, default: false },
        loading: { type: Boolean, default: false },
        variant: { type: String, default: 'solid' },
        tone: { type: String, default: 'accent' },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
        iconOnly: { type: Boolean, default: false },
        interactive: {
            type: String,
            default: undefined,
        },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        const { rootProps } = useGhostInteractiveSurface(() => inner.value?.element, {
            effects: () => (props.interactive === 'spotlight' ? ['spotlight'] : []),
            stateAttribute: 'data-interactive-state',
        });
        return () => themedScope(GhostUnstyledButton, {
            ref: inner,
            type: props.type,
            disabled: props.disabled,
            loading: props.loading,
            // CSS treats missing attributes as the defaults (solid / accent / md).
            'data-variant': props.variant === 'solid' ? undefined : props.variant,
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
            'data-icon-only': props.iconOnly ? '' : undefined,
            'data-interactive': props.interactive === 'spotlight' ? 'spotlight' : undefined,
            'data-interactive-state': rootProps.value['data-interactive-state'],
        }, props.interactive === 'spotlight'
            ? {
                default: () => [
                    h('span', { 'data-part': 'glow', 'aria-hidden': 'true' }),
                    slots['default']?.(),
                ],
            }
            : slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostButton = GhostButtonComponent;
