import type { ActionType, DayPhase, EffectTemplateId } from './types';

export const DAY_START_MINUTE = 8 * 60; // 480 = 8:00 AM
export const DAY_END_MINUTE = 22 * 60; // 1320 = 10:00 PM
export const TOTAL_DAY_MINUTES = DAY_END_MINUTE - DAY_START_MINUTE; // 840 = 14 hours

export const RESOURCE_BOUNDS = {
  energy: { min: 0, max: 100 },
  focus: { min: 0, max: 100 },
  stress: { min: 0, max: 100 },
  knowledge: { min: 0, max: 100 },
} as const;

export const INITIAL_STATE = {
  energy: 82,
  focus: 74,
  stress: 22,
  knowledge: 14,
} as const;

export const ACTION_DURATIONS: Record<ActionType, 15 | 30 | 60> = {
  deep_work: 60,
  watch_tutorial: 30,
  practice: 30,
  check_phone: 15,
  take_break: 30,
  eat_meal: 30,
  exercise: 30,
  plan: 15,
};

export const ACTION_BALANCE = {
  deepWork: {
    duration: 60 as const,
    baseProgress: 22,
    energyCost: 14,
    stressGain: 9,
    focusGainSameTask: 7,
    focusLossSwitch: 13,
    perceivedRatio: 0.94,
    minEnergyMultiplier: 0.35,
    maxEnergyMultiplier: 1.12,
    minFocusMultiplier: 0.45,
    maxFocusMultiplier: 1.18,
    momentumStep: 0.14,
    maxMomentumMultiplier: 1.4,
    switchingMultiplier: 0.68,
    stressDragThreshold: 65,
    stressDragFactor: 0.85,
  },
  watchTutorial: {
    duration: 30 as const,
    energyCost: 5,
    stressGain: 2,
    baseKnowledgeGain: 18,
    minKnowledgeGain: 4,
    diminishingPerStreak: 0.72,
    unusedKnowledgeThreshold: 25,
    unusedKnowledgePenalty: 0.62,
    actualProgressLeak: 1.2,
    basePerceivedGain: 10,
    perceivedDiminishingPerStreak: 0.88,
    minPerceivedGain: 4,
    focusDelta: -3,
  },
  practice: {
    duration: 30 as const,
    energyCost: 7,
    stressGain: 4,
    knowledgeConsumed: 18,
    baseProgressWithoutKnowledge: 7,
    progressPerKnowledgePoint: 0.76,
    perceivedRatio: 1.0,
    focusGainSameTask: 4,
    focusLossSwitch: 9,
    switchingMultiplier: 0.78,
    momentumStep: 0.08,
    maxMomentumMultiplier: 1.24,
  },
  checkPhone: {
    shortDuration: 15 as const,
    longDuration: 30 as const,
    stressReliefShort: 4,
    stressReliefLong: 7,
    focusCostShort: 10,
    focusCostLong: 17,
    energyCostShort: 2,
    energyCostLong: 4,
    perceivedShort: 3,
    perceivedLong: 5,
    opportunityChance: 0.35,
  },
  takeBreak: {
    duration: 30 as const,
    baseEnergyRestore: 12,
    baseFocusRestore: 12,
    baseStressRelief: 14,
    diminishingNearMaxEnergy: 75,
    diminishingMultiplier: 0.45,
    maxBreaksFullEffect: 4,
    lateBreakMultiplier: 0.65,
  },
  eatMeal: {
    duration: 30 as const,
    maxMeals: 3,
    energyRestore: 18,
    focusRestore: 6,
    stressRelief: 6,
    extraMealEnergyRestore: 3,
    extraMealStressGain: 2,
    minMinutesBetweenMeals: 180,
  },
  exercise: {
    duration: 30 as const,
    maxEffectiveCount: 2,
    energyDeltaFirst: 5,
    energyDeltaRepeat: -8,
    stressReliefFirst: 18,
    stressReliefRepeat: 10,
    focusRestore: 12,
  },
  plan: {
    duration: 15 as const,
    focusRestore: 9,
    stressRelief: 9,
    energyCost: 2,
    perceivedGain: 4,
  },
} as const;

export const DEADLINE_PENALTIES = {
  missedStressGain: 14,
  missedFocusLoss: 8,
} as const;

export const EFFECT_TEMPLATES: Record<
  EffectTemplateId,
  {
    energyDelta: number;
    focusDelta: number;
    stressDelta: number;
    knowledgeDelta: number;
    perceivedDelta: number;
    actualDelta: number;
    addsNotification: boolean;
    extendsDeadlinesBy: number;
    reducesCoreScopeBy: number;
    countsAsAccepted: boolean;
    countsAsDeclined: boolean;
    outcomeLabel: string;
  }
> = {
  accept_high_reward_obligation: {
    energyDelta: -4,
    focusDelta: -4,
    stressDelta: 10,
    knowledgeDelta: 6,
    perceivedDelta: 10,
    actualDelta: 0,
    addsNotification: true,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: true,
    countsAsDeclined: false,
    outcomeLabel: 'Accepted a high-upside obligation. Your plate just grew.',
  },
  accept_social_boost_time_cost: {
    energyDelta: 10,
    focusDelta: 4,
    stressDelta: -16,
    knowledgeDelta: 0,
    perceivedDelta: 4,
    actualDelta: 0,
    addsNotification: false,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: true,
    countsAsDeclined: false,
    outcomeLabel: 'Made room for real human connection. Stress dropped noticeably.',
  },
  accept_learning_temptation: {
    energyDelta: -3,
    focusDelta: -6,
    stressDelta: 6,
    knowledgeDelta: 14,
    perceivedDelta: 16,
    actualDelta: 0,
    addsNotification: true,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: true,
    countsAsDeclined: false,
    outcomeLabel: 'Added a shiny new course to the stack. It feels productive already.',
  },
  accept_urgent_side_task: {
    energyDelta: -6,
    focusDelta: -5,
    stressDelta: 12,
    knowledgeDelta: 0,
    perceivedDelta: 8,
    actualDelta: 0,
    addsNotification: true,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: true,
    countsAsDeclined: false,
    outcomeLabel: 'Took on an urgent request. You will need to juggle tightly.',
  },
  defer_with_minor_stress: {
    energyDelta: 0,
    focusDelta: 2,
    stressDelta: 4,
    knowledgeDelta: 0,
    perceivedDelta: 2,
    actualDelta: 0,
    addsNotification: true,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: false,
    countsAsDeclined: false,
    outcomeLabel: 'Parked it for tomorrow. Quiet today, waiting later.',
  },
  decline_protect_focus: {
    energyDelta: 2,
    focusDelta: 8,
    stressDelta: -4,
    knowledgeDelta: 0,
    perceivedDelta: 2,
    actualDelta: 0,
    addsNotification: false,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: false,
    countsAsDeclined: true,
    outcomeLabel: 'Said no kindly. Your attention stayed intact.',
  },
  negotiate_deadline_extension: {
    energyDelta: 2,
    focusDelta: 6,
    stressDelta: -10,
    knowledgeDelta: 0,
    perceivedDelta: 4,
    actualDelta: 0,
    addsNotification: false,
    extendsDeadlinesBy: 90,
    reducesCoreScopeBy: 0,
    countsAsAccepted: false,
    countsAsDeclined: false,
    outcomeLabel: 'Negotiated breathing room. Your deadline shifted later.',
  },
  negotiate_reduced_scope: {
    energyDelta: 0,
    focusDelta: 6,
    stressDelta: -8,
    knowledgeDelta: 0,
    perceivedDelta: 5,
    actualDelta: 0,
    addsNotification: false,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 14,
    countsAsAccepted: false,
    countsAsDeclined: false,
    outcomeLabel: 'Trimmed the scope down to what actually matters today.',
  },
  help_friend_warmth_cost: {
    energyDelta: -5,
    focusDelta: -4,
    stressDelta: -6,
    knowledgeDelta: 5,
    perceivedDelta: 7,
    actualDelta: 2,
    addsNotification: false,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: true,
    countsAsDeclined: false,
    outcomeLabel: 'Helped a friend out. You lost a block, but gained perspective.',
  },
  quick_relief_focus_dip: {
    energyDelta: 4,
    focusDelta: -7,
    stressDelta: -6,
    knowledgeDelta: 0,
    perceivedDelta: 3,
    actualDelta: 0,
    addsNotification: false,
    extendsDeadlinesBy: 0,
    reducesCoreScopeBy: 0,
    countsAsAccepted: false,
    countsAsDeclined: false,
    outcomeLabel: 'Brief breather. Your shoulders dropped, your focus wandered.',
  },
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function getDayPhase(minute: number): DayPhase {
  if (minute < 12 * 60) return 'morning'; // 8 AM - 12 PM
  if (minute < 17 * 60) return 'afternoon'; // 12 PM - 5 PM
  if (minute < 20 * 60) return 'evening'; // 5 PM - 8 PM
  return 'night'; // 8 PM - 10 PM
}

export function formatTime(minute: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minute)));
  const hours24 = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins.toString().padStart(2, '0')} ${period}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
