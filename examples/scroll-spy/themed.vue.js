import { ref } from 'vue';
import { GhostScrollSpy, GhostScrollSpyItem, GhostScrollSpyLink, GhostScrollSpyList, } from '@ghostvue/themes';
const sections = [
    {
        id: 'rollout-plan',
        title: 'Plan the rollout',
        paragraphs: [
            'Write down who gets the feature first, which metric proves it works, and the number that would make you roll back.',
            'Agree on an owner for each stage so nobody waits for a sign-off that was never assigned.',
        ],
    },
    {
        id: 'rollout-flag',
        title: 'Ship behind a flag',
        paragraphs: [
            'Merge the code with the flag off. The release goes out like any other deploy, and nothing changes for customers yet.',
            'Turn the flag on for your own team first and use the feature for a day.',
        ],
    },
    {
        id: 'rollout-ramp',
        title: 'Ramp up traffic',
        paragraphs: [
            'Raise exposure in steps: 1%, 10%, 50%, then everyone. Hold each step long enough to see a full day of traffic.',
            'Pause the ramp, rather than pushing through, when a step looks worse than the one before it.',
        ],
    },
    {
        id: 'rollout-metrics',
        title: 'Watch the metrics',
        paragraphs: [
            'Compare error rates and latency between the flagged and unflagged groups, not against last week.',
            'If the rollback number from your plan is crossed, turn the flag off first and investigate second.',
        ],
    },
    {
        id: 'rollout-cleanup',
        title: 'Clean up the flag',
        paragraphs: [
            'Once everyone has had the feature for a full release cycle, delete the flag and the old code path in one change.',
        ],
    },
];
// The article scrolls inside its own panel, so the rail tracks this element
// instead of the window. Until the ref resolves the spy falls back to the
// window, then follows the panel once it mounts.
const article = ref(null);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['article-reader__scroller']} */ ;
    /** @type {__VLS_StyleScopedClasses['article-reader__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['article-reader__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['article-reader']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "article-reader-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['article-reader-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "article-reader" },
    });
    /** @type {__VLS_StyleScopedClasses['article-reader']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollSpy | typeof GhostScrollSpy} */
    GhostScrollSpy;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Article sections", container: (__VLS_unwrap(article, {})), probeOffset: (64), ...{ class: "article-reader__rail vp-raw" },
    }));
    const __VLS_2 = __VLS_1({
        label: "Article sections",
        container: (__VLS_unwrap(article, {})),
        probeOffset: (64),
        ...{ class: "article-reader__rail vp-raw" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['article-reader__rail']} */ ;
    /** @type {__VLS_StyleScopedClasses['vp-raw']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostScrollSpyList | typeof GhostScrollSpyList} */
    GhostScrollSpyList;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(sections, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostScrollSpyItem | typeof GhostScrollSpyItem} */
        GhostScrollSpyItem;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            key: (section.id),
        }));
        const __VLS_15 = __VLS_14({
            key: (section.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostScrollSpyLink | typeof GhostScrollSpyLink} */
        GhostScrollSpyLink;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            target: (section.id),
        }));
        const __VLS_21 = __VLS_20({
            target: (section.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        (section.title);
        // @ts-ignore
        [article, sections,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "article",
        ...{ class: "article-reader__scroller" },
        role: "region",
        'aria-label': "Roll out a feature flag",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['article-reader__scroller']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ...{ class: "article-reader__article" },
    });
    /** @type {__VLS_StyleScopedClasses['article-reader__article']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "article-reader__title" },
    });
    /** @type {__VLS_StyleScopedClasses['article-reader__title']} */ ;
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(sections, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            id: (section.id),
            key: (section.id),
            tabindex: "-1",
            ...{ class: "article-reader__section" },
        });
        /** @type {__VLS_StyleScopedClasses['article-reader__section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ...{ class: "article-reader__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['article-reader__heading']} */ ;
        (section.title);
        const __VLS_26 = __VLS_tryAsConstant((section.paragraphs));
        for (const [paragraph] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (paragraph),
                ...{ class: "article-reader__copy" },
            });
            /** @type {__VLS_StyleScopedClasses['article-reader__copy']} */ ;
            (paragraph);
            // @ts-ignore
            [sections,];
        }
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
