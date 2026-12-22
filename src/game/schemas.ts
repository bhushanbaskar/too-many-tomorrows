import { z } from 'zod';

export const TaskCategorySchema = z.enum([
  'project',
  'assignment',
  'interview',
  'learning',
  'social',
  'wellness',
  'opportunity',
]);

export const EffectTemplateIdSchema = z.enum([
  'accept_high_reward_obligation',
  'accept_social_boost_time_cost',
  'accept_learning_temptation',
  'accept_urgent_side_task',
  'defer_with_minor_stress',
  'decline_protect_focus',
  'negotiate_deadline_extension',
  'negotiate_reduced_scope',
  'help_friend_warmth_cost',
  'quick_relief_focus_dip',
]);

export const EventChoiceSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(2).max(48),
  summary: z.string().min(4).max(120),
  consequenceHint: z.string().min(4).max(90),
  effectTemplate: EffectTemplateIdSchema,
  timeCostMinutes: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)]),
  newCommitment: z
    .object({
      title: z.string().min(3).max(60),
      shortLabel: z.string().min(2).max(20),
      category: TaskCategorySchema,
      description: z.string().min(4).max(120),
      requiredProgress: z.number().int().min(20).max(70),
      deadlineOffsetMinutes: z.number().int().min(90).max(480),
      visualNote: z.string().min(2).max(32),
    })
    .optional(),
});

export const AIScenarioResponseSchema = z.object({
  title: z.string().min(3).max(60),
  intro: z.string().min(15).max(320),
  commitments: z
    .array(
      z.object({
        id: z.string().min(1).max(30),
        title: z.string().min(3).max(60),
        shortLabel: z.string().min(2).max(20),
        category: z.enum(['project', 'assignment', 'interview']),
        description: z.string().min(5).max(140),
        requiredProgress: z.number().int().min(40).max(100),
        deadlineMinute: z.number().int().min(660).max(1320),
        priority: z.enum(['primary', 'secondary', 'optional']),
        roomAnchor: z.enum(['laptop', 'books', 'desk']),
        visualNote: z.string().min(2).max(30),
      })
    )
    .length(3),
  events: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        title: z.string().min(3).max(52),
        sender: z.string().min(2).max(30),
        channel: z.enum(['phone', 'note', 'desk', 'window']),
        triggerMinute: z.number().int().min(540).max(1200),
        narrative: z.string().min(10).max(220),
        choices: z.array(EventChoiceSchema).min(2).max(4),
      })
    )
    .length(4),
});

export const ScenarioRequestSchema = z.object({
  mode: z.enum(['scenario', 'reflection']).default('scenario'),
  userPrompt: z.string().trim().min(5).max(600).optional(),
  runSummary: z
    .object({
      scenarioTitle: z.string().max(80),
      endingTitle: z.string().max(60),
      actualProgress: z.number().min(0).max(200),
      perceivedProductivity: z.number().min(0).max(200),
      energy: z.number().min(0).max(100),
      stress: z.number().min(0).max(100),
      completedTitles: z.array(z.string().max(80)).max(10),
      unfinishedTitles: z.array(z.string().max(80)).max(10),
      keyDecisions: z
        .array(
          z.object({
            eventTitle: z.string().max(80),
            choiceLabel: z.string().max(60),
          })
        )
        .max(8),
    })
    .optional(),
});

export const AIReflectionResponseSchema = z.object({
  reflection: z.string().min(20).max(420),
  lesson: z.string().min(10).max(180),
});

export type AIScenarioPayload = z.infer<typeof AIScenarioResponseSchema>;
export type AIReflectionPayload = z.infer<typeof AIReflectionResponseSchema>;
