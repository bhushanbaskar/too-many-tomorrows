import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FutureSelfIllustration } from '../components/results/FutureSelfIllustration';
import { formatDuration, formatTime } from '../game/balance';
import { AIReflectionResponseSchema } from '../game/schemas';
import { useGameStore } from '../store/gameStore';

export const ResultsScreen: React.FC = () => {
  const { lastRunSummary, pastRuns, replayDay, setScreen } = useGameStore();
  const [aiReflection, setAiReflection] = useState<{ reflection: string; lesson: string } | null>(
    null
  );
  const [loadingReflection, setLoadingReflection] = useState(false);

  useEffect(() => {
    if (!lastRunSummary) return;
    let active = true;
    const fetchReflection = async () => {
      setLoadingReflection(true);
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 9000);
        const res = await fetch('/api/scenario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'reflection',
            runSummary: {
              scenarioTitle: lastRunSummary.scenarioTitle,
              endingTitle: lastRunSummary.ending.title,
              actualProgress: lastRunSummary.actualProgress,
              perceivedProductivity: lastRunSummary.perceivedProductivity,
              energy: lastRunSummary.energy,
              stress: lastRunSummary.stress,
              completedTitles: lastRunSummary.completedCommitments.map((c) => c.title),
              unfinishedTitles: lastRunSummary.unfinishedCommitments.map((c) => c.title),
              keyDecisions: lastRunSummary.keyDecisions.map((d) => ({
                eventTitle: d.eventTitle,
                choiceLabel: d.choiceLabel,
              })),
            },
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (!res.ok) return;
        const json = await res.json();
        const parsed = AIReflectionResponseSchema.safeParse(json);
        if (active && parsed.success) {
          setAiReflection(parsed.data);
        }
      } catch {
        // Silent deterministic fallback
      } finally {
        if (active) setLoadingReflection(false);
      }
    };
    fetchReflection();
    return () => {
      active = false;
    };
  }, [lastRunSummary]);

  if (!lastRunSummary) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <button type="button" className="btn-primary" onClick={() => setScreen('title')}>
          Return home
        </button>
      </main>
    );
  }

  const maxBar = Math.max(100, lastRunSummary.actualProgress, lastRunSummary.perceivedProductivity);
  const actualPct = Math.round((lastRunSummary.actualProgress / maxBar) * 100);
  const perceivedPct = Math.round((lastRunSummary.perceivedProductivity / maxBar) * 100);
  const gap = lastRunSummary.perceivedProductivity - lastRunSummary.actualProgress;

  const allocationEntries = Object.entries(lastRunSummary.timeAllocation).filter(([, m]) => m > 0);
  const totalAllocated = allocationEntries.reduce((acc, [, m]) => acc + m, 0) || 1;

  const labelMap: Record<string, string> = {
    deep_work: 'Deep Work',
    practice: 'Practice',
    watch_tutorial: 'Tutorials',
    check_phone: 'Phone',
    take_break: 'Breaks',
    eat_meal: 'Meals',
    exercise: 'Exercise',
    plan: 'Planning',
    events: 'Choices',
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #171c2b 0%, #242b3f 55%, #171c2b 100%)',
        padding: '36px 20px 60px',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: '100%', maxWidth: 820, display: 'flex', flexDirection: 'column', gap: 24 }}
      >
        {/* Top Tomorrow Morning Hero */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 28,
            alignItems: 'center',
            background: 'rgba(245, 237, 224, 0.96)',
            color: '#241F1C',
            borderRadius: 28,
            padding: 28,
            boxShadow: '0 24px 64px rgba(8,10,18,0.42)',
          }}
        >
          <FutureSelfIllustration ending={lastRunSummary.ending} />

          <div>
            <div
              style={{
                fontSize: 11.5,
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: '#7D6A5B',
                marginBottom: 8,
              }}
            >
              Tomorrow Morning · 8:00 AM
            </div>
            <h1
              className="font-display"
              style={{ margin: '0 0 8px', fontSize: 34, lineHeight: 1.08, color: '#171C2B' }}
            >
              {lastRunSummary.ending.title}
            </h1>
            <p style={{ margin: '0 0 12px', fontSize: 14.5, fontWeight: 600, color: '#4B4038' }}>
              {lastRunSummary.ending.subtitle}
            </p>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#5A5049' }}>
              {aiReflection?.reflection ?? lastRunSummary.ending.reflection}
            </p>
            {loadingReflection && !aiReflection && (
              <div style={{ fontSize: 11.5, color: '#8C7A6B', marginTop: 8 }}>
                Listening to your future self…
              </div>
            )}
          </div>
        </section>

        {/* THE REVEAL: Perceived vs Actual Productivity */}
        <section
          style={{
            background: 'rgba(34, 41, 62, 0.85)',
            border: '1px solid rgba(234, 204, 164, 0.22)',
            borderRadius: 24,
            padding: 24,
          }}
        >
          <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: 22, color: '#F5EDE0' }}>
            What it felt like vs. what actually moved
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'rgba(245,237,224,0.74)' }}>
            {gap >= 15
              ? `Your day felt ${gap} points more productive than the real output left on your desk.`
              : gap <= -8
              ? 'You underestimated yourself—your quiet focus produced more real progress than it felt.'
              : 'Your inner gauge stayed remarkably honest with the work you actually finished.'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span style={{ color: '#EACCA4' }}>Perceived productivity (how busy it felt)</span>
                <strong style={{ color: '#F5EDE0' }}>{lastRunSummary.perceivedProductivity}</strong>
              </div>
              <div style={{ height: 12, borderRadius: 99, background: 'rgba(245,237,224,0.1)', overflow: 'hidden' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${perceivedPct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  style={{ height: '100%', background: '#D6A15D', borderRadius: 99 }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span style={{ color: '#89A99A' }}>Actual progress (finished, usable work)</span>
                <strong style={{ color: '#F5EDE0' }}>{lastRunSummary.actualProgress}</strong>
              </div>
              <div style={{ height: 12, borderRadius: 99, background: 'rgba(245,237,224,0.1)', overflow: 'hidden' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${actualPct}%` }}
                  transition={{ duration: 0.7, delay: 0.28 }}
                  style={{ height: '100%', background: '#89A99A', borderRadius: 99 }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Details grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 18,
          }}
        >
          {/* Commitments outcome */}
          <section
            style={{
              background: 'rgba(34, 41, 62, 0.72)',
              border: '1px solid rgba(234, 204, 164, 0.16)',
              borderRadius: 20,
              padding: 20,
            }}
          >
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 19, color: '#F5EDE0' }}>
              Left on your desk
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {lastRunSummary.completedCommitments.map((c, i) => (
                <li key={`done-${i}`} style={{ fontSize: 13, color: '#89A99A' }}>
                  ✓ {c.title} {c.isPriority ? '(priority)' : ''}
                </li>
              ))}
              {lastRunSummary.unfinishedCommitments.map((c, i) => (
                <li key={`todo-${i}`} style={{ fontSize: 13, color: c.missedDeadline ? '#CB7775' : 'rgba(245,237,224,0.75)' }}>
                  ○ {c.title} — {c.percent}% {c.missedDeadline ? '(past due)' : ''}
                </li>
              ))}
            </ul>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(234,204,164,0.12)', fontSize: 12, color: 'rgba(245,237,224,0.68)' }}>
              Energy left: <strong>{lastRunSummary.energy}</strong> · Stress: <strong>{lastRunSummary.stress}</strong> · Switches: <strong>{lastRunSummary.contextSwitches}</strong>
            </div>
          </section>

          {/* Time allocation */}
          <section
            style={{
              background: 'rgba(34, 41, 62, 0.72)',
              border: '1px solid rgba(234, 204, 164, 0.16)',
              borderRadius: 20,
              padding: 20,
            }}
          >
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 19, color: '#F5EDE0' }}>
              Where the hours went
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {allocationEntries
                .sort((a, b) => b[1] - a[1])
                .map(([key, mins]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                    <span style={{ width: 82, color: 'rgba(245,237,224,0.78)' }}>
                      {labelMap[key] ?? key}
                    </span>
                    <div style={{ flex: 1, height: 6, borderRadius: 99, background: 'rgba(245,237,224,0.1)' }}>
                      <div
                        style={{
                          width: `${Math.round((mins / totalAllocated) * 100)}%`,
                          height: '100%',
                          borderRadius: 99,
                          background: key === 'deep_work' || key === 'practice' ? '#89A99A' : key === 'watch_tutorial' ? '#D6A15D' : '#EACCA4',
                        }}
                      />
                    </div>
                    <span style={{ width: 44, textAlign: 'right', color: '#F5EDE0', fontWeight: 600 }}>
                      {formatDuration(mins)}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        </div>

        {/* Key decisions */}
        {lastRunSummary.keyDecisions.length > 0 && (
          <section
            style={{
              background: 'rgba(34, 41, 62, 0.72)',
              border: '1px solid rgba(234, 204, 164, 0.16)',
              borderRadius: 20,
              padding: 20,
            }}
          >
            <h3 className="font-display" style={{ margin: '0 0 10px', fontSize: 19, color: '#F5EDE0' }}>
              Moments that shaped tomorrow
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {lastRunSummary.keyDecisions.map((d, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: 12.5,
                    padding: '7px 12px',
                    borderRadius: 999,
                    background: 'rgba(234,204,164,0.1)',
                    border: '1px solid rgba(234,204,164,0.2)',
                    color: '#F5EDE0',
                  }}
                >
                  <span style={{ color: '#D6A15D', marginRight: 6 }}>{formatTime(d.minute)}</span>
                  {d.eventTitle}: <strong>{d.choiceLabel}</strong>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Actionable lesson + Replay */}
        <section
          style={{
            background: 'rgba(137, 169, 154, 0.14)',
            border: '1px solid rgba(137, 169, 154, 0.38)',
            borderRadius: 22,
            padding: 24,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div style={{ maxWidth: 520 }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#89A99A', marginBottom: 6 }}>
              One thing to carry into tomorrow
            </div>
            <p className="font-display" style={{ margin: 0, fontSize: 20, color: '#F5EDE0', lineHeight: 1.35 }}>
              {aiReflection?.lesson ?? lastRunSummary.lesson}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-secondary" onClick={() => setScreen('title')}>
              Title screen
            </button>
            <button type="button" className="btn-primary" onClick={replayDay}>
              Try tomorrow again
            </button>
          </div>
        </section>

        {pastRuns.length > 1 && (
          <div style={{ fontSize: 12, color: 'rgba(245,237,224,0.52)', textAlign: 'center' }}>
            Recent endings unlocked: {Array.from(new Set(pastRuns.map((r) => r.ending.title))).join(' · ')}
          </div>
        )}
      </motion.article>
    </main>
  );
};
