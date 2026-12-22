import {
  ACTION_BALANCE,
  ACTION_DURATIONS,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  INITIAL_STATE,
  RESOURCE_BOUNDS,
  clamp,
} from './balance';
import { computeProgressBreakdown, getWorkableCommitments } from './actions';
import { applyEventChoiceToState, checkMissedDeadlines, findNextDueEvent } from './events';
import { nextRandom } from './random';
import { DEFAULT_SCENARIO } from './scenarios';
import { evaluateEnding } from './scoring';
import type {
  ActionLogEntry,
  ActionResult,
  ActionType,
  Commitment,
  GameState,
  PlayerAction,
  Scenario,
} from './types';

function makeEmptyTimeAllocation(): Record<ActionType | 'events', number> {
  return {
    deep_work: 0,
    watch_tutorial: 0,
    practice: 0,
    check_phone: 0,
    take_break: 0,
    eat_meal: 0,
    exercise: 0,
    plan: 0,
    events: 0,
  };
}

export function createInitialGameState(
  scenario: Scenario = DEFAULT_SCENARIO,
  seed = 104729,
  chosenPriorityIds: string[] = []
): GameState {
  const validPriorities = chosenPriorityIds.slice(0, 2);
  const commitments: Commitment[] = scenario.commitments.map((c) => ({
    id: c.id,
    title: c.title,
    shortLabel: c.shortLabel,
    category: c.category,
    description: c.description,
    requiredProgress: c.requiredProgress,
    progress: 0,
    deadlineMinute: c.deadlineMinute,
    priority: c.priority,
    isCore: true,
    isCompleted: false,
    isDeferred: false,
    isDeclined: false,
    isPriorityChosen: validPriorities.includes(c.id),
    addedAtMinute: DAY_START_MINUTE,
    completedAtMinute: null,
    penaltyWeight: validPriorities.includes(c.id) ? 1.5 : 1.0,
    roomAnchor: c.roomAnchor,
    visualNote: c.visualNote,
  }));

  const events = scenario.events
    .map((e) => ({
      ...e,
      triggered: false,
      resolvedChoiceId: null,
    }))
    .sort((a, b) => a.triggerMinute - b.triggerMinute);

  const defaultTask =
    commitments.find((c) => c.isPriorityChosen)?.id ?? commitments[0]?.id ?? null;

  return {
    seed,
    rngState: seed >>> 0,
    scenario,
    currentMinute: DAY_START_MINUTE,
    startMinute: DAY_START_MINUTE,
    endMinute: DAY_END_MINUTE,
    energy: INITIAL_STATE.energy,
    focus: INITIAL_STATE.focus,
    stress: INITIAL_STATE.stress,
    knowledge: INITIAL_STATE.knowledge,
    totalKnowledgeGained: INITIAL_STATE.knowledge,
    actualProgress: 0,
    perceivedProductivity: 0,
    commitments,
    events,
    activeEventId: null,
    currentTaskId: defaultTask,
    lastCognitiveTaskId: null,
    consecutiveFocusSessions: 0,
    chosenPriorityIds: validPriorities,
    mealsEaten: 0,
    exerciseCount: 0,
    breakCount: 0,
    tutorialStreak: 0,
    phoneCheckCount: 0,
    pendingNotifications: 1,
    contextSwitchCount: 0,
    declinedOpportunitiesCount: 0,
    acceptedOpportunitiesCount: 0,
    deadlinesMissed: [],
    actionHistory: [],
    eventHistory: [],
    timeAllocation: makeEmptyTimeAllocation(),
    isDayOver: false,
    ending: null,
    lastFeedback: null,
    feedbackCounter: 0,
    lampOn: false,
  };
}

export function setChosenPriorities(state: GameState, priorityIds: string[]): GameState {
  const capped = priorityIds.slice(0, 2);
  const nextCommitments = state.commitments.map((c) => ({
    ...c,
    isPriorityChosen: capped.includes(c.id),
    penaltyWeight: capped.includes(c.id) ? 1.5 : 1.0,
  }));
  const firstPriority = nextCommitments.find((c) => c.isPriorityChosen && !c.isCompleted);
  return {
    ...state,
    chosenPriorityIds: capped,
    commitments: nextCommitments,
    currentTaskId: firstPriority?.id ?? state.currentTaskId,
  };
}

export function toggleLamp(state: GameState): GameState {
  return { ...state, lampOn: !state.lampOn };
}

export function applyPlanOperation(
  state: GameState,
  operation: 'prioritize' | 'defer' | 'decline' | 'focus_reset',
  targetCommitmentId?: string
): GameState {
  if (state.isDayOver) return state;

  let nextCommitments = state.commitments;
  let nextPriorityIds = [...state.chosenPriorityIds];
  let declinedDelta = 0;
  let feedbackText = 'Desk sorted. Breathing room restored.';

  if (operation === 'prioritize' && targetCommitmentId) {
    if (!nextPriorityIds.includes(targetCommitmentId)) {
      nextPriorityIds = [targetCommitmentId, ...nextPriorityIds].slice(0, 2);
    }
    nextCommitments = state.commitments.map((c) => ({
      ...c,
      isDeferred: c.id === targetCommitmentId ? false : c.isDeferred,
      isPriorityChosen: nextPriorityIds.includes(c.id),
      penaltyWeight: nextPriorityIds.includes(c.id) ? 1.5 : 1.0,
    }));
    const target = nextCommitments.find((c) => c.id === targetCommitmentId);
    feedbackText = target ? `Prioritized "${target.shortLabel}".` : feedbackText;
  } else if (operation === 'defer' && targetCommitmentId) {
    nextCommitments = state.commitments.map((c) =>
      c.id === targetCommitmentId && !c.isCompleted ? { ...c, isDeferred: true } : c
    );
    const target = nextCommitments.find((c) => c.id === targetCommitmentId);
    feedbackText = target ? `Moved "${target.shortLabel}" to tomorrow.` : feedbackText;
  } else if (operation === 'decline' && targetCommitmentId) {
    const target = state.commitments.find((c) => c.id === targetCommitmentId);
    if (target && !target.isCompleted && !target.isDeclined) {
      declinedDelta = 1;
      nextPriorityIds = nextPriorityIds.filter((id) => id !== targetCommitmentId);
      nextCommitments = state.commitments.map((c) =>
        c.id === targetCommitmentId
          ? { ...c, isDeclined: true, isDeferred: false, isPriorityChosen: false }
          : c
      );
      feedbackText = `Let go of "${target.shortLabel}" to protect today.`;
    }
  } else if (operation === 'focus_reset') {
    feedbackText = 'Cleared mental tabs and picked one next step.';
  }

  const nextTask =
    nextCommitments.find((c) => c.id === state.currentTaskId && !c.isCompleted && !c.isDeclined && !c.isDeferred)
      ?.id ??
    nextCommitments.find((c) => !c.isCompleted && !c.isDeclined && !c.isDeferred)?.id ??
    null;

  const fc = state.feedbackCounter + 1;

  // Anti-exploit: free desk sorting does NOT grant repeatable stress/focus farming.
  // Only dropping a real obligation gives a one-time modest stress relief.
  return {
    ...state,
    commitments: nextCommitments,
    chosenPriorityIds: nextPriorityIds,
    currentTaskId: nextTask,
    declinedOpportunitiesCount: state.declinedOpportunitiesCount + declinedDelta,
    focus: state.focus,
    stress: clamp(state.stress - (declinedDelta > 0 ? 5 : 0), 0, 100),
    feedbackCounter: fc,
    lastFeedback: {
      id: fc,
      headline: operation === 'decline' ? 'Commitment declined' : 'Plan updated',
      subline: feedbackText,
      tone: 'relief',
    },
  };
}

function finalizeDayIfEnded(state: GameState): GameState {
  if (state.currentMinute < state.endMinute && !state.isDayOver) {
    return state;
  }
  const overState: GameState = {
    ...state,
    currentMinute: Math.min(state.endMinute, state.currentMinute),
    isDayOver: true,
    activeEventId: null,
  };
  return {
    ...overState,
    ending: evaluateEnding(overState),
  };
}

export function finishDay(state: GameState): GameState {
  const missed = checkMissedDeadlines({ ...state, currentMinute: state.endMinute });
  const next: GameState = {
    ...state,
    currentMinute: state.endMinute,
    isDayOver: true,
    activeEventId: null,
    deadlinesMissed: [...state.deadlinesMissed, ...missed.newlyMissedIds],
    stress: clamp(state.stress + missed.stressGain, 0, 100),
    focus: clamp(state.focus - missed.focusLoss, 0, 100),
  };
  return {
    ...next,
    ending: evaluateEnding(next),
  };
}

export function resolveActiveEvent(state: GameState, choiceId: string): ActionResult {
  if (state.isDayOver || !state.activeEventId) {
    return {
      ok: false,
      state,
      error: 'No active event to resolve.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const event = state.events.find((e) => e.id === state.activeEventId);
  if (!event) {
    return {
      ok: false,
      state,
      error: 'Event not found.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return {
      ok: false,
      state,
      error: 'Choice not found.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const prevCompleted = new Set(state.commitments.filter((c) => c.isCompleted).map((c) => c.id));
  let nextState = applyEventChoiceToState(state, event, choice);

  const missed = checkMissedDeadlines(nextState);
  if (missed.newlyMissedIds.length > 0) {
    nextState = {
      ...nextState,
      deadlinesMissed: [...nextState.deadlinesMissed, ...missed.newlyMissedIds],
      stress: clamp(nextState.stress + missed.stressGain, 0, 100),
      focus: clamp(nextState.focus - missed.focusLoss, 0, 100),
    };
  }

  nextState = finalizeDayIfEnded(nextState);

  const completedCommitmentIds = nextState.commitments
    .filter((c) => c.isCompleted && !prevCompleted.has(c.id))
    .map((c) => c.id);

  return {
    ok: true,
    state: nextState,
    triggeredEvent: null,
    completedCommitmentIds,
    missedDeadlineIds: missed.newlyMissedIds,
    feedback: nextState.lastFeedback,
  };
}

export function applyPlayerAction(state: GameState, action: PlayerAction): ActionResult {
  if (state.isDayOver) {
    return {
      ok: false,
      state,
      error: 'The day has already ended.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  if (state.activeEventId) {
    return {
      ok: false,
      state,
      error: 'Resolve the current moment before taking another action.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const remainingMinutes = state.endMinute - state.currentMinute;
  if (remainingMinutes <= 0) {
    return {
      ok: true,
      state: finishDay(state),
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const requestedDuration = action.durationMinutes ?? ACTION_DURATIONS[action.type];
  const duration = Math.min(requestedDuration, remainingMinutes) as number;
  const startMinute = state.currentMinute;
  const endMinute = startMinute + duration;

  const workable = getWorkableCommitments(state);
  const targetId =
    action.targetCommitmentId ??
    (workable.some((c) => c.id === state.currentTaskId)
      ? state.currentTaskId ?? undefined
      : workable[0]?.id);
  const targetCommitment = targetId
    ? state.commitments.find((c) => c.id === targetId && !c.isCompleted && !c.isDeclined)
    : undefined;

  if ((action.type === 'deep_work' || action.type === 'practice') && !targetCommitment) {
    return {
      ok: false,
      state,
      error: 'Pick an active commitment first.',
      completedCommitmentIds: [],
      missedDeadlineIds: [],
      feedback: null,
    };
  }

  const scale = duration / requestedDuration;
  let energyDelta = 0;
  let focusDelta = 0;
  let stressDelta = 0;
  let knowledgeDelta = 0;
  let actualProgressDelta = 0;
  let perceivedDelta = 0;
  let nextLastCogId = state.lastCognitiveTaskId;
  let nextMomentum = state.consecutiveFocusSessions;
  let nextTaskId = state.currentTaskId;
  let nextMeals = state.mealsEaten;
  let nextExercise = state.exerciseCount;
  let nextBreaks = state.breakCount;
  let nextTutorialStreak = state.tutorialStreak;
  let nextPhoneCount = state.phoneCheckCount;
  let nextPendingNotifications = state.pendingNotifications;
  let nextContextSwitches = state.contextSwitchCount;
  let nextRngState = state.rngState;
  let wasContextSwitch = false;
  let headline = '';
  let subline = '';
  let tone: 'positive' | 'neutral' | 'warning' | 'relief' | 'milestone' = 'neutral';
  let deltaTag = `-${duration}m`;
  let nextCommitments = state.commitments.map((c) => ({ ...c }));
  const completedCommitmentIds: string[] = [];

  switch (action.type) {
    case 'deep_work': {
      const target = targetCommitment!;
      const breakdown = computeProgressBreakdown(state, target.id, ACTION_BALANCE.deepWork.baseProgress * scale, false);
      wasContextSwitch = breakdown.wasContextSwitch;

      if (wasContextSwitch) {
        nextContextSwitches += 1;
        nextMomentum = 0;
        focusDelta = -ACTION_BALANCE.deepWork.focusLossSwitch;
      } else {
        nextMomentum = Math.min(3, state.consecutiveFocusSessions + 1);
        focusDelta = ACTION_BALANCE.deepWork.focusGainSameTask;
      }

      nextLastCogId = target.id;
      nextTaskId = target.id;
      nextTutorialStreak = 0;
      energyDelta = -Math.round(ACTION_BALANCE.deepWork.energyCost * scale);
      stressDelta = Math.round(ACTION_BALANCE.deepWork.stressGain * scale);
      actualProgressDelta = breakdown.effectiveProgress;
      perceivedDelta = Number((breakdown.effectiveProgress * ACTION_BALANCE.deepWork.perceivedRatio).toFixed(2));

      nextCommitments = nextCommitments.map((c) => {
        if (c.id !== target.id) return c;
        const nextProgress = Number(Math.min(c.requiredProgress, c.progress + actualProgressDelta).toFixed(2));
        const justFinished = !c.isCompleted && nextProgress >= c.requiredProgress;
        if (justFinished) completedCommitmentIds.push(c.id);
        return {
          ...c,
          progress: nextProgress,
          isCompleted: c.isCompleted || justFinished,
          completedAtMinute: justFinished ? endMinute : c.completedAtMinute,
        };
      });

      if (completedCommitmentIds.length > 0) {
        headline = `Finished: ${target.shortLabel}`;
        subline = 'A real piece of the day is now done and off your mind.';
        tone = 'milestone';
        stressDelta -= 10;
        deltaTag = 'Milestone!';
      } else if (wasContextSwitch) {
        headline = 'Shifted gears';
        subline = `Switched to ${target.shortLabel}. Momentum reset while your brain re-loaded.`;
        tone = 'warning';
        deltaTag = 'Switch penalty';
      } else {
        headline = nextMomentum >= 2 ? `In rhythm ×${nextMomentum}` : `Deep work: ${target.shortLabel}`;
        subline =
          nextMomentum >= 2
            ? 'Sustained focus is compounding nicely on this task.'
            : 'Solid, uninterrupted progress on what matters.';
        tone = 'positive';
        deltaTag = `+Momentum`;
      }
      break;
    }

    case 'watch_tutorial': {
      const diminishing = Math.pow(ACTION_BALANCE.watchTutorial.diminishingPerStreak, state.tutorialStreak);
      const unusedPenalty =
        state.knowledge >= ACTION_BALANCE.watchTutorial.unusedKnowledgeThreshold
          ? ACTION_BALANCE.watchTutorial.unusedKnowledgePenalty
          : 1;
      const gainedKnowledge = Math.max(
        ACTION_BALANCE.watchTutorial.minKnowledgeGain,
        Math.round(ACTION_BALANCE.watchTutorial.baseKnowledgeGain * diminishing * unusedPenalty * scale)
      );

      knowledgeDelta = gainedKnowledge;
      actualProgressDelta = Number((ACTION_BALANCE.watchTutorial.actualProgressLeak * scale).toFixed(2));
      // Diminishes gently so perception stays believable (not 10x inflated) while still feeling rewarding
      const perceivedDiminish = Math.pow(
        ACTION_BALANCE.watchTutorial.perceivedDiminishingPerStreak,
        state.tutorialStreak
      );
      perceivedDelta = Number(
        Math.max(
          ACTION_BALANCE.watchTutorial.minPerceivedGain,
          ACTION_BALANCE.watchTutorial.basePerceivedGain * perceivedDiminish * scale
        ).toFixed(2)
      );
      energyDelta = -Math.round(ACTION_BALANCE.watchTutorial.energyCost * scale);
      stressDelta = Math.round(ACTION_BALANCE.watchTutorial.stressGain * scale);
      focusDelta = ACTION_BALANCE.watchTutorial.focusDelta;
      nextTutorialStreak = state.tutorialStreak + 1;

      headline = nextTutorialStreak >= 3 ? 'Still learning...' : 'Sharp new notes';
      subline =
        nextTutorialStreak >= 3
          ? 'Feels super productive, though your unapplied notes are piling up.'
          : 'Great concept absorbed! Practice it soon to make it stick.';
      tone = 'positive';
      deltaTag = 'Feels great';
      break;
    }

    case 'practice': {
      const target = targetCommitment!;
      const availableKnowledge = Math.min(state.knowledge, ACTION_BALANCE.practice.knowledgeConsumed);
      const rawBase =
        (ACTION_BALANCE.practice.baseProgressWithoutKnowledge +
          availableKnowledge * ACTION_BALANCE.practice.progressPerKnowledgePoint) *
        scale;

      const breakdown = computeProgressBreakdown(state, target.id, rawBase, true);
      wasContextSwitch = breakdown.wasContextSwitch;

      if (wasContextSwitch) {
        nextContextSwitches += 1;
        nextMomentum = 0;
        focusDelta = -ACTION_BALANCE.practice.focusLossSwitch;
      } else {
        nextMomentum = Math.min(3, state.consecutiveFocusSessions + 1);
        focusDelta = ACTION_BALANCE.practice.focusGainSameTask;
      }

      knowledgeDelta = -availableKnowledge;
      nextLastCogId = target.id;
      nextTaskId = target.id;
      nextTutorialStreak = 0;
      energyDelta = -Math.round(ACTION_BALANCE.practice.energyCost * scale);
      stressDelta = Math.round(ACTION_BALANCE.practice.stressGain * scale);
      actualProgressDelta = breakdown.effectiveProgress;
      perceivedDelta = Number((breakdown.effectiveProgress * ACTION_BALANCE.practice.perceivedRatio).toFixed(2));

      nextCommitments = nextCommitments.map((c) => {
        if (c.id !== target.id) return c;
        const nextProgress = Number(Math.min(c.requiredProgress, c.progress + actualProgressDelta).toFixed(2));
        const justFinished = !c.isCompleted && nextProgress >= c.requiredProgress;
        if (justFinished) completedCommitmentIds.push(c.id);
        return {
          ...c,
          progress: nextProgress,
          isCompleted: c.isCompleted || justFinished,
          completedAtMinute: justFinished ? endMinute : c.completedAtMinute,
        };
      });

      if (completedCommitmentIds.length > 0) {
        headline = `Completed: ${target.shortLabel}`;
        subline = 'You turned what you learned into a finished milestone.';
        tone = 'milestone';
        stressDelta -= 10;
        deltaTag = 'Applied!';
      } else {
        headline = availableKnowledge >= 10 ? 'Knowledge applied' : `Practiced ${target.shortLabel}`;
        subline =
          availableKnowledge >= 10
            ? 'Converted stored learning directly into real progress.'
            : 'Hands-on reps move faster when paired with fresh notes.';
        tone = 'positive';
        deltaTag = availableKnowledge >= 10 ? 'Converted' : 'Hands-on';
      }
      break;
    }

    case 'check_phone': {
      const isLong = duration >= 30;
      energyDelta = isLong
        ? -ACTION_BALANCE.checkPhone.energyCostLong
        : -ACTION_BALANCE.checkPhone.energyCostShort;
      focusDelta = isLong
        ? -ACTION_BALANCE.checkPhone.focusCostLong
        : -ACTION_BALANCE.checkPhone.focusCostShort;
      stressDelta = isLong
        ? -ACTION_BALANCE.checkPhone.stressReliefLong
        : -ACTION_BALANCE.checkPhone.stressReliefShort;
      perceivedDelta = isLong
        ? ACTION_BALANCE.checkPhone.perceivedLong
        : ACTION_BALANCE.checkPhone.perceivedShort;
      nextPhoneCount += 1;

      const roll = nextRandom(nextRngState);
      nextRngState = roll.nextState;
      if (roll.value < ACTION_BALANCE.checkPhone.opportunityChance) {
        nextPendingNotifications += 1;
        headline = 'Scroll detour';
        subline = 'Brief relief—and another unread ping now sits on your desk.';
      } else {
        nextPendingNotifications = Math.max(0, nextPendingNotifications - 1);
        headline = 'Quick scroll';
        subline = 'Your mind got a tiny breather, though focus wandered a bit.';
      }
      tone = 'neutral';
      deltaTag = `Focus ${focusDelta}`;
      break;
    }

    case 'take_break': {
      const energyMult =
        state.energy >= ACTION_BALANCE.takeBreak.diminishingNearMaxEnergy
          ? ACTION_BALANCE.takeBreak.diminishingMultiplier
          : 1;
      const countMult =
        state.breakCount >= ACTION_BALANCE.takeBreak.maxBreaksFullEffect
          ? ACTION_BALANCE.takeBreak.lateBreakMultiplier
          : 1;

      energyDelta = Math.round(ACTION_BALANCE.takeBreak.baseEnergyRestore * energyMult * countMult * scale);
      focusDelta = Math.round(ACTION_BALANCE.takeBreak.baseFocusRestore * countMult * scale);
      stressDelta = -Math.round(ACTION_BALANCE.takeBreak.baseStressRelief * countMult * scale);
      nextBreaks += 1;
      nextTutorialStreak = 0;

      headline = 'Quiet window break';
      subline =
        state.energy >= ACTION_BALANCE.takeBreak.diminishingNearMaxEnergy
          ? 'Already fairly rested, so the recharge was gentler.'
          : 'You stepped back long enough to hear yourself think.';
      tone = 'relief';
      deltaTag = `+${energyDelta} energy`;
      break;
    }

    case 'eat_meal': {
      const canBenefit = state.mealsEaten < ACTION_BALANCE.eatMeal.maxMeals;
      if (canBenefit) {
        energyDelta = Math.round(ACTION_BALANCE.eatMeal.energyRestore * scale);
        focusDelta = Math.round(ACTION_BALANCE.eatMeal.focusRestore * scale);
        stressDelta = -Math.round(ACTION_BALANCE.eatMeal.stressRelief * scale);
        nextMeals += 1;
        headline = 'Warm meal break';
        subline = 'Steady fuel for the next block of your day.';
        tone = 'relief';
        deltaTag = `+${energyDelta} energy`;
      } else {
        energyDelta = ACTION_BALANCE.eatMeal.extraMealEnergyRestore;
        stressDelta = ACTION_BALANCE.eatMeal.extraMealStressGain;
        headline = 'Just snacking now';
        subline = 'You have already had three full meals today.';
        tone = 'neutral';
        deltaTag = 'Diminished';
      }
      nextTutorialStreak = 0;
      break;
    }

    case 'exercise': {
      const isFresh = state.exerciseCount < ACTION_BALANCE.exercise.maxEffectiveCount;
      if (state.exerciseCount === 0) {
        energyDelta = ACTION_BALANCE.exercise.energyDeltaFirst;
        stressDelta = -ACTION_BALANCE.exercise.stressReliefFirst;
        focusDelta = ACTION_BALANCE.exercise.focusRestore;
        headline = 'Moved & stretched';
        subline = 'Shook off the desk tension. Your head feels noticeably clearer.';
        tone = 'relief';
        deltaTag = 'Stress -22';
      } else if (isFresh) {
        energyDelta = -2;
        stressDelta = -12;
        focusDelta = 8;
        headline = 'Second walk outside';
        subline = 'Still calming, though your legs feel it a little.';
        tone = 'relief';
        deltaTag = 'Stress -12';
      } else {
        energyDelta = ACTION_BALANCE.exercise.energyDeltaRepeat;
        stressDelta = -4;
        focusDelta = 2;
        headline = 'Pushing past fatigue';
        subline = 'A third workout today drains more than it restores.';
        tone = 'warning';
        deltaTag = 'Tiring';
      }
      nextExercise += 1;
      nextTutorialStreak = 0;
      break;
    }

    case 'plan': {
      energyDelta = -ACTION_BALANCE.plan.energyCost;
      focusDelta = ACTION_BALANCE.plan.focusRestore;
      stressDelta = -ACTION_BALANCE.plan.stressRelief;
      perceivedDelta = ACTION_BALANCE.plan.perceivedGain;
      headline = 'Cleared the desk';
      subline = 'You looked honestly at what fits before 10 PM.';
      tone = 'relief';
      deltaTag = 'Clarity +';
      break;
    }
  }

  const nextFeedbackCounter = state.feedbackCounter + 1;
  const logEntry: ActionLogEntry = {
    index: state.actionHistory.length,
    startMinute,
    endMinute,
    action: action.type,
    targetCommitmentId: targetCommitment?.id ?? null,
    targetLabel: targetCommitment?.shortLabel ?? null,
    energyDelta,
    focusDelta,
    stressDelta,
    knowledgeDelta,
    actualProgressDelta,
    perceivedProductivityDelta: perceivedDelta,
    momentumBefore: state.consecutiveFocusSessions,
    momentumAfter: nextMomentum,
    wasContextSwitch,
    feedbackText: subline,
  };

  let nextState: GameState = {
    ...state,
    rngState: nextRngState,
    currentMinute: endMinute,
    energy: clamp(state.energy + energyDelta, RESOURCE_BOUNDS.energy.min, RESOURCE_BOUNDS.energy.max),
    focus: clamp(state.focus + focusDelta, RESOURCE_BOUNDS.focus.min, RESOURCE_BOUNDS.focus.max),
    stress: clamp(state.stress + stressDelta, RESOURCE_BOUNDS.stress.min, RESOURCE_BOUNDS.stress.max),
    knowledge: clamp(
      state.knowledge + knowledgeDelta,
      RESOURCE_BOUNDS.knowledge.min,
      RESOURCE_BOUNDS.knowledge.max
    ),
    totalKnowledgeGained: state.totalKnowledgeGained + Math.max(0, knowledgeDelta),
    actualProgress: Number((state.actualProgress + actualProgressDelta).toFixed(2)),
    perceivedProductivity: Number((state.perceivedProductivity + perceivedDelta).toFixed(2)),
    commitments: nextCommitments,
    currentTaskId: nextTaskId,
    lastCognitiveTaskId: nextLastCogId,
    consecutiveFocusSessions: nextMomentum,
    mealsEaten: nextMeals,
    exerciseCount: nextExercise,
    breakCount: nextBreaks,
    tutorialStreak: nextTutorialStreak,
    phoneCheckCount: nextPhoneCount,
    pendingNotifications: nextPendingNotifications,
    contextSwitchCount: nextContextSwitches,
    actionHistory: [...state.actionHistory, logEntry],
    timeAllocation: {
      ...state.timeAllocation,
      [action.type]: state.timeAllocation[action.type] + duration,
    },
    feedbackCounter: nextFeedbackCounter,
    lastFeedback: {
      id: nextFeedbackCounter,
      headline,
      subline,
      tone,
      deltaTag,
    },
    // Auto turn on lamp when night arrives
    lampOn: endMinute >= 19 * 60 + 30 ? true : state.lampOn,
  };

  const missed = checkMissedDeadlines(nextState);
  if (missed.newlyMissedIds.length > 0) {
    nextState = {
      ...nextState,
      deadlinesMissed: [...nextState.deadlinesMissed, ...missed.newlyMissedIds],
      stress: clamp(nextState.stress + missed.stressGain, 0, 100),
      focus: clamp(nextState.focus - missed.focusLoss, 0, 100),
    };
  }

  nextState = finalizeDayIfEnded(nextState);

  let triggeredEvent = null;
  if (!nextState.isDayOver) {
    triggeredEvent = findNextDueEvent(nextState);
    if (triggeredEvent) {
      nextState = {
        ...nextState,
        activeEventId: triggeredEvent.id,
        pendingNotifications: nextState.pendingNotifications + 1,
      };
    }
  }

  return {
    ok: true,
    state: nextState,
    triggeredEvent,
    completedCommitmentIds,
    missedDeadlineIds: missed.newlyMissedIds,
    feedback: nextState.lastFeedback,
  };
}
