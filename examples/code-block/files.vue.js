import { computed, nextTick, ref } from 'vue';
import { GhostButton, GhostCodeBlock, GhostCodeLines, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
const guideFiles = [
    {
        name: 'menu.ts',
        language: 'ts',
        highlighted: [6, 7, 8, 9],
        foldLines: 10,
        code: `export const menu = [
  {
    name: 'Flat white',
    cents: 420,
  },
  {
    name: 'Iced tea',
    cents: 350,
  },
  {
    name: 'Tea',
    cents: 300,
  },
]
`,
    },
    {
        name: 'format-price.ts',
        language: 'ts',
        startLine: 12,
        highlighted: [19],
        code: `// 420 → €4.20
const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
})

export function formatPrice(cents: number) {
  return euros.format(cents / 100)
}
`,
    },
    {
        name: 'menu.css',
        language: 'css',
        code: `.menu {
  display: grid;
  gap: 0.5rem;
}

.menu .price {
  text-align: end;
}
`,
    },
];
const openNames = ref(guideFiles.map((file) => file.name));
const active = ref('menu.ts');
const sorted = ref(false);
const files = computed(() => {
    const open = guideFiles.filter((file) => openNames.value.includes(file.name));
    return sorted.value
        ? open.sort((a, b) => a.name.localeCompare(b.name, 'en'))
        : open;
});
function titleOf(file) {
    if (file.startLine === undefined)
        return `src/${file.name}`;
    const count = file.code.trimEnd().split('\n').length;
    const last = file.startLine + count - 1;
    return `src/${file.name}, lines ${String(file.startLine)} to ${String(last)}`;
}
const tabs = new Map();
function setTab(name, tab) {
    if (tab)
        tabs.set(name, tab);
    else
        tabs.delete(name);
}
/** Close and Reopen can turn themselves off, so focus moves to the open tab. */
async function focusActiveTab() {
    await nextTick();
    tabs.get(active.value)?.focus();
}
/**
 * GhostTabs leaves `modelValue` alone when the selected tab goes away, so pick
 * the file that takes its place: the next one, or the one before at the end.
 */
async function closeFile() {
    const index = files.value.findIndex((file) => file.name === active.value);
    const next = files.value[index + 1] ?? files.value[index - 1];
    if (!next)
        return;
    openNames.value = openNames.value.filter((name) => name !== active.value);
    active.value = next.name;
    await focusActiveTab();
}
async function reopenFiles() {
    openNames.value = guideFiles.map((file) => file.name);
    await focusActiveTab();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sorted, {});
    __VLS_withDotValue(files, {});
    __VLS_withDotValue(guideFiles, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "code-files" },
    });
    /** @type {__VLS_StyleScopedClasses['code-files']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(active, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(active, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Files of the menu page",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Files of the menu page",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_12 = __VLS_tryAsConstant((files.value));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
        GhostTabsTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            key: (file.name), ref: ((tab) => setTab(file.name, tab)), value: (file.name),
        }));
        const __VLS_15 = __VLS_14({
            key: (file.name),
            ref: ((tab) => setTab(file.name, tab)),
            value: (file.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (file.name);
        // @ts-ignore
        [active, files,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    const __VLS_19 = __VLS_tryAsConstant((files.value));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
        GhostTabsContent;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            key: (file.name), value: (file.name), variant: "plain",
        }));
        const __VLS_22 = __VLS_21({
            key: (file.name),
            value: (file.name),
            variant: "plain",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
        GhostCodeBlock;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            code: (file.code), title: (titleOf(file)), language: (file.language), foldLines: (file.foldLines),
        }));
        const __VLS_28 = __VLS_27({
            code: (file.code),
            title: (titleOf(file)),
            language: (file.language),
            foldLines: (file.foldLines),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostCodeLines} */
        GhostCodeLines;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            startLine: (file.startLine), highlightedLines: (file.highlighted),
        }));
        const __VLS_34 = __VLS_33({
            startLine: (file.startLine),
            highlightedLines: (file.highlighted),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        // @ts-ignore
        [files,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "code-files__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['code-files__actions']} */ ;
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-pressed': (sorted.value),
    }));
    const __VLS_39 = __VLS_38({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        'aria-pressed': (sorted.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    let __VLS_42;
    const __VLS_43 = {
        /** @type {typeof __VLS_42.click} */
        onClick: (...[$event]) => {
            void $event;
            return (sorted.value = !sorted.value);
            // @ts-ignore
            [sorted, sorted, sorted,];
        },
    };
    void __VLS_43;
    var __VLS_40;
    var __VLS_41;
    const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [];
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", disabled: (files.value.length === 1),
    }));
    const __VLS_47 = __VLS_46({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        disabled: (files.value.length === 1),
    }, ...__VLS_functionalComponentArgsRest(__VLS_46));
    let __VLS_50;
    const __VLS_51 = {
        /** @type {typeof __VLS_50.click} */
        onClick: (closeFile),
    };
    void __VLS_51;
    var __VLS_48;
    var __VLS_49;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
    // @ts-ignore
    [files,];
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", disabled: (files.value.length === guideFiles.value.length),
    }));
    const __VLS_55 = __VLS_54({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        disabled: (files.value.length === guideFiles.value.length),
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    let __VLS_58;
    const __VLS_59 = {
        /** @type {typeof __VLS_58.click} */
        onClick: (reopenFiles),
    };
    void __VLS_59;
    var __VLS_56;
    var __VLS_57;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_56.slots);
    // @ts-ignore
    [files, guideFiles,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
