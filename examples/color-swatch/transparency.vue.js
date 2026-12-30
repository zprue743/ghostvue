import { GhostColorSwatch } from '@ghostvue/themes';
const sizes = ['sm', 'md', 'lg'];
const colors = [
    { name: 'Opaque', color: '#7c3aed' },
    { name: 'Half transparent', color: 'rgb(124 58 237 / 50%)' },
    { name: 'Transparent', color: 'transparent' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['swatch-transparency']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "swatch-transparency" },
    });
    /** @type {__VLS_StyleScopedClasses['swatch-transparency']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(colors, {})));
    for (const [{ name, color }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (name),
        });
        const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(sizes, {})));
        for (const [size] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            let __VLS_2;
            /** @ts-ignore @type { | typeof GhostColorSwatch} */
            GhostColorSwatch;
            // @ts-ignore
            const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                // @ts-ignore
                key: (size), color: (color), size: (size),
            }));
            const __VLS_4 = __VLS_3({
                key: (size),
                color: (color),
                size: (size),
            }, ...__VLS_functionalComponentArgsRest(__VLS_3));
            // @ts-ignore
            [colors, sizes,];
        }
        (name);
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostColorSwatch} */
    GhostColorSwatch;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ class: "large-circle" }, color: "rgb(124 58 237 / 50%)",
    }));
    const __VLS_9 = __VLS_8({
        ...{ class: "large-circle" },
        color: "rgb(124 58 237 / 50%)",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    /** @type {__VLS_StyleScopedClasses['large-circle']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
