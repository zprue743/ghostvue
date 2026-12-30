import { GhostBadge, GhostCard, GhostScrollArea } from '@ghostvue/themes';
/*
 * Six environments never fit a phone-width card, so the strip scrolls on the
 * inline axis instead of wrapping into an uneven grid. The tiles hold no
 * links or buttons: the scroll root itself becomes the keyboard stop, which
 * is why `label` names the region.
 */
const environments = [
    {
        name: 'Production',
        region: 'us-east-1',
        version: 'v2.14.0',
        status: 'Healthy',
        tone: 'neutral',
    },
    {
        name: 'Canary',
        region: 'us-east-1',
        version: 'v2.15.0-rc.2',
        status: 'Rolling out',
        tone: 'accent',
    },
    {
        name: 'Staging',
        region: 'us-west-2',
        version: 'v2.15.0-rc.2',
        status: 'Healthy',
        tone: 'neutral',
    },
    {
        name: 'EU mirror',
        region: 'eu-central-1',
        version: 'v2.13.4',
        status: 'Degraded',
        tone: 'danger',
    },
    {
        name: 'QA',
        region: 'us-west-2',
        version: 'v2.15.0-rc.3',
        status: 'Deploying',
        tone: 'accent',
    },
    {
        name: 'Preview 482',
        region: 'us-west-2',
        version: 'pr-482',
        status: 'Idle',
        tone: 'neutral',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(environments, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['environment-strip__version']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "environment-strip" },
    });
    /** @type {__VLS_StyleScopedClasses['environment-strip']} */ ;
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "environment-strip__header" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "environment-strip__title" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "neutral", variant: "outline", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            tone: "neutral",
            variant: "outline",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (environments.value.length);
        // @ts-ignore
        [environments,];
        // @ts-ignore
        [];
    }
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        label: "Deployment environments", orientation: "horizontal", ...{ class: "environment-strip__scroll" },
    }));
    const __VLS_15 = __VLS_14({
        label: "Deployment environments",
        orientation: "horizontal",
        ...{ class: "environment-strip__scroll" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['environment-strip__scroll']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "environment-strip__list" },
    });
    /** @type {__VLS_StyleScopedClasses['environment-strip__list']} */ ;
    const __VLS_19 = __VLS_tryAsConstant((environments.value));
    for (const [environment] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (environment.name),
            ...{ class: "environment-strip__tile" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__tile']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "environment-strip__name" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__name']} */ ;
        (environment.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "environment-strip__region" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__region']} */ ;
        (environment.region);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "environment-strip__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__meta']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "environment-strip__version" },
        });
        /** @type {__VLS_StyleScopedClasses['environment-strip__version']} */ ;
        (environment.version);
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            tone: (environment.tone), variant: "soft", size: "sm",
        }));
        const __VLS_22 = __VLS_21({
            tone: (environment.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        (environment.status);
        // @ts-ignore
        [environments,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
