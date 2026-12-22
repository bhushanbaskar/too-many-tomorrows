import { create } from 'zustand';
import {
  applyPlanOperation,
  applyPlayerAction,
  createInitialGameState,
  finishDay,
  resolveActiveEvent,
  setChosenPriorities,
  toggleLamp,
} from '../game/engine';
import { createSeedFromString } from '../game/random';
import { DEFAULT_SCENARIO } from '../game/scenarios';
import { buildRunSummary } from '../game/scoring';
import type {
  GameState,
  PlayerAction,
  RoomObjectId,
  RunSummary,
  Scenario,
} from '../game/types';
import { soundEngine } from '../audio/sound';

export type ScreenId = 'title' | 'intro' | 'game' | 'results';

const STORAGE_RUNS_KEY = 'tmt_completed_runs_v1';
const STORAGE_PREFS_KEY = 'tmt_preferences_v1';

interface Preferences {
  muted: boolean;
  volume: number;
}

function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return { muted: false, volume: 0.45 };
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return {
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : 0.45,
    };
  } catch {
    return { muted: false, volume: 0.45 };
  }
}

function savePreferences(prefs: Preferences) {
  try {
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function loadPastRuns(): RunSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RunSummary[];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function savePastRun(summary: RunSummary): RunSummary[] {
  const existing = loadPastRuns();
  const next = [summary, ...existing].slice(0, 8);
  try {
    localStorage.setItem(STORAGE_RUNS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

interface GameStore {
  screen: ScreenId;
  game: GameState;
  selectedObject: RoomObjectId | null;
  lastRunSummary: RunSummary | null;
  pastRuns: RunSummary[];
  prefs: Preferences;
  aiNotice: string | null;
  isGeneratingScenario: boolean;

  setScreen: (screen: ScreenId) => void;
  startDefaultRun: () => void;
  loadScenarioAndIntro: (scenario: Scenario, notice?: string | null) => void;
  setAiNotice: (notice: string | null) => void;
  setGeneratingScenario: (busy: boolean) => void;
  togglePriorityChoice: (commitmentId: string) => void;
  enterGame: () => void;
  selectObject: (obj: RoomObjectId | null) => void;
  performAction: (action: PlayerAction) => void;
  chooseEventOption: (choiceId: string) => void;
  performPlanOperation: (op: 'prioritize' | 'defer' | 'decline' | 'focus_reset', id?: string) => void;
  toggleDeskLamp: () => void;
  endDayEarly: () => void;
  replayDay: () => void;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
}

const initialPrefs = loadPreferences();
soundEngine.setMuted(initialPrefs.muted);
soundEngine.setVolume(initialPrefs.volume);

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'title',
  game: createInitialGameState(DEFAULT_SCENARIO, createSeedFromString('tmt-default-day')),
  selectedObject: null,
  lastRunSummary: null,
  pastRuns: loadPastRuns(),
  prefs: initialPrefs,
  aiNotice: null,
  isGeneratingScenario: false,

  setScreen: (screen) => set({ screen }),

  startDefaultRun: () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const seed = createSeedFromString(`${DEFAULT_SCENARIO.id}-${Date.now()}`);
    const game = createInitialGameState(DEFAULT_SCENARIO, seed, [
      DEFAULT_SCENARIO.commitments[0]?.id ?? '',
    ].filter(Boolean));
    set({
      game,
      screen: 'intro',
      selectedObject: null,
      lastRunSummary: null,
      aiNotice: null,
    });
  },

  loadScenarioAndIntro: (scenario, notice = null) => {
    soundEngine.unlock();
    soundEngine.playMilestone();
    const seed = createSeedFromString(`${scenario.id}-${Date.now()}`);
    const game = createInitialGameState(scenario, seed, [
      scenario.commitments[0]?.id ?? '',
    ].filter(Boolean));
    set({
      game,
      screen: 'intro',
      selectedObject: null,
      lastRunSummary: null,
      aiNotice: notice,
      isGeneratingScenario: false,
    });
  },

  setAiNotice: (aiNotice) => set({ aiNotice }),
  setGeneratingScenario: (isGeneratingScenario) => set({ isGeneratingScenario }),

  togglePriorityChoice: (commitmentId) => {
    soundEngine.unlock();
    soundEngine.playTick();
    const { game } = get();
    const current = game.chosenPriorityIds;
    let next: string[];
    if (current.includes(commitmentId)) {
      next = current.filter((id) => id !== commitmentId);
    } else if (current.length < 2) {
      next = [...current, commitmentId];
    } else {
      next = [current[1]!, commitmentId];
    }
    set({ game: setChosenPriorities(game, next) });
  },

  enterGame: () => {
    soundEngine.unlock();
    soundEngine.playAction('plan');
    set({ screen: 'game', selectedObject: 'laptop' });
  },

  selectObject: (obj) => {
    soundEngine.unlock();
    if (obj) soundEngine.playTick();
    set({ selectedObject: obj });
  },

  performAction: (action) => {
    soundEngine.unlock();
    const { game } = get();
    const result = applyPlayerAction(game, action);
    if (!result.ok) return;

    if (result.completedCommitmentIds.length > 0) {
      soundEngine.playMilestone();
    } else if (result.triggeredEvent) {
      soundEngine.playNotification();
    } else if (action.type === 'deep_work' || action.type === 'practice' || action.type === 'watch_tutorial') {
      soundEngine.playAction('work');
    } else if (action.type === 'check_phone') {
      soundEngine.playAction('phone');
    } else if (action.type === 'plan') {
      soundEngine.playAction('plan');
    } else {
      soundEngine.playAction('rest');
    }

    if (result.state.isDayOver) {
      const summary = buildRunSummary(result.state);
      const pastRuns = savePastRun(summary);
      soundEngine.playEnding();
      set({
        game: result.state,
        lastRunSummary: summary,
        pastRuns,
        screen: 'results',
        selectedObject: null,
      });
    } else {
      set({ game: result.state });
    }
  },

  chooseEventOption: (choiceId) => {
    soundEngine.unlock();
    const { game } = get();
    const result = resolveActiveEvent(game, choiceId);
    if (!result.ok) return;

    if (result.completedCommitmentIds.length > 0) {
      soundEngine.playMilestone();
    } else {
      soundEngine.playAction('plan');
    }

    if (result.state.isDayOver) {
      const summary = buildRunSummary(result.state);
      const pastRuns = savePastRun(summary);
      soundEngine.playEnding();
      set({
        game: result.state,
        lastRunSummary: summary,
        pastRuns,
        screen: 'results',
        selectedObject: null,
      });
    } else {
      set({ game: result.state });
    }
  },

  performPlanOperation: (op, id) => {
    soundEngine.unlock();
    soundEngine.playTick();
    set({ game: applyPlanOperation(get().game, op, id) });
  },

  toggleDeskLamp: () => {
    soundEngine.unlock();
    soundEngine.playTick();
    set({ game: toggleLamp(get().game) });
  },

  endDayEarly: () => {
    soundEngine.unlock();
    const ended = finishDay(get().game);
    const summary = buildRunSummary(ended);
    const pastRuns = savePastRun(summary);
    soundEngine.playEnding();
    set({
      game: ended,
      lastRunSummary: summary,
      pastRuns,
      screen: 'results',
      selectedObject: null,
    });
  },

  replayDay: () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const currentScenario = get().game.scenario;
    const seed = createSeedFromString(`${currentScenario.id}-${Date.now()}`);
    const game = createInitialGameState(currentScenario, seed, [
      currentScenario.commitments[0]?.id ?? '',
    ].filter(Boolean));
    set({
      game,
      screen: 'intro',
      selectedObject: null,
      lastRunSummary: null,
    });
  },

  toggleMute: () => {
    const nextMuted = !get().prefs.muted;
    const prefs = { ...get().prefs, muted: nextMuted };
    savePreferences(prefs);
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) soundEngine.unlock();
    set({ prefs });
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    const prefs = { ...get().prefs, volume: clamped };
    savePreferences(prefs);
    soundEngine.setVolume(clamped);
    set({ prefs });
  },
}));
