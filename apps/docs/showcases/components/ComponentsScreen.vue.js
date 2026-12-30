import ActionsGroup from './ActionsGroup.vue';
import ChartsGroup from './ChartsGroup.vue';
import ChatGroup from './ChatGroup.vue';
import ChoicesGroup from './ChoicesGroup.vue';
import ContentGroup from './ContentGroup.vue';
import DataGroup from './DataGroup.vue';
import DatesGroup from './DatesGroup.vue';
import NavigationGroup from './NavigationGroup.vue';
import OverlaysGroup from './OverlaysGroup.vue';
import TextInputsGroup from './TextInputsGroup.vue';
/*
 * Every themed component on one page, so that a theme can be judged at a
 * glance. Most of it is the examples from the component pages. The files in
 * `states/` add states and variants that no single example shows together.
 *
 * tests/integration/theme-studio-components.test.ts fails when a themed
 * component is missing here.
 */
const groups = [
    { title: 'Actions', content: ActionsGroup },
    { title: 'Text and numbers', content: TextInputsGroup },
    { title: 'Choices', content: ChoicesGroup },
    { title: 'Dates and times', content: DatesGroup },
    { title: 'Overlays', content: OverlaysGroup },
    { title: 'Navigation', content: NavigationGroup },
    { title: 'Status and content', content: ContentGroup },
    { title: 'Chat and code', content: ChatGroup },
    { title: 'Data', content: DataGroup },
    { title: 'Charts', content: ChartsGroup },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "gallery" },
    });
    /** @type {__VLS_StyleScopedClasses['gallery']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(groups, {})));
    for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            key: (group.title),
            ...{ class: "gallery__group" },
            'aria-label': (group.title),
        });
        /** @type {__VLS_StyleScopedClasses['gallery__group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "gallery__title" },
        });
        /** @type {__VLS_StyleScopedClasses['gallery__title']} */ ;
        (group.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "gallery__grid" },
        });
        /** @type {__VLS_StyleScopedClasses['gallery__grid']} */ ;
        const __VLS_1 = (group.content);
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        }));
        const __VLS_3 = __VLS_2({}, ...__VLS_functionalComponentArgsRest(__VLS_2));
        // @ts-ignore
        [groups,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
