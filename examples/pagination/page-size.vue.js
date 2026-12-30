import { computed, ref } from 'vue';
import { GhostCard, GhostInput, GhostNumberInput, GhostPagination, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
const customers = [
    'Northstar Studio',
    'Fieldwork Labs',
    'Canopy Digital',
    'Harbor & Co.',
    'Summit Supply',
];
// Deterministic local data. A real app fetches one page and the total.
const orders = Array.from({ length: 128 }, (_, index) => ({
    id: `ORD-${String(4001 + index)}`,
    customer: customers[index % customers.length] ?? 'Unknown',
}));
const pageSizes = [5, 10, 20, 50];
const query = ref('');
const size = ref(5);
const page = ref(4);
const matches = computed(() => {
    const text = query.value.trim().toLowerCase();
    return orders.filter((order) => `${order.id} ${order.customer}`.toLowerCase().includes(text));
});
const total = computed(() => matches.value.length);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / size.value)));
const firstRow = computed(() => (page.value - 1) * size.value);
const visible = computed(() => matches.value.slice(firstRow.value, firstRow.value + size.value));
const rangeText = computed(() => total.value === 0
    ? 'No results'
    : `${String(firstRow.value + 1)}–${String(firstRow.value + visible.value.length)} of ${String(total.value)}`);
// Stay at the first row the user was looking at, not at the page number.
function setSize(next) {
    const row = firstRow.value;
    size.value = next;
    page.value = Math.floor(row / next) + 1;
}
// The pager shows the last page when the total shrinks, but it does not emit:
// clamp the page where the total changes.
function search(next) {
    query.value = next;
    page.value = Math.min(page.value, pageCount.value);
}
function jump(next) {
    if (next != null)
        page.value = next;
}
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
        ...{ class: "orders" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "orders" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['orders']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "orders__field orders__search" },
    });
    /** @type {__VLS_StyleScopedClasses['orders__field']} */ ;
    /** @type {__VLS_StyleScopedClasses['orders__search']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "orders-search",
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, id: "orders-search", type: "search", modelValue: (__VLS_unwrap(query, {})),
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onUpdate:modelValue': {} },
        id: "orders-search",
        type: "search",
        modelValue: (__VLS_unwrap(query, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.'update:modelValue'} */
        'onUpdate:modelValue': (search),
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        containHorizontal: true, scrollLabel: "Orders", 'aria-label': "Orders",
    }));
    const __VLS_15 = __VLS_14({
        containHorizontal: true,
        scrollLabel: "Orders",
        'aria-label': "Orders",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
    GhostTableHead;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_33 = __VLS_32({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    // @ts-ignore
    [query,];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_39 = __VLS_38({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
    GhostTableBody;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
    // @ts-ignore
    }));
    const __VLS_45 = __VLS_44({}, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    const __VLS_49 = __VLS_tryAsConstant((__VLS_unwrap(visible, {})));
    for (const [order] of __VLS_vFor(__VLS_nonNull(__VLS_49))) {
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            key: (order.id),
        }));
        const __VLS_52 = __VLS_51({
            key: (order.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            scope: "row",
        }));
        const __VLS_58 = __VLS_57({
            scope: "row",
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        (order.id);
        // @ts-ignore
        [visible,];
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        }));
        const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
        (order.customer);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    {
        const { footer: __VLS_68 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "orders__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['orders__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "orders__field" },
        });
        /** @type {__VLS_StyleScopedClasses['orders__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: "orders-size",
        });
        let __VLS_69;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (String(__VLS_unwrap(size, {}))),
        }));
        const __VLS_71 = __VLS_70({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (String(__VLS_unwrap(size, {}))),
        }, ...__VLS_functionalComponentArgsRest(__VLS_70));
        let __VLS_74;
        const __VLS_75 = {
            /** @type {typeof __VLS_74.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (setSize(Number($event)));
                // @ts-ignore
                [size,];
            },
        };
        void __VLS_75;
        var __VLS_72;
        var __VLS_73;
        const { default: __VLS_76 } = __VLS_nonNull(__VLS_72.slots);
        let __VLS_77;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
            // @ts-ignore
            id: "orders-size", size: "sm",
        }));
        const __VLS_79 = __VLS_78({
            id: "orders-size",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_78));
        var __VLS_80;
        const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
        // @ts-ignore
        }));
        const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
        // @ts-ignore
        [];
        let __VLS_88;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_90 = __VLS_89({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_89));
        var __VLS_91;
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        const __VLS_94 = __VLS_tryAsConstant((__VLS_unwrap(pageSizes, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_94))) {
            let __VLS_95;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
                // @ts-ignore
                key: (option), value: (String(option)),
            }));
            const __VLS_97 = __VLS_96({
                key: (option),
                value: (String(option)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_96));
            var __VLS_98;
            const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
            (option);
            // @ts-ignore
            [pageSizes,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "orders__range" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['orders__range']} */ ;
        (__VLS_unwrap(rangeText, {}));
        let __VLS_101;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
            // @ts-ignore
            modelValue: (__VLS_unwrap(page, {})), pageCount: (__VLS_unwrap(pageCount, {})), size: "sm", 'aria-label': "Order pages",
        }));
        const __VLS_103 = __VLS_102({
            modelValue: (__VLS_unwrap(page, {})),
            pageCount: (__VLS_unwrap(pageCount, {})),
            size: "sm",
            'aria-label': "Order pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_102));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "orders__field" },
        });
        /** @type {__VLS_StyleScopedClasses['orders__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: "orders-page",
        });
        let __VLS_106;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, id: "orders-page", ...{ class: "orders__page" }, size: "sm", modelValue: (__VLS_unwrap(page, {})), min: (1), max: (__VLS_unwrap(pageCount, {})),
        }));
        const __VLS_108 = __VLS_107({
            ...{ 'onUpdate:modelValue': {} },
            id: "orders-page",
            ...{ class: "orders__page" },
            size: "sm",
            modelValue: (__VLS_unwrap(page, {})),
            min: (1),
            max: (__VLS_unwrap(pageCount, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_107));
        let __VLS_111;
        const __VLS_112 = {
            /** @type {typeof __VLS_111.'update:modelValue'} */
            'onUpdate:modelValue': (jump),
        };
        void __VLS_112;
        /** @type {__VLS_StyleScopedClasses['orders__page']} */ ;
        var __VLS_109;
        var __VLS_110;
        // @ts-ignore
        [rangeText, page, page, pageCount, pageCount,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
