import { useId } from 'vue';
import { GhostCitation, GhostLink } from '@ghostvue/themes';
const tower = {
    index: 1,
    href: 'https://example.org/tower',
    title: 'Tower facts and figures',
    description: 'Height, weight and construction dates, with the measurements taken after the 2022 antenna was fitted.',
};
const visitors = {
    index: 2,
    href: 'https://stats.example.com/visits/2024',
    title: 'Visitors to paid monuments, 2024',
};
// Nothing is known about this one yet: a plain link, without a preview.
const paint = { index: 3, href: 'https://example.net/paint' };
const sources = [tower, visitors, paint];
const headingId = useId();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['cited']} */ ;
    /** @type {__VLS_StyleScopedClasses['cited__sources']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cited" },
    });
    /** @type {__VLS_StyleScopedClasses['cited']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCitation} */
    GhostCitation;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...(__VLS_unwrap(tower, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...(__VLS_unwrap(tower, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostCitation} */
    GhostCitation;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...(__VLS_unwrap(visitors, {})),
    }));
    const __VLS_7 = __VLS_6({
        ...(__VLS_unwrap(visitors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostCitation} */
    GhostCitation;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ...(__VLS_unwrap(paint, {})),
    }));
    const __VLS_12 = __VLS_11({
        ...(__VLS_unwrap(paint, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostCitation} */
    GhostCitation;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        ...(__VLS_unwrap(tower, {})),
    }));
    const __VLS_17 = __VLS_16({
        ...(__VLS_unwrap(tower, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: (__VLS_unwrap(headingId, {})),
        ...{ class: "cited__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['cited__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "cited__sources" },
        'aria-labelledby': (__VLS_unwrap(headingId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['cited__sources']} */ ;
    const __VLS_20 = __VLS_tryAsConstant((__VLS_unwrap(sources, {})));
    for (const [source] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (source.index),
        });
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
        GhostLink;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            href: (source.href),
        }));
        const __VLS_23 = __VLS_22({
            href: (source.href),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        var __VLS_24;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        (source.title ?? 'example.net');
        // @ts-ignore
        [tower, tower, visitors, paint, headingId, headingId, sources,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
