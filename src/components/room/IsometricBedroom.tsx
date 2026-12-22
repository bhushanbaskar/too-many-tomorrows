import React, { useMemo } from 'react';
import type { GameState, RoomObjectId } from '../../game/types';
import {
  iso,
  isoBox,
  isoFloorQuad,
  isoQuadOnLeftWall,
  isoQuadOnRightWall,
  pts,
} from './iso';
import { getRoomLighting } from './roomLighting';

interface IsometricBedroomProps {
  game: GameState;
  selectedObject: RoomObjectId | null;
  onSelectObject?: (obj: RoomObjectId) => void;
  interactive?: boolean;
  silhouetteMode?: boolean;
}

const OBJECT_LABELS: Record<RoomObjectId, string> = {
  bed: 'Bed · Rest & Break',
  desk: 'Desk · Practice',
  laptop: 'Laptop · Deep Work',
  phone: 'Phone · Check',
  books: 'Books · Tutorials',
  window: 'Window · Breathe',
  lamp: 'Lamp · Night Light',
  plant: 'Plant · Exercise',
  clock: 'Clock · Day Rhythm',
  calendar: 'Calendar · Plan',
};

const ROOM_U = 11;
const ROOM_V = 11;
const WALL_H = 7.4;
const WALL_THICK = 0.52;
const SLAB_THICK = 0.65;

export const IsometricBedroom: React.FC<IsometricBedroomProps> = ({
  game,
  selectedObject,
  onSelectObject,
  interactive = true,
  silhouetteMode = false,
}) => {
  const lighting = useMemo(
    () => getRoomLighting(game.currentMinute, game.stress, game.energy),
    [game.currentMinute, game.stress, game.energy]
  );

  // Environmental storytelling drivers
  const unfinishedCount = game.commitments.filter((c) => !c.isCompleted && !c.isDeclined).length;
  const acceptedExtra = game.commitments.filter((c) => !c.isCore && !c.isDeclined);
  const completedCount = game.commitments.filter((c) => c.isCompleted).length;
  const projectCommitment = game.commitments[0];
  const projectPct = projectCommitment
    ? Math.min(100, (projectCommitment.progress / Math.max(1, projectCommitment.requiredProgress)) * 100)
    : 0;

  const isLowEnergy = game.energy < 38;
  const isOvercommitted = game.stress >= 44 || unfinishedCount >= 4;
  const isHighClutter = game.stress >= 64 || acceptedExtra.length >= 2;
  const plantThriving = game.energy >= 58 && game.stress < 46;
  const plantDrooping = game.energy < 36 || game.stress >= 68;
  const showLampGlow = game.lampOn || lighting.isNight;
  const bookStackCount = Math.min(8, Math.max(2, unfinishedCount + 1));

  // Build isometric clock directly on the right wall plane (u = 0.04, center v = 4.6, z = 5.15)
  const clockU = 0.06;
  const clockVc = 4.6;
  const clockZc = 5.1;
  const clockR = 0.62;
  const clockRimPts = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 24; i += 1) {
      const ang = (i / 24) * Math.PI * 2;
      arr.push(iso(clockU, clockVc + Math.cos(ang) * clockR, clockZc + Math.sin(ang) * clockR));
    }
    return pts(arr);
  }, []);
  const clockFacePts = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 24; i += 1) {
      const ang = (i / 24) * Math.PI * 2;
      arr.push(
        iso(
          clockU + 0.02,
          clockVc + Math.cos(ang) * (clockR - 0.1),
          clockZc + Math.sin(ang) * (clockR - 0.1)
        )
      );
    }
    return pts(arr);
  }, []);

  const hourRad = (((game.currentMinute / 60) % 12) / 12) * Math.PI * 2;
  const minRad = ((game.currentMinute % 60) / 60) * Math.PI * 2;
  const clockCenter = iso(clockU + 0.04, clockVc, clockZc);
  const clockHourTip = iso(
    clockU + 0.04,
    clockVc + Math.sin(hourRad) * 0.28,
    clockZc + Math.cos(hourRad) * 0.28
  );
  const clockMinTip = iso(
    clockU + 0.04,
    clockVc + Math.sin(minRad) * 0.42,
    clockZc + Math.cos(minRad) * 0.42
  );

  // Architectural geometry helpers
  const bedBase = isoBox(5.1, 0.28, 0, 5.15, 3.1, 0.85);
  const headboard = isoBox(9.95, 0.22, 0, 0.36, 3.22, 2.35);
  const mattress = isoBox(5.2, 0.36, 0.82, 4.78, 2.94, 0.48);
  const duvet = isoBox(5.15, 0.32, 0.88, 3.25, 3.04, 0.56);
  const throwBlanket = isoBox(5.12, 0.3, 0.92, 1.05, 3.08, 0.6);
  const nightstand = isoBox(3.55, 0.35, 0, 1.25, 1.2, 1.15);

  const deskTop = isoBox(0.35, 4.7, 1.98, 2.2, 4.65, 0.22);
  const deskDrawer = isoBox(0.42, 7.85, 0, 2.02, 1.38, 1.98);
  const deskLeftLegA = isoBox(0.48, 4.82, 0, 0.22, 0.22, 1.98);
  const deskLeftLegB = isoBox(2.26, 4.82, 0, 0.22, 0.22, 1.98);

  const shelfUpper = isoBox(0.02, 0.6, 4.85, 0.72, 2.85, 0.14);
  const shelfLower = isoBox(0.02, 0.6, 3.7, 0.68, 2.55, 0.14);

  const laptopBase = isoBox(0.95, 5.9, 2.2, 1.05, 1.5, 0.08);
  const phoneSlab = isoBox(1.85, 8.2, 2.2, 0.45, 0.74, 0.05);

  const bookColors = ['#89A99A', '#CB7775', '#D6A15D', '#6B81A1', '#B89779', '#C98A69', '#739484', '#B56E6C'];

  const handleSelect = (id: RoomObjectId) => {
    if (!interactive || !onSelectObject) return;
    onSelectObject(id);
  };

  const ip = (id: RoomObjectId) =>
    interactive
      ? {
          role: 'button' as const,
          tabIndex: 0,
          'aria-label': OBJECT_LABELS[id],
          className: `room-interactive ${selectedObject === id ? 'is-selected' : ''}`,
          onClick: () => handleSelect(id),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSelect(id);
            }
          },
        }
      : {};

  // Backdrop stars for dreamy night atmosphere (like 10 PM Sustainable reference)
  const backdropStars = [
    { x: 96, y: 112, r: 2.2, d: '0s' },
    { x: 158, y: 210, r: 1.5, d: '1.2s' },
    { x: 224, y: 74, r: 1.8, d: '0.6s' },
    { x: 890, y: 88, r: 2.4, d: '1.9s' },
    { x: 978, y: 162, r: 1.6, d: '0.4s' },
    { x: 1020, y: 294, r: 2.0, d: '2.4s' },
    { x: 112, y: 382, r: 1.9, d: '1.4s' },
    { x: 1012, y: 468, r: 1.5, d: '0.9s' },
    { x: 192, y: 545, r: 1.8, d: '2.1s' },
    { x: 868, y: 562, r: 1.7, d: '1.6s' },
  ];

  const windowQuad = isoQuadOnLeftWall(3.2, 8.2, 2.7, 6.05, 0.01);
  const windowInnerTL = iso(8.12, 0.02, 5.95);
  const windowInnerTR = iso(3.28, 0.02, 5.95);
  const windowInnerBR = iso(3.28, 0.02, 2.8);
  const windowInnerBL = iso(8.12, 0.02, 2.8);

  const dustMotes = [
    { x: 350, y: 265, r: 2.1, d: '0s' },
    { x: 392, y: 300, r: 1.6, d: '1.6s' },
    { x: 438, y: 332, r: 2.3, d: '3.1s' },
    { x: 472, y: 368, r: 1.5, d: '4.4s' },
    { x: 525, y: 342, r: 1.9, d: '2.3s' },
    { x: 576, y: 380, r: 1.7, d: '5.0s' },
  ];

  // Center of rug near bed
  const rugCenter = iso(6.2, 5.6, 0.02);
  // Plant corner coordinates
  const plantPos = iso(2.0, 1.35, 0);
  // Character seat position
  const charSeat = iso(3.45, 6.65, 0);
  // Desk lamp head position
  const lampHead = iso(0.92, 5.12, 3.65);

  return (
    <svg
      viewBox="0 0 1100 690"
      role="img"
      aria-label="Interactive isometric bedroom diorama representing your day"
      style={{
        width: '100%',
        height: '100%',
        maxHeight: silhouetteMode ? '100vh' : 'calc(100vh - 96px)',
        display: 'block',
        userSelect: 'none',
      }}
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lighting.windowSkyTop} />
          <stop offset="100%" stopColor={lighting.windowSkyBottom} />
        </linearGradient>

        <linearGradient id="wallLeftGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lighting.wallLeft} />
          <stop offset="100%" stopColor={lighting.wallRight} />
        </linearGradient>

        <linearGradient id="wallRightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lighting.wallRight} />
          <stop offset="100%" stopColor={lighting.wallOuterRight} />
        </linearGradient>

        <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={lighting.lightBeamColor} stopOpacity={lighting.lightBeamOpacity} />
          <stop offset="100%" stopColor={lighting.lightBeamColor} stopOpacity="0" />
        </linearGradient>

        <radialGradient id="lampGlowGrad" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={lighting.lampCoreColor} stopOpacity={lighting.lampHaloOpacity} />
          <stop offset="52%" stopColor={lighting.lampHaloColor} stopOpacity={lighting.lampHaloOpacity * 0.42} />
          <stop offset="100%" stopColor={lighting.lampHaloColor} stopOpacity="0" />
        </radialGradient>

        <radialGradient id="dioramaShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#070910" stopOpacity="0.62" />
          <stop offset="68%" stopColor="#070910" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#070910" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="monitorGlowGrad" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor={lighting.isBurnoutMood ? '#E07A5F' : '#89A99A'} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#89A99A" stopOpacity="0" />
        </radialGradient>

        <clipPath id="winClip">
          <polygon points={pts([windowInnerTL, windowInnerTR, windowInnerBR, windowInnerBL])} />
        </clipPath>

        <filter id="glowSoft" x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="5.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Backdrop twinkling stars during evening/night (echoes 10 PM Sustainable reference) */}
      {lighting.starOpacity > 0.15 && !lighting.isBurnoutMood && (
        <g opacity={lighting.starOpacity * 0.85} pointerEvents="none">
          {backdropStars.map((s, idx) => (
            <circle
              key={idx}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#F5EDE0"
              className="anim-star"
              style={{ animationDelay: s.d }}
            />
          ))}
        </g>
      )}

      {/* Grounded contact shadow beneath the miniature diorama */}
      <ellipse cx="550" cy="614" rx="390" ry="62" fill="url(#dioramaShadow)" />

      {/* =================================================== */}
      {/* ARCHITECTURAL DIORAMA SHELL (Thick Cutaway Walls)   */}
      {/* =================================================== */}

      {/* Floor foundation slab */}
      <polygon
        points={pts([
          iso(ROOM_U, 0, 0),
          iso(ROOM_U, ROOM_V, 0),
          iso(ROOM_U, ROOM_V, -SLAB_THICK),
          iso(ROOM_U, 0, -SLAB_THICK),
        ])}
        fill={lighting.slabLeft}
      />
      <polygon
        points={pts([
          iso(0, ROOM_V, 0),
          iso(ROOM_U, ROOM_V, 0),
          iso(ROOM_U, ROOM_V, -SLAB_THICK),
          iso(0, ROOM_V, -SLAB_THICK),
        ])}
        fill={lighting.slabRight}
      />

      {/* Outer wall cutaway thickness (left end cap & right end cap) */}
      <polygon
        points={pts([
          iso(ROOM_U, -WALL_THICK, WALL_H),
          iso(ROOM_U, 0, WALL_H),
          iso(ROOM_U, 0, -SLAB_THICK),
          iso(ROOM_U, -WALL_THICK, -SLAB_THICK),
        ])}
        fill={lighting.wallOuterLeft}
      />
      <polygon
        points={pts([
          iso(-WALL_THICK, ROOM_V, WALL_H),
          iso(0, ROOM_V, WALL_H),
          iso(0, ROOM_V, -SLAB_THICK),
          iso(-WALL_THICK, ROOM_V, -SLAB_THICK),
        ])}
        fill={lighting.wallOuterRight}
      />

      {/* Top architectural wall caps (gives the Unpacking / miniature diorama feel!) */}
      <polygon
        points={pts([
          iso(-WALL_THICK, -WALL_THICK, WALL_H),
          iso(ROOM_U, -WALL_THICK, WALL_H),
          iso(ROOM_U, 0, WALL_H),
          iso(0, 0, WALL_H),
        ])}
        fill={lighting.wallCap}
      />
      <polygon
        points={pts([
          iso(-WALL_THICK, -WALL_THICK, WALL_H),
          iso(0, 0, WALL_H),
          iso(0, ROOM_V, WALL_H),
          iso(-WALL_THICK, ROOM_V, WALL_H),
        ])}
        fill={lighting.wallCap}
        opacity="0.93"
      />

      {/* Inner Left Wall */}
      <polygon
        points={isoQuadOnLeftWall(0, ROOM_U, 0, WALL_H)}
        fill="url(#wallLeftGrad)"
      />
      {/* Left Wall Baseboard */}
      <polygon
        points={isoQuadOnLeftWall(0, ROOM_U, 0, 0.42)}
        fill="rgba(52,38,28,0.22)"
      />

      {/* Inner Right Wall */}
      <polygon
        points={isoQuadOnRightWall(0, ROOM_V, 0, WALL_H)}
        fill="url(#wallRightGrad)"
      />
      {/* Right Wall Baseboard */}
      <polygon
        points={isoQuadOnRightWall(0, ROOM_V, 0, 0.42)}
        fill="rgba(38,28,22,0.28)"
      />

      {/* Subtle corner vertical seam shadow */}
      <line
        x1={iso(0, 0, 0).x}
        y1={iso(0, 0, 0).y}
        x2={iso(0, 0, WALL_H).x}
        y2={iso(0, 0, WALL_H).y}
        stroke="rgba(23,28,43,0.18)"
        strokeWidth="1.6"
      />

      {/* Inner Floor with alternating isometric wooden floorboards */}
      <g>
        <polygon points={isoFloorQuad(0, ROOM_U, 0, ROOM_V)} fill={lighting.floorTop} />
        {Array.from({ length: 11 }).map((_, idx) => (
          <polygon
            key={idx}
            points={isoFloorQuad(idx, idx + 1, 0, ROOM_V)}
            fill={idx % 2 === 0 ? lighting.floorTop : lighting.floorPlankAlt}
            stroke="rgba(38,24,16,0.14)"
            strokeWidth="0.7"
          />
        ))}
        {/* Cross plank joints for tactile realism */}
        <g stroke="rgba(38,24,16,0.12)" strokeWidth="0.7">
          <line x1={iso(1, 3.8).x} y1={iso(1, 3.8).y} x2={iso(2, 3.8).x} y2={iso(2, 3.8).y} />
          <line x1={iso(3, 6.2).x} y1={iso(3, 6.2).y} x2={iso(4, 6.2).x} y2={iso(4, 6.2).y} />
          <line x1={iso(5, 4.9).x} y1={iso(5, 4.9).y} x2={iso(6, 4.9).x} y2={iso(6, 4.9).y} />
          <line x1={iso(7, 7.6).x} y1={iso(7, 7.6).y} x2={iso(8, 7.6).x} y2={iso(8, 7.6).y} />
          <line x1={iso(9, 4.2).x} y1={iso(9, 4.2).y} x2={iso(10, 4.2).x} y2={iso(10, 4.2).y} />
        </g>
      </g>

      {/* Cozy Round Woven Rug (in center-left open floor, inspired by 10 PM Sustainable ref) */}
      <g opacity={silhouetteMode ? 0.65 : 0.96}>
        <ellipse cx={rugCenter.x} cy={rugCenter.y} rx="86" ry="43" fill="#CB7775" opacity="0.34" />
        <ellipse
          cx={rugCenter.x}
          cy={rugCenter.y}
          rx="74"
          ry="37"
          fill={lighting.isSustainableNight ? '#6E5A82' : '#89A99A'}
          opacity="0.56"
        />
        <ellipse
          cx={rugCenter.x}
          cy={rugCenter.y}
          rx="58"
          ry="29"
          fill="none"
          stroke="#F5EDE0"
          strokeWidth="1.8"
          strokeOpacity="0.45"
          strokeDasharray="6 5"
        />
      </g>

      {/* =================================================== */}
      {/* WINDOW (Left Wall — recessed with skyline & clouds) */}
      {/* =================================================== */}
      <g {...ip('window')}>
        {/* Deep wood window frame */}
        <polygon points={windowQuad} fill="#6A4D3B" />
        {/* Inner sky view */}
        <g clipPath="url(#winClip)">
          <polygon
            points={pts([windowInnerTL, windowInnerTR, windowInnerBR, windowInnerBL])}
            fill="url(#skyGrad)"
          />

          {/* Stars inside window at night */}
          {lighting.starOpacity > 0.1 && (
            <g opacity={lighting.starOpacity}>
              {[
                iso(7.2, 0.02, 5.2),
                iso(6.1, 0.02, 4.8),
                iso(4.8, 0.02, 5.35),
                iso(4.0, 0.02, 4.6),
                iso(5.4, 0.02, 4.2),
              ].map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={1.6}
                  fill="#F5EDE0"
                  className="anim-star"
                  style={{ animationDelay: `${i * 0.7}s` }}
                />
              ))}
            </g>
          )}

          {/* Soft sun or crescent moon */}
          <circle
            cx={lighting.sunMoonX}
            cy={lighting.sunMoonY}
            r={lighting.isNight ? 13 : 16}
            fill={lighting.isNight ? '#F7EFDF' : '#FFE4A8'}
            opacity="0.95"
          />
          {lighting.isNight && (
            <circle
              cx={lighting.sunMoonX + 6}
              cy={lighting.sunMoonY - 4}
              r={11}
              fill={lighting.windowSkyTop}
            />
          )}

          {/* Soft distant rooftops skyline */}
          <polygon
            points={pts([
              iso(8.2, 0.02, 2.75),
              iso(8.2, 0.02, 3.6),
              iso(7.0, 0.02, 3.6),
              iso(7.0, 0.02, 4.1),
              iso(5.9, 0.02, 4.1),
              iso(5.9, 0.02, 3.4),
              iso(4.8, 0.02, 3.4),
              iso(4.8, 0.02, 3.95),
              iso(3.2, 0.02, 3.95),
              iso(3.2, 0.02, 2.75),
            ])}
            fill={lighting.cityTint}
            opacity="0.58"
          />

          {/* Subtle rain streaks */}
          {[
            iso(7.4, 0.02, 5.7),
            iso(6.4, 0.02, 5.5),
            iso(5.4, 0.02, 5.8),
            iso(4.3, 0.02, 5.5),
          ].map((p, i) => (
            <line
              key={i}
              x1={p.x}
              y1={p.y}
              x2={p.x - 10}
              y2={p.y + 24}
              stroke="#DCE9EF"
              strokeWidth="1.2"
              strokeLinecap="round"
              className="anim-rain"
              style={{ animationDelay: `${i * 0.45}s` }}
            />
          ))}

          {/* Window mullions */}
          <line
            x1={iso(5.7, 0.02, 6.05).x}
            y1={iso(5.7, 0.02, 6.05).y}
            x2={iso(5.7, 0.02, 2.7).x}
            y2={iso(5.7, 0.02, 2.7).y}
            stroke="#5D4334"
            strokeWidth="4.5"
          />
          <line
            x1={iso(3.2, 0.02, 4.35).x}
            y1={iso(3.2, 0.02, 4.35).y}
            x2={iso(8.2, 0.02, 4.35).x}
            y2={iso(8.2, 0.02, 4.35).y}
            stroke="#5D4334"
            strokeWidth="4.5"
          />
        </g>

        {/* Window sill */}
        <polygon
          points={pts([
            iso(3.0, 0, 2.7),
            iso(8.4, 0, 2.7),
            iso(8.4, 0.34, 2.7),
            iso(3.0, 0.34, 2.7),
          ])}
          fill="#EFE0CB"
        />

        {/* Soft dusty coral curtains */}
        <polygon
          points={pts([
            iso(8.35, 0.05, 6.12),
            iso(7.45, 0.05, 6.12),
            iso(7.72, 0.14, 2.65),
            iso(8.48, 0.14, 2.65),
          ])}
          fill="#CB7775"
          opacity="0.72"
        />
        <polygon
          points={pts([
            iso(3.85, 0.05, 6.12),
            iso(3.02, 0.05, 6.12),
            iso(2.96, 0.14, 2.65),
            iso(3.55, 0.14, 2.65),
          ])}
          fill="#CB7775"
          opacity="0.62"
        />
      </g>

      {/* Sunlight / Moonlight shaft spilling across floor */}
      {!silhouetteMode && (
        <polygon
          points={pts([
            iso(8.1, 0.05, 2.7),
            iso(3.3, 0.05, 2.7),
            iso(3.6, 5.2, 0.02),
            iso(8.5, 5.2, 0.02),
          ])}
          fill="url(#beamGrad)"
          pointerEvents="none"
        />
      )}

      {/* =================================================== */}
      {/* RIGHT WALL: SHELVES, MOON POSTER, CLOCK, CORKBOARD  */}
      {/* =================================================== */}

      {/* Floating wooden shelves */}
      <g pointerEvents="none">
        <polygon points={shelfUpper.top} fill="#B78A62" />
        <polygon points={shelfUpper.right} fill="#825A3C" />
        <polygon points={shelfUpper.left} fill="#966A48" />
        {/* Tiny pastel books on upper shelf */}
        {(() => {
          const b1 = isoBox(0.12, 1.0, 4.99, 0.42, 0.22, 0.65);
          const b2 = isoBox(0.12, 1.24, 4.99, 0.42, 0.19, 0.54);
          const b3 = isoBox(0.12, 1.46, 4.99, 0.42, 0.24, 0.6);
          return (
            <>
              <polygon points={b1.top} fill="#89A99A" />
              <polygon points={b1.right} fill="#6C8C7D" />
              <polygon points={b2.top} fill="#CB7775" />
              <polygon points={b2.right} fill="#A95C5A" />
              <polygon points={b3.top} fill="#EACCA4" />
              <polygon points={b3.right} fill="#C9A87E" />
            </>
          );
        })()}
        {/* Trailing pothos plant on upper shelf (echoes 8 AM reference!) */}
        <circle cx={iso(0.35, 2.85, 5.22).x} cy={iso(0.35, 2.85, 5.22).y} r="9" fill="#EFE4D2" />
        <path
          d={`M${iso(0.35, 2.85, 5.25).x},${iso(0.35, 2.85, 5.25).y} q-12,18 -6,42 q8,-18 12,-34`}
          fill="#6E9481"
          className="anim-plant"
        />
        <path
          d={`M${iso(0.35, 2.85, 5.25).x},${iso(0.35, 2.85, 5.25).y} q12,12 10,34 q-9,-14 -14,-28`}
          fill="#89A99A"
          className="anim-plant"
        />

        {/* Lower shelf */}
        <polygon points={shelfLower.top} fill="#B78A62" />
        <polygon points={shelfLower.right} fill="#825A3C" />
        <polygon points={shelfLower.left} fill="#966A48" />
        {/* Tiny amber candle jar */}
        <ellipse cx={iso(0.35, 1.35, 3.92).x} cy={iso(0.35, 1.35, 3.92).y} rx="7" ry="10" fill="#EACCA4" />
      </g>

      {/* Framed Crescent Moon Poster (echoes 10 PM Sustainable reference!) */}
      <g pointerEvents="none">
        <polygon points={isoQuadOnRightWall(6.45, 7.85, 4.35, 6.25, 0.02)} fill="#3B3135" />
        <polygon points={isoQuadOnRightWall(6.58, 7.72, 4.5, 6.1, 0.04)} fill="#1D2240" />
        <circle cx={iso(0.05, 7.15, 5.35).x} cy={iso(0.05, 7.15, 5.35).y} r="13" fill="#EACCA4" />
        <circle cx={iso(0.05, 7.3, 5.45).x} cy={iso(0.05, 7.3, 5.45).y} r="11" fill="#1D2240" />
      </g>

      {/* True Isometric WALL CLOCK (flush on right wall plane!) */}
      <g {...ip('clock')}>
        <polygon points={clockRimPts} fill="#503D32" stroke="#EACCA4" strokeWidth="1.8" />
        <polygon points={clockFacePts} fill="#F8F1E5" />
        {/* Hands */}
        <line
          x1={clockCenter.x}
          y1={clockCenter.y}
          x2={clockHourTip.x}
          y2={clockHourTip.y}
          stroke="#171C2B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <line
          x1={clockCenter.x}
          y1={clockCenter.y}
          x2={clockMinTip.x}
          y2={clockMinTip.y}
          stroke="#CB7775"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx={clockCenter.x} cy={clockCenter.y} r="2.4" fill="#D6A15D" />
      </g>

      {/* CORKBOARD / CALENDAR (Flush on right wall, sticky notes grow with accepted tasks!) */}
      <g {...ip('calendar')}>
        <polygon points={isoQuadOnRightWall(8.2, 10.45, 3.65, 5.6, 0.02)} fill="#6B4A34" />
        <polygon points={isoQuadOnRightWall(8.34, 10.31, 3.8, 5.45, 0.04)} fill="#C9986B" />
        {/* Main mini calendar sheet */}
        <polygon points={isoQuadOnRightWall(8.5, 9.45, 4.15, 5.25, 0.06)} fill="#F8F1E5" />
        <polygon points={isoQuadOnRightWall(8.5, 9.45, 5.02, 5.25, 0.065)} fill="#CB7775" />
        {/* Extra sticky notes from accepted opportunities */}
        {acceptedExtra.slice(0, 4).map((c, idx) => {
          const v0 = 9.58 + (idx % 2) * 0.34;
          const z0 = 4.68 - Math.floor(idx / 2) * 0.52;
          return (
            <polygon
              key={c.id}
              points={isoQuadOnRightWall(v0, v0 + 0.3, z0, z0 + 0.38, 0.07)}
              fill={idx % 2 === 0 ? '#EACCA4' : '#89A99A'}
              stroke="rgba(23,28,43,0.18)"
              strokeWidth="0.6"
            />
          );
        })}
        {/* Completed check pip */}
        {completedCount > 0 && (
          <circle cx={iso(0.08, 8.95, 4.55).x} cy={iso(0.08, 8.95, 4.55).y} r="5.5" fill="#89A99A" />
        )}
      </g>

      {/* =================================================== */}
      {/* BED & NIGHTSTAND (Back-left under window)           */}
      {/* =================================================== */}
      <g pointerEvents="none">
        {/* Nightstand */}
        <polygon points={nightstand.top} fill="#B2845B" />
        <polygon points={nightstand.left} fill="#8C6342" />
        <polygon points={nightstand.right} fill="#704D32" />
        {/* Tiny teacup on nightstand */}
        <ellipse cx={iso(4.18, 0.95, 1.24).x} cy={iso(4.18, 0.95, 1.24).y} rx="6" ry="4" fill="#F5EDE0" />
      </g>

      <g {...ip('bed')}>
        {/* Ground shadow */}
        <polygon points={isoFloorQuad(4.9, 10.45, 0.25, 3.65, 0.01)} fill="rgba(18,12,10,0.22)" />
        {/* Headboard */}
        <polygon points={headboard.top} fill="#8C6342" />
        <polygon points={headboard.left} fill="#6E4B31" />
        <polygon points={headboard.right} fill="#5C3D27" />
        {/* Base frame */}
        <polygon points={bedBase.top} fill="#7D563B" />
        <polygon points={bedBase.left} fill="#5E3E29" />
        <polygon points={bedBase.right} fill="#4D3220" />
        {/* Cream mattress */}
        <polygon points={mattress.top} fill="#FAF4EA" />
        <polygon points={mattress.right} fill="#E6DBCA" />
        {/* Soft sage duvet (or lavender-tinted at sustainable night!) */}
        <polygon points={duvet.top} fill={lighting.isSustainableNight ? '#9C94C4' : '#89A99A'} />
        <polygon points={duvet.left} fill={lighting.isSustainableNight ? '#7E76A6' : '#739484'} />
        <polygon points={duvet.right} fill={lighting.isSustainableNight ? '#69628F' : '#618272'} />
        {/* Warm ochre throw */}
        <polygon points={throwBlanket.top} fill="#D6A15D" />
        <polygon points={throwBlanket.right} fill="#B88241" />
        {/* Layered fluffy pillows */}
        <ellipse
          cx={iso(9.1, 1.25, 1.48).x}
          cy={iso(9.1, 1.25, 1.48).y}
          rx="28"
          ry="14"
          fill="#FFFDF8"
          transform={`rotate(26 ${iso(9.1, 1.25, 1.48).x} ${iso(9.1, 1.25, 1.48).y})`}
        />
        <ellipse
          cx={iso(9.1, 2.38, 1.48).x}
          cy={iso(9.1, 2.38, 1.48).y}
          rx="26"
          ry="13"
          fill="#F2E7D8"
          transform={`rotate(26 ${iso(9.1, 2.38, 1.48).x} ${iso(9.1, 2.38, 1.48).y})`}
        />
        {/* Cozy accent cushion */}
        <ellipse
          cx={iso(8.45, 1.8, 1.62).x}
          cy={iso(8.45, 1.8, 1.62).y}
          rx="16"
          ry="10"
          fill="#EACCA4"
          transform={`rotate(12 ${iso(8.45, 1.8, 1.62).x} ${iso(8.45, 1.8, 1.62).y})`}
        />
      </g>

      {/* Breathing SLEEPING CAT (curls on the cozy rug, inspired by 10 PM Sustainable ref!) */}
      <g transform={`translate(${rugCenter.x + 12}, ${rugCenter.y + 4})`} pointerEvents="none">
        <g className="anim-cat">
          <ellipse cx="0" cy="4" rx="20" ry="11" fill="#C98A69" />
          <ellipse cx="-10" cy="0" rx="9" ry="8" fill="#C98A69" />
          {/* Tiny tabby stripes */}
          <path d="M-3,-2 L-1,5 M5,-3 L7,5 M11,-1 L12,4" stroke="#8C5338" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
          {/* Ears */}
          <polygon points="-16,-5 -13,-14 -8,-6" fill="#C98A69" />
          <polygon points="-10,-6 -6,-14 -3,-5" fill="#C98A69" />
          {/* Tail */}
          <path d="M15,5 Q26,3 20,12" stroke="#C98A69" strokeWidth="4.2" fill="none" strokeLinecap="round" />
        </g>
      </g>

      {/* =================================================== */}
      {/* CORNER PLANT (Responds to energy & stress!)         */}
      {/* =================================================== */}
      <g {...ip('plant')} transform={`translate(${plantPos.x}, ${plantPos.y})`}>
        <ellipse cx="0" cy="4" rx="24" ry="11" fill="rgba(16,12,10,0.22)" />
        {/* Terracotta pot */}
        <path d="M-20,-34 L20,-34 L15,2 Q0,10 -15,2 Z" fill="#C2745D" />
        <ellipse cx="0" cy="-34" rx="20" ry="8" fill="#D48870" />
        <ellipse cx="0" cy="-34" rx="16" ry="5.5" fill="#463228" />
        {/* Foliage */}
        <g
          className="anim-plant"
          style={{
            transform: plantDrooping ? 'scaleY(0.8) translateY(8px)' : 'scaleY(1)',
            opacity: plantDrooping ? 0.76 : 1,
          }}
        >
          <path d="M0,-35 Q-22,-72 -40,-84 Q-12,-82 0,-50" fill={plantThriving ? '#89A99A' : '#738274'} />
          <path d="M0,-35 Q24,-74 42,-86 Q14,-82 0,-50" fill={plantThriving ? '#A1C2B2' : '#7C8A7A'} />
          <path d="M0,-36 Q-4,-94 2,-114 Q16,-84 2,-40" fill={plantThriving ? '#6C9180' : '#657063'} />
          <path d="M-2,-42 Q-28,-56 -42,-48 Q-24,-68 -2,-54" fill="#6E8F7E" />
          {plantThriving && <circle cx="2" cy="-108" r="4.5" fill="#EACCA4" opacity="0.95" />}
        </g>
      </g>

      {/* =================================================== */}
      {/* WALNUT STUDY DESK, DRAWERS, LAPTOP, LAMP, PHONE     */}
      {/* =================================================== */}
      <g {...ip('desk')}>
        {/* Shadow beneath desk */}
        <polygon points={isoFloorQuad(0.3, 2.75, 4.65, 9.55, 0.01)} fill="rgba(16,12,10,0.28)" />
        {/* Legs */}
        <polygon points={deskLeftLegA.left} fill="#5C3D28" />
        <polygon points={deskLeftLegA.right} fill="#462E1E" />
        <polygon points={deskLeftLegB.left} fill="#5C3D28" />
        <polygon points={deskLeftLegB.right} fill="#462E1E" />
        {/* Right drawer cabinet */}
        <polygon points={deskDrawer.top} fill="#7B5338" />
        <polygon points={deskDrawer.left} fill="#6E4A32" />
        <polygon points={deskDrawer.right} fill="#523624" />
        {/* Brass drawer handles */}
        <line
          x1={iso(2.46, 8.2, 1.48).x}
          y1={iso(2.46, 8.2, 1.48).y}
          x2={iso(2.46, 8.85, 1.48).x}
          y2={iso(2.46, 8.85, 1.48).y}
          stroke="#D6A15D"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1={iso(2.46, 8.2, 0.78).x}
          y1={iso(2.46, 8.2, 0.78).y}
          x2={iso(2.46, 8.85, 0.78).x}
          y2={iso(2.46, 8.85, 0.78).y}
          stroke="#D6A15D"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Desktop */}
        <polygon points={deskTop.top} fill="#A3744F" />
        <polygon points={deskTop.left} fill="#7B5338" />
        <polygon points={deskTop.right} fill="#61402B" />
      </g>

      {/* DESK LAMP (warm volumetric glow at night!) */}
      <g {...ip('lamp')}>
        {showLampGlow && (
          <ellipse
            cx={iso(1.3, 6.1, 2.25).x}
            cy={iso(1.3, 6.1, 2.25).y}
            rx="128"
            ry="68"
            fill="url(#lampGlowGrad)"
            pointerEvents="none"
          />
        )}
        <ellipse cx={iso(0.85, 5.0, 2.24).x} cy={iso(0.85, 5.0, 2.24).y} rx="12" ry="6" fill="#3A2F2A" />
        <line
          x1={iso(0.85, 5.0, 2.25).x}
          y1={iso(0.85, 5.0, 2.25).y}
          x2={iso(0.75, 5.0, 3.25).x}
          y2={iso(0.75, 5.0, 3.25).y}
          stroke="#D6A15D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1={iso(0.75, 5.0, 3.25).x}
          y1={iso(0.75, 5.0, 3.25).y}
          x2={lampHead.x}
          y2={lampHead.y}
          stroke="#D6A15D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d={`M${lampHead.x - 14},${lampHead.y + 8} Q${lampHead.x + 2},${lampHead.y - 12} ${lampHead.x + 18},${lampHead.y + 8} Z`}
          fill={showLampGlow ? '#FFE7B5' : '#C99654'}
          stroke="#593F25"
          strokeWidth="1.4"
        />
        {showLampGlow && (
          <circle cx={lampHead.x + 2} cy={lampHead.y + 8} r="5.5" fill="#FFF9E0" filter="url(#glowSoft)" />
        )}
      </g>

      {/* LAPTOP (screen evolves with project progress!) */}
      <g {...ip('laptop')}>
        {lighting.isNight && (
          <ellipse
            cx={iso(1.6, 6.65, 2.3).x}
            cy={iso(1.6, 6.65, 2.3).y}
            rx="54"
            ry="28"
            fill="url(#monitorGlowGrad)"
            pointerEvents="none"
          />
        )}
        <polygon points={laptopBase.top} fill="#394154" />
        <polygon points={laptopBase.left} fill="#252B3B" />
        <polygon points={laptopBase.right} fill="#1E2330" />
        {/* Screen lid */}
        <polygon points={isoQuadOnRightWall(5.92, 7.38, 2.28, 3.45, 0.96)} fill="#222838" stroke="#4D5770" strokeWidth="1.4" />
        <polygon
          points={isoQuadOnRightWall(6.02, 7.28, 2.4, 3.33, 0.98)}
          fill={projectPct >= 100 ? '#89A99A' : projectPct >= 50 ? '#D6A15D' : '#58788E'}
        />
        {/* Evolving UI lines */}
        <line
          x1={iso(1.0, 6.12, 3.02).x}
          y1={iso(1.0, 6.12, 3.02).y}
          x2={iso(1.0, 6.12 + Math.min(0.98, 0.25 + projectPct * 0.007), 3.02).x}
          y2={iso(1.0, 6.12 + Math.min(0.98, 0.25 + projectPct * 0.007), 3.02).y}
          stroke="#F5EDE0"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1={iso(1.0, 6.12, 2.75).x}
          y1={iso(1.0, 6.12, 2.75).y}
          x2={iso(1.0, 6.12 + Math.min(0.82, 0.2 + projectPct * 0.006), 2.75).x}
          y2={iso(1.0, 6.12 + Math.min(0.82, 0.2 + projectPct * 0.006), 2.75).y}
          stroke="#F5EDE0"
          strokeOpacity="0.72"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* BOOKS & ASSIGNMENTS (Stack grows with unfinished work!) */}
      <g {...ip('books')}>
        {Array.from({ length: Math.min(4, bookStackCount) }).map((_, i) => {
          const b = isoBox(1.25 + (i % 2) * 0.08, 7.65, 2.2 + i * 0.16, 0.85, 0.62, 0.15);
          const color = bookColors[i % bookColors.length]!;
          return (
            <g key={i}>
              <polygon points={b.top} fill={color} />
              <polygon points={b.left} fill="#F5EDE0" />
              <polygon points={b.right} fill={color} opacity="0.82" />
            </g>
          );
        })}
        {/* Floor backlog stack appears during overcommitment */}
        {bookStackCount > 4 &&
          Array.from({ length: bookStackCount - 4 }).map((_, i) => {
            const b = isoBox(3.65, 8.9, i * 0.2, 1.05, 0.82, 0.18);
            const color = bookColors[(i + 4) % bookColors.length]!;
            return (
              <g key={`floor-bk-${i}`}>
                <polygon points={b.top} fill={color} />
                <polygon points={b.left} fill="#F5EDE0" />
                <polygon points={b.right} fill={color} opacity="0.78" />
              </g>
            );
          })}
      </g>

      {/* SMARTPHONE (with live notification count) */}
      <g {...ip('phone')}>
        <polygon points={phoneSlab.top} fill={game.pendingNotifications > 0 ? '#78A4BE' : '#2C3752'} stroke="#171C2B" strokeWidth="1.2" />
        {game.pendingNotifications > 0 && (
          <g className="anim-notif" transform={`translate(${iso(1.9, 8.6, 2.7).x}, ${iso(1.9, 8.6, 2.7).y})`}>
            <circle cx="0" cy="0" r="9.5" fill="#CB7775" />
            <text x="0" y="3.5" textAnchor="middle" fill="#F5EDE0" fontSize="10" fontWeight="700">
              {Math.min(9, game.pendingNotifications)}
            </text>
          </g>
        )}
      </g>

      {/* OVERCOMMITMENT CLUTTER LAYER (Loose floor papers & cooling mug!) */}
      {isOvercommitted && (
        <g pointerEvents="none" opacity="0.92">
          <polygon points={isoFloorQuad(4.8, 5.7, 7.6, 8.3, 0.03)} fill="#F5EDE0" />
          <polygon points={isoFloorQuad(6.2, 6.9, 8.5, 9.2, 0.03)} fill="#EACCA4" />
          {/* Coffee mug on desk */}
          <ellipse cx={iso(2.05, 5.35, 2.38).x} cy={iso(2.05, 5.35, 2.38).y} rx="6.5" ry="3.5" fill="#F5EDE0" />
          <path
            d={`M${iso(2.05, 5.35, 2.38).x - 6.5},${iso(2.05, 5.35, 2.38).y} v11 q6.5,4 13,0 v-11 z`}
            fill="#CB7775"
          />
        </g>
      )}
      {isHighClutter && (
        <g pointerEvents="none" opacity="0.9">
          <polygon points={isoFloorQuad(5.4, 6.1, 6.9, 7.5, 0.03)} fill="#F8F1E5" />
          <circle cx={iso(4.3, 7.4, 0.14).x} cy={iso(4.3, 7.4, 0.14).y} r="6.5" fill="#EACCA4" stroke="rgba(36,31,28,0.2)" />
          <circle cx={iso(6.8, 7.2, 0.14).x} cy={iso(6.8, 7.2, 0.14).y} r="6" fill="#F5EDE0" stroke="rgba(36,31,28,0.2)" />
        </g>
      )}

      {/* =================================================== */}
      {/* EXPRESSIVE INDIE PROTAGONIST (Chair + Posture)      */}
      {/* =================================================== */}
      <g transform={`translate(${charSeat.x}, ${charSeat.y})`} pointerEvents="none">
        <g className="anim-breath">
        {/* Swivel chair shadow */}
        <ellipse cx="0" cy="4" rx="22" ry="11" fill="rgba(16,12,10,0.26)" />
        {/* Chair base & stem */}
        <ellipse cx="0" cy="0" rx="18" ry="8" fill="#2A3040" />
        <rect x="-2.5" y="-20" width="5" height="20" fill="#1F2433" />
        {/* Soft rounded sage chair cushion */}
        <ellipse cx="0" cy="-22" rx="20" ry="10" fill="#7D9C8D" />
        <path d="M-20,-22 Q-20,-50 0,-52 Q20,-50 20,-22 Z" fill="#688778" />
        {/* Legs */}
        <path d="M-8,-18 L-24,-2 L-16,6" stroke="#2D354A" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8,-18 L-4,2 L6,8" stroke="#242B3D" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* Torso — slumps visibly when tired or stressed */}
        <g transform={isLowEnergy ? 'rotate(-14 0 -24)' : game.consecutiveFocusSessions >= 2 ? 'rotate(6 0 -24)' : ''}>
          {/* Cozy oversized cream hoodie */}
          <path d="M-15,-22 Q-14,-54 6,-56 Q20,-50 18,-22 Z" fill="#F0D8B8" />
          {/* Arms toward desk */}
          <path d="M-10,-46 L-28,-38" stroke="#F0D8B8" strokeWidth="8" strokeLinecap="round" />
          {/* Head */}
          <circle cx="5" cy="-68" r="14.5" fill="#E8B899" />
          {/* Stylish indie hair */}
          <path d="M-10,-70 Q-8,-87 9,-85 Q22,-82 20,-64 Q10,-74 -2,-68 Z" fill="#282120" />
          {/* Tiny headphones resting over hair */}
          <path d="M-6,-72 Q5,-88 16,-70" fill="none" stroke="#CB7775" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="-6" cy="-68" r="4" fill="#CB7775" />
          {/* Flow halo when deep momentum builds */}
          {game.consecutiveFocusSessions >= 2 && (
            <circle cx="5" cy="-68" r="24" fill="none" stroke="#89A99A" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.72" />
          )}
        </g>
        </g>
      </g>

      {/* Ambient floating dust motes */}
      {!silhouetteMode &&
        dustMotes.map((m, i) => (
          <circle
            key={i}
            cx={m.x}
            cy={m.y}
            r={m.r}
            fill="#FFF3D4"
            className="anim-dust"
            style={{ animationDelay: m.d }}
            pointerEvents="none"
          />
        ))}

      {/* Subtle room mood tint */}
      <polygon
        points={pts([
          iso(0, 0, WALL_H),
          iso(ROOM_U, 0, WALL_H),
          iso(ROOM_U, 0, 0),
          iso(ROOM_U, ROOM_V, 0),
          iso(0, ROOM_V, 0),
          iso(0, ROOM_V, WALL_H),
        ])}
        fill={lighting.ambientOverlay}
        opacity={lighting.ambientOpacity}
        pointerEvents="none"
      />

      {/* Crisp diegetic label pill */}
      {interactive && selectedObject && (
        <g transform="translate(550, 654)" pointerEvents="none">
          <rect
            x="-114"
            y="-16"
            width="228"
            height="32"
            rx="16"
            fill="rgba(23,28,43,0.9)"
            stroke="rgba(234,204,164,0.38)"
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fill="#F5EDE0"
            fontSize="12"
            fontWeight="600"
            letterSpacing="0.03em"
          >
            {OBJECT_LABELS[selectedObject]}
          </text>
        </g>
      )}
    </svg>
  );
};
