import { ref } from 'vue';
import { GhostScrollSpy, GhostScrollSpyItem, GhostScrollSpyLink, GhostScrollSpyList, } from '@ghostvue/themes';
/*
 * What a CMS or a Markdown build gives you: ids, titles and the text. The list
 * of links comes from the same data, so it is in the server's HTML too.
 */
const guide = [
    {
        id: 'backup-schedule',
        title: 'Choose a schedule',
        text: [
            'Daily backups suit most projects. Pick hourly ones for a database that people write to all day.',
            'Backups run at a quiet hour in the region of the project. Moving a project moves the hour with it.',
            'A backup that takes longer than its interval skips the next run instead of overlapping it.',
        ],
    },
    {
        id: 'backup-keep',
        title: 'Decide how long to keep them',
        text: ['Thirty days is the default.'],
    },
    {
        id: 'backup-region',
        title: 'Copy to a second region',
        text: ['Turn this on for production.'],
    },
    {
        id: 'backup-restore',
        title: 'Practise a restore',
        text: [
            'Restore into a new project first, never over the one that is running, and compare a few records by hand.',
            'Write down how long it took. That number is the outage you can promise.',
            'Check what a restore leaves out. Secrets, scheduled jobs and files in storage often live outside the database, and each needs its own copy.',
            'Keep the steps where the person on call can read them while the project is down.',
            'Repeat it every quarter, and after each change of the schema.',
        ],
    },
    {
        id: 'backup-alerts',
        title: 'Hear about a failure',
        text: ['Send failed runs to the channel that the on-call engineer reads.'],
    },
];
const outline = guide.map(({ id, title }) => ({ id, title }));
// The guide scrolls in its own panel here. A page that scrolls in the window
// leaves `container` out and sets `scroll-padding-top` on `html`.
const panel = ref(null);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['guide__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['guide__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['guide__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['guide__section']} */ ;
    /** @type {__VLS_StyleScopedClasses['guide']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "guide-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['guide-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "guide" },
    });
    /** @type {__VLS_StyleScopedClasses['guide']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollSpy | typeof GhostScrollSpy} */
    GhostScrollSpy;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "On this page", container: (__VLS_unwrap(panel, {})), probeOffset: (88), ...{ class: "vp-raw" },
    }));
    const __VLS_2 = __VLS_1({
        label: "On this page",
        container: (__VLS_unwrap(panel, {})),
        probeOffset: (88),
        ...{ class: "vp-raw" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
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
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(outline, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostScrollSpyItem | typeof GhostScrollSpyItem} */
        GhostScrollSpyItem;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            key: (entry.id),
        }));
        const __VLS_15 = __VLS_14({
            key: (entry.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostScrollSpyLink | typeof GhostScrollSpyLink} */
        GhostScrollSpyLink;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            target: (entry.id),
        }));
        const __VLS_21 = __VLS_20({
            target: (entry.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        (entry.title);
        // @ts-ignore
        [panel, outline,];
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
        ref: "panel",
        ...{ class: "guide__panel" },
        role: "region",
        'aria-label': "Backups",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['guide__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "guide__header" },
    });
    /** @type {__VLS_StyleScopedClasses['guide__header']} */ ;
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(guide, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            id: (section.id),
            key: (section.id),
            tabindex: "-1",
            ...{ class: "guide__section" },
        });
        /** @type {__VLS_StyleScopedClasses['guide__section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (section.title);
        const __VLS_26 = __VLS_tryAsConstant((section.text));
        for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (line),
            });
            (line);
            // @ts-ignore
            [guide,];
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
