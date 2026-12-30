import { defineComponent, h, useTemplateRef } from 'vue';
import { GhostRating as GhostUnstyledRating, } from '@ghostvue/vue';
const GhostRatingComponent = defineComponent({
    name: 'GhostRating',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Number,
            default: undefined,
        },
        defaultValue: {
            type: Number,
            default: undefined,
        },
        max: { type: Number, default: 5 },
        clearable: Boolean,
        readonly: Boolean,
        disabled: Boolean,
        required: Boolean,
        invalid: Boolean,
        name: { type: String, default: undefined },
        form: { type: String, default: undefined },
        messages: {
            type: Object,
            default: undefined,
        },
        size: { type: String, default: 'md' },
    },
    emits: {
        'update:modelValue': (value) => value === null || typeof value === 'number',
    },
    setup(props, { attrs, emit, expose, slots }) {
        const inner = useTemplateRef('inner');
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
            const { size, ...rating } = props;
            return h(GhostUnstyledRating, {
                ...attrs,
                ...rating,
                ref: 'inner',
                'data-themed': '',
                // CSS treats a missing attribute as the default (md).
                'data-size': size === 'md' ? undefined : size,
                'onUpdate:modelValue': (value) => {
                    emit('update:modelValue', value);
                },
            }, slots);
        };
    },
});
/** Themed rating that draws stars in three sizes. */
export const GhostRating = GhostRatingComponent;
