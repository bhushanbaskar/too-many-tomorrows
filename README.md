# Too Many Tomorrows

> *You can do anything. Just not everything today.*

A cozy, psychological resource-management indie game built for **Larpathon** (6-hour AI build hackathon).

You wake up at **8:00 AM** inside an interactive isometric bedroom. Your room reflects your mental state, your energy, your deadlines, and the clutter of unchosen yeses. Every action spends real minutes until **10:00 PM**, when you meet your future self—who inherits the consequences of your day.

---

## Why This Game Exists

Ambitious students and young developers rarely struggle with a lack of goals. They struggle with having *too many* compelling goals competing for the same finite energy, focus, and hours—and confusing **consuming information** or **staying busy** with **making meaningful progress**.

*Too Many Tomorrows* lets you feel that trade-off through mechanics instead of lectures:
- **Context-Switching Penalty & Focus Momentum**: Repeating focused work on one task compounds momentum; jumping between unrelated tasks resets it and drains focus.
- **Illusion of Progress**: Watching tutorials feels rewarding and raises *perceived productivity*, while yielding diminishing returns unless you apply that knowledge through **Practice**.
- **Environmental Storytelling**: Four interpolated lighting phases (Morning → Afternoon → Evening → Night), dynamic wall clock hands, growing book stacks, accumulating smartphone notifications, stress clutter, a sleeping cat, reactive plant health, evolving laptop screen states, and a working desk lamp.
- **Five Distinct Endings**: *The Sustainable Builder*, *The Burnt-Out Hero*, *The Busy Ghost*, *The Collector*, and *The Escape Artist*.

---

## Tech Stack

- **React 19** + **TypeScript (strict mode)** + **Vite**
- **Original Handcrafted Isometric SVG** bedroom with ambient CSS animations (respecting `prefers-reduced-motion`)
- **Motion** for smooth transitions and micro-interactions
- **Zustand** for UI/session state + **localStorage** for completed runs and audio preferences
- **Zod** for strict runtime validation of AI scenario & reflection payloads
- **Vitest** for deterministic game engine unit tests & playtest strategy simulations
- **Web Audio API** synthesizer for ambient rain, soft chimes, clicks, and notifications
- **Gemini API** via secure server-side Vercel Function (`api/scenario.ts`) with full deterministic fallback

No database, no authentication, no external paid assets, and **no API keys exposed in the frontend**.

---

## Local Development

```bash
npm install
npm run dev
```

To test optional Gemini personalization locally (requires Vercel CLI or setting env vars in Vercel):

```bash
cp .env.example .env.local
# Add GEMINI_API_KEY=your_key_here
```

The game works completely offline/without any API key using the handcrafted default scenario and deterministic reflections.

---

## Testing & Build

```bash
npm test          # Deterministic engine tests & 5-strategy balance checks
npm run typecheck # Strict TypeScript check
npm run build     # Production build
```

---

## Architecture

```text
src/
  game/
    types.ts        # Strict domain models
    balance.ts      # Centralized tuning constants & time helpers
    random.ts       # Seeded Mulberry32 PRNG
    schemas.ts      # Zod validation for AI scenario & reflection payloads
    scenarios.ts    # Default scenario + safe AI payload mapper
    actions.ts      # Action catalog & context-switching multiplier math
    events.ts       # Dilemma triggering & template-based choice resolution
    scoring.ts      # Deterministic 5-ending evaluator & summary builder
    engine.ts       # Pure deterministic simulation engine
  components/
    room/           # Isometric SVG bedroom & time-of-day lighting interpolation
    hud/            # Compact HUD & contextual object action panel
    events/         # In-world dilemma cards
    results/        # Future-self illustration
  screens/          # TitleScreen, IntroScreen, GameScreen, ResultsScreen
  audio/            # Web Audio synthesizer
  store/            # Zustand store + localStorage persistence
  tests/            # Vitest deterministic test suite
api/
  scenario.ts       # Server-side Gemini scenario & reflection endpoint
```

---

## 90-Second Demo Path

1. Click **Play a day** (or **Make it my day** to personalize with Gemini).
2. Pick 1–2 priorities and press **Start the day**.
3. Click the **Laptop** for Deep Work, watch the **Clock** and **Window light** shift from Morning to Afternoon.
4. Click **Books** to watch a tutorial (notice it *feels* great!) then resolve an incoming **Opportunity** event card.
5. Click **Calendar** to drop or defer an obligation and watch the room calm down.
6. Hit **Call it a night** (or reach 10:00 PM) to reveal **Perceived vs. Actual Productivity** and meet your future self.
