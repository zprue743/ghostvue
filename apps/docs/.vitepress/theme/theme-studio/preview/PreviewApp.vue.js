import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, } from 'vue';
import { GhostAvatar, GhostButton, GhostNavigationShell, GhostNavigationShellContent, GhostNavigationShellPanel, GhostNavigationShellTrigger, } from '@ghostvue/themes';
import { themePreviewHash, themePreviewViews, } from '../preview-theme';
/*
 * Tideline as one app: the screens from the Examples section, an overview and
 * a page with every component. The hash picks the view, so each one has a link
 * and the page around the frame can change it without a message.
 */
const screens = {
    overview: defineAsyncComponent(() => import('../../../../showcases/overview/OverviewApp.vue')),
    billing: defineAsyncComponent(() => import('../../../../showcases/billing-ops/BillingApp.vue')),
    deployments: defineAsyncComponent(() => import('../../../../showcases/deploy-console/DeployApp.vue')),
    settings: defineAsyncComponent(() => import('../../../../showcases/workspace-settings/SettingsApp.vue')),
    components: defineAsyncComponent(() => import('../../../../showcases/components/ComponentsScreen.vue')),
};
function viewFromAddress() {
    const { hash } = window.location;
    return themePreviewViews.find(({ id }) => themePreviewHash(id) === hash)?.id;
}
const current = ref(viewFromAddress() ?? 'overview');
const title = computed(() => themePreviewViews.find((view) => view.id === current.value)?.title);
const heading = useTemplateRef('heading');
/** A new view starts at the top, with focus on its heading as on a new page. */
async function followAddress() {
    const next = viewFromAddress();
    if (!next) {
        // The browser has followed a link to a place inside the view. The address
        // goes back to the view, so that a reload opens it again.
        window.history.replaceState(null, '', themePreviewHash(current.value));
        return;
    }
    if (next === current.value)
        return;
    current.value = next;
    await nextTick();
    window.scrollTo(0, 0);
    // Not when the page around the frame changed the view: focus stays there.
    if (document.hasFocus())
        heading.value?.focus({ preventScroll: true });
}
/** The examples link to other pages, which would open in place of the app. */
function stayInApp(event) {
    const link = event.target instanceof Element
        ? event.target.closest('a[href]')
        : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download'))
        return;
    const { origin, pathname } = window.location;
    if (link.origin !== origin || link.pathname !== pathname) {
        event.preventDefault();
    }
}
function onHashChange() {
    void followAddress();
}
onMounted(() => {
    window.addEventListener('hashchange', onHashChange);
    // On the document, for the links in menus and cards that open in `<body>`.
    document.addEventListener('click', stayInApp);
});
onBeforeUnmount(() => {
    window.removeEventListener('hashchange', onHashChange);
    document.removeEventListener('click', stayInApp);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    __VLS_withDotValue(screens, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['tideline__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['tideline__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['tideline__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['tideline__link']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNavigationShell | typeof GhostNavigationShell} */
    GhostNavigationShell;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "tideline" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "tideline" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['tideline']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostNavigationShellPanel | typeof GhostNavigationShellPanel} */
    GhostNavigationShellPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "tideline__nav" },
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "tideline__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['tideline__nav']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tideline__brand" },
    });
    /** @type {__VLS_StyleScopedClasses['tideline__brand']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "tideline__links" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['tideline__links']} */ ;
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(themePreviewViews, {})));
    for (const [view] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (view.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            ...{ class: "tideline__link" },
            href: (__VLS_unwrap(themePreviewHash, {})(view.id)),
            'aria-current': (view.id === current.value ? 'page' : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['tideline__link']} */ ;
        (view.title);
        // @ts-ignore
        [themePreviewViews, themePreviewHash, current,];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostNavigationShellContent | typeof GhostNavigationShellContent} */
    GhostNavigationShellContent;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "tideline__content" },
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "tideline__content" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['tideline__content']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "tideline__header" },
    });
    /** @type {__VLS_StyleScopedClasses['tideline__header']} */ ;
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostNavigationShellTrigger | typeof GhostNavigationShellTrigger} */
    GhostNavigationShellTrigger;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_21 = __VLS_20({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [GhostButton,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "tideline__workspace" },
    });
    /** @type {__VLS_StyleScopedClasses['tideline__workspace']} */ ;
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostAvatar} */
    GhostAvatar;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        name: "Maya Okafor", size: "sm",
    }));
    const __VLS_27 = __VLS_26({
        name: "Maya Okafor",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    __VLS_asFunctionalElement1(__VLS_intrinsics.main, __VLS_intrinsics.main)({
        ...{ class: "tideline__main" },
    });
    /** @type {__VLS_StyleScopedClasses['tideline__main']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ref: "heading",
        ...{ class: "tideline__title" },
        tabindex: "-1",
    });
    /** @type {__VLS_StyleScopedClasses['tideline__title']} */ ;
    (__VLS_unwrap(title, {}));
    const __VLS_30 = (screens.value[current.value]);
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        key: (current.value),
    }));
    const __VLS_32 = __VLS_31({
        key: (current.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    // @ts-ignore
    [current, current, title, screens,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
