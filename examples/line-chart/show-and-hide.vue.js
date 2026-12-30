import { computed, ref } from 'vue';
import { GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuRadioGroup, GhostDropdownMenuRadioItem, GhostDropdownMenuTrigger, GhostLineChart, } from '@ghostvue/vue';
/*
 * Four teams on one chart. The legend hides and shows each of them, and the
 * menu shows one alone. Both change the same list of hidden keys, which the
 * application owns.
 */
const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
].map((label) => ({ key: label.toLowerCase(), label }));
function team(key, label, tickets) {
    return {
        key,
        label,
        values: months.map((month, i) => ({
            pointKey: month.key,
            value: tickets[i] ?? 0,
        })),
    };
}
// Support answers about ten times as many tickets as the other teams.
const teams = [
    team('support', 'Support', [210, 224, 198, 240, 251, 236, 262, 270]),
    team('platform', 'Platform', [18, 22, 19, 25, 21, 28, 24, 30]),
    team('design', 'Design', [9, 7, 12, 10, 14, 11, 13, 12]),
    team('billing', 'Billing', [14, 16, 11, 9, 12, 17, 15, 19]),
];
const hidden = ref([]);
const only = computed({
    get: () => {
        const shown = teams.filter(({ key }) => !hidden.value.includes(key));
        return shown.length === 1 ? (shown[0]?.key ?? '') : '';
    },
    set: (key) => {
        hidden.value = key
            ? teams.map((entry) => entry.key).filter((other) => other !== key)
            : [];
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['show-and-hide__trigger']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide__menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide__menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide__menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide__menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide__trigger']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "line-chart-demo show-and-hide" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "show-and-hide__header" },
    });
    /** @type {__VLS_StyleScopedClasses['show-and-hide__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "line-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "show-and-hide__trigger" },
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "show-and-hide__trigger" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['show-and-hide__trigger']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "show-and-hide__menu" }, offset: (4), placement: "bottom-end",
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "show-and-hide__menu" },
        offset: (4),
        placement: "bottom-end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['show-and-hide__menu']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioGroup | typeof GhostDropdownMenuRadioGroup} */
    GhostDropdownMenuRadioGroup;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        modelValue: (__VLS_unwrap(only, {})),
    }));
    const __VLS_20 = __VLS_19({
        modelValue: (__VLS_unwrap(only, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioItem | typeof GhostDropdownMenuRadioItem} */
    GhostDropdownMenuRadioItem;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        value: "",
    }));
    const __VLS_26 = __VLS_25({
        value: "",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [only,];
    const __VLS_30 = __VLS_tryAsConstant((__VLS_unwrap(teams, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostDropdownMenuRadioItem | typeof GhostDropdownMenuRadioItem} */
        GhostDropdownMenuRadioItem;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            key: (entry.key), value: (entry.key),
        }));
        const __VLS_33 = __VLS_32({
            key: (entry.key),
            value: (entry.key),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        (entry.label);
        // @ts-ignore
        [teams,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        hiddenSeries: (__VLS_unwrap(hidden, {})), label: "Tickets answered by team", points: (__VLS_unwrap(months, {})), series: (__VLS_unwrap(teams, {})), interactiveLegend: true,
    }));
    const __VLS_39 = __VLS_38({
        hiddenSeries: (__VLS_unwrap(hidden, {})),
        label: "Tickets answered by team",
        points: (__VLS_unwrap(months, {})),
        series: (__VLS_unwrap(teams, {})),
        interactiveLegend: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    // @ts-ignore
    [teams, hidden, months,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
