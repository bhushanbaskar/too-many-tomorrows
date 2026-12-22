import React from 'react';
import { motion } from 'motion/react';
import { formatTime } from '../../game/balance';
import type { OpportunityEvent } from '../../game/types';

interface EventCardProps {
  event: OpportunityEvent;
  currentMinute: number;
  onChoose: (choiceId: string) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, currentMinute, onChoose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-dialog-title"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(13, 17, 28, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 40,
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%',
          maxWidth: 500,
          background: '#F5EDE0',
          color: '#241F1C',
          borderRadius: 24,
          padding: '28px 28px 24px',
          boxShadow: '0 26px 70px rgba(8, 10, 18, 0.5)',
          border: '1px solid rgba(214, 161, 93, 0.5)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11.5,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#7D6A5B',
            marginBottom: 8,
          }}
        >
          <span>
            {event.channel === 'phone'
              ? 'Incoming message'
              : event.channel === 'note'
              ? 'Note at your door'
              : 'Desk update'}{' '}
            · {event.sender}
          </span>
          <span>{formatTime(currentMinute)}</span>
        </div>

        <h2
          id="event-dialog-title"
          className="font-display"
          style={{ margin: '0 0 10px', fontSize: 27, lineHeight: 1.15, color: '#171C2B' }}
        >
          {event.title}
        </h2>

        <p style={{ margin: '0 0 20px', fontSize: 14.5, lineHeight: 1.6, color: '#453B34' }}>
          {event.narrative}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice.id)}
              style={{
                textAlign: 'left',
                padding: '12px 15px',
                borderRadius: 14,
                border: '1px solid rgba(36, 31, 28, 0.16)',
                background: '#FFF9F0',
                color: '#171C2B',
                transition: 'border-color 160ms ease, transform 140ms ease, background 160ms ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#C98F4A';
                e.currentTarget.style.background = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(36, 31, 28, 0.16)';
                e.currentTarget.style.background = '#FFF9F0';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{choice.label}</span>
                {choice.timeCostMinutes > 0 && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#A85452' }}>
                    −{choice.timeCostMinutes}m
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: '#5A5049', marginTop: 3 }}>{choice.summary}</div>
              <div style={{ fontSize: 11.5, color: '#7D6A5B', marginTop: 4, fontStyle: 'italic' }}>
                {choice.consequenceHint}
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
};
