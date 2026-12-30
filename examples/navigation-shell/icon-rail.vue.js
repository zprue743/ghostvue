import { computed, ref } from 'vue';
import { GhostButton, GhostIcon, GhostNavigationShell, GhostNavigationShellContent, GhostNavigationShellPanel, GhostNavigationShellTrigger, GhostTooltip, GhostTooltipContent, GhostTooltipTrigger, } from '@ghostvue/themes';
import { GhostVisuallyHidden } from '@ghostvue/vue';
const pages = [
    {
        id: 'projects',
        title: 'Projects',
        icon: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z',
    },
    { id: 'traffic', title: 'API traffic', icon: 'M3 12h4l3-8 4 16 3-8h4' },
    { id: 'billing', title: 'Billing', icon: ['M3 6h18v12H3z', 'M3 10h18'] },
];
const railIcon = ['M3 4h18v16H3z', 'M9 4v16'];
const currentId = ref('projects');
const currentPage = computed(() => pages.find((page) => page.id === currentId.value));
// Read this from a cookie in an app that renders on the server, so that the
// first paint already has the right width.
const collapsed = ref(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(collapsed, {});
    __VLS_withDotValue(currentId, {});
    __VLS_withDotValue(currentPage, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['console']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__nav']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__page']} */ ;
    /** @type {__VLS_StyleScopedClasses['console__page']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNavigationShell | typeof GhostNavigationShell} */
    GhostNavigationShell;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "console" }, ...{ style: ({ '--ghost-navigation-shell-rail-size': collapsed.value ? '4rem' : '16rem', }) },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "console" },
        ...{ style: ({
                '--ghost-navigation-shell-rail-size': collapsed.value ? '4rem' : '16rem',
            }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['console']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostNavigationShellPanel | typeof GhostNavigationShellPanel} */
    GhostNavigationShellPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        label: "Console", ...{ class: "console__nav" },
    }));
    const __VLS_8 = __VLS_7({
        label: "Console",
        ...{ class: "console__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['console__nav']} */ ;
    var __VLS_9;
    {
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const [{ layout }] = __VLS_vSlot(__VLS_nonNull(__VLS_11));
        if (layout === 'wide') {
            let __VLS_12;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ class: "console__toggle" }, variant: "ghost", tone: "neutral", size: "sm", 'aria-label': "Collapse navigation", 'aria-pressed': (collapsed.value),
            }));
            const __VLS_14 = __VLS_13({
                ...{ 'onClick': {} },
                ...{ class: "console__toggle" },
                variant: "ghost",
                tone: "neutral",
                size: "sm",
                'aria-label': "Collapse navigation",
                'aria-pressed': (collapsed.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            let __VLS_17;
            const __VLS_18 = {
                /** @type {typeof __VLS_17.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(layout === 'wide'))
                        throw 0;
                    return (collapsed.value = !collapsed.value);
                    // @ts-ignore
                    [collapsed, collapsed, collapsed, collapsed,];
                },
            };
            void __VLS_18;
            /** @type {__VLS_StyleScopedClasses['console__toggle']} */ ;
            var __VLS_15;
            var __VLS_16;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                path: (__VLS_unwrap(railIcon, {})),
            }));
            const __VLS_22 = __VLS_21({
                path: (__VLS_unwrap(railIcon, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_21));
            // @ts-ignore
            [railIcon,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "console__links" },
        });
        /** @type {__VLS_StyleScopedClasses['console__links']} */ ;
        const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(pages, {})));
        for (const [page] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (page.id),
            });
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
            GhostTooltip;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            }));
            const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
            GhostTooltipTrigger;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                ...{ 'onClick': {} }, as: "a", ...{ class: "console__link" }, disabled: (!collapsed.value || layout === 'narrow'), href: (`#${page.id}`), 'aria-current': (page.id === currentId.value ? 'page' : undefined),
            }));
            const __VLS_34 = __VLS_33({
                ...{ 'onClick': {} },
                as: "a",
                ...{ class: "console__link" },
                disabled: (!collapsed.value || layout === 'narrow'),
                href: (`#${page.id}`),
                'aria-current': (page.id === currentId.value ? 'page' : undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            let __VLS_37;
            const __VLS_38 = {
                /** @type {typeof __VLS_37.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (currentId.value = page.id);
                    // @ts-ignore
                    [collapsed, pages, currentId, currentId,];
                },
            };
            void __VLS_38;
            /** @type {__VLS_StyleScopedClasses['console__link']} */ ;
            var __VLS_35;
            var __VLS_36;
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
            let __VLS_40;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                // @ts-ignore
                path: (page.icon),
            }));
            const __VLS_42 = __VLS_41({
                path: (page.icon),
            }, ...__VLS_functionalComponentArgsRest(__VLS_41));
            if (collapsed.value && layout === 'wide') {
                let __VLS_45;
                /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
                GhostVisuallyHidden;
                // @ts-ignore
                const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                }));
                const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
                var __VLS_48;
                const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
                (page.title);
                // @ts-ignore
                [collapsed,];
            }
            else {
                (page.title);
            }
            // @ts-ignore
            [];
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
            GhostTooltipContent;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                placement: "right", offset: (12), role: "none",
            }));
            const __VLS_53 = __VLS_52({
                placement: "right",
                offset: (12),
                role: "none",
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            var __VLS_54;
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            (page.title);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    let __VLS_57;
    /** @ts-ignore @type { | typeof GhostNavigationShellContent | typeof GhostNavigationShellContent} */
    GhostNavigationShellContent;
    // @ts-ignore
    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
    // @ts-ignore
    }));
    const __VLS_59 = __VLS_58({}, ...__VLS_functionalComponentArgsRest(__VLS_58));
    var __VLS_60;
    const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "console__header" },
    });
    /** @type {__VLS_StyleScopedClasses['console__header']} */ ;
    let __VLS_63;
    /** @ts-ignore @type { | typeof GhostNavigationShellTrigger | typeof GhostNavigationShellTrigger} */
    GhostNavigationShellTrigger;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_65 = __VLS_64({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_64));
    var __VLS_66;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
    // @ts-ignore
    [GhostButton,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    if (currentPage.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "console__page" },
        });
        /** @type {__VLS_StyleScopedClasses['console__page']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (currentPage.value.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    }
    // @ts-ignore
    [currentPage, currentPage,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
