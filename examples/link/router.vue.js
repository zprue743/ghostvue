import { defineComponent, h } from 'vue';
import { GhostLink } from '@ghostvue/themes';
/**
 * Stand-in for RouterLink or NuxtLink, so this file runs without a router.
 * In an app, pass the router's own link component to `as` instead.
 */
const AppRouterLink = defineComponent({
    name: 'AppRouterLink',
    props: {
        to: { type: String, required: true },
    },
    setup(props, { slots }) {
        return () => h('a', { href: props.to }, slots['default']?.());
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
    GhostLink;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: (__VLS_unwrap(AppRouterLink, {})), to: "/components/button",
    }));
    const __VLS_2 = __VLS_1({
        as: (__VLS_unwrap(AppRouterLink, {})),
        to: "/components/button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [AppRouterLink,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
