import { ref } from 'vue';
import { GhostButton, GhostCodeBlock, } from '@ghostvue/themes';
/*
 * `copyable` is false, so the header holds only the app's own controls: a
 * link to an online playground and an icon-only Copy button. The button
 * calls the slot's `copy` directly from its click handler (no `await`
 * first), so the write stays inside the user gesture, and it still gets the
 * block's status announcement and failure fallback. Its name starts with
 * "Copy" so voice control users can say "click Copy".
 *
 * `copySettled` lets the app add its own feedback; here it records when the
 * sample was last copied.
 */
const code = `import { ref } from 'vue'

export function useCounter(start = 0) {
  const count = ref(start)
  const increment = () => {
    count.value += 1
  }
  return { count, increment }
}
`;
const lastResult = ref('Not copied yet');
function onCopySettled(event) {
    lastResult.value = event.ok
        ? `Copied ${String(event.text.length)} characters`
        : 'Copy failed; the code is selected';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['actions-sample__link']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "actions-sample" },
    });
    /** @type {__VLS_StyleScopedClasses['actions-sample']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCopySettled': {} }, code: (__VLS_unwrap(code, {})), title: "useCounter.ts", language: "ts", copyable: (false),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCopySettled': {} },
        code: (__VLS_unwrap(code, {})),
        title: "useCounter.ts",
        language: "ts",
        copyable: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.copySettled} */
        onCopySettled: (onCopySettled),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { actions: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ copy, state }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            ...{ class: "actions-sample__link" },
            href: "https://play.vuejs.org/",
        });
        /** @type {__VLS_StyleScopedClasses['actions-sample__link']} */ ;
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            ...{ 'onClick': {} }, iconOnly: true, size: "sm", variant: "ghost", 'aria-label': "Copy useCounter.ts",
        }));
        const __VLS_11 = __VLS_10({
            ...{ 'onClick': {} },
            iconOnly: true,
            size: "sm",
            variant: "ghost",
            'aria-label': "Copy useCounter.ts",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        let __VLS_14;
        const __VLS_15 = {
            /** @type {typeof __VLS_14.click} */
            onClick: (copy),
        };
        void __VLS_15;
        var __VLS_12;
        var __VLS_13;
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_12.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'data-part': "icon",
            'aria-hidden': "true",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        if (state === 'copied') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M3.5 8.5l3 3 6-7",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                fill: "none",
                stroke: "currentColor",
                'stroke-linecap': "round",
                'stroke-width': "1.5",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "5",
                y: "5",
                width: "8",
                height: "9",
                rx: "1.5",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6",
            });
        }
        // @ts-ignore
        [code,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "actions-sample__result" },
    });
    /** @type {__VLS_StyleScopedClasses['actions-sample__result']} */ ;
    (__VLS_unwrap(lastResult, {}));
    // @ts-ignore
    [lastResult,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
