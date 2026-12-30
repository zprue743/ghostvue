import { ref } from 'vue';
import { GhostScrollSpy, GhostScrollSpyItem, GhostScrollSpyLink, GhostScrollSpyList, } from '@ghostvue/themes';
const sections = [
    {
        id: 'trip-pack',
        title: 'Pack the essentials',
        paragraphs: [
            'Lay out water, a map, a headlamp, and a warm layer before anything else goes in the bag.',
            'Weigh the pack once it is full. If it is more than a fifth of your weight, take something out.',
        ],
    },
    {
        id: 'trip-route',
        title: 'Choose a route',
        paragraphs: [
            'Pick a loop you can finish with two hours of daylight to spare, and note the points where you can turn back.',
            'Leave the route and your expected return time with someone who is staying home.',
        ],
    },
    {
        id: 'trip-weather',
        title: 'Check the weather',
        paragraphs: [
            'Look at the forecast for the summit, not the trailhead. Wind and cloud change faster up high.',
        ],
    },
];
// The guide scrolls inside its own panel, so the rail tracks this element.
const guide = ref(null);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['trip-guide__scroller']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip-guide__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip-guide__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['trip-guide']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "trip-guide-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "trip-guide" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollSpy | typeof GhostScrollSpy} */
    GhostScrollSpy;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Guide sections", container: (__VLS_unwrap(guide, {})), probeOffset: (64), beforeFirst: "none", ...{ class: "trip-guide__rail vp-raw" },
    }));
    const __VLS_2 = __VLS_1({
        label: "Guide sections",
        container: (__VLS_unwrap(guide, {})),
        probeOffset: (64),
        beforeFirst: "none",
        ...{ class: "trip-guide__rail vp-raw" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['trip-guide__rail']} */ ;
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
            key: (section.id), target: (section.id),
        }));
        const __VLS_15 = __VLS_14({
            key: (section.id),
            target: (section.id),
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
        [guide, sections,];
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
        ref: "guide",
        ...{ class: "trip-guide__scroller" },
        role: "region",
        'aria-label': "Plan a day hike",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__scroller']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ...{ class: "trip-guide__article" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__article']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "trip-guide__hero" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__hero']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "trip-guide__eyebrow" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__eyebrow']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "trip-guide__title" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "trip-guide__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['trip-guide__copy']} */ ;
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(sections, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            id: (section.id),
            key: (section.id),
            tabindex: "-1",
            ...{ class: "trip-guide__section" },
        });
        /** @type {__VLS_StyleScopedClasses['trip-guide__section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ...{ class: "trip-guide__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['trip-guide__heading']} */ ;
        (section.title);
        const __VLS_26 = __VLS_tryAsConstant((section.paragraphs));
        for (const [paragraph] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (paragraph),
                ...{ class: "trip-guide__copy" },
            });
            /** @type {__VLS_StyleScopedClasses['trip-guide__copy']} */ ;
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
