import { ref } from 'vue';
import { GhostTreeSelect, GhostTreeSelectContent, GhostTreeSelectTrigger, GhostTreeSelectValue, } from '@ghostvue/themes';
const regions = {
    Europe: ['Lisbon', 'London', 'Lyon', 'Oslo'],
    'North America': ['Boston', 'Chicago', 'Toronto'],
};
/** Stands in for the server, which returns matches with their parents. */
function find(query) {
    return Object.entries(regions)
        .map(([region, cities]) => ({
        value: region,
        label: region,
        children: cities
            .filter((city) => city.toLowerCase().includes(query.toLowerCase()))
            .map((city) => ({ value: city, label: city })),
    }))
        .filter((region) => region.children.length > 0);
}
const office = ref();
const search = ref('');
const items = ref(find(''));
const loading = ref(false);
let latest = 0;
function onSearch(query) {
    search.value = query;
    const request = ++latest;
    loading.value = true;
    setTimeout(() => {
        // An answer to an older question is dropped.
        if (request !== latest)
            return;
        items.value = find(query.trim());
        loading.value = false;
    }, 500);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "office" },
    });
    /** @type {__VLS_StyleScopedClasses['office']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "office-label",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTreeSelect | typeof GhostTreeSelect} */
    GhostTreeSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:search': {} }, modelValue: (__VLS_unwrap(office, {})), items: (__VLS_unwrap(items, {})), filter: (() => true), loading: (__VLS_unwrap(loading, {})), placeholder: "Choose an office", search: (__VLS_unwrap(search, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:search': {} },
        modelValue: (__VLS_unwrap(office, {})),
        items: (__VLS_unwrap(items, {})),
        filter: (() => true),
        loading: (__VLS_unwrap(loading, {})),
        placeholder: "Choose an office",
        search: (__VLS_unwrap(search, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:search'} */
        'onUpdate:search': (onSearch),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostTreeSelectTrigger | typeof GhostTreeSelectTrigger} */
    GhostTreeSelectTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        'aria-labelledby': "office-label", block: true,
    }));
    const __VLS_10 = __VLS_9({
        'aria-labelledby': "office-label",
        block: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostTreeSelectValue} */
    GhostTreeSelectValue;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    // @ts-ignore
    [office, items, loading, search,];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostTreeSelectContent} */
    GhostTreeSelectContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
