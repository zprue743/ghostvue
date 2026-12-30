import { computed } from 'vue';
import { useGhostLink } from '@ghostvue/vue';
const { rootProps } = useGhostLink({
    href: () => '/components/badge',
});
const hostProps = computed(() => rootProps.value);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...(__VLS_unwrap(hostProps, {})),
    });
    // @ts-ignore
    [hostProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
