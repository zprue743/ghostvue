import { defineComponent, h, shallowRef, } from 'vue';
import { GhostCitation as GhostUnstyledCitation, } from '@ghostvue/vue';
const GhostCitationComponent = defineComponent({
    name: 'GhostCitation',
    inheritAttrs: false,
    props: {
        index: { type: [Number, String], required: true },
        href: { type: String, required: true },
        title: { type: String, default: undefined },
        description: {
            type: String,
            default: undefined,
        },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    slots: Object,
    setup(props, { attrs, expose, slots }) {
        const inner = shallowRef(null);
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
        return () => h(GhostUnstyledCitation, { ...attrs, ...props, ref: inner, 'data-themed': '' }, slots);
    },
});
/**
 * Themed citation marker: small, raised without changing the line height, with
 * a preview on the hover card's surface. Same API as the headless component;
 * `data-themed` on the link scopes the recipe, so there is no wrapper element.
 */
export const GhostCitation = GhostCitationComponent;
