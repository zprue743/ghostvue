import { GhostSkeleton } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
        'aria-busy': "true",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
    const __VLS_0 = __VLS_tryAsConstant((3));
    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            key: (row),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            as: "td",
        }));
        const __VLS_3 = __VLS_2({
            as: "td",
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            as: "td", ...{ style: {} },
        }));
        const __VLS_8 = __VLS_7({
            as: "td",
            ...{ style: {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            shape: "circle", ...{ style: {} },
        }));
        const __VLS_13 = __VLS_12({
            shape: "circle",
            ...{ style: {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
