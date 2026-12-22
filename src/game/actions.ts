import { ACTION_BALANCE, clamp } from './balance';
import type { ActionType, Commitment, GameState, ProgressBreakdown } from './types';

export interface ActionMeta {
  type: ActionType;
  label: string;
  shortLabel: string;
  duration: 15 | 30 | 60;
  description: string;
  isCognitive: boolean;
  requiresTask: boolean;
}

export const ACTION_CATALOG: Record<ActionType, ActionMeta> = {
  deep_work: {
    type: 'deep_work',
    label: 'Deep Work',
    shortLabel: 'Deep Work',
    duration: 60,
    description: 'Real progress on one chosen commitment. Builds focus momentum when repeated.',
    isCognitive: true,
    requiresTask: true,
  },
  watch_tutorial: {
    type: 'watch_tutorial',
    label: 'Watch Tutorial',
    shortLabel: 'Tutorial',
    duration: 30,
    description: 'Builds knowledge and feels productive, but produces almost no finished output.',
    isCognitive: false,
    requiresTask: false,
  },
  practice: {
    type: 'practice',
    label: 'Practice & Apply',
    shortLabel: 'Practice',
    duration: 30,
    description: 'Turns stored knowledge into real progress on an active task.',
    isCognitive: true,
    requiresTask: true,
  },
  check_phone: {
    type: 'check_phone',
    label: 'Check Phone',
    shortLabel: 'Phone',
    duration: 15,
    description: 'Quick mental relief that scatters attention and may reveal a new ping.',
    isCognitive: false,
    requiresTask: false,
  },
  take_break: {
    type: 'take_break',
    label: 'Take a Break',
    shortLabel: 'Break',
    duration: 30,
    description: 'Steps away from the screen to restore focus, calm stress, and recharge gently.',
    isCognitive: false,
    requiresTask: false,
  },
  eat_meal: {
    type: 'eat_meal',
    label: 'Eat a Meal',
    shortLabel: 'Meal',
    duration: 30,
    description: 'Solid energy reset. Up to three meaningful meals per day.',
    isCognitive: false,
    requiresTask: false,
  },
  exercise: {
    type: 'exercise',
    label: 'Move & Stretch',
    shortLabel: 'Exercise',
    duration: 30,
    description: 'Clears stress and sharpens focus. Overdoing it becomes tiring.',
    isCognitive: false,
    requiresTask: false,
  },
  plan: {
    type: 'plan',
    label: 'Plan & Prune',
    shortLabel: 'Plan',
    duration: 15,
    description: 'Re-order priorities, defer an obligation, or say no to lighten the room.',
    isCognitive: false,
    requiresTask: false,
  },
};

export function isCognitiveAction(action: ActionType): boolean {
  return ACTION_CATALOG[action].isCognitive;
}

export function getActiveCommitments(state: GameState): Commitment[] {
  return state.commitments.filter((c) => !c.isCompleted && !c.isDeclined);
}

export function getWorkableCommitments(state: GameState): Commitment[] {
  return state.commitments.filter((c) => !c.isCompleted && !c.isDeclined && !c.isDeferred);
}

export function computeEnergyMultiplier(energy: number): number {
  const { minEnergyMultiplier, maxEnergyMultiplier } = ACTION_BALANCE.deepWork;
  const normalized = clamp(energy / 100, 0, 1);
  return Number(
    clamp(
      minEnergyMultiplier + normalized * (maxEnergyMultiplier - minEnergyMultiplier),
      minEnergyMultiplier,
      maxEnergyMultiplier
    ).toFixed(3)
  );
}

export function computeFocusMultiplier(focus: number): number {
  const { minFocusMultiplier, maxFocusMultiplier } = ACTION_BALANCE.deepWork;
  const normalized = clamp(focus / 100, 0, 1);
  return Number(
    clamp(
      minFocusMultiplier + normalized * (maxFocusMultiplier - minFocusMultiplier),
      minFocusMultiplier,
      maxFocusMultiplier
    ).toFixed(3)
  );
}

export function computeMomentumMultiplier(
  consecutiveSessions: number,
  isPractice = false
): number {
  const step = isPractice
    ? ACTION_BALANCE.practice.momentumStep
    : ACTION_BALANCE.deepWork.momentumStep;
  const max = isPractice
    ? ACTION_BALANCE.practice.maxMomentumMultiplier
    : ACTION_BALANCE.deepWork.maxMomentumMultiplier;
  return Number(clamp(1 + Math.max(0, consecutiveSessions) * step, 1, max).toFixed(3));
}

export function computeProgressBreakdown(
  state: GameState,
  targetCommitmentId: string,
  baseProgress: number,
  isPractice = false
): ProgressBreakdown {
  const isSwitch =
    state.lastCognitiveTaskId !== null && state.lastCognitiveTaskId !== targetCommitmentId;

  const nextMomentumSessions = isSwitch ? 0 : state.consecutiveFocusSessions;
  const energyMultiplier = computeEnergyMultiplier(state.energy);
  const focusMultiplier = computeFocusMultiplier(state.focus);
  const momentumMultiplier = computeMomentumMultiplier(nextMomentumSessions, isPractice);
  const switchingMultiplier = isSwitch
    ? isPractice
      ? ACTION_BALANCE.practice.switchingMultiplier
      : ACTION_BALANCE.deepWork.switchingMultiplier
    : 1;

  const stressDrag =
    state.stress >= ACTION_BALANCE.deepWork.stressDragThreshold
      ? ACTION_BALANCE.deepWork.stressDragFactor
      : 1;

  const effectiveProgress = Number(
    Math.max(
      2,
      baseProgress *
        energyMultiplier *
        focusMultiplier *
        momentumMultiplier *
        switchingMultiplier *
        stressDrag
    ).toFixed(2)
  );

  return {
    baseProgress,
    energyMultiplier,
    focusMultiplier,
    momentumMultiplier,
    switchingMultiplier,
    effectiveProgress,
    wasContextSwitch: isSwitch,
  };
}
