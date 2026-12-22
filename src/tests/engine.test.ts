import { describe, expect, it } from 'vitest';
import { DAY_END_MINUTE } from '../game/balance';
import {
  applyPlayerAction,
  createInitialGameState,
  resolveActiveEvent,
} from '../game/engine';
import { DEFAULT_SCENARIO, mapAIScenarioToScenario } from '../game/scenarios';
import { evaluateEnding } from '../game/scoring';
import type { GameState, PlayerAction } from '../game/types';

function runSequence(actions: PlayerAction[], seed = 104729, priorities = ['proj-milestone']): GameState {
  let state = createInitialGameState(DEFAULT_SCENARIO, seed, priorities);
  for (const action of actions) {
    if (state.isDayOver) break;
    if (state.activeEventId) {
      const evt = state.events.find((e) => e.id === state.activeEventId);
      if (evt) {
        state = resolveActiveEvent(state, evt.choices[0]!.id).state;
      }
    }
    if (state.isDayOver) break;
    state = applyPlayerAction(state, action).state;
  }
  return state;
}

describe('Too Many Tomorrows — Deterministic Engine', () => {
  it('keeps resources clamped within valid bounds', () => {
    const state = runSequence([
      { type: 'eat_meal' },
      { type: 'eat_meal' },
      { type: 'take_break' },
      { type: 'exercise' },
      { type: 'take_break' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
    ]);

    expect(state.energy).toBeGreaterThanOrEqual(0);
    expect(state.energy).toBeLessThanOrEqual(100);
    expect(state.focus).toBeGreaterThanOrEqual(0);
    expect(state.focus).toBeLessThanOrEqual(100);
    expect(state.stress).toBeGreaterThanOrEqual(0);
    expect(state.stress).toBeLessThanOrEqual(100);
    expect(state.knowledge).toBeGreaterThanOrEqual(0);
    expect(state.knowledge).toBeLessThanOrEqual(100);
  });

  it('never exceeds the 10 PM day boundary', () => {
    const actions: PlayerAction[] = Array.from({ length: 30 }, () => ({
      type: 'deep_work',
    }));
    const state = runSequence(actions);
    expect(state.currentMinute).toBe(DAY_END_MINUTE);
    expect(state.isDayOver).toBe(true);
    expect(state.ending).not.toBeNull();
  });

  it('applies context-switching penalties and resets momentum', () => {
    let s1 = createInitialGameState(DEFAULT_SCENARIO, 42, ['proj-milestone']);
    s1 = applyPlayerAction(s1, { type: 'deep_work', targetCommitmentId: 'proj-milestone' }).state;
    const focused = applyPlayerAction(s1, {
      type: 'deep_work',
      targetCommitmentId: 'proj-milestone',
    }).state;
    const switched = applyPlayerAction(s1, {
      type: 'deep_work',
      targetCommitmentId: 'college-assign',
    }).state;

    expect(focused.consecutiveFocusSessions).toBe(2);
    expect(switched.consecutiveFocusSessions).toBe(0);
    expect(switched.contextSwitchCount).toBe(1);
    expect(focused.actualProgress).toBeGreaterThan(switched.actualProgress);
  });

  it('gives diminishing knowledge returns for consecutive tutorials', () => {
    let state = createInitialGameState(DEFAULT_SCENARIO, 7);
    const first = applyPlayerAction(state, { type: 'watch_tutorial' }).state;
    const gain1 = first.knowledge - state.knowledge;

    const second = applyPlayerAction(first, { type: 'watch_tutorial' }).state;
    const gain2 = second.knowledge - first.knowledge;

    const third = applyPlayerAction(second, { type: 'watch_tutorial' }).state;
    const gain3 = third.knowledge - second.knowledge;

    expect(gain1).toBeGreaterThan(gain2);
    expect(gain2).toBeGreaterThanOrEqual(gain3);
    expect(third.perceivedProductivity).toBeGreaterThan(third.actualProgress * 3);
  });

  it('converts accumulated knowledge into progress during practice', () => {
    let state = createInitialGameState(DEFAULT_SCENARIO, 99, ['proj-milestone']);
    state = applyPlayerAction(state, { type: 'watch_tutorial' }).state;
    const knowledgeBefore = state.knowledge;
    const practiced = applyPlayerAction(state, {
      type: 'practice',
      targetCommitmentId: 'proj-milestone',
    }).state;

    expect(practiced.knowledge).toBeLessThan(knowledgeBefore);
    expect(practiced.actualProgress).toBeGreaterThan(state.actualProgress + 10);
  });

  it('prevents exploiting eat_meal for infinite energy', () => {
    let state = createInitialGameState(DEFAULT_SCENARIO, 11);
    state = { ...state, energy: 20 };
    const m1 = applyPlayerAction(state, { type: 'eat_meal' }).state;
    const m2 = applyPlayerAction(m1, { type: 'eat_meal' }).state;
    const m3 = applyPlayerAction(m2, { type: 'eat_meal' }).state;
    const m4 = applyPlayerAction(m3, { type: 'eat_meal' }).state;

    expect(m1.energy - state.energy).toBeGreaterThan(m4.energy - m3.energy);
    expect(m4.mealsEaten).toBe(3);
  });

  it('triggers each event at most once and blocks actions while an event is active', () => {
    let state = createInitialGameState(DEFAULT_SCENARIO, 123);
    state = applyPlayerAction(state, { type: 'deep_work', targetCommitmentId: 'proj-milestone' }).state;
    state = applyPlayerAction(state, { type: 'deep_work', targetCommitmentId: 'proj-milestone' }).state;
    expect(state.activeEventId).not.toBeNull();

    const blocked = applyPlayerAction(state, { type: 'take_break' });
    expect(blocked.ok).toBe(false);

    const activeEvtId = state.activeEventId!;
    const activeEvt = state.events.find((e) => e.id === activeEvtId)!;
    state = resolveActiveEvent(state, activeEvt.choices[0]!.id).state;
    expect(state.activeEventId).toBeNull();

    const resolved = state.events.find((e) => e.id === activeEvtId)!;
    expect(resolved.triggered).toBe(true);
    expect(state.eventHistory.filter((e) => e.eventId === activeEvtId)).toHaveLength(1);
  });

  it('records missed deadlines with stress penalty', () => {
    let state = createInitialGameState(DEFAULT_SCENARIO, 55);
    // Advance past 6:00 PM (1080) without completing college-assign
    while (state.currentMinute < 18 * 60 && !state.isDayOver) {
      if (state.activeEventId) {
        const evt = state.events.find((e) => e.id === state.activeEventId)!;
        state = resolveActiveEvent(state, evt.choices[evt.choices.length - 1]!.id).state;
      } else {
        state = applyPlayerAction(state, { type: 'take_break' }).state;
      }
    }
    expect(state.deadlinesMissed).toContain('college-assign');
  });

  it('produces identical outcomes for identical seed and action sequence', () => {
    const seq: PlayerAction[] = [
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'watch_tutorial' },
      { type: 'practice', targetCommitmentId: 'proj-milestone' },
      { type: 'eat_meal' },
      { type: 'deep_work', targetCommitmentId: 'college-assign' },
      { type: 'take_break' },
    ];
    const runA = runSequence(seq, 2026);
    const runB = runSequence(seq, 2026);

    expect(runA.currentMinute).toBe(runB.currentMinute);
    expect(runA.energy).toBe(runB.energy);
    expect(runA.focus).toBe(runB.focus);
    expect(runA.stress).toBe(runB.stress);
    expect(runA.actualProgress).toBe(runB.actualProgress);
    expect(runA.perceivedProductivity).toBe(runB.perceivedProductivity);
  });

  it('rejects invalid AI scenario payloads safely', () => {
    expect(mapAIScenarioToScenario(null)).toBeNull();
    expect(mapAIScenarioToScenario({ title: 'Broken' })).toBeNull();
    expect(
      mapAIScenarioToScenario({
        title: 'Bad effects',
        intro: 'This should be rejected by zod because of arbitrary effect template.',
        commitments: [],
        events: [],
      })
    ).toBeNull();
  });

  it('differentiates the 5 canonical playtest strategies', () => {
    // 1. Continuous tutorials -> Busy Ghost
    let tutorialRun = createInitialGameState(DEFAULT_SCENARIO, 1, ['proj-milestone']);
    while (!tutorialRun.isDayOver) {
      if (tutorialRun.activeEventId) {
        const evt = tutorialRun.events.find((e) => e.id === tutorialRun.activeEventId)!;
        tutorialRun = resolveActiveEvent(tutorialRun, evt.choices[evt.choices.length - 1]!.id).state;
      } else {
        tutorialRun = applyPlayerAction(tutorialRun, { type: 'watch_tutorial' }).state;
      }
    }
    expect(evaluateEnding(tutorialRun).id).toBe('busy_ghost');

    // 2. Nonstop deep work without recovery -> Burnt-Out Hero
    let grindRun = createInitialGameState(DEFAULT_SCENARIO, 2, ['proj-milestone']);
    while (!grindRun.isDayOver) {
      if (grindRun.activeEventId) {
        const evt = grindRun.events.find((e) => e.id === grindRun.activeEventId)!;
        grindRun = resolveActiveEvent(grindRun, evt.choices[0]!.id).state;
      } else {
        const target =
          grindRun.commitments.find((c) => !c.isCompleted && !c.isDeclined)?.id ?? 'proj-milestone';
        grindRun = applyPlayerAction(grindRun, { type: 'deep_work', targetCommitmentId: target }).state;
      }
    }
    expect(evaluateEnding(grindRun).id).toBe('burnt_out_hero');

    // 3. Balanced focused work & recovery -> Sustainable Builder
    let balancedRun = createInitialGameState(DEFAULT_SCENARIO, 3, ['proj-milestone']);
    const plan: PlayerAction[] = [
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'take_break' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'eat_meal' },
      { type: 'deep_work', targetCommitmentId: 'proj-milestone' },
      { type: 'exercise' },
      { type: 'deep_work', targetCommitmentId: 'college-assign' },
      { type: 'take_break' },
      { type: 'eat_meal' },
      { type: 'deep_work', targetCommitmentId: 'college-assign' },
      { type: 'take_break' },
      { type: 'plan' },
      { type: 'eat_meal' },
      { type: 'take_break' },
    ];
    let idx = 0;
    while (!balancedRun.isDayOver) {
      if (balancedRun.activeEventId) {
        const evt = balancedRun.events.find((e) => e.id === balancedRun.activeEventId)!;
        // Pick decline/negotiate to protect focus
        const protect =
          evt.choices.find((c) => c.effectTemplate === 'decline_protect_focus') ??
          evt.choices.find((c) => c.effectTemplate === 'negotiate_reduced_scope') ??
          evt.choices[evt.choices.length - 1]!;
        balancedRun = resolveActiveEvent(balancedRun, protect.id).state;
      } else {
        const nextAction = plan[idx % plan.length]!;
        idx += 1;
        const target =
          nextAction.type === 'deep_work'
            ? balancedRun.commitments.find((c) => !c.isCompleted && !c.isDeclined)?.id ??
              'proj-milestone'
            : nextAction.targetCommitmentId;
        balancedRun = applyPlayerAction(balancedRun, {
          ...nextAction,
          targetCommitmentId: target,
        }).state;
      }
    }
    expect(evaluateEnding(balancedRun).id).toBe('sustainable_builder');

    // 4. Mostly rest & phone avoidance -> Escape Artist
    let restRun = createInitialGameState(DEFAULT_SCENARIO, 4, ['proj-milestone']);
    while (!restRun.isDayOver) {
      if (restRun.activeEventId) {
        const evt = restRun.events.find((e) => e.id === restRun.activeEventId)!;
        restRun = resolveActiveEvent(restRun, evt.choices[evt.choices.length - 1]!.id).state;
      } else {
        restRun = applyPlayerAction(restRun, { type: 'take_break' }).state;
      }
    }
    expect(evaluateEnding(restRun).id).toBe('escape_artist');
  });
});
