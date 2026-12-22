import type { Scenario } from './types';
import { AIScenarioResponseSchema } from './schemas';
import { DAY_END_MINUTE, DAY_START_MINUTE, clamp } from './balance';

export const DEFAULT_SCENARIO: Scenario = {
  id: 'default-ordinary-tuesday',
  title: 'The Ordinary Tuesday',
  intro:
    'Sunlight pools across your desk. Three real things matter today, and a dozen shiny things are already waiting to borrow your morning.',
  source: 'default',
  commitments: [
    {
      id: 'proj-milestone',
      title: 'Ship portfolio prototype',
      shortLabel: 'Prototype',
      category: 'project',
      description: 'Finish the interactive build milestone before evening demo prep.',
      requiredProgress: 85,
      deadlineMinute: 21 * 60, // 9:00 PM
      priority: 'primary',
      roomAnchor: 'laptop',
      visualNote: 'Sticky note: "Demo build"',
    },
    {
      id: 'college-assign',
      title: 'Submit OS lab report',
      shortLabel: 'Lab Report',
      category: 'assignment',
      description: 'Turn in the scheduling analysis before the portal closes.',
      requiredProgress: 70,
      deadlineMinute: 18 * 60, // 6:00 PM
      priority: 'secondary',
      roomAnchor: 'books',
      visualNote: 'Pinned syllabus page',
    },
    {
      id: 'interview-prep',
      title: 'Practice interview set',
      shortLabel: 'Interview',
      category: 'interview',
      description: 'Work through core data structures and explain your reasoning aloud.',
      requiredProgress: 65,
      deadlineMinute: 22 * 60, // 10:00 PM
      priority: 'optional',
      roomAnchor: 'desk',
      visualNote: 'Index card stack',
    },
  ],
  events: [
    {
      id: 'evt-hackathon-invite',
      title: 'Weekend Hackathon Invite',
      sender: 'Maya (Club Lead)',
      channel: 'phone',
      triggerMinute: 9 * 60 + 30, // 9:30 AM
      narrative:
        'A 48-hour AI hackathon just opened a slot. "We need a frontend lead! Join our team call for 15 minutes and claim the brief?"',
      choices: [
        {
          id: 'accept-hack',
          label: 'Accept & join team',
          summary: 'Adds a hackathon pitch deck obligation to today.',
          consequenceHint: '+Obligation, +Stress, -15m now',
          effectTemplate: 'accept_high_reward_obligation',
          timeCostMinutes: 15,
          newCommitment: {
            title: 'Draft hackathon pitch brief',
            shortLabel: 'Pitch Brief',
            category: 'opportunity',
            description: 'Sketch a 3-slide concept so the team trusts your lead.',
            requiredProgress: 40,
            deadlineOffsetMinutes: 360,
            visualNote: 'Hackathon lanyard',
          },
        },
        {
          id: 'defer-hack',
          label: 'Maybe next weekend',
          summary: 'Keeps the door open without committing hours today.',
          consequenceHint: 'No new task, slight nagging thought',
          effectTemplate: 'defer_with_minor_stress',
          timeCostMinutes: 0,
        },
        {
          id: 'decline-hack',
          label: 'Decline kindly',
          summary: 'Tell Maya you are protecting your focus today.',
          consequenceHint: '+Focus, -Stress, protects time',
          effectTemplate: 'decline_protect_focus',
          timeCostMinutes: 0,
        },
      ],
    },
    {
      id: 'evt-js-course',
      title: 'A Tempting New Course',
      sender: 'Newsletter',
      channel: 'phone',
      triggerMinute: 12 * 60, // 12:00 PM
      narrative:
        '"Master Full-Stack Architecture in One Afternoon!" Half the comments call it life-changing. You can already picture how sharp you would feel.',
      choices: [
        {
          id: 'accept-course',
          label: 'Bookmark & start module 1',
          summary: 'Feels super productive and adds fresh notes to your desk.',
          consequenceHint: '+Knowledge, ++Perceived progress, +New task',
          effectTemplate: 'accept_learning_temptation',
          timeCostMinutes: 30,
          newCommitment: {
            title: 'Complete architecture module',
            shortLabel: 'JS Course',
            category: 'learning',
            description: 'Finish the glossy 2-hour video series you started.',
            requiredProgress: 45,
            deadlineOffsetMinutes: 420,
            visualNote: 'Open course tab',
          },
        },
        {
          id: 'skim-course',
          label: 'Close the tab for now',
          summary: 'Acknowledge the curiosity, return to what you already have.',
          consequenceHint: '+Focus, -Stress',
          effectTemplate: 'decline_protect_focus',
          timeCostMinutes: 0,
        },
        {
          id: 'defer-course',
          label: 'Save for Sunday reading',
          summary: 'Park the link somewhere quiet so it stops blinking.',
          consequenceHint: '+Minor stress, no time lost',
          effectTemplate: 'defer_with_minor_stress',
          timeCostMinutes: 0,
        },
      ],
    },
    {
      id: 'evt-friend-help',
      title: 'Rohan Needs a Quick Debug',
      sender: 'Rohan',
      channel: 'note',
      triggerMinute: 15 * 60, // 3:00 PM
      narrative:
        'A knock at your door—or a frantic voice note. "My backend crashes right before submission. Could you look at it with me for half an hour?"',
      choices: [
        {
          id: 'help-rohan',
          label: 'Sit with him (30m)',
          summary: 'Step away from your desk to help a friend breathe.',
          consequenceHint: '-30m, -Stress, +Perspective',
          effectTemplate: 'help_friend_warmth_cost',
          timeCostMinutes: 30,
        },
        {
          id: 'negotiate-rohan',
          label: 'Share a 10m checklist',
          summary: 'Help him spot the pattern without absorbing his whole afternoon.',
          consequenceHint: '-15m, -Stress, protects focus',
          effectTemplate: 'negotiate_reduced_scope',
          timeCostMinutes: 15,
        },
        {
          id: 'decline-rohan',
          label: 'Ask to check after 6 PM',
          summary: 'Stay on your own deadline, with a tiny pang of guilt.',
          consequenceHint: '+Focus, +Minor stress',
          effectTemplate: 'defer_with_minor_stress',
          timeCostMinutes: 0,
        },
      ],
    },
    {
      id: 'evt-evening-choice',
      title: 'Surprise Scope Change',
      sender: 'Instructor / Email',
      channel: 'desk',
      triggerMinute: 17 * 60 + 30, // 5:30 PM
      narrative:
        'Your evening calendar shifts. An extra section got added to the rubric—and your friends are also asking if you want to grab dinner outside.',
      choices: [
        {
          id: 'negotiate-rubric',
          label: 'Ask TA to clarify minimum scope',
          summary: 'Find out what truly needs to be finished tonight.',
          consequenceHint: 'Reduces required work, -Stress',
          effectTemplate: 'negotiate_reduced_scope',
          timeCostMinutes: 15,
        },
        {
          id: 'extend-deadline',
          label: 'Request a short grace window',
          summary: 'Buy breathing room for your closest deadline.',
          consequenceHint: 'Shifts deadlines +90m, -Stress',
          effectTemplate: 'negotiate_deadline_extension',
          timeCostMinutes: 15,
        },
        {
          id: 'dinner-walk',
          label: 'Say yes to dinner outside',
          summary: 'Close the laptop for 30 minutes and actually live your Tuesday.',
          consequenceHint: '+Energy, --Stress, -30m',
          effectTemplate: 'accept_social_boost_time_cost',
          timeCostMinutes: 30,
        },
        {
          id: 'grind-extra',
          label: 'Absorb the extra section',
          summary: 'Add the bonus rubric item to your evening pile.',
          consequenceHint: '+Obligation, +Stress',
          effectTemplate: 'accept_urgent_side_task',
          timeCostMinutes: 0,
          newCommitment: {
            title: 'Bonus rubric reflection',
            shortLabel: 'Bonus Sec.',
            category: 'assignment',
            description: 'Extra analysis section posted at the last minute.',
            requiredProgress: 35,
            deadlineOffsetMinutes: 210,
            visualNote: 'Red pen margin note',
          },
        },
      ],
    },
  ],
};

/**
 * Safely converts an untrusted AI payload into a validated internal Scenario.
 * Returns null if schema validation fails so the caller can fall back cleanly.
 */
export function mapAIScenarioToScenario(raw: unknown): Scenario | null {
  const parsed = AIScenarioResponseSchema.safeParse(raw);
  if (!parsed.success) return null;

  const data = parsed.data;
  const usedMinutes = new Set<number>();

  const normalizedEvents = data.events
    .map((event, idx) => {
      // Ensure events stay well-spaced and strictly inside the playable day
      let trigger = clamp(
        Math.round(event.triggerMinute / 15) * 15,
        DAY_START_MINUTE + 60,
        DAY_END_MINUTE - 120
      );
      while (usedMinutes.has(trigger) && trigger < DAY_END_MINUTE - 90) {
        trigger += 45;
      }
      usedMinutes.add(trigger);

      return {
        ...event,
        id: `${event.id}-${idx}`,
        triggerMinute: trigger,
        choices: event.choices.map((choice, cIdx) => ({
          ...choice,
          id: `${choice.id}-${cIdx}`,
        })),
      };
    })
    .sort((a, b) => a.triggerMinute - b.triggerMinute);

  return {
    id: `gemini-${Date.now()}`,
    title: data.title,
    intro: data.intro,
    source: 'gemini',
    commitments: data.commitments.map((c, idx) => ({
      ...c,
      id: `${c.id}-${idx}`,
      deadlineMinute: clamp(
        Math.round(c.deadlineMinute / 30) * 30,
        DAY_START_MINUTE + 180,
        DAY_END_MINUTE
      ),
    })),
    events: normalizedEvents,
  };
}
