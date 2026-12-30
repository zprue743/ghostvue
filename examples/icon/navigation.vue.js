import { ref } from 'vue';
import { GhostIcon } from '@ghostvue/themes';
/*
 * GhostVue ships no artwork, so the app keeps its own map from names to path
 * data. The names stay typed, and unused icons are easy to find and delete.
 */
const icons = {
    projects: [
        'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z',
        'm4 7.5 8 4.5 8-4.5',
        'M12 12v9',
    ],
    deployments: ['M12 15V4', 'M7.5 8.5 12 4l4.5 4.5', 'M4 15v5h16v-5'],
    traffic: ['M3 12h4l3-8 4 16 3-8h4'],
    billing: ['M3 6h18v12H3z', 'M3 10h18', 'M7 14.5h3'],
};
const pages = [
    { id: 'projects', title: 'Projects' },
    { id: 'deployments', title: 'Deployments' },
    { id: 'traffic', title: 'API traffic' },
    { id: 'billing', title: 'Billing' },
];
const currentId = ref('deployments');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currentId, {});
    __VLS_withDotValue(icons, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['rail__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail__link']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ...{ class: "rail" },
        'aria-label': "Workspace",
    });
    /** @type {__VLS_StyleScopedClasses['rail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "rail__links" },
    });
    /** @type {__VLS_StyleScopedClasses['rail__links']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(pages, {})));
    for (const [page] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (page.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (currentId.value = page.id);
                    // @ts-ignore
                    [pages, currentId,];
                } },
            ...{ class: "rail__link" },
            href: (`#${page.id}`),
            'aria-current': (page.id === currentId.value ? 'page' : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['rail__link']} */ ;
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            path: (icons.value[page.id]), ...{ class: "rail__icon" },
        }));
        const __VLS_3 = __VLS_2({
            path: (icons.value[page.id]),
            ...{ class: "rail__icon" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['rail__icon']} */ ;
        (page.title);
        // @ts-ignore
        [currentId, icons,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
