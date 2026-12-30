import { useTemplateRef } from 'vue';
import { useGhostInteractiveSurface } from '@ghostvue/vue';
const host = useTemplateRef('host');
const { rootProps } = useGhostInteractiveSurface(host);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['report-card__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ref: "host",
        ...{ class: "report-card" },
        ...(__VLS_unwrap(rootProps, {})),
    });
    /** @type {__VLS_StyleScopedClasses['report-card']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
        'data-part': "glow",
        'aria-hidden': "true",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "report-card__title" },
    });
    /** @type {__VLS_StyleScopedClasses['report-card__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "report-card__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['report-card__copy']} */ ;
    // @ts-ignore
    [rootProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
