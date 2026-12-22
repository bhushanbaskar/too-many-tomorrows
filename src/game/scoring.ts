import type { Ending, EndingId, GameState, RunSummary } from './types';

export const ENDINGS: Record<EndingId, Ending> = {
  sustainable_builder: {
    id: 'sustainable_builder',
    title: 'The Sustainable Builder',
    subtitle: 'You chose what mattered, and left tomorrow someone strong enough to continue.',
    reflection:
      'You did not finish everything—and that was precisely why you finished what mattered. Tomorrow morning feels quieter, lighter, and yours.',
    lesson: 'Real progress comes from protecting deep attention and saying no with kindness.',
    futureSelfMood: 'calm',
    accent: '#89A99A',
  },
  burnt_out_hero: {
    id: 'burnt_out_hero',
    title: 'The Burnt-Out Hero',
    subtitle: 'You moved mountains today, using tomorrow’s fuel to do it.',
    reflection:
      'The milestones are checked off, yet your future self wakes up staring at the ceiling. Output without recovery is a loan with heavy interest.',
    lesson: 'If a winning day leaves you empty, the win is still charging interest tomorrow.',
    futureSelfMood: 'exhausted',
    accent: '#CB7775',
  },
  busy_ghost: {
    id: 'busy_ghost',
    title: 'The Busy Ghost',
    subtitle: 'Your day felt full of motion, yet almost nothing crossed the finish line.',
    reflection:
      'Tutorials, tabs, and half-finished starts kept your mind buzzing from morning to night. Looking busy feels safer than risking the quiet friction of finishing.',
    lesson: 'Consuming information feels like progress; applying it is what actually moves the needle.',
    futureSelfMood: 'hollow',
    accent: '#D6A15D',
  },
  collector: {
    id: 'collector',
    title: 'The Collector',
    subtitle: 'So many promising doors stayed open that none of them became a room.',
    reflection:
      'Your desk is full of good ideas, generous yeses, and unfinished promises. Every single one mattered—just not all on the same Tuesday.',
    lesson: 'Every unchosen yes silently borrows hours from the commitments you already care about.',
    futureSelfMood: 'scattered',
    accent: '#D6A15D',
  },
  escape_artist: {
    id: 'escape_artist',
    title: 'The Escape Artist',
    subtitle: 'You protected your peace today, though the unfinished work still waits by the bed.',
    reflection:
      'Rest is genuinely valuable—and today proved you know how to step away. Now tomorrow inherits a rested mind alongside a taller stack of books.',
    lesson: 'Recovery works best when paired with one small, honest step toward what matters.',
    futureSelfMood: 'rested',
    accent: '#EACCA4',
  },
};

/**
 * Deterministic ending evaluation with clear, transparent precedence.
 */
export function evaluateEnding(state: GameState): Ending {
  const completedCount = state.commitments.filter((c) => c.isCompleted).length;
  const activeUnfinishedCount = state.commitments.filter(
    (c) => !c.isCompleted && !c.isDeclined
  ).length;
  const priorityTotal = state.chosenPriorityIds.length;
  const priorityDone = state.commitments.filter(
    (c) => c.isPriorityChosen && c.isCompleted
  ).length;
  const totalCommitmentsAdded = state.commitments.filter((c) => !c.isCore).length;

  const progressGap = state.perceivedProductivity - state.actualProgress;
  const tutorialMinutes = state.timeAllocation.watch_tutorial;
  const workMinutes = state.timeAllocation.deep_work + state.timeAllocation.practice;
  const restMinutes =
    state.timeAllocation.take_break +
    state.timeAllocation.eat_meal +
    state.timeAllocation.exercise;

  // 1. Burnt-Out Hero: High actual output or completed tasks, but paid with severe depletion/stress
  if (
    (state.actualProgress >= 55 || completedCount >= 2 || (priorityTotal > 0 && priorityDone >= priorityTotal)) &&
    (state.energy <= 28 || state.stress >= 72)
  ) {
    return ENDINGS.burnt_out_hero;
  }

  // 2. Sustainable Builder: Meaningful real progress, priorities respected, healthy energy/stress
  if (
    (completedCount >= 1 || state.actualProgress >= 52) &&
    (priorityTotal === 0 || priorityDone >= 1 || state.actualProgress >= 62) &&
    state.energy >= 35 &&
    state.stress <= 62
  ) {
    return ENDINGS.sustainable_builder;
  }

  // 3. The Collector: Accepted extra obligations / high context switching / scattered unfinished work
  if (
    (totalCommitmentsAdded >= 2 && activeUnfinishedCount >= 3) ||
    (state.acceptedOpportunitiesCount >= 2 && completedCount === 0 && state.contextSwitchCount >= 2)
  ) {
    return ENDINGS.collector;
  }

  // 4. The Busy Ghost: Large gap between perceived productivity and actual progress,
  // or heavy tutorial/phone time with low completed deliverables
  if (
    (progressGap >= 18 && completedCount <= 1) ||
    (tutorialMinutes >= 90 && state.actualProgress < 42) ||
    (state.contextSwitchCount >= 4 && state.actualProgress < 45)
  ) {
    return ENDINGS.busy_ghost;
  }

  // 5. The Escape Artist: Low work output and lots of rest/phone avoidance
  if (workMinutes <= 120 || restMinutes >= 210 || state.actualProgress < 35) {
    return ENDINGS.escape_artist;
  }

  // Balanced fallback: if actual progress is decent, grant Sustainable Builder; otherwise Busy Ghost
  if (state.actualProgress >= 45 && state.energy >= 30) {
    return ENDINGS.sustainable_builder;
  }

  return ENDINGS.busy_ghost;
}

export function buildRunSummary(state: GameState): RunSummary {
  const ending = state.ending ?? evaluateEnding(state);

  return {
    id: `run-${state.seed}-${Date.now()}`,
    timestamp: new Date().toISOString(),
    scenarioTitle: state.scenario.title,
    scenarioSource: state.scenario.source,
    ending,
    actualProgress: Math.round(state.actualProgress),
    perceivedProductivity: Math.round(state.perceivedProductivity),
    energy: Math.round(state.energy),
    focus: Math.round(state.focus),
    stress: Math.round(state.stress),
    completedCommitments: state.commitments
      .filter((c) => c.isCompleted)
      .map((c) => ({
        title: c.title,
        category: c.category,
        isPriority: c.isPriorityChosen,
      })),
    unfinishedCommitments: state.commitments
      .filter((c) => !c.isCompleted && !c.isDeclined)
      .map((c) => ({
        title: c.title,
        category: c.category,
        isPriority: c.isPriorityChosen,
        missedDeadline: state.deadlinesMissed.includes(c.id),
        percent: Math.min(100, Math.round((c.progress / Math.max(1, c.requiredProgress)) * 100)),
      })),
    declinedCount: state.declinedOpportunitiesCount,
    acceptedCount: state.acceptedOpportunitiesCount,
    contextSwitches: state.contextSwitchCount,
    timeAllocation: { ...state.timeAllocation },
    keyDecisions: state.eventHistory.map((e) => ({
      eventTitle: e.title,
      choiceLabel: e.choiceLabel,
      minute: e.minute,
    })),
    lesson: ending.lesson,
  };
}
