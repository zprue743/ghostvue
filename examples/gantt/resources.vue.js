import '@ghostvue/themes/recipes/gantt.css';
import { computed, shallowRef, useTemplateRef } from 'vue';
import { rollUpGanttParents } from '@ghostvue/core/gantt';
import { GhostButton, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, } from '@ghostvue/vue';
const june = (day) => new CalendarDate(2027, 6, day);
const span = (start, finish) => ({
    kind: 'span',
    start: june(start),
    finish: june(finish),
});
const range = { start: june(1), finish: june(18) };
const people = [
    { id: 'ana', name: 'Ana' },
    { id: 'sam', name: 'Sam' },
];
const nameOf = (id) => people.find((person) => person.id === id)?.name ?? id;
const assignments = shallowRef([
    {
        id: 'layout',
        title: 'Layout',
        person: 'ana',
        share: 100,
        schedule: span(1, 7),
    },
    {
        id: 'icons',
        title: 'Icons',
        person: 'ana',
        share: 50,
        schedule: span(5, 10),
    },
    { id: 'copy', title: 'Copy', person: 'sam', share: 50, schedule: span(2, 8) },
]);
/** Periods in which a person has more than 100%, each with one percentage. */
function findOverloads(person) {
    const own = assignments.value.filter((entry) => entry.person === person);
    const periods = [];
    for (let day = range.start; day.compare(range.finish) <= 0; day = day.add({ days: 1 })) {
        const percent = own
            .filter(({ schedule }) => schedule.start.compare(day) <= 0 && schedule.finish.compare(day) >= 0)
            .reduce((sum, entry) => sum + entry.share, 0);
        if (percent <= 100)
            continue;
        const last = periods.at(-1);
        const continues = last?.percent === percent &&
            last.schedule.finish.add({ days: 1 }).compare(day) === 0;
        if (continues)
            periods.pop();
        periods.push({
            person,
            percent,
            schedule: {
                kind: 'span',
                start: continues ? last.schedule.start : day,
                finish: day,
            },
        });
    }
    return periods;
}
const overloads = computed(() => people.flatMap((person) => findOverloads(person.id)));
const tasks = computed(() => {
    const rows = people.flatMap((person) => [
        { id: person.id, title: person.name, schedule: { kind: 'unscheduled' } },
        ...assignments.value
            .filter((entry) => entry.person === person.id)
            .map(({ id, title, share, schedule }) => ({
            id,
            title: `${title}, ${String(share)}%`,
            schedule,
            parentId: person.id,
            editable: true,
        })),
        ...findOverloads(person.id).map(({ percent, schedule }) => ({
            // The start keeps the row's identity while its end moves.
            id: `${person.id}-overload-${schedule.start.toString()}`,
            title: `Overloaded, ${String(percent)}%`,
            schedule,
            parentId: person.id,
            meta: { overload: true },
        })),
    ]);
    const spans = new Map(rollUpGanttParents(rows).map((change) => [change.taskId, change.schedule]));
    return rows.map((task) => ({
        ...task,
        schedule: spans.get(task.id) ?? task.schedule,
    }));
});
const chart = useTemplateRef('chart');
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function update(id, change) {
    assignments.value = assignments.value.map((entry) => entry.id === id ? { ...entry, ...change } : entry);
}
const summary = computed(() => overloads.value.length === 0
    ? 'Nobody is overloaded.'
    : `Overloaded: ${overloads.value
        .map(({ person, schedule }) => `${nameOf(person)}, June ${String(schedule.start.day)} to ${String(schedule.finish.day)}`)
        .join('; ')}.`);
function onEditRequest({ taskId, proposed }) {
    if (proposed.kind !== 'span')
        return;
    update(taskId, { schedule: proposed });
    chart.value?.announce(summary.value);
}
const task = shallowRef('icons');
const person = shallowRef('sam');
const titleOf = (id) => assignments.value.find((entry) => entry.id === id)?.title ?? id;
function assign() {
    update(task.value, { person: person.value });
    chart.value?.announce(`${titleOf(task.value)} is now with ${nameOf(person.value)}. ${summary.value}`);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['resources__form']} */ ;
    /** @type {__VLS_StyleScopedClasses['resources']} */ ;
    /** @type {__VLS_StyleScopedClasses['resources']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "resources" },
    });
    /** @type {__VLS_StyleScopedClasses['resources']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (assign) },
        ...{ class: "resources__form" },
    });
    /** @type {__VLS_StyleScopedClasses['resources__form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(task, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(task, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Task",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Task",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    (__VLS_unwrap(titleOf, {})(__VLS_unwrap(task, {})));
    // @ts-ignore
    [task, task, titleOf,];
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_20 = __VLS_19({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    const __VLS_24 = __VLS_tryAsConstant((__VLS_unwrap(assignments, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            key: (entry.id), value: (entry.id),
        }));
        const __VLS_27 = __VLS_26({
            key: (entry.id),
            value: (entry.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        (entry.title);
        // @ts-ignore
        [portalHost, assignments,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        modelValue: (__VLS_unwrap(person, {})),
    }));
    const __VLS_33 = __VLS_32({
        modelValue: (__VLS_unwrap(person, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        'aria-label': "Person",
    }));
    const __VLS_39 = __VLS_38({
        'aria-label': "Person",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostSelectValue | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
    // @ts-ignore
    }));
    const __VLS_45 = __VLS_44({}, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    (__VLS_unwrap(nameOf, {})(__VLS_unwrap(person, {})));
    // @ts-ignore
    [person, person, nameOf,];
    // @ts-ignore
    [];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_51 = __VLS_50({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    const __VLS_55 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_55))) {
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            key: (entry.id), value: (entry.id),
        }));
        const __VLS_58 = __VLS_57({
            key: (entry.id),
            value: (entry.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        (entry.name);
        // @ts-ignore
        [portalHost, people,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_64 = __VLS_63({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
    var __VLS_65;
    const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
    // @ts-ignore
    [];
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ref: "chart", 'aria-label': "Work by person", tasks: (__VLS_unwrap(tasks, {})), range: (__VLS_unwrap(range, {})), taskAttrs: ((row) => ({ 'data-overload': row.meta?.['overload'] === true })), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_70 = __VLS_69({
        ...{ 'onEditRequest': {} },
        ref: "chart",
        'aria-label': "Work by person",
        tasks: (__VLS_unwrap(tasks, {})),
        range: (__VLS_unwrap(range, {})),
        taskAttrs: ((row) => ({ 'data-overload': row.meta?.['overload'] === true })),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_69));
    let __VLS_73;
    const __VLS_74 = {
        /** @type {typeof __VLS_73.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_74;
    var __VLS_71;
    var __VLS_72;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "resources__status" },
    });
    /** @type {__VLS_StyleScopedClasses['resources__status']} */ ;
    (__VLS_unwrap(summary, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
    });
    // @ts-ignore
    [portalHost, tasks, range, summary,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
