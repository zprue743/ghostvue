import { computed, reactive, ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostInlineAlert, } from '@ghostvue/themes';
const feeds = reactive({
    buoy: {
        name: 'Harbor buoy',
        reading: '1.2 m swell',
        age: 18,
        available: true,
    },
    wind: { name: 'Pier wind', reading: '14 kn SW', age: 9, available: true },
    tide: {
        name: 'Tide gauge',
        reading: '2.1 m rising',
        age: 9,
        available: true,
    },
});
const phase = ref('checking');
const copy = {
    checking: {
        tone: 'neutral',
        title: 'Checking 3 feeds…',
        message: 'Saved readings stay on screen until each feed responds.',
        action: 'Receive responses',
    },
    partial: {
        tone: 'danger',
        title: 'Harbor buoy is unavailable',
        message: 'Showing its saved reading. Pier wind and tide gauge are up to date.',
        action: 'Retry harbor buoy',
    },
    retrying: {
        tone: 'neutral',
        title: 'Retrying harbor buoy…',
        message: 'Its saved reading stays on screen until the feed responds.',
        action: 'Receive response',
    },
    current: {
        tone: 'accent',
        title: 'All 3 feeds are up to date',
        message: 'Readings refresh every 10 minutes.',
        action: 'Refresh feeds',
    },
};
const current = computed(() => copy[phase.value]);
function ageText(feed) {
    const prefix = feed.available ? 'Updated' : 'Saved';
    return feed.age === 0
        ? `${prefix} just now`
        : `${prefix} ${String(feed.age)} min ago`;
}
// Stand-ins for feed responses, so each phase can be inspected. Readings and
// their ages change outside the alert, so they are not announced.
function nextStep() {
    switch (phase.value) {
        case 'checking':
            feeds.wind = { ...feeds.wind, reading: '16 kn SW', age: 0 };
            feeds.tide = { ...feeds.tide, reading: '2.3 m rising', age: 0 };
            feeds.buoy.available = false;
            phase.value = 'partial';
            break;
        case 'partial':
            phase.value = 'retrying';
            break;
        case 'retrying':
            feeds.buoy = { ...feeds.buoy, reading: '1.4 m swell', age: 0 };
            feeds.buoy.available = true;
            phase.value = 'current';
            break;
        case 'current':
            for (const feed of Object.values(feeds))
                feed.age += 10;
            phase.value = 'checking';
            break;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "feed-status" },
        'aria-labelledby': "feed-status-title",
    });
    /** @type {__VLS_StyleScopedClasses['feed-status']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "feed-status-title",
            ...{ class: "feed-status__title" },
        });
        /** @type {__VLS_StyleScopedClasses['feed-status__title']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "feed-status__body" },
    });
    /** @type {__VLS_StyleScopedClasses['feed-status__body']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        announce: "status", variant: "soft", tone: (current.value.tone), headingLevel: (3),
    }));
    const __VLS_9 = __VLS_8({
        announce: "status",
        variant: "soft",
        tone: (current.value.tone),
        headingLevel: (3),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    {
        const { title: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
        (current.value.title);
        // @ts-ignore
        [current, current,];
    }
    {
        const { message: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        (current.value.message);
        // @ts-ignore
        [current,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "feed-status__list" },
    });
    /** @type {__VLS_StyleScopedClasses['feed-status__list']} */ ;
    const __VLS_15 = __VLS_tryAsConstant((__VLS_unwrap(feeds, {})));
    for (const [feed] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (feed.name),
            ...{ class: "feed-status__item" },
        });
        /** @type {__VLS_StyleScopedClasses['feed-status__item']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "feed-status__name" },
        });
        /** @type {__VLS_StyleScopedClasses['feed-status__name']} */ ;
        (feed.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "feed-status__reading" },
        });
        /** @type {__VLS_StyleScopedClasses['feed-status__reading']} */ ;
        (feed.reading);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "feed-status__age" },
        });
        /** @type {__VLS_StyleScopedClasses['feed-status__age']} */ ;
        (ageText(feed));
        if (!feed.available) {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                size: "sm", tone: "danger", variant: "soft",
            }));
            const __VLS_18 = __VLS_17({
                size: "sm",
                tone: "danger",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            var __VLS_19;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
            // @ts-ignore
            [feeds,];
        }
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_22 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_23;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_25 = __VLS_24({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        let __VLS_28;
        const __VLS_29 = {
            /** @type {typeof __VLS_28.click} */
            onClick: (nextStep),
        };
        void __VLS_29;
        var __VLS_26;
        var __VLS_27;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
        (current.value.action);
        // @ts-ignore
        [current,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
