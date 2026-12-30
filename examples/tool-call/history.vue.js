import { onBeforeUnmount, ref } from 'vue';
import { GhostButton, GhostToolCall, } from '@ghostvue/themes';
const calls = ref([
    {
        id: 'read-log',
        tool: 'read_log',
        input: { file: 'exports/nightly.log' },
        status: 'complete',
        result: Array.from({ length: 24 }, (_, index) => `${String(index).padStart(2, '0')}:00 export finished`).join('\n'),
    },
    {
        id: 'check-key',
        tool: 'check_storage_key',
        input: { bucket: 'northwind-exports' },
        status: 'failed',
        result: 'The key was not accepted.',
    },
]);
const timers = new Map();
const views = new Map();
function setView(id, view) {
    if (view)
        views.set(id, view);
    else
        views.delete(id);
}
/**
 * Every new status takes the Cancel or Retry button of the call away. Focus on
 * that button moves to the details button, as it does after a decision.
 */
function setCall(id, change) {
    const call = calls.value.find((candidate) => candidate.id === id);
    if (!call)
        return;
    const view = views.get(id);
    const footer = view?.element?.querySelector('[data-part="footer"]');
    if (footer?.contains(document.activeElement))
        view?.focus();
    Object.assign(call, change);
}
/** Results come back in any order. The id says which call one belongs to. */
function run(id, duration, result) {
    clearTimeout(timers.get(id));
    setCall(id, { status: 'running', result: undefined });
    timers.set(id, setTimeout(() => {
        setCall(id, { status: 'complete', result });
    }, duration));
}
function runAgain() {
    run('read-log', 1600, 'No errors since Monday.');
    run('check-key', 800, { accepted: true, expires: '2027-01-31' });
}
function cancel(id) {
    clearTimeout(timers.get(id));
    setCall(id, { status: 'cancelled' });
}
onBeforeUnmount(() => {
    for (const timer of timers.values())
        clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tool-call-history" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-history']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "tool-call-history__start" }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ class: "tool-call-history__start" },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (runAgain),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['tool-call-history__start']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(calls, {})));
    for (const [call] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostToolCall | typeof GhostToolCall} */
        GhostToolCall;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            key: (call.id), ref: ((view) => setView(call.id, view)), callId: (call.id), name: (call.tool), status: (call.status), input: (call.input), output: (call.result),
        }));
        const __VLS_11 = __VLS_10({
            key: (call.id),
            ref: ((view) => setView(call.id, view)),
            callId: (call.id),
            name: (call.tool),
            status: (call.status),
            input: (call.input),
            output: (call.result),
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        {
            const { footer: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            const [{ status }] = __VLS_vSlot(__VLS_nonNull(__VLS_15));
            if (status === 'running') {
                let __VLS_16;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                    // @ts-ignore
                    ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`Cancel ${call.tool}`),
                }));
                const __VLS_18 = __VLS_17({
                    ...{ 'onClick': {} },
                    size: "sm",
                    variant: "outline",
                    tone: "neutral",
                    'aria-label': (`Cancel ${call.tool}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_17));
                let __VLS_21;
                const __VLS_22 = {
                    /** @type {typeof __VLS_21.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!(status === 'running'))
                            throw 0;
                        return (cancel(call.id));
                        // @ts-ignore
                        [calls,];
                    },
                };
                void __VLS_22;
                var __VLS_19;
                var __VLS_20;
                const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
                // @ts-ignore
                [];
            }
            else if (status === 'failed' || status === 'cancelled') {
                let __VLS_24;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                    // @ts-ignore
                    ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`Retry ${call.tool}`),
                }));
                const __VLS_26 = __VLS_25({
                    ...{ 'onClick': {} },
                    size: "sm",
                    variant: "outline",
                    tone: "neutral",
                    'aria-label': (`Retry ${call.tool}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_25));
                let __VLS_29;
                const __VLS_30 = {
                    /** @type {typeof __VLS_29.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!!(status === 'running'))
                            throw 0;
                        if (!(status === 'failed' || status === 'cancelled'))
                            throw 0;
                        return (run(call.id, 800, 'Done.'));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_30;
                var __VLS_27;
                var __VLS_28;
                const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
