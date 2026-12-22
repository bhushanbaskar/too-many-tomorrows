import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  AIReflectionResponseSchema,
  AIScenarioResponseSchema,
  ScenarioRequestSchema,
} from '../src/game/schemas.js';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelLikeResponse extends ServerResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => VercelLikeResponse;
}

const ALLOWED_TEMPLATES = [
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
].join(', ');

function buildScenarioPrompt(userPrompt: string): string {
  return `You are the scenario director for an indie game called "Too Many Tomorrows" (8:00 AM to 10:00 PM).
Turn the player's real-life situation into a strictly structured JSON scenario.
Rules:
- Respond ONLY with valid JSON matching the exact schema below. No markdown fences.
- Do NOT invent numeric mechanics or code. Choose effectTemplate strictly from: [${ALLOWED_TEMPLATES}].
- Use exactly 3 initial commitments (roomAnchor: "laptop" | "books" | "desk", category: "project" | "assignment" | "interview").
- requiredProgress must be integer 40..100. deadlineMinute must be integer 660..1320 (minutes after midnight; 1080=6PM, 1260=9PM, 1320=10PM).
- Use exactly 4 well-spaced dilemma events with triggerMinute between 540 and 1200 (e.g. 570, 720, 900, 1050).
- Each event has 2 to 4 choices with timeCostMinutes in [0, 15, 30, 60].
- Tone: warm, empathetic, honest, never preachy or shaming.

Player situation:
"""${userPrompt}"""

JSON shape:
{
  "title": "short evocative title",
  "intro": "2-sentence morning intro",
  "commitments": [
    {
      "id": "slug-1",
      "title": "...",
      "shortLabel": "short <= 18 chars",
      "category": "project",
      "description": "...",
      "requiredProgress": 75,
      "deadlineMinute": 1260,
      "priority": "primary",
      "roomAnchor": "laptop",
      "visualNote": "short note"
    }
  ],
  "events": [
    {
      "id": "evt-1",
      "title": "...",
      "sender": "...",
      "channel": "phone",
      "triggerMinute": 570,
      "narrative": "...",
      "choices": [
        {
          "id": "c-1",
          "label": "...",
          "summary": "...",
          "consequenceHint": "...",
          "effectTemplate": "decline_protect_focus",
          "timeCostMinutes": 0
        }
      ]
    }
  ]
}`;
}

function buildReflectionPrompt(summary: Record<string, unknown>): string {
  return `You are the voice of the player's compassionate future self waking up the next morning in the indie game "Too Many Tomorrows".
Write a short, emotionally resonant reflection grounded ONLY in the logged run summary below. Do NOT invent events, tasks, or decisions not listed.
Never shame or diagnose the player. Respond ONLY with valid JSON:
{
  "reflection": "2 to 3 warm, honest sentences referencing actual completed/unfinished tasks or decisions.",
  "lesson": "1 crisp, actionable takeaway sentence for tomorrow."
}

Run summary JSON:
${JSON.stringify(summary)}`;
}

async function callGemini(prompt: string, apiKey: string, model: string): Promise<unknown> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 11000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.75,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty Gemini response');
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    return JSON.parse(cleaned);
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }

  const parsedReq = ScenarioRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return res.status(400).json({ error: 'Invalid request payload' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    return res.status(200).json({
      fallback: true,
      message:
        'GEMINI_API_KEY is not configured on this server—using the handcrafted default scenario.',
    });
  }

  try {
    if (parsedReq.data.mode === 'reflection') {
      if (!parsedReq.data.runSummary) {
        return res.status(400).json({ error: 'Missing runSummary' });
      }
      const raw = await callGemini(
        buildReflectionPrompt(parsedReq.data.runSummary),
        apiKey,
        model
      );
      const valid = AIReflectionResponseSchema.safeParse(raw);
      if (!valid.success) {
        return res.status(200).json({ fallback: true });
      }
      return res.status(200).json(valid.data);
    }

    const userPrompt = parsedReq.data.userPrompt;
    if (!userPrompt) {
      return res.status(400).json({ error: 'Missing userPrompt' });
    }

    const raw = await callGemini(buildScenarioPrompt(userPrompt), apiKey, model);
    const valid = AIScenarioResponseSchema.safeParse(raw);
    if (!valid.success) {
      return res.status(200).json({
        fallback: true,
        message: 'Generated scenario did not pass strict validation—loaded the default day instead.',
      });
    }

    return res.status(200).json({ scenario: valid.data, fallback: false });
  } catch {
    return res.status(200).json({
      fallback: true,
      message: 'AI scenario director timed out—loaded the handcrafted default day instead.',
    });
  }
}
