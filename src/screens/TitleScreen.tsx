import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IsometricBedroom } from '../components/room/IsometricBedroom';
import { DEFAULT_SCENARIO, mapAIScenarioToScenario } from '../game/scenarios';
import { useGameStore } from '../store/gameStore';

export const TitleScreen: React.FC = () => {
  const {
    game,
    prefs,
    startDefaultRun,
    loadScenarioAndIntro,
    toggleMute,
    isGeneratingScenario,
    setGeneratingScenario,
  } = useGameStore();

  const [showCustomModal, setShowCustomModal] = useState(false);
  const [userPrompt, setUserPrompt] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = userPrompt.trim();
    if (trimmed.length < 10) {
      setLocalError('Write a sentence or two about your real day so the director can tailor it.');
      return;
    }

    setLocalError(null);
    setGeneratingScenario(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);
      const res = await fetch('/api/scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'scenario', userPrompt: trimmed }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = (await res.json()) as { scenario?: unknown; message?: string };
      const mapped = data.scenario ? mapAIScenarioToScenario(data.scenario) : null;

      if (mapped) {
        loadScenarioAndIntro(mapped, null);
      } else {
        loadScenarioAndIntro(
          DEFAULT_SCENARIO,
          data.message ?? 'AI director is unavailable right now—loaded the handcrafted Tuesday instead.'
        );
      }
      setShowCustomModal(false);
    } catch {
      loadScenarioAndIntro(
        DEFAULT_SCENARIO,
        'Could not reach the AI scenario director, so we loaded the handcrafted Tuesday right away.'
      );
      setShowCustomModal(false);
    } finally {
      setGeneratingScenario(false);
    }
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 42%, #2c354c 0%, #191e2e 58%, #101420 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '32px 24px 40px',
      }}
    >
      {/* Sound toggle */}
      <div style={{ position: 'absolute', top: 22, right: 24, zIndex: 12 }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={toggleMute}
          style={{ padding: '8px 15px', fontSize: 12, letterSpacing: '0.03em' }}
        >
          {prefs.muted ? 'Sound Off' : 'Sound On'}
        </button>
      </div>

      {/* Editorial floating title above the diorama (no heavy opaque box!) */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: 'relative',
          zIndex: 8,
          textAlign: 'center',
          maxWidth: 720,
          marginTop: 6,
        }}
      >
        <div
          style={{
            fontSize: 11.5,
            textTransform: 'uppercase',
            letterSpacing: '0.2em',
            color: '#EACCA4',
            opacity: 0.9,
            marginBottom: 8,
          }}
        >
          8:00 AM — 10:00 PM · An Indie Day Simulator
        </div>

        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 'clamp(2.6rem, 6.2vw, 4.5rem)',
            lineHeight: 1.0,
            color: '#F8F1E5',
            letterSpacing: '-0.025em',
            textShadow: '0 8px 30px rgba(8, 10, 18, 0.55)',
          }}
        >
          Too Many Tomorrows
        </h1>

        <p
          style={{
            margin: '12px auto 0',
            fontSize: 'clamp(1rem, 1.9vw, 1.15rem)',
            color: 'rgba(248, 241, 229, 0.82)',
            fontStyle: 'italic',
          }}
        >
          You can do anything. Just not everything today.
        </p>
      </motion.header>

      {/* Center hero diorama — brightly lit and unobstructed */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: 'relative',
          zIndex: 4,
          width: 'min(920px, 96vw)',
          margin: '-12px 0 -26px',
          pointerEvents: 'none',
        }}
      >
        <IsometricBedroom
          game={game}
          selectedObject={null}
          interactive={false}
          silhouetteMode={false}
        />
      </motion.div>

      {/* Tactile action buttons anchored below the diorama */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        style={{
          position: 'relative',
          zIndex: 8,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 14,
        }}
      >
        <button type="button" className="btn-primary" onClick={startDefaultRun} style={{ minWidth: 168 }}>
          Play a day
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowCustomModal(true)}
          style={{ minWidth: 168 }}
        >
          Make it my day
        </button>
      </motion.div>

      {/* AI Personalization Modal */}
      <AnimatePresence>
        {showCustomModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-scenario-title"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(11, 14, 24, 0.72)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 40,
            }}
          >
            <motion.form
              onSubmit={handleGenerate}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              style={{
                width: '100%',
                maxWidth: 500,
                background: '#F5EDE0',
                color: '#241F1C',
                borderRadius: 24,
                padding: 28,
                boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
              }}
            >
              <h2
                id="custom-scenario-title"
                className="font-display"
                style={{ margin: '0 0 8px', fontSize: 26, color: '#171C2B' }}
              >
                Make it your day
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: 13.5, lineHeight: 1.5, color: '#5A5049' }}>
                Describe your real-life goals, deadlines, or temptations. Our AI scenario director
                turns it into a playable day using validated game rules.
              </p>

              <textarea
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                rows={4}
                maxLength={580}
                placeholder="Example: I'm a CS student finishing a React portfolio, have an algorithms quiz tomorrow, want to prep for an internship interview, and keep getting tempted by new AI courses..."
                style={{
                  width: '100%',
                  borderRadius: 14,
                  border: '1px solid rgba(36,31,28,0.22)',
                  background: '#FFFDF8',
                  padding: '12px 14px',
                  fontSize: 14,
                  lineHeight: 1.5,
                  color: '#171C2B',
                  resize: 'vertical',
                }}
              />

              {localError && (
                <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#A85452' }}>{localError}</p>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 18,
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ color: '#5A5049' }}
                  onClick={() => setShowCustomModal(false)}
                  disabled={isGeneratingScenario}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isGeneratingScenario}
                >
                  {isGeneratingScenario ? 'Shaping your day…' : 'Generate my day'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
};
