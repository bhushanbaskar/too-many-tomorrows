import { describe, expect, it } from 'vitest';
import {
  applyPlanOperation,
  applyPlayerAction,
  createInitialGameState,
  resolveActiveEvent,
} from '../game/engine';
import { DEFAULT_SCENARIO } from '../game/scenarios';
import { evaluateEnding } from '../game/scoring';
import type { GameState, PlayerAction } from '../game/types';

interface SimResult {
  name: string;
  ending: string;
  actual: number;
  perceived: number;
  gap: number;
  energy: number;
  focus: number;
  stress: number;
  knowledge: number;
  completed: number;
  unfinished: number;
  declined: number;
  accepted: number;
  switches: number;
  missed: number;
}

function summarize(name: string, state: GameState): SimResult {
  return {
    name,
    ending: evaluateEnding(state).id,
    actual: Math.round(state.actualProgress),
    perceived: Math.round(state.perceivedProductivity),
    gap: Math.round(state.perceivedProductivity - state.actualProgress),
    energy: Math.round(state.energy),
    focus: Math.round(state.focus),
    stress: Math.round(state.stress),
    knowledge: Math.round(state.knowledge),
    completed: state.commitments.filter((c) => c.isCompleted).length,
    unfinished: state.commitments.filter((c) => !c.isCompleted && !c.isDeclined).length,
    declined: state.declinedOpportunitiesCount,
    accepted: state.acceptedOpportunitiesCount,
    switches: state.contextSwitchCount,
    missed: state.deadlinesMissed.length,
  };
}

function simulate(
  name: string,
  pickAction: (state: GameState, step: number) => PlayerAction,
  pickEventChoice: (state: GameState) => string,
  seed = 104729,
  priorities = ['proj-milestone', 'college-assign']
): { state: GameState; summary: SimResult } {
  let state = createInitialGameState(DEFAULT_SCENARIO, seed, priorities);
  let step = 0;
  let guard = 0;
  while (!state.isDayOver && guard < 80) {
    guard += 1;
    if (state.activeEventId) {
      const choiceId = pickEventChoice(state);
      const res = resolveActiveEvent(state, choiceId);
      state = res.state;
    } else {
      const action = pickAction(state, step);
      step += 1;
      const res = applyPlayerAction(state, action);
      if (!res.ok) {
        state = applyPlayerAction(state, { type: 'take_break' }).state;
      } else {
        state = res.state;
      }
    }
  }
  return { state, summary: summarize(name, state) };
}

function nextOpenTask(state: GameState, offset = 0): string {
  const open = state.commitments.filter((c) => !c.isCompleted && !c.isDeclined && !c.isDeferred);
  if (open.length === 0) return 'proj-milestone';
  return open[offset % open.length]!.id;
}

describe('Balance Simulations — Strategy Diagnostics', () => {
  it('runs all canonical player strategies and prints telemetry', () => {
    const results: SimResult[] = [];

    // 1. Tutorial Addiction
    results.push(
      simulate(
        'Tutorial Addiction',
        () => ({ type: 'watch_tutorial' }),
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.effectTemplate === 'accept_learning_temptation')?.id ??
            evt.choices[evt.choices.length - 1]!.id
          );
        }
      ).summary
    );

    // 2. Overcommitment (accepts every opportunity, juggles work)
    results.push(
      simulate(
        'Overcommitment',
        (s, step) => {
          if (step % 4 === 3) return { type: 'check_phone', durationMinutes: 15 };
          return { type: 'deep_work', targetCommitmentId: nextOpenTask(s, step) };
        },
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.newCommitment !== undefined)?.id ?? evt.choices[0]!.id
          );
        }
      ).summary
    );

    // 3. Constant Task Switching (rotates between all 3 tasks every block + light breaks)
    results.push(
      simulate(
        'Constant Switching',
        (s, step) => {
          if (step % 5 === 4) return { type: 'eat_meal' };
          return { type: 'deep_work', targetCommitmentId: nextOpenTask(s, step) };
        },
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.effectTemplate === 'defer_with_minor_stress')?.id ??
            evt.choices[evt.choices.length - 1]!.id
          );
        }
      ).summary
    );

    // 4. Excessive Recovery
    results.push(
      simulate(
        'Excessive Recovery',
        (_, step) => {
          const cycle: PlayerAction['type'][] = ['take_break', 'eat_meal', 'exercise', 'check_phone'];
          return { type: cycle[step % cycle.length]! };
        },
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.effectTemplate === 'accept_social_boost_time_cost')?.id ??
            evt.choices.find((c) => c.effectTemplate === 'decline_protect_focus')?.id ??
            evt.choices[evt.choices.length - 1]!.id
          );
        }
      ).summary
    );

    // 5. Nonstop Focused Work (Burnout Grind)
    results.push(
      simulate(
        'Nonstop Deep Work',
        (s) => ({ type: 'deep_work', targetCommitmentId: nextOpenTask(s, 0) }),
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return evt.choices[0]!.id;
        }
      ).summary
    );

    // 6. Balanced Prioritization
    results.push(
      simulate(
        'Balanced Focus',
        (s, step) => {
          if (s.energy < 42 && s.mealsEaten < 3) return { type: 'eat_meal' };
          if (s.stress >= 50 && s.exerciseCount < 1) return { type: 'exercise' };
          if (s.focus < 52 || s.energy < 38) return { type: 'take_break' };
          if (step === 0) return { type: 'deep_work', targetCommitmentId: nextOpenTask(s, 0) };
          return { type: 'deep_work', targetCommitmentId: nextOpenTask(s, 0) };
        },
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.effectTemplate === 'decline_protect_focus')?.id ??
            evt.choices.find((c) => c.effectTemplate === 'negotiate_reduced_scope')?.id ??
            evt.choices.find((c) => c.effectTemplate === 'negotiate_deadline_extension')?.id ??
            evt.choices[evt.choices.length - 1]!.id
          );
        }
      ).summary
    );

    // 7. Learn-Then-Apply (Hybrid viable winning path!)
    results.push(
      simulate(
        'Learn & Apply',
        (s) => {
          if (s.energy < 40 && s.mealsEaten < 3) return { type: 'eat_meal' };
          if (s.stress >= 52 && s.exerciseCount < 1) return { type: 'exercise' };
          if (s.energy < 35) return { type: 'take_break' };
          if (s.knowledge >= 18) return { type: 'practice', targetCommitmentId: nextOpenTask(s, 0) };
          if (s.tutorialStreak === 0 && s.actionHistory.length < 4) return { type: 'watch_tutorial' };
          return { type: 'deep_work', targetCommitmentId: nextOpenTask(s, 0) };
        },
        (s) => {
          const evt = s.events.find((e) => e.id === s.activeEventId)!;
          return (
            evt.choices.find((c) => c.effectTemplate === 'negotiate_reduced_scope')?.id ??
            evt.choices.find((c) => c.effectTemplate === 'decline_protect_focus')?.id ??
            evt.choices[evt.choices.length - 1]!.id
          );
        }
      ).summary
    );

    // 8. Check exploit: spamming free plan ops
    let exploitState = createInitialGameState(DEFAULT_SCENARIO, 77, ['proj-milestone']);
    exploitState = { ...exploitState, stress: 85, focus: 20 };
    for (let i = 0; i < 10; i += 1) {
      exploitState = applyPlanOperation(exploitState, 'focus_reset');
    }

    console.table(results);
    console.log('FREE PLAN EXPLOIT CHECK:', {
      stressAfter10FreePlans: exploitState.stress,
      focusAfter10FreePlans: exploitState.focus,
    });

    const byName = Object.fromEntries(results.map((r) => [r.name, r]));

    // Every canonical strategy MUST land on its emotionally accurate ending
    expect(byName['Tutorial Addiction']!.ending).toBe('busy_ghost');
    expect(byName['Overcommitment']!.ending).toBe('collector');
    expect(byName['Constant Switching']!.ending).toBe('busy_ghost');
    expect(byName['Excessive Recovery']!.ending).toBe('escape_artist');
    expect(byName['Nonstop Deep Work']!.ending).toBe('burnt_out_hero');
    expect(byName['Balanced Focus']!.ending).toBe('sustainable_builder');
    expect(byName['Learn & Apply']!.ending).toBe('sustainable_builder');

    // Multiple viable winning paths should genuinely exist
    expect(byName['Balanced Focus']!.completed).toBeGreaterThanOrEqual(2);
    expect(byName['Learn & Apply']!.completed).toBeGreaterThanOrEqual(2);
    expect(byName['Balanced Focus']!.energy).toBeGreaterThanOrEqual(35);
    expect(byName['Learn & Apply']!.energy).toBeGreaterThanOrEqual(30);

    // Tutorial addiction creates a clear, undeniable illusion-of-progress gap
    expect(byName['Tutorial Addiction']!.gap).toBeGreaterThan(80);
    expect(byName['Tutorial Addiction']!.completed).toBe(0);

    // Free planning ops cannot be spammed to farm stress relief or focus
    expect(exploitState.stress).toBe(85);
    expect(exploitState.focus).toBe(20);

    // Focused work strongly outperforms constant context switching
    expect(byName['Balanced Focus']!.completed).toBeGreaterThan(
      byName['Constant Switching']!.completed
    );
  });
});
