import { computed, ref } from 'vue';
import { GhostCard, GhostPagination } from '@ghostvue/themes';
const pageSize = 24;
const totalProducts = 960;
const pageCount = totalProducts / pageSize;
const page = ref(15);
const rangeLabel = computed(() => {
    const start = (page.value - 1) * pageSize + 1;
    const end = Math.min(page.value * pageSize, totalProducts);
    return `Products ${String(start)}–${String(end)} of ${String(totalProducts)}`;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", ...{ class: "catalog" }, 'aria-label': "Product catalog",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        ...{ class: "catalog" },
        'aria-label': "Product catalog",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['catalog']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "catalog__row" },
    });
    /** @type {__VLS_StyleScopedClasses['catalog__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "catalog__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['catalog__status']} */ ;
    (__VLS_unwrap(rangeLabel, {}));
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostPagination} */
    GhostPagination;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        modelValue: (__VLS_unwrap(page, {})), pageCount: (__VLS_unwrap(pageCount, {})), siblingCount: (1), boundaryCount: (1), size: "sm", 'aria-label': "Catalog pages",
    }));
    const __VLS_8 = __VLS_7({
        modelValue: (__VLS_unwrap(page, {})),
        pageCount: (__VLS_unwrap(pageCount, {})),
        siblingCount: (1),
        boundaryCount: (1),
        size: "sm",
        'aria-label': "Catalog pages",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    // @ts-ignore
    [rangeLabel, page, pageCount,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
