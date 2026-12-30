import '@ghostvue/themes/recipes/line-chart.css';
import '@ghostvue/themes/recipes/pie-chart.css';
import '@ghostvue/themes/recipes/sparkline.css';
import { computed, ref, shallowRef } from 'vue';
import { CalendarDate, GhostAvatar, GhostBadge, GhostButton, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, GhostChatMessage, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, GhostIcon, GhostInput, GhostProgress, GhostSegmentedControl, GhostSegmentedControlItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostTooltip, GhostTooltipContent, GhostTooltipTrigger, useGhostToast, } from '@ghostvue/themes';
import { GhostLineChart, GhostPieChart, GhostSparkline } from '@ghostvue/vue';
import { activity, formatDollars, projects, releases, rollouts, spending, stats, traffic, trafficLimits, } from './overview';
const { toast } = useGhostToast();
const period = ref('14d');
const chart = computed(() => traffic(period.value));
const today = new CalendarDate(2026, 11, 18);
const selectedDay = shallowRef(today);
const release = computed(() => releases[selectedDay.value.toString()] ?? 'Nothing planned');
const deployOpen = ref(false);
const project = ref(projects[0]);
function deploy() {
    deployOpen.value = false;
    toast({
        type: 'success',
        title: 'Deployment queued',
        description: `${project.value ?? ''} goes to staging first.`,
    });
}
const messages = ref([
    {
        id: 1,
        author: 'Priya Natarajan',
        mine: false,
        text: 'The rollout is at 60%. Errors look normal.',
    },
    { id: 2, author: 'You', mine: true, text: 'Good. Go on to 100%.' },
]);
const reply = ref('');
function send() {
    const text = reply.value.trim();
    if (!text)
        return;
    messages.value.push({
        id: messages.value.length + 1,
        author: 'You',
        mine: true,
        text,
    });
    reply.value = '';
}
const more = 'M5 12h.01M12 12h.01M19 12h.01';
const info = [
    'M12 11v6',
    'M12 7.5h.01',
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(chart, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['overview__bar']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__stack']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-stat__label']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-stat__value']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-stat__trend']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-list']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-rollout']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-event']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-deploy']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview-deploy__field']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['overview__grid']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview" },
    });
    /** @type {__VLS_StyleScopedClasses['overview']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview__bar" },
    });
    /** @type {__VLS_StyleScopedClasses['overview__bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (__VLS_unwrap(deployOpen, {})),
    }));
    const __VLS_2 = __VLS_1({
        open: (__VLS_unwrap(deployOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [deployOpen, GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (deploy) },
        ...{ class: "overview-deploy" },
    });
    /** @type {__VLS_StyleScopedClasses['overview-deploy']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview-deploy__field" },
    });
    /** @type {__VLS_StyleScopedClasses['overview-deploy__field']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "overview-project",
    });
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        modelValue: (__VLS_unwrap(project, {})),
    }));
    const __VLS_37 = __VLS_36({
        modelValue: (__VLS_unwrap(project, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        'aria-labelledby': "overview-project",
    }));
    const __VLS_43 = __VLS_42({
        'aria-labelledby': "overview-project",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
    // @ts-ignore
    }));
    const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
    // @ts-ignore
    [project,];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        offset: (6),
    }));
    const __VLS_54 = __VLS_53({
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    const __VLS_58 = __VLS_tryAsConstant((__VLS_unwrap(projects, {})));
    for (const [name] of __VLS_vFor(__VLS_nonNull(__VLS_58))) {
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
            // @ts-ignore
            key: (name), value: (name),
        }));
        const __VLS_61 = __VLS_60({
            key: (name),
            value: (name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        (name);
        // @ts-ignore
        [projects,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview-deploy__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['overview-deploy__actions']} */ ;
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral",
    }));
    const __VLS_67 = __VLS_66({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_73 = __VLS_72({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "overview__stats" },
        role: "list",
        'aria-label': "This month",
    });
    /** @type {__VLS_StyleScopedClasses['overview__stats']} */ ;
    const __VLS_77 = __VLS_tryAsConstant((__VLS_unwrap(stats, {})));
    for (const [stat] of __VLS_vFor(__VLS_nonNull(__VLS_77))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (stat.label),
        });
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
            // @ts-ignore
            as: "div", ...{ class: "overview-stat" },
        }));
        const __VLS_80 = __VLS_79({
            as: "div",
            ...{ class: "overview-stat" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_79));
        /** @type {__VLS_StyleScopedClasses['overview-stat']} */ ;
        var __VLS_81;
        const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "overview-stat__label" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-stat__label']} */ ;
        (stat.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "overview-stat__value" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-stat__value']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
        (stat.value);
        let __VLS_84;
        /** @ts-ignore @type { | typeof GhostSparkline} */
        GhostSparkline;
        // @ts-ignore
        const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
            // @ts-ignore
            ...{ class: "overview-stat__trend" }, label: (`${stat.label}, last 12 months`), values: (stat.history), formatValue: (stat.format),
        }));
        const __VLS_86 = __VLS_85({
            ...{ class: "overview-stat__trend" },
            label: (`${stat.label}, last 12 months`),
            values: (stat.history),
            formatValue: (stat.format),
        }, ...__VLS_functionalComponentArgsRest(__VLS_85));
        /** @type {__VLS_StyleScopedClasses['overview-stat__trend']} */ ;
        let __VLS_89;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
            // @ts-ignore
            tone: (stat.tone), variant: "soft", size: "sm",
        }));
        const __VLS_91 = __VLS_90({
            tone: (stat.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_90));
        var __VLS_92;
        const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
        (stat.trend);
        // @ts-ignore
        [stats,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview__grid" },
    });
    /** @type {__VLS_StyleScopedClasses['overview__grid']} */ ;
    let __VLS_95;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
        // @ts-ignore
        ...{ class: "overview__traffic" },
    }));
    const __VLS_97 = __VLS_96({
        ...{ class: "overview__traffic" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_96));
    /** @type {__VLS_StyleScopedClasses['overview__traffic']} */ ;
    var __VLS_98;
    const { default: __VLS_100 } = __VLS_nonNull(__VLS_98.slots);
    {
        const { header: __VLS_101 } = __VLS_nonNull(__VLS_98.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "overview-card__header" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-card__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        let __VLS_102;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
            // @ts-ignore
            modelValue: (__VLS_unwrap(period, {})), 'aria-label': "Period", size: "sm",
        }));
        const __VLS_104 = __VLS_103({
            modelValue: (__VLS_unwrap(period, {})),
            'aria-label': "Period",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_103));
        var __VLS_105;
        const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
        let __VLS_108;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
            // @ts-ignore
            value: "7d",
        }));
        const __VLS_110 = __VLS_109({
            value: "7d",
        }, ...__VLS_functionalComponentArgsRest(__VLS_109));
        var __VLS_111;
        const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
        // @ts-ignore
        [period,];
        let __VLS_114;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
            // @ts-ignore
            value: "14d",
        }));
        const __VLS_116 = __VLS_115({
            value: "14d",
        }, ...__VLS_functionalComponentArgsRest(__VLS_115));
        var __VLS_117;
        const { default: __VLS_119 } = __VLS_nonNull(__VLS_117.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_120;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
        // @ts-ignore
        label: "Requests by region", points: (chart.value.points), series: (chart.value.series), referenceLines: (__VLS_unwrap(trafficLimits, {})), interactiveLegend: true, yLabel: "Thousands of requests",
    }));
    const __VLS_122 = __VLS_121({
        label: "Requests by region",
        points: (chart.value.points),
        series: (chart.value.series),
        referenceLines: (__VLS_unwrap(trafficLimits, {})),
        interactiveLegend: true,
        yLabel: "Thousands of requests",
    }, ...__VLS_functionalComponentArgsRest(__VLS_121));
    // @ts-ignore
    [chart, chart, trafficLimits,];
    let __VLS_125;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_126 = __VLS_asFunctionalComponent1(__VLS_125, new __VLS_125({
    // @ts-ignore
    }));
    const __VLS_127 = __VLS_126({}, ...__VLS_functionalComponentArgsRest(__VLS_126));
    var __VLS_128;
    const { default: __VLS_130 } = __VLS_nonNull(__VLS_128.slots);
    {
        const { header: __VLS_131 } = __VLS_nonNull(__VLS_128.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "overview-card__header" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-card__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        let __VLS_132;
        /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
        GhostTooltip;
        // @ts-ignore
        const __VLS_133 = __VLS_asFunctionalComponent1(__VLS_132, new __VLS_132({
        // @ts-ignore
        }));
        const __VLS_134 = __VLS_133({}, ...__VLS_functionalComponentArgsRest(__VLS_133));
        var __VLS_135;
        const { default: __VLS_137 } = __VLS_nonNull(__VLS_135.slots);
        let __VLS_138;
        /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
        GhostTooltipTrigger;
        // @ts-ignore
        const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "About spending",
        }));
        const __VLS_140 = __VLS_139({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            iconOnly: true,
            'aria-label': "About spending",
        }, ...__VLS_functionalComponentArgsRest(__VLS_139));
        var __VLS_141;
        const { default: __VLS_143 } = __VLS_nonNull(__VLS_141.slots);
        let __VLS_144;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
            // @ts-ignore
            path: (__VLS_unwrap(info, {})),
        }));
        const __VLS_146 = __VLS_145({
            path: (__VLS_unwrap(info, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_145));
        // @ts-ignore
        [GhostButton, info,];
        let __VLS_149;
        /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
        GhostTooltipContent;
        // @ts-ignore
        const __VLS_150 = __VLS_asFunctionalComponent1(__VLS_149, new __VLS_149({
            // @ts-ignore
            offset: (8),
        }));
        const __VLS_151 = __VLS_150({
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_150));
        var __VLS_152;
        const { default: __VLS_154 } = __VLS_nonNull(__VLS_152.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_155;
    /** @ts-ignore @type { | typeof GhostPieChart} */
    GhostPieChart;
    // @ts-ignore
    const __VLS_156 = __VLS_asFunctionalComponent1(__VLS_155, new __VLS_155({
        // @ts-ignore
        label: "Spending in November", slices: (__VLS_unwrap(spending, {})), formatValue: (__VLS_unwrap(formatDollars, {})),
    }));
    const __VLS_157 = __VLS_156({
        label: "Spending in November",
        slices: (__VLS_unwrap(spending, {})),
        formatValue: (__VLS_unwrap(formatDollars, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_156));
    // @ts-ignore
    [spending, formatDollars,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "overview__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['overview__stack']} */ ;
    let __VLS_160;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_161 = __VLS_asFunctionalComponent1(__VLS_160, new __VLS_160({
    // @ts-ignore
    }));
    const __VLS_162 = __VLS_161({}, ...__VLS_functionalComponentArgsRest(__VLS_161));
    var __VLS_163;
    const { default: __VLS_165 } = __VLS_nonNull(__VLS_163.slots);
    {
        const { header: __VLS_166 } = __VLS_nonNull(__VLS_163.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "overview-card__header" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-card__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        let __VLS_167;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
        // @ts-ignore
        }));
        const __VLS_169 = __VLS_168({}, ...__VLS_functionalComponentArgsRest(__VLS_168));
        var __VLS_170;
        const { default: __VLS_172 } = __VLS_nonNull(__VLS_170.slots);
        let __VLS_173;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "Rollout actions",
        }));
        const __VLS_175 = __VLS_174({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            iconOnly: true,
            'aria-label': "Rollout actions",
        }, ...__VLS_functionalComponentArgsRest(__VLS_174));
        var __VLS_176;
        const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
        let __VLS_179;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
            // @ts-ignore
            path: (__VLS_unwrap(more, {})),
        }));
        const __VLS_181 = __VLS_180({
            path: (__VLS_unwrap(more, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_180));
        // @ts-ignore
        [GhostButton, more,];
        let __VLS_184;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_185 = __VLS_asFunctionalComponent1(__VLS_184, new __VLS_184({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_186 = __VLS_185({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_185));
        var __VLS_187;
        const { default: __VLS_189 } = __VLS_nonNull(__VLS_187.slots);
        let __VLS_190;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_191 = __VLS_asFunctionalComponent1(__VLS_190, new __VLS_190({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_192 = __VLS_191({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_191));
        let __VLS_195;
        const __VLS_196 = {
            /** @type {typeof __VLS_195.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(toast, {})({ title: 'Rollouts paused' }));
                // @ts-ignore
                [toast,];
            },
        };
        void __VLS_196;
        var __VLS_193;
        var __VLS_194;
        const { default: __VLS_197 } = __VLS_nonNull(__VLS_193.slots);
        // @ts-ignore
        [];
        let __VLS_198;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_199 = __VLS_asFunctionalComponent1(__VLS_198, new __VLS_198({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_200 = __VLS_199({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_199));
        let __VLS_203;
        const __VLS_204 = {
            /** @type {typeof __VLS_203.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(toast, {})({ title: 'Status link copied' }));
                // @ts-ignore
                [toast,];
            },
        };
        void __VLS_204;
        var __VLS_201;
        var __VLS_202;
        const { default: __VLS_205 } = __VLS_nonNull(__VLS_201.slots);
        // @ts-ignore
        [];
        let __VLS_206;
        /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
        GhostDropdownMenuSeparator;
        // @ts-ignore
        const __VLS_207 = __VLS_asFunctionalComponent1(__VLS_206, new __VLS_206({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_208 = __VLS_207({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_207));
        let __VLS_211;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
            // @ts-ignore
            ...{ 'onSelect': {} }, tone: "danger",
        }));
        const __VLS_213 = __VLS_212({
            ...{ 'onSelect': {} },
            tone: "danger",
        }, ...__VLS_functionalComponentArgsRest(__VLS_212));
        let __VLS_216;
        const __VLS_217 = {
            /** @type {typeof __VLS_216.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(toast, {})({ title: 'Rollouts stopped' }));
                // @ts-ignore
                [toast,];
            },
        };
        void __VLS_217;
        var __VLS_214;
        var __VLS_215;
        const { default: __VLS_218 } = __VLS_nonNull(__VLS_214.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "overview-list" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['overview-list']} */ ;
    const __VLS_219 = __VLS_tryAsConstant((__VLS_unwrap(rollouts, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_219))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (item.project),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "overview-rollout" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-rollout']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (item.project);
        let __VLS_220;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_221 = __VLS_asFunctionalComponent1(__VLS_220, new __VLS_220({
            // @ts-ignore
            tone: (item.tone), variant: "soft", size: "sm",
        }));
        const __VLS_222 = __VLS_221({
            tone: (item.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_221));
        var __VLS_223;
        const { default: __VLS_225 } = __VLS_nonNull(__VLS_223.slots);
        (item.status);
        // @ts-ignore
        [rollouts,];
        let __VLS_226;
        /** @ts-ignore @type { | typeof GhostProgress} */
        GhostProgress;
        // @ts-ignore
        const __VLS_227 = __VLS_asFunctionalComponent1(__VLS_226, new __VLS_226({
            // @ts-ignore
            label: (`${item.project} rollout`), value: (item.percent), tone: (item.tone), size: "sm",
        }));
        const __VLS_228 = __VLS_227({
            label: (`${item.project} rollout`),
            value: (item.percent),
            tone: (item.tone),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_227));
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_231;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_232 = __VLS_asFunctionalComponent1(__VLS_231, new __VLS_231({
    // @ts-ignore
    }));
    const __VLS_233 = __VLS_232({}, ...__VLS_functionalComponentArgsRest(__VLS_232));
    var __VLS_234;
    const { default: __VLS_236 } = __VLS_nonNull(__VLS_234.slots);
    {
        const { header: __VLS_237 } = __VLS_nonNull(__VLS_234.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "log",
        'aria-label': "Messages",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "overview-list" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['overview-list']} */ ;
    const __VLS_238 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_238))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.id),
        });
        let __VLS_239;
        /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
        GhostChatMessage;
        // @ts-ignore
        const __VLS_240 = __VLS_asFunctionalComponent1(__VLS_239, new __VLS_239({
            // @ts-ignore
            side: (message.mine ? 'end' : 'start'),
        }));
        const __VLS_241 = __VLS_240({
            side: (message.mine ? 'end' : 'start'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_240));
        var __VLS_242;
        const { default: __VLS_244 } = __VLS_nonNull(__VLS_242.slots);
        {
            const { header: __VLS_245 } = __VLS_nonNull(__VLS_242.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (message.author);
            // @ts-ignore
            [messages,];
        }
        (message.text);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_246 } = __VLS_nonNull(__VLS_234.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...{ onSubmit: (send) },
            ...{ class: "overview-reply" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-reply']} */ ;
        let __VLS_247;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_248 = __VLS_asFunctionalComponent1(__VLS_247, new __VLS_247({
            // @ts-ignore
            modelValue: (__VLS_unwrap(reply, {})), 'aria-label': "Message", placeholder: "Write a message", block: true,
        }));
        const __VLS_249 = __VLS_248({
            modelValue: (__VLS_unwrap(reply, {})),
            'aria-label': "Message",
            placeholder: "Write a message",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_248));
        let __VLS_252;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_253 = __VLS_asFunctionalComponent1(__VLS_252, new __VLS_252({
            // @ts-ignore
            type: "submit", variant: "soft",
        }));
        const __VLS_254 = __VLS_253({
            type: "submit",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_253));
        var __VLS_255;
        const { default: __VLS_257 } = __VLS_nonNull(__VLS_255.slots);
        // @ts-ignore
        [reply,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_258;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_259 = __VLS_asFunctionalComponent1(__VLS_258, new __VLS_258({
    // @ts-ignore
    }));
    const __VLS_260 = __VLS_259({}, ...__VLS_functionalComponentArgsRest(__VLS_259));
    var __VLS_261;
    const { default: __VLS_263 } = __VLS_nonNull(__VLS_261.slots);
    {
        const { header: __VLS_264 } = __VLS_nonNull(__VLS_261.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        // @ts-ignore
        [];
    }
    let __VLS_265;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_266 = __VLS_asFunctionalComponent1(__VLS_265, new __VLS_265({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selectedDay, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_267 = __VLS_266({
        modelValue: (__VLS_unwrap(selectedDay, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_266));
    var __VLS_268;
    const { default: __VLS_270 } = __VLS_nonNull(__VLS_268.slots);
    let __VLS_271;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_272 = __VLS_asFunctionalComponent1(__VLS_271, new __VLS_271({
    // @ts-ignore
    }));
    const __VLS_273 = __VLS_272({}, ...__VLS_functionalComponentArgsRest(__VLS_272));
    var __VLS_274;
    const { default: __VLS_276 } = __VLS_nonNull(__VLS_274.slots);
    let __VLS_277;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_278 = __VLS_asFunctionalComponent1(__VLS_277, new __VLS_277({
    // @ts-ignore
    }));
    const __VLS_279 = __VLS_278({}, ...__VLS_functionalComponentArgsRest(__VLS_278));
    let __VLS_282;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_283 = __VLS_asFunctionalComponent1(__VLS_282, new __VLS_282({
    // @ts-ignore
    }));
    const __VLS_284 = __VLS_283({}, ...__VLS_functionalComponentArgsRest(__VLS_283));
    let __VLS_287;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_288 = __VLS_asFunctionalComponent1(__VLS_287, new __VLS_287({
    // @ts-ignore
    }));
    const __VLS_289 = __VLS_288({}, ...__VLS_functionalComponentArgsRest(__VLS_288));
    // @ts-ignore
    [selectedDay, today,];
    let __VLS_292;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_293 = __VLS_asFunctionalComponent1(__VLS_292, new __VLS_292({
    // @ts-ignore
    }));
    const __VLS_294 = __VLS_293({}, ...__VLS_functionalComponentArgsRest(__VLS_293));
    // @ts-ignore
    [];
    {
        const { footer: __VLS_297 } = __VLS_nonNull(__VLS_261.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "overview-card__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['overview-card__note']} */ ;
        (__VLS_unwrap(release, {}));
        // @ts-ignore
        [release,];
    }
    // @ts-ignore
    [];
    let __VLS_298;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_299 = __VLS_asFunctionalComponent1(__VLS_298, new __VLS_298({
    // @ts-ignore
    }));
    const __VLS_300 = __VLS_299({}, ...__VLS_functionalComponentArgsRest(__VLS_299));
    var __VLS_301;
    const { default: __VLS_303 } = __VLS_nonNull(__VLS_301.slots);
    {
        const { header: __VLS_304 } = __VLS_nonNull(__VLS_301.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "overview-list" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['overview-list']} */ ;
    const __VLS_305 = __VLS_tryAsConstant((__VLS_unwrap(activity, {})));
    for (const [event] of __VLS_vFor(__VLS_nonNull(__VLS_305))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (event.id),
            ...{ class: "overview-event" },
        });
        /** @type {__VLS_StyleScopedClasses['overview-event']} */ ;
        let __VLS_306;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_307 = __VLS_asFunctionalComponent1(__VLS_306, new __VLS_306({
            // @ts-ignore
            name: (event.actor), size: "sm", 'aria-hidden': "true",
        }));
        const __VLS_308 = __VLS_307({
            name: (event.actor),
            size: "sm",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_307));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (event.actor);
        (event.text);
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (event.at),
        });
        (event.time);
        let __VLS_311;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_312 = __VLS_asFunctionalComponent1(__VLS_311, new __VLS_311({
            // @ts-ignore
            tone: (event.tone), variant: "soft", size: "sm",
        }));
        const __VLS_313 = __VLS_312({
            tone: (event.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_312));
        var __VLS_314;
        const { default: __VLS_316 } = __VLS_nonNull(__VLS_314.slots);
        (event.tag);
        // @ts-ignore
        [activity,];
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
