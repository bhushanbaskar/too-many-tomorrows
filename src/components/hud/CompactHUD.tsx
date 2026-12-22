import React from 'react';
import { DAY_END_MINUTE, DAY_START_MINUTE, formatTime, getDayPhase } from '../../game/balance';
import type { GameState } from '../../game/types';

interface CompactHUDProps {
  game: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onEndEarly: () => void;
}

export const CompactHUD: React.FC<CompactHUDProps> = ({
  game,
  muted,
  onToggleMute,
  onEndEarly,
}) => {
  const phase = getDayPhase(game.currentMinute);
  const dayPct = Math.max(
    0,
    Math.min(100, ((game.currentMinute - DAY_START_MINUTE) / (DAY_END_MINUTE - DAY_START_MINUTE)) * 100)
  );
  const completedCount = game.commitments.filter((c) => c.isCompleted).length;
  const activeCount = game.commitments.filter((c) => !c.isCompleted && !c.isDeclined).length;

  const pillMeter = (label: string, value: number, color: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 66 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 10,
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
          color: 'rgba(248,241,229,0.68)',
        }}
      >
        <span>{label}</span>
        <span style={{ color: '#F8F1E5', fontWeight: 700 }}>{Math.round(value)}</span>
      </div>
      <div
        style={{
          height: 4,
          borderRadius: 99,
          background: 'rgba(248,241,229,0.14)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.max(0, Math.min(100, value))}%`,
            borderRadius: 99,
            background: color,
            transition: 'width 320ms ease',
          }}
        />
      </div>
    </div>
  );

  return (
    <header
      style={{
        position: 'fixed',
        top: 16,
        left: 20,
        right: 20,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        pointerEvents: 'none',
        zIndex: 25,
      }}
    >
      {/* Floating Clock Pill (left) */}
      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '9px 18px',
          borderRadius: 999,
          background: 'rgba(23, 28, 43, 0.72)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(234, 204, 164, 0.24)',
          boxShadow: '0 8px 26px rgba(8, 10, 18, 0.28)',
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 99,
            background:
              phase === 'morning'
                ? '#F7D28E'
                : phase === 'afternoon'
                ? '#89A99A'
                : phase === 'evening'
                ? '#E08F6B'
                : '#A3A8E2',
            boxShadow: '0 0 10px currentColor',
          }}
        />
        <div>
          <div className="font-display" style={{ fontSize: 18, lineHeight: 1.05, color: '#F8F1E5' }}>
            {formatTime(game.currentMinute)}
          </div>
          <div
            style={{
              fontSize: 10,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: '#EACCA4',
            }}
          >
            {phase} · {Math.round(dayPct)}%
          </div>
        </div>
      </div>

      {/* Floating Vitals Pill (center) */}
      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '9px 20px',
          borderRadius: 999,
          background: 'rgba(23, 28, 43, 0.72)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(234, 204, 164, 0.22)',
          boxShadow: '0 8px 26px rgba(8, 10, 18, 0.28)',
          flexWrap: 'wrap',
        }}
      >
        {pillMeter('Energy', game.energy, game.energy < 35 ? '#CB7775' : '#89A99A')}
        {pillMeter('Focus', game.focus, '#D6A15D')}
        {pillMeter('Stress', game.stress, game.stress >= 65 ? '#CB7775' : '#EACCA4')}
        <div
          style={{
            paddingLeft: 12,
            borderLeft: '1px solid rgba(234, 204, 164, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: 9.5,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: 'rgba(248,241,229,0.62)',
            }}
          >
            Done
          </span>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: '#F8F1E5', lineHeight: 1.1 }}>
            {completedCount}/{completedCount + activeCount}
          </span>
        </div>
        {game.consecutiveFocusSessions >= 2 && (
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#171C2B',
              background: '#89A99A',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            Flow ×{game.consecutiveFocusSessions}
          </span>
        )}
      </div>

      {/* Floating Utilities Pill (right) */}
      <div
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '5px 8px',
          borderRadius: 999,
          background: 'rgba(23, 28, 43, 0.72)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(234, 204, 164, 0.22)',
          boxShadow: '0 8px 26px rgba(8, 10, 18, 0.28)',
        }}
      >
        <button
          type="button"
          className="btn-ghost"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          style={{ padding: '6px 9px' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {muted ? (
              <line x1="23" y1="9" x2="17" y2="15" />
            ) : (
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            )}
          </svg>
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={onEndEarly}
          style={{ fontSize: 12, color: '#EACCA4', padding: '6px 12px' }}
        >
          End day
        </button>
      </div>
    </header>
  );
};
