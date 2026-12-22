import React from 'react';
import { motion } from 'motion/react';
import { ACTION_CATALOG, getWorkableCommitments } from '../../game/actions';
import { formatTime } from '../../game/balance';
import type { GameState, PlayerAction, RoomObjectId } from '../../game/types';

interface ActionPanelProps {
  game: GameState;
  selectedObject: RoomObjectId | null;
  onAction: (action: PlayerAction) => void;
  onPlanOp: (op: 'prioritize' | 'defer' | 'decline' | 'focus_reset', id?: string) => void;
  onToggleLamp: () => void;
  onClose: () => void;
}

const OBJECT_CONTEXT: Record<
  RoomObjectId,
  {
    title: string;
    subtitle: string;
    primaryActions: Array<
      | 'deep_work'
      | 'watch_tutorial'
      | 'practice'
      | 'check_phone'
      | 'take_break'
      | 'eat_meal'
      | 'exercise'
      | 'plan'
    >;
  }
> = {
  laptop: {
    title: 'Laptop',
    subtitle: 'Where real things get built, one uninterrupted hour at a time.',
    primaryActions: ['deep_work', 'practice', 'watch_tutorial'],
  },
  desk: {
    title: 'Study Desk',
    subtitle: 'Turn notes into finished work, or step back to see the whole day.',
    primaryActions: ['practice', 'deep_work', 'plan'],
  },
  books: {
    title: 'Books & Stack',
    subtitle: 'Unfinished obligations stack up here until you finish or let go.',
    primaryActions: ['deep_work', 'watch_tutorial', 'practice'],
  },
  phone: {
    title: 'Smartphone',
    subtitle:
      'A quick scroll feels harmless—and occasionally drops something new on your desk.',
    primaryActions: ['check_phone', 'plan'],
  },
  bed: {
    title: 'Bed & Cat',
    subtitle: 'Pause the noise. Rested attention beats exhausted effort.',
    primaryActions: ['take_break', 'eat_meal'],
  },
  window: {
    title: 'Window',
    subtitle: 'Watch the weather drift by and reset your shoulders.',
    primaryActions: ['take_break', 'exercise'],
  },
  plant: {
    title: 'Plant & Mat',
    subtitle: 'Move your body, drink water, and keep tomorrow strong.',
    primaryActions: ['exercise', 'eat_meal', 'take_break'],
  },
  calendar: {
    title: 'Calendar',
    subtitle: 'Every yes costs hours. Decide honestly what stays today.',
    primaryActions: ['plan'],
  },
  clock: {
    title: 'Wall Clock',
    subtitle: 'The day ends at 10:00 PM. You cannot spend an hour twice.',
    primaryActions: ['plan', 'take_break'],
  },
  lamp: {
    title: 'Desk Lamp',
    subtitle: 'Soft light for late hours—toggle it whenever you like.',
    primaryActions: ['deep_work', 'take_break'],
  },
};

export const ActionPanel: React.FC<ActionPanelProps> = ({
  game,
  selectedObject,
  onAction,
  onPlanOp,
  onToggleLamp,
  onClose,
}) => {
  const objectId: RoomObjectId = selectedObject ?? 'laptop';
  const context = OBJECT_CONTEXT[objectId];
  const workable = getWorkableCommitments(game);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string>(
    game.currentTaskId ?? workable[0]?.id ?? ''
  );

  React.useEffect(() => {
    if (workable.length > 0 && !workable.some((c) => c.id === selectedTaskId)) {
      setSelectedTaskId(workable[0]!.id);
    }
  }, [workable, selectedTaskId]);

  const showTaskSelector =
    context.primaryActions.includes('deep_work') || context.primaryActions.includes('practice');

  return (
    <motion.aside
      key={objectId}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="game-layout-panel"
      aria-label={`${context.title} actions`}
      style={{
        position: 'fixed',
        right: 20,
        top: 86,
        width: 298,
        maxHeight: 'calc(100vh - 110px)',
        overflowY: 'auto',
        background: '#F6EFE3',
        color: '#241F1C',
        border: '1px solid rgba(214, 161, 93, 0.5)',
        borderRadius: 22,
        padding: 18,
        boxShadow: '0 22px 54px rgba(8, 10, 18, 0.38)',
        zIndex: 22,
        display: 'flex',
        flexDirection: 'column',
        gap: 13,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#171C2B' }}>
            {context.title}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 12.2, lineHeight: 1.45, color: '#5A5049' }}>
            {context.subtitle}
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={onClose}
          aria-label="Close panel"
          style={{ padding: '3px 8px', fontSize: 18, color: '#5A5049' }}
        >
          ×
        </button>
      </div>

      {objectId === 'lamp' && (
        <button
          type="button"
          onClick={onToggleLamp}
          style={{
            width: '100%',
            padding: '9px 14px',
            borderRadius: 12,
            border: '1px solid rgba(36,31,28,0.18)',
            background: '#FFFDF8',
            color: '#171C2B',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {game.lampOn ? 'Turn lamp off' : 'Turn lamp on'}
        </button>
      )}

      {/* Commitment selector */}
      {showTaskSelector && workable.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#7D6A5B' }}>
            Focus on
          </div>
          {workable.map((c) => {
            const pct = Math.min(100, Math.round((c.progress / Math.max(1, c.requiredProgress)) * 100));
            const active = selectedTaskId === c.id;
            const overdue = game.currentMinute >= c.deadlineMinute;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedTaskId(c.id)}
                style={{
                  textAlign: 'left',
                  padding: '8px 11px',
                  borderRadius: 12,
                  border: active ? '1.8px solid #5D7E6F' : '1px solid rgba(36,31,28,0.14)',
                  background: active ? 'rgba(137, 169, 154, 0.2)' : '#FFFDF8',
                  color: '#171C2B',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {c.isPriorityChosen ? '★ ' : ''}
                    {c.shortLabel}
                  </span>
                  <span style={{ fontSize: 11, color: overdue ? '#A85452' : '#7D6A5B', fontWeight: 600 }}>
                    {overdue ? 'Past due' : formatTime(c.deadlineMinute)}
                  </span>
                </div>
                <div style={{ height: 4, borderRadius: 99, background: 'rgba(36,31,28,0.1)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: c.isPriorityChosen ? '#5D7E6F' : '#C98F4A',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Primary actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#7D6A5B' }}>
          Spend time
        </div>
        {context.primaryActions.map((type) => {
          const meta = ACTION_CATALOG[type];
          const disabled = meta.requiresTask && workable.length === 0;
          return (
            <button
              key={type}
              type="button"
              disabled={disabled}
              onClick={() =>
                onAction({
                  type,
                  targetCommitmentId: meta.requiresTask ? selectedTaskId : undefined,
                })
              }
              style={{
                textAlign: 'left',
                padding: '10px 13px',
                borderRadius: 14,
                border: '1px solid rgba(36,31,28,0.14)',
                background: disabled ? 'rgba(36,31,28,0.05)' : '#FFFDF8',
                color: disabled ? 'rgba(36,31,28,0.4)' : '#171C2B',
                opacity: disabled ? 0.65 : 1,
                transition: 'transform 140ms ease, border-color 140ms ease, background 140ms ease',
                boxShadow: disabled ? 'none' : '0 2px 8px rgba(36,31,28,0.06)',
              }}
              onMouseEnter={(e) => {
                if (!disabled) {
                  e.currentTarget.style.borderColor = '#C98F4A';
                  e.currentTarget.style.background = '#FFFFFF';
                }
              }}
              onMouseLeave={(e) => {
                if (!disabled) {
                  e.currentTarget.style.borderColor = 'rgba(36,31,28,0.14)';
                  e.currentTarget.style.background = '#FFFDF8';
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13.5, fontWeight: 700 }}>{meta.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#9C6B2E' }}>{meta.duration}m</span>
              </div>
              <div style={{ fontSize: 11.4, color: '#5A5049', marginTop: 3, lineHeight: 1.38 }}>
                {meta.description}
              </div>
              {type === 'watch_tutorial' && game.knowledge > 20 && (
                <div style={{ fontSize: 10.8, color: '#4E7262', fontWeight: 600, marginTop: 4 }}>
                  {Math.round(game.knowledge)} notes ready to practice
                </div>
              )}
              {type === 'eat_meal' && (
                <div style={{ fontSize: 10.8, color: '#8C6233', fontWeight: 600, marginTop: 4 }}>
                  Meals today: {game.mealsEaten} / 3
                </div>
              )}
            </button>
          );
        })}

        {objectId === 'phone' && (
          <button
            type="button"
            onClick={() => onAction({ type: 'check_phone', durationMinutes: 30 })}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 12,
              border: '1px dashed rgba(36,31,28,0.22)',
              background: 'transparent',
              color: '#5A5049',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Longer scroll (30m)
          </button>
        )}
      </div>

      {/* Free planning controls */}
      {(objectId === 'calendar' || objectId === 'clock') && (
        <div style={{ borderTop: '1px solid rgba(36,31,28,0.12)', paddingTop: 11, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#5D7E6F' }}>
            Lighten your plate (free)
          </div>
          {game.commitments
            .filter((c) => !c.isCompleted && !c.isDeclined)
            .map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: '#241F1C',
                  background: '#FFFDF8',
                  padding: '6px 9px',
                  borderRadius: 10,
                  border: '1px solid rgba(36,31,28,0.1)',
                }}
              >
                <span style={{ opacity: c.isDeferred ? 0.55 : 1, fontWeight: 600 }}>
                  {c.shortLabel}
                  {c.isDeferred ? ' (later)' : ''}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {c.isDeferred ? (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '2px 7px', fontSize: 11, color: '#4E7262', fontWeight: 700 }}
                      onClick={() => onPlanOp('prioritize', c.id)}
                    >
                      Restore
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '2px 7px', fontSize: 11, color: '#8C6233', fontWeight: 700 }}
                      onClick={() => onPlanOp('defer', c.id)}
                    >
                      Later
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '2px 7px', fontSize: 11, color: '#A85452', fontWeight: 700 }}
                    onClick={() => onPlanOp('decline', c.id)}
                  >
                    Drop
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </motion.aside>
  );
};
