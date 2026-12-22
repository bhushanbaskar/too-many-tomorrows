import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IsometricBedroom } from '../components/room/IsometricBedroom';
import { getRoomLighting } from '../components/room/roomLighting';
import { CompactHUD } from '../components/hud/CompactHUD';
import { ActionPanel } from '../components/hud/ActionPanel';
import { EventCard } from '../components/events/EventCard';
import { useGameStore } from '../store/gameStore';

export const GameScreen: React.FC = () => {
  const {
    game,
    selectedObject,
    prefs,
    selectObject,
    performAction,
    chooseEventOption,
    performPlanOperation,
    toggleDeskLamp,
    endDayEarly,
    toggleMute,
  } = useGameStore();

  const lighting = getRoomLighting(game.currentMinute, game.stress, game.energy);
  const activeEvent = game.activeEventId
    ? game.events.find((e) => e.id === game.activeEventId) ?? null
    : null;

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        background: `radial-gradient(circle at 46% 42%, ${lighting.backdropTop} 0%, ${lighting.backdropMid} 56%, ${lighting.backdropBottom} 100%)`,
        transition: 'background 1100ms ease',
        overflow: 'hidden',
      }}
    >
      <CompactHUD
        game={game}
        muted={prefs.muted}
        onToggleMute={toggleMute}
        onEndEarly={endDayEarly}
      />

      {/* Full-viewport interactive isometric diorama */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          padding: '62px 18px 18px',
          paddingRight: selectedObject ? 330 : 18,
          transition: 'padding-right 300ms ease',
        }}
      >
        <div style={{ width: '100%', maxWidth: 1020 }}>
          <IsometricBedroom
            game={game}
            selectedObject={selectedObject}
            onSelectObject={(obj) => selectObject(obj)}
            interactive
          />
        </div>

        {/* Diegetic floating micro-feedback toast */}
        <AnimatePresence mode="wait">
          {game.lastFeedback && !activeEvent && (
            <motion.div
              key={game.lastFeedback.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28 }}
              style={{
                position: 'fixed',
                left: 20,
                bottom: 20,
                maxWidth: 320,
                padding: '12px 16px',
                borderRadius: 18,
                background: 'rgba(23, 28, 43, 0.84)',
                backdropFilter: 'blur(10px)',
                border:
                  game.lastFeedback.tone === 'milestone'
                    ? '1px solid #89A99A'
                    : game.lastFeedback.tone === 'warning'
                    ? '1px solid #CB7775'
                    : '1px solid rgba(234, 204, 164, 0.28)',
                boxShadow: '0 12px 32px rgba(8,10,18,0.35)',
                pointerEvents: 'none',
                zIndex: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5, color: '#F8F1E5' }}>
                  {game.lastFeedback.headline}
                </span>
                {game.lastFeedback.deltaTag && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#D6A15D' }}>
                    {game.lastFeedback.deltaTag}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(248,241,229,0.78)', marginTop: 3, lineHeight: 1.4 }}>
                {game.lastFeedback.subline}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quiet room prompt if panel closed */}
        {!selectedObject && (
          <div
            style={{
              position: 'fixed',
              bottom: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              fontSize: 12,
              letterSpacing: '0.02em',
              color: 'rgba(248,241,229,0.76)',
              background: 'rgba(23,28,43,0.68)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(234,204,164,0.2)',
              padding: '7px 16px',
              borderRadius: 999,
              zIndex: 15,
            }}
          >
            Tap any object in the room to spend time
          </div>
        )}
      </div>

      {/* Warm editorial contextual action panel */}
      <AnimatePresence>
        {selectedObject && (
          <ActionPanel
            game={game}
            selectedObject={selectedObject}
            onAction={performAction}
            onPlanOp={performPlanOperation}
            onToggleLamp={toggleDeskLamp}
            onClose={() => selectObject(null)}
          />
        )}
      </AnimatePresence>

      {/* Opportunity / dilemma event overlay */}
      {activeEvent && (
        <EventCard
          event={activeEvent}
          currentMinute={game.currentMinute}
          onChoose={chooseEventOption}
        />
      )}
    </main>
  );
};
