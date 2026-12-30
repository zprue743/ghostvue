import { computed, onBeforeUnmount, ref } from 'vue';
import { GhostButton, GhostToolCall, } from '@ghostvue/themes';
const call = ref();
const problem = ref('');
const answer = ref('');
/** One status region for the whole conversation, never one per call. */
const announcement = ref('');
let calls = 0;
let approvalsSent = 0;
let timer;
function ask() {
    clearTimeout(timer);
    calls += 1;
    approvalsSent = 0;
    problem.value = '';
    answer.value = '';
    call.value = {
        id: `call-${String(calls)}`,
        tool: 'delete_files',
        input: { files: ['exports/2026-09.csv', 'exports/2026-10.csv'] },
        // Set only once the input is complete.
        status: 'awaiting-approval',
    };
    announcement.value = 'Approval needed: delete_files';
}
function decide({ callId, decision, input }) {
    const current = call.value;
    // The person approved what they saw. Never run anything else.
    if (current?.id !== callId || current.input !== input)
        return;
    problem.value = '';
    if (decision === 'reject') {
        current.status = 'rejected';
        answer.value = 'I kept both files.';
        announcement.value = answer.value;
        return;
    }
    current.status = 'pending';
    announcement.value = 'Sending the approval';
    timer = setTimeout(() => {
        approvalsSent += 1;
        if (approvalsSent === 1)
            onSendFailed(current);
        else
            run(current);
    }, 600);
}
/** Stands in for your server, which must check the approval itself. */
function run(current) {
    current.status = 'running';
    timer = setTimeout(() => {
        current.status = 'complete';
        current.result = 'Deleted 2 files.';
        answer.value = 'I deleted both exports.';
        announcement.value = answer.value;
    }, 900);
}
function onSendFailed(current) {
    // Asking again is a new request, so the buttons work again.
    current.status = 'awaiting-approval';
    problem.value = 'Your approval was not sent. Check the connection.';
    announcement.value = `${problem.value} Approval needed: ${current.tool}`;
}
const label = computed(() => call.value ? `Delete ${String(call.value.input.files.length)} files` : '');
onBeforeUnmount(() => {
    clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(call, {});
    __VLS_withDotValue(problem, {});
    __VLS_withDotValue(answer, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tool-call-approval" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-approval']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "tool-call-approval__start" }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ class: "tool-call-approval__start" },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (ask),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['tool-call-approval__start']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (call.value ? 'Ask again' : 'Ask to clean up the exports');
    // @ts-ignore
    [call,];
    if (call.value) {
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostToolCall | typeof GhostToolCall} */
        GhostToolCall;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onDecide': {} }, key: (call.value.id), ...{ class: "tool-call-approval__call" }, callId: (call.value.id), name: (call.value.tool), status: (call.value.status), input: (call.value.input), output: (call.value.result),
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onDecide': {} },
            key: (call.value.id),
            ...{ class: "tool-call-approval__call" },
            callId: (call.value.id),
            name: (call.value.tool),
            status: (call.value.status),
            input: (call.value.input),
            output: (call.value.result),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.decide} */
            onDecide: (decide),
        };
        void __VLS_14;
        /** @type {__VLS_StyleScopedClasses['tool-call-approval__call']} */ ;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        {
            const { label: __VLS_16 } = __VLS_nonNull(__VLS_11.slots);
            (__VLS_unwrap(label, {}));
            // @ts-ignore
            [call, call, call, call, call, call, call, label,];
        }
        {
            const { footer: __VLS_17 } = __VLS_nonNull(__VLS_11.slots);
            if (problem.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "tool-call-approval__problem" },
                });
                /** @type {__VLS_StyleScopedClasses['tool-call-approval__problem']} */ ;
                (problem.value);
            }
            // @ts-ignore
            [problem, problem,];
        }
        // @ts-ignore
        [];
    }
    if (answer.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "tool-call-approval__answer" },
        });
        /** @type {__VLS_StyleScopedClasses['tool-call-approval__answer']} */ ;
        (answer.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
        ...{ class: "tool-call-approval__status" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-approval__status']} */ ;
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [answer, answer, announcement,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
