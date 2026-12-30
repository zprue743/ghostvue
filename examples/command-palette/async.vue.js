import { computed, ref } from 'vue';
import { GhostButton, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, GhostSwitch, useGhostCommandPaletteAsyncSearch, } from '@ghostvue/themes';
const catalog = [
    { id: 'page-roadmap', title: 'Roadmap', space: 'Product' },
    { id: 'page-release-notes', title: 'Release notes', space: 'Product' },
    { id: 'page-retro', title: 'Sprint retro', space: 'Engineering' },
    { id: 'page-onboarding', title: 'Onboarding checklist', space: 'People' },
    { id: 'page-oncall', title: 'On-call runbook', space: 'Engineering' },
    { id: 'page-pricing', title: 'Pricing experiments', space: 'Growth' },
];
const search = ref('');
const results = ref(catalog);
const loading = ref(false);
const failed = ref(false);
// Demo switch: while it is on, the fake server rejects every search.
const failing = ref(false);
const opened = ref('Nothing yet');
// A local command. It does not depend on the results, so it can always run.
const RETRY = 'retry-search';
const messages = computed(() => failed.value
    ? { results: () => 'Search failed. Try again is available.' }
    : {});
const { begin, isLatest } = useGhostCommandPaletteAsyncSearch();
/*
 * Deterministic fake server: shorter queries answer more slowly, so typing
 * "r" then "re" quickly resolves out of order. `isLatest` drops the slow,
 * stale "r" response so it never replaces the newer results or clears
 * `loading` early.
 */
function fetchPages(query) {
    const delay = Math.max(80, 400 - query.length * 120);
    const lowered = query.trim().toLowerCase();
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (failing.value) {
                reject(new Error('Search is unavailable'));
                return;
            }
            resolve(catalog.filter((page) => page.title.toLowerCase().includes(lowered)));
        }, delay);
    });
}
let latest = { query: '', requestId: 0 };
async function onSearch(payload) {
    latest = payload;
    const { query, requestId } = payload;
    begin(requestId);
    loading.value = true;
    failed.value = false;
    let pages = [];
    let error = false;
    try {
        pages = await fetchPages(query);
    }
    catch {
        error = true;
    }
    if (!isLatest(requestId)) {
        return;
    }
    results.value = pages;
    failed.value = error;
    loading.value = false;
}
function onCommand({ id }) {
    if (id === RETRY) {
        failing.value = false;
        void onSearch(latest);
        return;
    }
    opened.value = catalog.find((page) => page.id === id)?.title ?? id;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(failed, {});
    __VLS_withDotValue(loading, {});
    __VLS_withDotValue(search, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "palette-async" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-async']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSearch': {} }, ...{ 'onCommand': {} }, search: (search.value), loading: (loading.value), messages: (__VLS_unwrap(messages, {})), closeOnSelect: (!failed.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSearch': {} },
        ...{ 'onCommand': {} },
        search: (search.value),
        loading: (loading.value),
        messages: (__VLS_unwrap(messages, {})),
        closeOnSelect: (!failed.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.search} */
        onSearch: (onSearch),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.command} */
        onCommand: (onCommand),
    };
    void __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
    GhostCommandPaletteTrigger;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
    }));
    const __VLS_11 = __VLS_10({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    // @ts-ignore
    [search, loading, messages, failed, GhostButton,];
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
    // @ts-ignore
    }));
    const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
    GhostCommandPaletteTitle;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
    GhostCommandPaletteInput;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        placeholder: "Page title",
    }));
    const __VLS_34 = __VLS_33({
        placeholder: "Page title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "palette-async__status" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['palette-async__status']} */ ;
    (loading.value
        ? 'Searching pages…'
        : failed.value
            ? 'Could not search pages'
            : 'Results update as you type');
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
    GhostCommandPaletteList;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    if (failed.value) {
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
        GhostCommandPaletteItem;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            id: (__VLS_unwrap(RETRY, {})),
        }));
        const __VLS_45 = __VLS_44({
            id: (__VLS_unwrap(RETRY, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        // @ts-ignore
        [loading, failed, failed, RETRY,];
    }
    const __VLS_49 = __VLS_tryAsConstant((__VLS_unwrap(results, {})));
    for (const [page] of __VLS_vFor(__VLS_nonNull(__VLS_49))) {
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
        GhostCommandPaletteItem;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            id: (page.id), key: (page.id), textValue: (page.title), ...{ class: "palette-async__item" }, disabled: (loading.value),
        }));
        const __VLS_52 = __VLS_51({
            id: (page.id),
            key: (page.id),
            textValue: (page.title),
            ...{ class: "palette-async__item" },
            disabled: (loading.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        /** @type {__VLS_StyleScopedClasses['palette-async__item']} */ ;
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "palette-async__title" },
        });
        /** @type {__VLS_StyleScopedClasses['palette-async__title']} */ ;
        (page.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "palette-async__space" },
        });
        /** @type {__VLS_StyleScopedClasses['palette-async__space']} */ ;
        (page.space);
        // @ts-ignore
        [loading, results,];
        // @ts-ignore
        [];
    }
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
    // @ts-ignore
    }));
    const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
    var __VLS_59;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
    (search.value.trim());
    // @ts-ignore
    [search,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "palette-async__failure" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-async__failure']} */ ;
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        id: "palette-async-failure", modelValue: (__VLS_unwrap(failing, {})),
    }));
    const __VLS_64 = __VLS_63({
        id: "palette-async-failure",
        modelValue: (__VLS_unwrap(failing, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "palette-async-failure",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "palette-async__result" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-async__result']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(opened, {}));
    // @ts-ignore
    [failing, opened,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
