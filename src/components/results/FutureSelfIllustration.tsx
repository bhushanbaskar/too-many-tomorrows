import React from 'react';
import type { Ending } from '../../game/types';

interface FutureSelfIllustrationProps {
  ending: Ending;
}

export const FutureSelfIllustration: React.FC<FutureSelfIllustrationProps> = ({ ending }) => {
  const mood = ending.futureSelfMood;
  const bgTop =
    mood === 'exhausted'
      ? '#32252D'
      : mood === 'hollow'
      ? '#262C3D'
      : mood === 'scattered'
      ? '#332C26'
      : '#263834';
  const bgBottom =
    mood === 'exhausted'
      ? '#5C393B'
      : mood === 'hollow'
      ? '#4E505C'
      : mood === 'scattered'
      ? '#6E5840'
      : '#89A99A';

  const sunY = mood === 'calm' || mood === 'rested' ? 92 : 128;

  return (
    <svg
      viewBox="0 0 380 230"
      role="img"
      aria-label={`Illustration of your future self: ${ending.title}`}
      style={{
        width: '100%',
        maxWidth: 380,
        height: 'auto',
        borderRadius: 20,
        display: 'block',
        boxShadow: '0 16px 40px rgba(8,10,18,0.34)',
      }}
    >
      <defs>
        <linearGradient id="fsSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="100%" stopColor={bgBottom} />
        </linearGradient>
      </defs>

      <rect width="380" height="230" fill="url(#fsSky)" />

      {/* Tomorrow morning sun */}
      <circle cx="290" cy={sunY} r="34" fill="#F5EDE0" opacity={mood === 'calm' || mood === 'rested' ? 0.9 : 0.45} />
      <circle cx="290" cy={sunY} r="54" fill="#EACCA4" opacity="0.16" />

      {/* Window silhouette */}
      <rect x="210" y="28" width="136" height="122" rx="6" fill="none" stroke="rgba(245,237,224,0.35)" strokeWidth="4" />
      <line x1="278" y1="28" x2="278" y2="150" stroke="rgba(245,237,224,0.28)" strokeWidth="3" />
      <line x1="210" y1="89" x2="346" y2="89" stroke="rgba(245,237,224,0.28)" strokeWidth="3" />

      {/* Floor horizon */}
      <rect x="0" y="168" width="380" height="62" fill="#1A1E2B" />

      {/* Mug of warm tea/coffee */}
      <rect x="170" y="160" width="18" height="18" rx="3" fill="#EACCA4" />
      <path d="M188,164 Q195,164 195,169 Q195,174 188,174" fill="none" stroke="#EACCA4" strokeWidth="2.5" />
      {(mood === 'calm' || mood === 'rested') && (
        <path d="M175,155 Q172,147 177,140 M182,155 Q186,147 181,140" fill="none" stroke="#F5EDE0" strokeWidth="1.8" opacity="0.65" strokeLinecap="round" />
      )}

      {/* Scattered papers if hollow/scattered/exhausted */}
      {(mood === 'scattered' || mood === 'hollow') && (
        <g opacity="0.82">
          <polygon points="48,184 78,176 92,190 62,198" fill="#EACCA4" />
          <polygon points="220,186 254,178 266,192 232,200" fill="#F5EDE0" />
          <polygon points="274,192 308,184 316,198 282,205" fill="#D6A15D" />
        </g>
      )}

      {/* Future Self figure */}
      <g transform="translate(115, 168)">
        {/* Seated legs */}
        <path d="M-16,10 L18,12 L24,34" stroke="#2C3449" strokeWidth="14" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* Torso posture reflects mood */}
        <g transform={mood === 'exhausted' ? 'rotate(16 0 0)' : mood === 'hollow' ? 'rotate(8 0 0)' : 'rotate(-2 0 0)'}>
          <path d="M-22,8 Q-18,-48 6,-52 Q24,-46 22,8 Z" fill="#EACCA4" />
          {/* Head */}
          <circle cx="4" cy="-68" r="20" fill="#E6B89A" />
          {/* Hair */}
          <path d="M-16,-70 Q-16,-94 8,-92 Q26,-88 24,-66 Q12,-76 -2,-70 Z" fill="#221D1D" />
          {/* Eyes / expression */}
          {mood === 'calm' || mood === 'rested' ? (
            <path d="M8,-66 Q13,-62 18,-66" fill="none" stroke="#221D1D" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <line x1="8" y1="-65" x2="17" y2="-65" stroke="#221D1D" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </g>
      </g>

      {/* Small plant blooming if sustainable */}
      {mood === 'calm' && (
        <g transform="translate(328, 168)">
          <rect x="-12" y="-14" width="24" height="18" rx="3" fill="#CB7775" />
          <path d="M0,-14 Q-12,-34 -20,-42 Q-4,-40 0,-22" fill="#89A99A" />
          <path d="M0,-14 Q14,-34 22,-42 Q6,-40 0,-22" fill="#A5C3B5" />
        </g>
      )}
    </svg>
  );
};
