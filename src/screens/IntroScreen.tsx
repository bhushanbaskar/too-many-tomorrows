import React from 'react';
import { motion } from 'motion/react';
import { formatTime } from '../game/balance';
import { useGameStore } from '../store/gameStore';

export const IntroScreen: React.FC = () => {
  const { game, aiNotice, togglePriorityChoice, enterGame, setScreen } = useGameStore();

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at 30% 25%, #2b354b 0%, #171c2b 65%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%',
          maxWidth: 680,
          background: 'rgba(245, 237, 224, 0.96)',
          color: '#241F1C',
          borderRadius: 28,
          padding: '34px 34px 28px',
          boxShadow: '0 26px 70px rgba(8, 10, 18, 0.45)',
        }}
      >
        {aiNotice && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(214, 161, 93, 0.2)',
              border: '1px solid rgba(214, 161, 93, 0.45)',
              fontSize: 12.5,
              color: '#5A401E',
            }}
          >
            {aiNotice}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11.5,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color: '#7D6A5B',
            marginBottom: 8,
          }}
        >
          <span>{game.scenario.source === 'gemini' ? 'Custom AI Scenario' : 'Default Scenario'}</span>
          <span>8:00 AM</span>
        </div>

        <h1 className="font-display" style={{ margin: '0 0 10px', fontSize: 34, color: '#171C2B' }}>
          {game.scenario.title}
        </h1>

        <p style={{ margin: '0 0 22px', fontSize: 15, lineHeight: 1.6, color: '#453B34' }}>
          {game.scenario.intro}
        </p>

        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: '#5D7E6F',
              marginBottom: 10,
            }}
          >
            Pick 1 or 2 priorities that truly matter today
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {game.commitments.map((c) => {
              const selected = game.chosenPriorityIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => togglePriorityChoice(c.id)}
                  style={{
                    textAlign: 'left',
                    padding: '14px 16px',
                    borderRadius: 16,
                    border: selected ? '2px solid #5D7E6F' : '1px solid rgba(36,31,28,0.16)',
                    background: selected ? 'rgba(137, 169, 154, 0.18)' : '#FFFDF8',
                    color: '#171C2B',
                    transition: 'border-color 150ms ease, background 150ms ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>
                      {selected ? '★ ' : ''}
                      {c.title}
                    </span>
                    <span style={{ fontSize: 11.5, color: '#7D6A5B' }}>
                      Due {formatTime(c.deadlineMinute)}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#5A5049', marginTop: 4 }}>{c.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        <p style={{ margin: '0 0 22px', fontSize: 12.5, lineHeight: 1.5, color: '#6E5F53' }}>
          Click objects in your bedroom to spend time: <strong>Laptop</strong> for deep work,{' '}
          <strong>Books</strong> for tutorials &amp; study, <strong>Phone</strong> for pings,{' '}
          <strong>Bed &amp; Plant</strong> to recharge, and <strong>Calendar</strong> to say no.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="btn-ghost"
            style={{ color: '#5A5049' }}
            onClick={() => setScreen('title')}
          >
            ← Back
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn-ghost"
              style={{ color: '#5A5049' }}
              onClick={enterGame}
            >
              Skip intro
            </button>
            <button type="button" className="btn-primary" onClick={enterGame}>
              Start the day
            </button>
          </div>
        </div>
      </motion.section>
    </main>
  );
};
