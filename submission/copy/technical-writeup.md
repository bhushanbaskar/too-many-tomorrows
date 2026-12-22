# Technical Write-Up — Too Many Tomorrows

## 1. Architecture
The application separates **pure deterministic simulation**, **visual storytelling**, **optional AI personalization**, and **audio synthesis**:
- `src/game/`: Framework-agnostic game engine (`engine.ts`, `actions.ts`, `events.ts`, `scoring.ts`, `balance.ts`, `random.ts`, `scenarios.ts`, `schemas.ts`).
- `src/components/room/`: Pure 2:1 isometric projection helper (`iso.ts`), dynamic lighting mood interpolator (`roomLighting.ts`), and interactive miniature diorama (`IsometricBedroom.tsx`).
- `src/store/gameStore.ts`: Zustand session store with `localStorage` persistence for preferences and completed runs.
- `api/scenario.ts`: Secure server-side Vercel Function calling Gemini with strict Zod validation and deterministic fallback.

## 2. Deterministic Game Mechanics
- **Seeded Mulberry32 PRNG** (`random.ts`) ensures identical outcomes for any seed + action sequence.
- **Context-Switching & Momentum**: `effectiveProgress = base × energyMult × focusMult × momentumMult × switchingMult × stressDrag`. Switching tasks resets momentum and reduces focus.
- **Illusion of Progress**: `actualProgress` and `perceivedProductivity` are tracked separately. Tutorials inflate perceived productivity with diminishing knowledge returns unless converted via `practice`.
- **Anti-Exploit Guards**: Meals cap at 3 meaningful resets/day; exercise penalizes over-training; free desk-sorting operations cannot farm stress relief or focus.
- **Ending Evaluation**: Five distinct endings (`sustainable_builder`, `burnt_out_hero`, `busy_ghost`, `collector`, `escape_artist`) verified across 7 simulated player strategies in Vitest.

## 3. Meaningful Gemini Integration & Reliability
- Users can enter a short real-life description under *"Make it my day"*.
- `api/scenario.ts` enforces strict Zod schemas (`AIScenarioResponseSchema`, `AIReflectionResponseSchema`), 11-second timeout guards, and template-based mechanics—**AI cannot execute code, override engine rules, or invent arbitrary numeric deltas**.
- Zero API keys are exposed to frontend code.
- If `GEMINI_API_KEY` is missing, times out, or returns invalid JSON, the game seamlessly loads the handcrafted default scenario and deterministic reflection.

## 4. Technologies Used
React 19, TypeScript (strict), Vite 6, handcrafted 2:1 Isometric SVG, Motion, Zustand, Zod, Vitest, Web Audio API, Gemini REST API (Vercel Functions), Python + edge-tts + Pillow for launch media production.
