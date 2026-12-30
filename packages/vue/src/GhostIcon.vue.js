import { computed, useAttrs } from 'vue';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    path: () => [],
    viewBox: '0 0 24 24',
    filled: false,
});
const slots = defineSlots();
const attrs = useAttrs();
// One element per entry: joining the entries would turn a relative `m` at the
// start of the second path into an offset from the end of the first.
const paths = computed(() => typeof props.path === 'string' ? [props.path] : props.path);
const paint = computed(() => props.filled
    ? { fill: 'currentColor' }
    : {
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
    });
// A function, not a computed: `attrs` is not reactive, and a changed attribute
// already renders the component again.
function rootAttributes() {
    // An icon is decoration until the consumer names it. A named icon that stayed
    // `aria-hidden` would lose its name without any visible sign.
    const isNamed = ['aria-label', 'aria-labelledby'].some((name) => attrs[name]);
    return {
        class: 'ghost-icon',
        'data-part': 'icon',
        ...(isNamed ? { role: 'img' } : { 'aria-hidden': 'true' }),
    };
}
const __VLS_defaults = {
    path: () => [],
    viewBox: '0 0 24 24',
    filled: false,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    if (slots.default) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...(rootAttributes()),
        });
        const __VLS_1 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_1({});
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...({ ...rootAttributes(), ...__VLS_unwrap(paint, {}) }),
            viewBox: (__VLS_ctx.viewBox),
            width: "1em",
            height: "1em",
            focusable: "false",
        });
        const __VLS_2 = __VLS_tryAsConstant((__VLS_unwrap(paths, {})));
        for (const [data, index] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                key: (index),
                d: (data),
            });
            // @ts-ignore
            [paint, viewBox, paths,];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
