import { computed } from 'vue';
import { useConfigField } from './ghost-config-provider';
import { linkText, plainLinkHost, resolvePlainLink } from './plain-link';
const { defineProps, defineEmits, defineSlots, } = {};
const props = defineProps();
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const resolveLink = useConfigField('resolveLink');
const host = computed(() => {
    const shared = {
        'data-part': 'table-button',
        'aria-current': props.opened ? 'true' : undefined,
        'data-opened': props.opened ? '' : undefined,
    };
    const href = linkText(props.href);
    if (href !== undefined) {
        // A link is a Tab stop and has no handler: the press belongs to the browser
        // or the router, so it navigates once.
        const link = { ...shared, href };
        return plainLinkHost(link, resolvePlainLink(link, resolveLink.value));
    }
    return {
        as: 'button',
        attrs: {
            ...shared,
            type: 'button',
            // Enter in the plot does the same, so the table adds no Tab stop.
            tabindex: -1,
            onClick: () => {
                emit('press');
            },
        },
    };
});
/** A router's link is a component, and focus needs its element. */
function setElement(target) {
    props.register(target instanceof Element || target === null
        ? target
        : target.$el);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(host, {});
    const __VLS_0 = (host.value.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: (setElement), ...(host.value.attrs),
    }));
    const __VLS_2 = __VLS_1({
        ref: (setElement),
        ...(host.value.attrs),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_7({});
    // @ts-ignore
    [host, host,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
const __VLS_export = {};
export default {};
