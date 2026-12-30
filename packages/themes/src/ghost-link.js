import { defineComponent, ref } from 'vue';
import { GhostLink as GhostUnstyledLink, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostLinkComponent = defineComponent({
    name: 'GhostLink',
    inheritAttrs: false,
    props: {
        // Unset must reach the headless link, so a config provider can resolve it.
        as: {
            type: [String, Object],
            default: undefined,
        },
        disabled: { type: Boolean, default: false },
        external: { type: Boolean, default: false },
        newTabLabel: { type: String, default: 'Opens in new tab' },
        appearance: {
            type: String,
            default: 'link',
        },
        variant: {
            type: String,
            default: undefined,
        },
        tone: { type: String, default: 'accent' },
        size: { type: String, default: 'md' },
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
        return () => {
            const isButton = props.appearance === 'button';
            const defaultVariant = isButton ? 'solid' : 'inline';
            const resolvedVariant = props.variant ?? defaultVariant;
            return themedScope(GhostUnstyledLink, {
                ref: inner,
                as: props.as,
                disabled: props.disabled,
                external: props.external,
                newTabLabel: props.newTabLabel,
                'data-appearance': isButton ? 'button' : undefined,
                'data-variant': resolvedVariant === defaultVariant ? undefined : resolvedVariant,
                'data-tone': props.tone === 'accent' ? undefined : props.tone,
                'data-size': isButton && props.size !== 'md' ? props.size : undefined,
            }, slots);
        };
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostLink = GhostLinkComponent;
