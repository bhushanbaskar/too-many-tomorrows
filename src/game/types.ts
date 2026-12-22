export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';

export type TaskCategory =
  | 'project'
  | 'assignment'
  | 'interview'
  | 'learning'
  | 'social'
  | 'wellness'
  | 'opportunity';

export type ActionType =
  | 'deep_work'
  | 'watch_tutorial'
  | 'practice'
  | 'check_phone'
  | 'take_break'
  | 'eat_meal'
  | 'exercise'
  | 'plan';

export type RoomObjectId =
  | 'bed'
  | 'desk'
  | 'laptop'
  | 'phone'
  | 'books'
  | 'window'
  | 'lamp'
  | 'plant'
  | 'clock'
  | 'calendar';

export type PriorityLevel = 'primary' | 'secondary' | 'optional';

export interface Commitment {
  id: string;
  title: string;
  shortLabel: string;
  category: TaskCategory;
  description: string;
  requiredProgress: number;
  progress: number;
  deadlineMinute: number; // simulated minute since midnight (e.g., 1080 = 6 PM, 1320 = 10 PM)
  priority: PriorityLevel;
  isCore: boolean;
  isCompleted: boolean;
  isDeferred: boolean;
  isDeclined: boolean;
  isPriorityChosen: boolean;
  addedAtMinute: number;
  completedAtMinute: number | null;
  penaltyWeight: number;
  roomAnchor: 'laptop' | 'books' | 'desk' | 'calendar' | 'phone';
  visualNote: string;
}

export type EffectTemplateId =
  | 'accept_high_reward_obligation'
  | 'accept_social_boost_time_cost'
  | 'accept_learning_temptation'
  | 'accept_urgent_side_task'
  | 'defer_with_minor_stress'
  | 'decline_protect_focus'
  | 'negotiate_deadline_extension'
  | 'negotiate_reduced_scope'
  | 'help_friend_warmth_cost'
  | 'quick_relief_focus_dip';

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  consequenceHint: string;
  effectTemplate: EffectTemplateId;
  timeCostMinutes: 0 | 15 | 30 | 60;
  newCommitment?: {
    title: string;
    shortLabel: string;
    category: TaskCategory;
    description: string;
    requiredProgress: number;
    deadlineOffsetMinutes: number;
    visualNote: string;
  };
}

export interface OpportunityEvent {
  id: string;
  title: string;
  sender: string;
  channel: 'phone' | 'note' | 'desk' | 'window';
  triggerMinute: number;
  narrative: string;
  choices: EventChoice[];
  triggered: boolean;
  resolvedChoiceId: string | null;
}

export interface Scenario {
  id: string;
  title: string;
  intro: string;
  source: 'default' | 'gemini';
  commitments: Array<{
    id: string;
    title: string;
    shortLabel: string;
    category: TaskCategory;
    description: string;
    requiredProgress: number;
    deadlineMinute: number;
    priority: PriorityLevel;
    roomAnchor: 'laptop' | 'books' | 'desk' | 'calendar' | 'phone';
    visualNote: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    sender: string;
    channel: 'phone' | 'note' | 'desk' | 'window';
    triggerMinute: number;
    narrative: string;
    choices: EventChoice[];
  }>;
}

export interface PlayerAction {
  type: ActionType;
  targetCommitmentId?: string;
  durationMinutes?: 15 | 30 | 60;
  planOperation?: 'prioritize' | 'defer' | 'decline' | 'focus_reset';
}

export interface ActionLogEntry {
  index: number;
  startMinute: number;
  endMinute: number;
  action: ActionType;
  targetCommitmentId: string | null;
  targetLabel: string | null;
  energyDelta: number;
  focusDelta: number;
  stressDelta: number;
  knowledgeDelta: number;
  actualProgressDelta: number;
  perceivedProductivityDelta: number;
  momentumBefore: number;
  momentumAfter: number;
  wasContextSwitch: boolean;
  feedbackText: string;
}

export interface EventLogEntry {
  eventId: string;
  title: string;
  minute: number;
  choiceId: string;
  choiceLabel: string;
  effectTemplate: EffectTemplateId;
  narrativeOutcome: string;
}

export type EndingId =
  | 'sustainable_builder'
  | 'busy_ghost'
  | 'burnt_out_hero'
  | 'collector'
  | 'escape_artist';

export interface Ending {
  id: EndingId;
  title: string;
  subtitle: string;
  reflection: string;
  lesson: string;
  futureSelfMood: 'calm' | 'hollow' | 'exhausted' | 'scattered' | 'rested';
  accent: string;
}

export interface FeedbackBanner {
  id: number;
  headline: string;
  subline: string;
  tone: 'positive' | 'neutral' | 'warning' | 'relief' | 'milestone';
  deltaTag?: string;
}

export interface GameState {
  seed: number;
  rngState: number;
  scenario: Scenario;
  currentMinute: number; // 480 (8 AM) to 1320 (10 PM)
  startMinute: number;
  endMinute: number;
  energy: number; // 0..100
  focus: number; // 0..100
  stress: number; // 0..100
  knowledge: number; // 0..100 usable unapplied knowledge buffer
  totalKnowledgeGained: number;
  actualProgress: number; // 0..100+ normalized real deliverable progress
  perceivedProductivity: number; // 0..100+ inflated feeling of being busy
  commitments: Commitment[];
  events: OpportunityEvent[];
  activeEventId: string | null;
  currentTaskId: string | null;
  lastCognitiveTaskId: string | null;
  consecutiveFocusSessions: number;
  chosenPriorityIds: string[];
  mealsEaten: number;
  exerciseCount: number;
  breakCount: number;
  tutorialStreak: number;
  phoneCheckCount: number;
  pendingNotifications: number;
  contextSwitchCount: number;
  declinedOpportunitiesCount: number;
  acceptedOpportunitiesCount: number;
  deadlinesMissed: string[];
  actionHistory: ActionLogEntry[];
  eventHistory: EventLogEntry[];
  timeAllocation: Record<ActionType | 'events', number>;
  isDayOver: boolean;
  ending: Ending | null;
  lastFeedback: FeedbackBanner | null;
  feedbackCounter: number;
  lampOn: boolean;
}

export interface ActionResult {
  ok: boolean;
  state: GameState;
  error?: string;
  triggeredEvent?: OpportunityEvent | null;
  completedCommitmentIds: string[];
  missedDeadlineIds: string[];
  feedback: FeedbackBanner | null;
}

export interface RunSummary {
  id: string;
  timestamp: string;
  scenarioTitle: string;
  scenarioSource: 'default' | 'gemini';
  ending: Ending;
  actualProgress: number;
  perceivedProductivity: number;
  energy: number;
  focus: number;
  stress: number;
  completedCommitments: Array<{ title: string; category: TaskCategory; isPriority: boolean }>;
  unfinishedCommitments: Array<{ title: string; category: TaskCategory; isPriority: boolean; missedDeadline: boolean; percent: number }>;
  declinedCount: number;
  acceptedCount: number;
  contextSwitches: number;
  timeAllocation: Record<ActionType | 'events', number>;
  keyDecisions: Array<{ eventTitle: string; choiceLabel: string; minute: number }>;
  lesson: string;
}

export interface ProgressBreakdown {
  baseProgress: number;
  energyMultiplier: number;
  focusMultiplier: number;
  momentumMultiplier: number;
  switchingMultiplier: number;
  effectiveProgress: number;
  wasContextSwitch: boolean;
}
