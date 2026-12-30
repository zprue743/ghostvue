import { computed, h, onBeforeUnmount, ref } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostButton, GhostChatMessage, GhostCodeBlock, } from '@ghostvue/themes';
/** A last line that is only a list mark, or that may become a fence. */
const UNDECIDED_LINE = /^(?:[-*] ?|`{1,2}|`{3,}[^`]*)$/;
/**
 * Leaves out an unfinished last line until it is clear what it is. Without
 * this, the marks of a fence show up as text or as code for a moment. Use it
 * only while the reply streams: at the end, the line is what it is.
 */
export function withoutUndecidedLine(source) {
    const start = source.lastIndexOf('\n') + 1;
    return UNDECIDED_LINE.test(source.slice(start))
        ? source.slice(0, start)
        : source;
}
/** Reads all text so far, so it does not matter where a chunk ends. */
export function readBlocks(source) {
    const blocks = [];
    const lines = source.split('\n');
    let openFence = '';
    let startsBlock = true;
    for (const [index, line] of lines.entries()) {
        const block = blocks.at(-1);
        if (openFence && block?.type === 'code') {
            const fence = /^(`{3,})\s*$/.exec(line)?.[1] ?? '';
            if (fence.length >= openFence.length) {
                block.closed = true;
                openFence = '';
                startsBlock = true;
            }
            else {
                // The code keeps every character, the last line break included.
                block.code += index < lines.length - 1 ? `${line}\n` : line;
            }
            continue;
        }
        const [, fence, language = ''] = /^(`{3,})\s*([^`\s]*)[^`]*$/.exec(line) ?? [];
        const item = /^[-*] +(.*)$/.exec(line)?.[1];
        if (fence) {
            openFence = fence;
            blocks.push({ type: 'code', language, code: '', closed: false });
        }
        else if (item !== undefined) {
            if (block?.type === 'list')
                block.items.push(item);
            else
                blocks.push({ type: 'list', items: [item] });
            startsBlock = true;
        }
        else if (!line.trim()) {
            startsBlock = true;
        }
        else if (block?.type === 'paragraph' && !startsBlock) {
            block.text += `\n${line}`;
        }
        else {
            blocks.push({ type: 'paragraph', text: line });
            startsBlock = false;
        }
    }
    return blocks;
}
/** Only web addresses become links. `javascript:` and the rest stay text. */
export function readInline(source) {
    const parts = [];
    let end = 0;
    for (const match of source.matchAll(/`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)) {
        const [all, code, label = '', href = ''] = match;
        if (match.index > end) {
            parts.push({ type: 'text', text: source.slice(end, match.index) });
        }
        parts.push(code === undefined
            ? { type: 'link', text: label, href }
            : { type: 'code', text: code });
        end = match.index + all.length;
    }
    if (end < source.length)
        parts.push({ type: 'text', text: source.slice(end) });
    return parts;
}
export default {};
const __VLS_export = await (async () => {
    // `\u003c` is `<`. A closing tag in the text would end this script block.
    const REPLY = `Give the status its own place on the page. The [Status API](https://docs.tideline.example/status) has the fields.

\`\`\`html
<p id="status" role="status"></p>
<script type="module" src="/status.js">\u003c/script>
\`\`\`

Then fill it in \`status.js\`:

\`\`\`js
const response = await fetch('/api/projects/checkout-api/status')
const { release, region } = await response.json()

document.querySelector('#status').textContent =
  \`\${release} is live in \${region}\`
\`\`\`

- Use \`textContent\`. With \`innerHTML\`, a release named <img src="x" onerror="alert('hi')"> would run.
- Load the status again after a rollback.
`;
    const reply = ref({
        id: 1,
        text: REPLY,
        status: 'complete',
        stopped: false,
    });
    const replying = computed(() => reply.value !== null && reply.value.status !== 'complete');
    const announcement = ref('');
    const blocks = computed(() => {
        if (!reply.value)
            return [];
        const { status, text } = reply.value;
        return readBlocks(status === 'streaming' ? withoutUndecidedLine(text) : text);
    });
    /** Vue writes the parts as text, so markup in a reply never becomes HTML. */
    function InlineText({ source }) {
        return readInline(source).map(({ type, text, href }) => {
            if (type === 'link')
                return h('a', { href }, text);
            return type === 'code' ? h('code', text) : text;
        });
    }
    InlineText.props = { source: { type: String, required: true } };
    /** Stands in for a streamed response. With these sizes a chunk ends inside each fence. */
    async function* fetchReply() {
        const sizes = [14, 4, 9, 10, 8];
        const delays = [40, 120, 20, 90];
        await new Promise((resolve) => setTimeout(resolve, 600));
        for (let start = 0, index = 0; start < REPLY.length; index++) {
            const size = sizes[index % sizes.length] ?? 1;
            const delay = delays[index % delays.length] ?? 0;
            await new Promise((resolve) => setTimeout(resolve, delay));
            yield REPLY.slice(start, start + size);
            start += size;
        }
    }
    /** One controller per reply, so a late chunk never reaches the next reply. */
    let controller = new AbortController();
    async function ask() {
        if (replying.value)
            return;
        const { signal } = (controller = new AbortController());
        const id = (reply.value?.id ?? 0) + 1;
        reply.value = { id, text: '', status: 'typing', stopped: false };
        announcement.value = 'Assistant is replying';
        // A real app passes `signal` to `fetch` as well.
        for await (const chunk of fetchReply()) {
            if (signal.aborted)
                return;
            reply.value.status = 'streaming';
            reply.value.text += chunk;
        }
        if (signal.aborted)
            return;
        reply.value.status = 'complete';
        announcement.value = 'Assistant replied';
    }
    function stop() {
        if (!reply.value || !replying.value)
            return;
        controller.abort();
        if (reply.value.status === 'typing') {
            // Nothing has arrived, so there is nothing to keep.
            reply.value = null;
        }
        else {
            reply.value.status = 'complete';
            reply.value.stopped = true;
        }
        announcement.value = 'Reply stopped';
    }
    onBeforeUnmount(() => {
        controller.abort();
    });
    const __VLS_ctx = {};
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(reply, {});
        __VLS_withDotValue(replying, {});
        void {};
        /** @type {__VLS_StyleScopedClasses['chat-markdown__log']} */ ;
        /** @type {__VLS_StyleScopedClasses['chat-markdown__reply']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "chat-markdown" },
            'aria-label': "Status page chat",
        });
        /** @type {__VLS_StyleScopedClasses['chat-markdown']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "chat-markdown__log" },
            role: "list",
        });
        /** @type {__VLS_StyleScopedClasses['chat-markdown__log']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
        GhostChatMessage;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            side: "end",
        }));
        const __VLS_2 = __VLS_1({
            side: "end",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        {
            const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        }
        if (reply.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (reply.value.id),
            });
            let __VLS_7;
            /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
            GhostChatMessage;
            // @ts-ignore
            const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                // @ts-ignore
                status: (reply.value.status), typingLabel: "Assistant is typing",
            }));
            const __VLS_9 = __VLS_8({
                status: (reply.value.status),
                typingLabel: "Assistant is typing",
            }, ...__VLS_functionalComponentArgsRest(__VLS_8));
            var __VLS_10;
            const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
            {
                const { header: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
                // @ts-ignore
                [reply, reply, reply,];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ghost-prose chat-markdown__reply" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-prose']} */ ;
            /** @type {__VLS_StyleScopedClasses['chat-markdown__reply']} */ ;
            const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(blocks, {})));
            for (const [block, index] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (index),
                });
                if (block.type === 'code') {
                    let __VLS_15;
                    /** @ts-ignore @type { | typeof GhostCodeBlock} */
                    GhostCodeBlock;
                    // @ts-ignore
                    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
                        // @ts-ignore
                        code: (block.code), language: (block.language), copyable: (block.closed || !replying.value),
                    }));
                    const __VLS_17 = __VLS_16({
                        code: (block.code),
                        language: (block.language),
                        copyable: (block.closed || !replying.value),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
                }
                else if (block.type === 'list') {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
                    const __VLS_20 = __VLS_tryAsConstant((block.items));
                    for (const [item, position] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                            key: (position),
                        });
                        let __VLS_21;
                        /** @ts-ignore @type { | typeof InlineText} */
                        InlineText;
                        // @ts-ignore
                        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                            // @ts-ignore
                            source: (item),
                        }));
                        const __VLS_23 = __VLS_22({
                            source: (item),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
                        // @ts-ignore
                        [blocks, replying,];
                    }
                }
                else {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                    let __VLS_26;
                    /** @ts-ignore @type { | typeof InlineText} */
                    InlineText;
                    // @ts-ignore
                    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                        // @ts-ignore
                        source: (block.text),
                    }));
                    const __VLS_28 = __VLS_27({
                        source: (block.text),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
                }
                // @ts-ignore
                [];
            }
            if (reply.value.stopped) {
                {
                    const { footer: __VLS_31 } = __VLS_nonNull(__VLS_10.slots);
                    // @ts-ignore
                    [reply,];
                }
            }
            // @ts-ignore
            [];
        }
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            role: "status",
        }));
        const __VLS_34 = __VLS_33({
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        (__VLS_unwrap(announcement, {}));
        // @ts-ignore
        [announcement,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "chat-markdown__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['chat-markdown__actions']} */ ;
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (replying.value ? 'true' : undefined),
        }));
        const __VLS_40 = __VLS_39({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            'aria-disabled': (replying.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        let __VLS_43;
        const __VLS_44 = {
            /** @type {typeof __VLS_43.click} */
            onClick: (ask),
        };
        void __VLS_44;
        var __VLS_41;
        var __VLS_42;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_41.slots);
        // @ts-ignore
        [replying,];
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (replying.value ? undefined : 'true'),
        }));
        const __VLS_48 = __VLS_47({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            'aria-disabled': (replying.value ? undefined : 'true'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        let __VLS_51;
        const __VLS_52 = {
            /** @type {typeof __VLS_51.click} */
            onClick: (stop),
        };
        void __VLS_52;
        var __VLS_49;
        var __VLS_50;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_49.slots);
        // @ts-ignore
        [replying,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return (await import('vue')).defineComponent({});
})();
