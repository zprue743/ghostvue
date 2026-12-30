import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostScrollArea, } from '@ghostvue/themes';
const STEPS = [
    'Resolving workspace packages',
    'Compiling design tokens',
    'Type-checking @ghostvue/vue',
    'Bundling @ghostvue/themes',
    'Rendering docs pages',
    'Checking bundle budgets',
];
const lines = ref([
    '$ pnpm build',
    '> ghostvue-workspace@0.0.0 build',
    '> pnpm build:packages && pnpm --filter @ghostvue/playground build',
    'Scope: 9 of 10 workspace projects',
    'packages/vue build$ vite build',
    'packages/vue build: transforming...',
    'packages/vue build: 412 modules transformed.',
    'packages/vue build: dist/index.js  182.40 kB',
    'packages/themes build$ node scripts/compile-tokens.mjs',
    'packages/themes build: wrote 3 palettes',
]);
const following = ref(true);
const unseen = ref(0);
const running = ref(false);
const output = useTemplateRef('output');
let timer;
function stop() {
    if (timer)
        clearInterval(timer);
    timer = undefined;
    running.value = false;
}
function runBuild() {
    if (running.value)
        return;
    running.value = true;
    let index = 0;
    // A new line every 50ms, the way build output arrives.
    timer = setInterval(() => {
        const step = STEPS[Math.floor(index / 20)];
        if (!step) {
            lines.value.push('Build finished in 6.1s');
            if (!following.value)
                unseen.value += 1;
            stop();
            return;
        }
        lines.value.push(`${step}: chunk ${String((index % 20) + 1)} of 20`);
        if (!following.value)
            unseen.value += 1;
        index += 1;
    }, 50);
}
const jumpLabel = computed(() => unseen.value > 0
    ? `Jump to latest (${String(unseen.value)} new)`
    : 'Jump to latest');
function jumpToLatest(event) {
    // The button goes away. After a key press, the output takes the focus.
    const button = event.currentTarget;
    if (button instanceof HTMLElement && button.matches(':focus-visible')) {
        output.value?.element?.focus();
    }
    // Writing `true` returns to the bottom instantly and resumes following.
    following.value = true;
    unseen.value = 0;
}
onBeforeUnmount(stop);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(following, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['build-log__lines']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "build-log" },
    });
    /** @type {__VLS_StyleScopedClasses['build-log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "build-log__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['build-log__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", loading: (__VLS_unwrap(running, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        loading: (__VLS_unwrap(running, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (runBuild),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [running,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "build-log__state" },
    });
    /** @type {__VLS_StyleScopedClasses['build-log__state']} */ ;
    (following.value ? 'Following output' : 'Paused while you read');
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "build-log__frame" },
    });
    /** @type {__VLS_StyleScopedClasses['build-log__frame']} */ ;
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ref: "output", stuck: (following.value), stickToBottom: true, label: "Build output", ...{ class: "build-log__output" },
    }));
    const __VLS_10 = __VLS_9({
        ref: "output",
        stuck: (following.value),
        stickToBottom: true,
        label: "Build output",
        ...{ class: "build-log__output" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['build-log__output']} */ ;
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "build-log__lines" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['build-log__lines']} */ ;
    const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(lines, {})));
    for (const [line, index] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (index),
        });
        (line);
        // @ts-ignore
        [following, following, lines,];
    }
    // @ts-ignore
    [];
    if (!following.value) {
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "build-log__jump" }, size: "sm", variant: "soft", tone: "neutral",
        }));
        const __VLS_17 = __VLS_16({
            ...{ 'onClick': {} },
            ...{ class: "build-log__jump" },
            size: "sm",
            variant: "soft",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        const __VLS_21 = {
            /** @type {typeof __VLS_20.click} */
            onClick: (jumpToLatest),
        };
        void __VLS_21;
        /** @type {__VLS_StyleScopedClasses['build-log__jump']} */ ;
        var __VLS_18;
        var __VLS_19;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
        (__VLS_unwrap(jumpLabel, {}));
        // @ts-ignore
        [following, jumpLabel,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
