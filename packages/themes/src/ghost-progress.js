import { defineComponent } from 'vue';
import { GhostProgress as GhostUnstyledProgress, useGhostProgress, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostProgressComponent = defineComponent({
    name: 'GhostProgress',
    inheritAttrs: false,
    props: {
        value: {
            type: Number,
            default: undefined,
        },
        max: { type: Number, default: 100 },
        label: { type: String, default: undefined },
        valueText: {
            type: String,
            default: undefined,
        },
        tone: { type: String, default: 'accent' },
        size: { type: String, default: 'md' },
        /**
         * Moves the fill while work continues between value updates. Visual only:
         * the label, `valueText`, or nearby copy still has to say what is
         * happening. No effect while the bar is indeterminate or complete.
         */
        active: { type: Boolean, default: false },
    },
    setup(props, { slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        // The headless clamping rules decide what counts as complete.
        const { percent } = useGhostProgress({
            value: () => props.value,
            max: () => props.max,
        });
        return () => themedScope(GhostUnstyledProgress, {
            // Omit unset optionals so exactOptionalPropertyTypes stays satisfied
            // and `null` still reaches the unstyled indeterminate fallback.
            ...(props.value === undefined ? {} : { value: props.value }),
            max: props.max,
            ...(props.label ? { label: props.label } : {}),
            ...(props.valueText ? { valueText: props.valueText } : {}),
            // CSS treats missing attributes as the defaults (accent / md).
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-active': props.active && percent.value !== null && percent.value < 100
                ? ''
                : undefined,
        }, slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostProgress = GhostProgressComponent;
