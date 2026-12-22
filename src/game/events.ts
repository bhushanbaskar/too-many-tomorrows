import { DEADLINE_PENALTIES, EFFECT_TEMPLATES, RESOURCE_BOUNDS, clamp } from './balance';
import type { Commitment, EventChoice, GameState, OpportunityEvent } from './types';

export function checkMissedDeadlines(state: GameState): {
  newlyMissedIds: string[];
  stressGain: number;
  focusLoss: number;
} {
  const newlyMissedIds: string[] = [];

  for (const commitment of state.commitments) {
    if (
      !commitment.isCompleted &&
      !commitment.isDeclined &&
      !state.deadlinesMissed.includes(commitment.id) &&
      state.currentMinute >= commitment.deadlineMinute &&
      // Core deadlines trigger when reached; only trigger non-day-end deadlines before day end,
      // or day-end deadlines right at day end.
      commitment.deadlineMinute <= state.currentMinute
    ) {
      newlyMissedIds.push(commitment.id);
    }
  }

  return {
    newlyMissedIds,
    stressGain: newlyMissedIds.length * DEADLINE_PENALTIES.missedStressGain,
    focusLoss: newlyMissedIds.length * DEADLINE_PENALTIES.missedFocusLoss,
  };
}

export function findNextDueEvent(state: GameState): OpportunityEvent | null {
  if (state.activeEventId !== null || state.isDayOver) return null;
  const candidate = state.events.find(
    (evt) => !evt.triggered && state.currentMinute >= evt.triggerMinute
  );
  return candidate ?? null;
}

export function applyEventChoiceToState(
  state: GameState,
  event: OpportunityEvent,
  choice: EventChoice
): GameState {
  const tpl = EFFECT_TEMPLATES[choice.effectTemplate];
  const nextMinute = Math.min(state.endMinute, state.currentMinute + choice.timeCostMinutes);

  const nextCommitments: Commitment[] = state.commitments.map((c) => {
    let nextDeadline = c.deadlineMinute;
    let nextRequired = c.requiredProgress;
    if (tpl.extendsDeadlinesBy > 0 && !c.isCompleted && !c.isDeclined) {
      nextDeadline = Math.min(state.endMinute, c.deadlineMinute + tpl.extendsDeadlinesBy);
    }
    if (tpl.reducesCoreScopeBy > 0 && c.isCore && !c.isCompleted && !c.isDeclined) {
      nextRequired = Math.max(25, c.requiredProgress - tpl.reducesCoreScopeBy);
    }
    const isNowCompleted = !c.isCompleted && c.progress >= nextRequired;
    return {
      ...c,
      deadlineMinute: nextDeadline,
      requiredProgress: nextRequired,
      isCompleted: c.isCompleted || isNowCompleted,
      completedAtMinute: isNowCompleted ? nextMinute : c.completedAtMinute,
    };
  });

  if (choice.newCommitment) {
    const newId = `opp-${event.id}-${choice.id}`;
    const alreadyExists = nextCommitments.some((c) => c.id === newId);
    if (!alreadyExists) {
      nextCommitments.push({
        id: newId,
        title: choice.newCommitment.title,
        shortLabel: choice.newCommitment.shortLabel,
        category: choice.newCommitment.category,
        description: choice.newCommitment.description,
        requiredProgress: choice.newCommitment.requiredProgress,
        progress: 0,
        deadlineMinute: Math.min(
          state.endMinute,
          nextMinute + choice.newCommitment.deadlineOffsetMinutes
        ),
        priority: 'optional',
        isCore: false,
        isCompleted: false,
        isDeferred: false,
        isDeclined: false,
        isPriorityChosen: false,
        addedAtMinute: nextMinute,
        completedAtMinute: null,
        penaltyWeight: 0.6,
        roomAnchor:
          choice.newCommitment.category === 'learning'
            ? 'phone'
            : choice.newCommitment.category === 'assignment'
            ? 'books'
            : 'calendar',
        visualNote: choice.newCommitment.visualNote,
      });
    }
  }

  const nextEvents = state.events.map((e) =>
    e.id === event.id
      ? {
          ...e,
          triggered: true,
          resolvedChoiceId: choice.id,
        }
      : e
  );

  const nextFeedbackCounter = state.feedbackCounter + 1;
  const nextNotifications = tpl.addsNotification
    ? state.pendingNotifications + 1
    : Math.max(0, state.pendingNotifications - 1);

  return {
    ...state,
    currentMinute: nextMinute,
    energy: clamp(state.energy + tpl.energyDelta, RESOURCE_BOUNDS.energy.min, RESOURCE_BOUNDS.energy.max),
    focus: clamp(state.focus + tpl.focusDelta, RESOURCE_BOUNDS.focus.min, RESOURCE_BOUNDS.focus.max),
    stress: clamp(state.stress + tpl.stressDelta, RESOURCE_BOUNDS.stress.min, RESOURCE_BOUNDS.stress.max),
    knowledge: clamp(
      state.knowledge + tpl.knowledgeDelta,
      RESOURCE_BOUNDS.knowledge.min,
      RESOURCE_BOUNDS.knowledge.max
    ),
    totalKnowledgeGained: state.totalKnowledgeGained + Math.max(0, tpl.knowledgeDelta),
    actualProgress: Number((state.actualProgress + tpl.actualDelta).toFixed(2)),
    perceivedProductivity: Number((state.perceivedProductivity + tpl.perceivedDelta).toFixed(2)),
    commitments: nextCommitments,
    events: nextEvents,
    activeEventId: null,
    pendingNotifications: nextNotifications,
    acceptedOpportunitiesCount:
      state.acceptedOpportunitiesCount + (tpl.countsAsAccepted ? 1 : 0),
    declinedOpportunitiesCount:
      state.declinedOpportunitiesCount + (tpl.countsAsDeclined ? 1 : 0),
    timeAllocation: {
      ...state.timeAllocation,
      events: state.timeAllocation.events + choice.timeCostMinutes,
    },
    eventHistory: [
      ...state.eventHistory,
      {
        eventId: event.id,
        title: event.title,
        minute: nextMinute,
        choiceId: choice.id,
        choiceLabel: choice.label,
        effectTemplate: choice.effectTemplate,
        narrativeOutcome: tpl.outcomeLabel,
      },
    ],
    feedbackCounter: nextFeedbackCounter,
    lastFeedback: {
      id: nextFeedbackCounter,
      headline: choice.label,
      subline: tpl.outcomeLabel,
      tone: tpl.stressDelta < 0 ? 'relief' : tpl.stressDelta >= 10 ? 'warning' : 'neutral',
      deltaTag: choice.timeCostMinutes > 0 ? `-${choice.timeCostMinutes}m` : 'Choice made',
    },
  };
}
