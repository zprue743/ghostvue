import '@ghostvue/themes/recipes/gantt.css';
import { shallowRef, useTemplateRef } from 'vue';
import { pushGanttSuccessors } from '@ghostvue/core/gantt';
import { GhostButton, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
const day = (value) => new CalendarDate(2027, 6, value);
// Room before the first task and after the last one, for their handles.
const range = { start: day(1), finish: day(30) };
const tasks = [
    {
        id: 'design',
        title: 'Design',
        schedule: { kind: 'span', start: day(3), finish: day(5) },
    },
    {
        id: 'build',
        title: 'Build',
        schedule: { kind: 'span', start: day(8), finish: day(12) },
    },
    {
        id: 'docs',
        title: 'Docs',
        schedule: { kind: 'span', start: day(9), finish: day(10) },
    },
    {
        id: 'launch',
        title: 'Launch',
        schedule: { kind: 'milestone', date: day(15) },
    },
];
const titleOf = (id) => tasks.find((task) => task.id === id)?.title ?? id;
const typeNames = {
    'finish-to-start': 'Finish to start',
    'start-to-start': 'Start to start',
    'finish-to-finish': 'Finish to finish',
    'start-to-finish': 'Start to finish',
};
const types = Object.keys(typeNames);
const dependencies = shallowRef([
    {
        id: 'design-build',
        type: 'finish-to-start',
        predecessorId: 'design',
        successorId: 'build',
    },
]);
const chart = useTemplateRef('chart');
// The select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const result = shallowRef('');
function report(message) {
    result.value = message;
    chart.value?.announce(message);
}
/* The chart asks for every link that someone draws. These checks are the app's. */
function reasonAgainst(link) {
    const { predecessorId: from, successorId: to } = link;
    if (from === to)
        return 'Choose two different tasks.';
    if (dependencies.value.some(({ predecessorId, successorId }) => predecessorId === from && successorId === to)) {
        return `${titleOf(from)} and ${titleOf(to)} are linked already.`;
    }
    const { problems } = pushGanttSuccessors(tasks, [
        ...dependencies.value,
        { ...link, id: 'new' },
    ]);
    return problems.some(({ reason }) => reason === 'cycle')
        ? `No link added: ${titleOf(from)} already waits for ${titleOf(to)}.`
        : undefined;
}
/* The same function for a drawn link and for the form. */
function addLink(link) {
    const reason = reasonAgainst(link);
    if (reason !== undefined) {
        report(reason);
        return;
    }
    dependencies.value = [
        ...dependencies.value,
        { ...link, id: `${link.predecessorId}-${link.successorId}` },
    ];
    report(`Link added from ${titleOf(link.predecessorId)} to ${titleOf(link.successorId)}, ${typeNames[link.type].toLowerCase()}.`);
}
function removeLink(link) {
    dependencies.value = dependencies.value.filter(({ id }) => id !== link.id);
    report(`Link removed from ${titleOf(link.predecessorId)} to ${titleOf(link.successorId)}.`);
    // The button is gone, so the focus goes to the task that waits no more.
    chart.value?.focusTask(link.successorId);
}
const from = shallowRef('build');
const type = shallowRef('finish-to-start');
const to = shallowRef('launch');
function submit() {
    addLink({
        predecessorId: from.value,
        successorId: to.value,
        type: type.value,
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(typeNames, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['links__form']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "links" },
    });
    /** @type {__VLS_StyleScopedClasses['links']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "chart", 'aria-label': "Release plan", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), columns: ([]), startDependency: (addLink),
    }));
    const __VLS_2 = __VLS_1({
        ref: "chart",
        'aria-label': "Release plan",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        columns: ([]),
        startDependency: (addLink),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ...{ class: "links__form" },
    });
    /** @type {__VLS_StyleScopedClasses['links__form']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (__VLS_unwrap(from, {})),
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (__VLS_unwrap(from, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        'aria-label': "First task",
    }));
    const __VLS_13 = __VLS_12({
        'aria-label': "First task",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    (__VLS_unwrap(titleOf, {})(__VLS_unwrap(from, {})));
    // @ts-ignore
    [tasks, dependencies, range, from, from, titleOf,];
    // @ts-ignore
    [];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_25 = __VLS_24({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    const __VLS_29 = __VLS_tryAsConstant((__VLS_unwrap(tasks, {})));
    for (const [task] of __VLS_vFor(__VLS_nonNull(__VLS_29))) {
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            key: (task.id), value: (task.id),
        }));
        const __VLS_32 = __VLS_31({
            key: (task.id),
            value: (task.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        (task.title);
        // @ts-ignore
        [tasks, portalHost,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        modelValue: (__VLS_unwrap(type, {})),
    }));
    const __VLS_38 = __VLS_37({
        modelValue: (__VLS_unwrap(type, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        'aria-label': "Type of link",
    }));
    const __VLS_44 = __VLS_43({
        'aria-label': "Type of link",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    // @ts-ignore
    }));
    const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
    (typeNames.value[__VLS_unwrap(type, {})]);
    // @ts-ignore
    [type, type, typeNames,];
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_56 = __VLS_55({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    const __VLS_60 = __VLS_tryAsConstant((__VLS_unwrap(types, {})));
    for (const [name] of __VLS_vFor(__VLS_nonNull(__VLS_60))) {
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
            // @ts-ignore
            key: (name), value: (name),
        }));
        const __VLS_63 = __VLS_62({
            key: (name),
            value: (name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        (typeNames.value[name]);
        // @ts-ignore
        [portalHost, typeNames, types,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_67;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        modelValue: (__VLS_unwrap(to, {})),
    }));
    const __VLS_69 = __VLS_68({
        modelValue: (__VLS_unwrap(to, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_68));
    var __VLS_70;
    const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
    let __VLS_73;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
        // @ts-ignore
        'aria-label': "Task that waits",
    }));
    const __VLS_75 = __VLS_74({
        'aria-label': "Task that waits",
    }, ...__VLS_functionalComponentArgsRest(__VLS_74));
    var __VLS_76;
    const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
    let __VLS_79;
    /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
    // @ts-ignore
    }));
    const __VLS_81 = __VLS_80({}, ...__VLS_functionalComponentArgsRest(__VLS_80));
    var __VLS_82;
    const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
    (__VLS_unwrap(titleOf, {})(__VLS_unwrap(to, {})));
    // @ts-ignore
    [titleOf, to, to,];
    // @ts-ignore
    [];
    let __VLS_85;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_87 = __VLS_86({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_86));
    var __VLS_88;
    const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
    const __VLS_91 = __VLS_tryAsConstant((__VLS_unwrap(tasks, {})));
    for (const [task] of __VLS_vFor(__VLS_nonNull(__VLS_91))) {
        let __VLS_92;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
            // @ts-ignore
            key: (task.id), value: (task.id),
        }));
        const __VLS_94 = __VLS_93({
            key: (task.id),
            value: (task.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_93));
        var __VLS_95;
        const { default: __VLS_97 } = __VLS_nonNull(__VLS_95.slots);
        (task.title);
        // @ts-ignore
        [tasks, portalHost,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_98;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_100 = __VLS_99({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_99));
    var __VLS_101;
    const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "links__result" },
    });
    /** @type {__VLS_StyleScopedClasses['links__result']} */ ;
    (__VLS_unwrap(result, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "links__list" },
        'aria-label': "Links",
    });
    /** @type {__VLS_StyleScopedClasses['links__list']} */ ;
    const __VLS_104 = __VLS_tryAsConstant((__VLS_unwrap(dependencies, {})));
    for (const [link] of __VLS_vFor(__VLS_nonNull(__VLS_104))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (link.id),
            ...{ class: "links__item" },
        });
        /** @type {__VLS_StyleScopedClasses['links__item']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (__VLS_unwrap(titleOf, {})(link.predecessorId));
        (__VLS_unwrap(titleOf, {})(link.successorId));
        (typeNames.value[link.type]);
        let __VLS_105;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`Remove link from ${__VLS_unwrap(titleOf, {})(link.predecessorId)} to ${__VLS_unwrap(titleOf, {})(link.successorId)}`),
        }));
        const __VLS_107 = __VLS_106({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            'aria-label': (`Remove link from ${__VLS_unwrap(titleOf, {})(link.predecessorId)} to ${__VLS_unwrap(titleOf, {})(link.successorId)}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_106));
        let __VLS_110;
        const __VLS_111 = {
            /** @type {typeof __VLS_110.click} */
            onClick: (...[$event]) => {
                void $event;
                return (removeLink(link));
                // @ts-ignore
                [dependencies, titleOf, titleOf, titleOf, titleOf, typeNames, result,];
            },
        };
        void __VLS_111;
        var __VLS_108;
        var __VLS_109;
        const { default: __VLS_112 } = __VLS_nonNull(__VLS_108.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
    });
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
