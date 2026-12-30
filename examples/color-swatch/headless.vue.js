import { GhostColorSwatch } from '@ghostvue/vue';
const labels = [
    { name: 'Bug', color: 'crimson' },
    { name: 'Feature', color: 'oklch(0.55 0.2 260)' },
    { name: 'Question', color: 'rebeccapurple' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['labels']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "labels" },
    });
    /** @type {__VLS_StyleScopedClasses['labels']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(labels, {})));
    for (const [label] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (label.name),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostColorSwatch} */
        GhostColorSwatch;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ class: "dot" }, color: (label.color),
        }));
        const __VLS_3 = __VLS_2({
            ...{ class: "dot" },
            color: (label.color),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['dot']} */ ;
        (label.name);
        // @ts-ignore
        [labels,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
