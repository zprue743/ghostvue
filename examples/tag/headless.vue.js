import { ref } from 'vue';
import { GhostTag, GhostTagGroup } from '@ghostvue/vue';
const topics = ref([
    { id: 'design', name: 'Design' },
    { id: 'research', name: 'Research' },
    { id: 'accessibility', name: 'Accessibility' },
]);
function unfollow(id) {
    topics.value = topics.value.filter((topic) => topic.id !== id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['topic']} */ ;
    /** @type {__VLS_StyleScopedClasses['topic']} */ ;
    /** @type {__VLS_StyleScopedClasses['topic']} */ ;
    /** @type {__VLS_StyleScopedClasses['topic']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
    GhostTagGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "topics" }, 'aria-label': "Topics you follow",
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "topics" },
        'aria-label': "Topics you follow",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['topics']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(topics, {})));
    for (const [topic] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onRemove': {} }, key: (topic.id), ...{ class: "topic" }, removable: true, messages: ({ removeLabel: `Stop following ${topic.name}` }),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onRemove': {} },
            key: (topic.id),
            ...{ class: "topic" },
            removable: true,
            messages: ({ removeLabel: `Stop following ${topic.name}` }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.remove} */
            onRemove: (...[$event]) => {
                void $event;
                return (unfollow(topic.id));
                // @ts-ignore
                [topics,];
            },
        };
        void __VLS_13;
        /** @type {__VLS_StyleScopedClasses['topic']} */ ;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            href: (`#topic-${topic.id}`),
        });
        (topic.name);
        {
            const { removeIcon: __VLS_15 } = __VLS_nonNull(__VLS_10.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                viewBox: "0 0 16 16",
                width: "14",
                height: "14",
                focusable: "false",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M4 4l8 8M12 4l-8 8",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "2",
            });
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
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
