import { GhostCard } from '@ghostvue/themes';
const guides = [
    { title: 'First steps', text: 'Set up a project and add your team.' },
    { title: 'Importing data', text: 'Bring a spreadsheet and check it.' },
    { title: 'Sharing', text: 'Decide who can see and who can edit.' },
    { title: 'Reports', text: 'Send a summary every Monday.' },
    { title: 'Shortcuts', text: 'Do the common things from the keyboard.' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['guides']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "guides" },
        role: "region",
        'aria-label': "Guides",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['guides']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(guides, {})));
    for (const [guide] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (guide.title), ...{ class: "guides__card" },
        }));
        const __VLS_3 = __VLS_2({
            key: (guide.title),
            ...{ class: "guides__card" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['guides__card']} */ ;
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        {
            const { header: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            (guide.title);
            // @ts-ignore
            [guides,];
        }
        (guide.text);
        // @ts-ignore
        [];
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
