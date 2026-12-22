import { DAY_END_MINUTE, DAY_START_MINUTE, clamp } from '../../game/balance';

export interface RoomLightingPalette {
  backdropTop: string;
  backdropMid: string;
  backdropBottom: string;
  wallCap: string;
  wallLeft: string;
  wallRight: string;
  wallOuterLeft: string;
  wallOuterRight: string;
  floorTop: string;
  floorPlankAlt: string;
  floorShadow: string;
  slabLeft: string;
  slabRight: string;
  windowSkyTop: string;
  windowSkyBottom: string;
  cityTint: string;
  sunMoonX: number;
  sunMoonY: number;
  isNight: boolean;
  isBurnoutMood: boolean;
  isSustainableNight: boolean;
  starOpacity: number;
  lightBeamColor: string;
  lightBeamOpacity: number;
  ambientOverlay: string;
  ambientOpacity: number;
  lampCoreColor: string;
  lampHaloColor: string;
  lampHaloOpacity: number;
  phaseLabel: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface Stop {
  t: number;
  backdropTop: string;
  backdropMid: string;
  backdropBottom: string;
  wallCap: string;
  wallLeft: string;
  wallRight: string;
  wallOuterLeft: string;
  wallOuterRight: string;
  floorTop: string;
  floorPlankAlt: string;
  floorShadow: string;
  slabLeft: string;
  slabRight: string;
  windowSkyTop: string;
  windowSkyBottom: string;
  cityTint: string;
  lightBeamColor: string;
  lightBeamOpacity: number;
  ambientOverlay: string;
  ambientOpacity: number;
  starOpacity: number;
}

const STOPS: Stop[] = [
  // 0.0 -> 8:00 AM Possibility: bright, airy, sunlit cream diorama (inspired by 8 AM reference)
  {
    t: 0,
    backdropTop: '#262f42',
    backdropMid: '#1f2738',
    backdropBottom: '#161b29',
    wallCap: '#FAF2E6',
    wallLeft: '#F3E8D8',
    wallRight: '#E5D5BF',
    wallOuterLeft: '#D6C2AA',
    wallOuterRight: '#C4AF96',
    floorTop: '#C99E72',
    floorPlankAlt: '#BC8F63',
    floorShadow: '#9A6F49',
    slabLeft: '#7B5A3E',
    slabRight: '#5E422C',
    windowSkyTop: '#8DC0D9',
    windowSkyBottom: '#FCE4BC',
    cityTint: '#C8B8A8',
    lightBeamColor: '#FFF0C9',
    lightBeamOpacity: 0.34,
    ambientOverlay: '#FFF2DC',
    ambientOpacity: 0.03,
    starOpacity: 0,
  },
  // 0.38 -> 1:20 PM Afternoon: crisp warm daylight
  {
    t: 0.38,
    backdropTop: '#232c3e',
    backdropMid: '#1c2333',
    backdropBottom: '#141926',
    wallCap: '#F5ECE0',
    wallLeft: '#EDE0CE',
    wallRight: '#DCCBB4',
    wallOuterLeft: '#CAB69E',
    wallOuterRight: '#B8A28A',
    floorTop: '#BE9165',
    floorPlankAlt: '#B08256',
    floorShadow: '#8B623D',
    slabLeft: '#6E4E34',
    slabRight: '#523824',
    windowSkyTop: '#76A9C7',
    windowSkyBottom: '#E7EFEA',
    cityTint: '#B2BBC4',
    lightBeamColor: '#FFF4DC',
    lightBeamOpacity: 0.28,
    ambientOverlay: '#FFFFFF',
    ambientOpacity: 0.01,
    starOpacity: 0,
  },
  // 0.72 -> 6:00 PM Evening: warm terracotta sunset glow
  {
    t: 0.72,
    backdropTop: '#2a2236',
    backdropMid: '#1f1c2e',
    backdropBottom: '#141624',
    wallCap: '#D9B69B',
    wallLeft: '#C79F85',
    wallRight: '#AD826B',
    wallOuterLeft: '#8B6554',
    wallOuterRight: '#725144',
    floorTop: '#8E6247',
    floorPlankAlt: '#7F553C',
    floorShadow: '#5C3C2A',
    slabLeft: '#462F22',
    slabRight: '#332118',
    windowSkyTop: '#4B4C7A',
    windowSkyBottom: '#E0926E',
    cityTint: '#654F64',
    lightBeamColor: '#F5AD73',
    lightBeamOpacity: 0.27,
    ambientOverlay: '#D67C56',
    ambientOpacity: 0.11,
    starOpacity: 0.28,
  },
  // 1.0 -> 10:00 PM Sustainable Dreamy Indigo Night (inspired by 10 PM Sustainable reference)
  {
    t: 1,
    backdropTop: '#1A1C35',
    backdropMid: '#14172C',
    backdropBottom: '#0E1020',
    wallCap: '#8F8FC2',
    wallLeft: '#646694',
    wallRight: '#4F517B',
    wallOuterLeft: '#3E3F64',
    wallOuterRight: '#313252',
    floorTop: '#564762',
    floorPlankAlt: '#4A3C56',
    floorShadow: '#342A3E',
    slabLeft: '#262033',
    slabRight: '#1C1726',
    windowSkyTop: '#161B3A',
    windowSkyBottom: '#343A6B',
    cityTint: '#25294C',
    lightBeamColor: '#B8C4F2',
    lightBeamOpacity: 0.14,
    ambientOverlay: '#252748',
    ambientOpacity: 0.18,
    starOpacity: 1,
  },
];

export function getRoomLighting(
  minute: number,
  stress = 20,
  energy = 80
): RoomLightingPalette {
  const t = clamp((minute - DAY_START_MINUTE) / (DAY_END_MINUTE - DAY_START_MINUTE), 0, 1);

  let a = STOPS[0]!;
  let b = STOPS[STOPS.length - 1]!;
  for (let i = 0; i < STOPS.length - 1; i += 1) {
    if (t >= STOPS[i]!.t && t <= STOPS[i + 1]!.t) {
      a = STOPS[i]!;
      b = STOPS[i + 1]!;
      break;
    }
  }

  const localT = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  const isNight = minute >= 19 * 60 + 15;
  const isBurnoutMood = isNight && (stress >= 60 || energy <= 32);
  const isSustainableNight = isNight && !isBurnoutMood;

  const phaseLabel =
    minute < 12 * 60
      ? 'Morning'
      : minute < 17 * 60
      ? 'Afternoon'
      : minute < 20 * 60
      ? 'Evening'
      : 'Night';

  // Shift night lighting toward stark moody charcoal + dusty coral when burned out
  let wallCap = lerpColor(a.wallCap, b.wallCap, localT);
  let wallLeft = lerpColor(a.wallLeft, b.wallLeft, localT);
  let wallRight = lerpColor(a.wallRight, b.wallRight, localT);
  let wallOuterLeft = lerpColor(a.wallOuterLeft, b.wallOuterLeft, localT);
  let wallOuterRight = lerpColor(a.wallOuterRight, b.wallOuterRight, localT);
  let floorTop = lerpColor(a.floorTop, b.floorTop, localT);
  let floorPlankAlt = lerpColor(a.floorPlankAlt, b.floorPlankAlt, localT);
  let ambientOverlay = lerpColor(a.ambientOverlay, b.ambientOverlay, localT);
  let ambientOpacity = lerp(a.ambientOpacity, b.ambientOpacity, localT);
  let backdropTop = lerpColor(a.backdropTop, b.backdropTop, localT);
  let backdropMid = lerpColor(a.backdropMid, b.backdropMid, localT);
  let backdropBottom = lerpColor(a.backdropBottom, b.backdropBottom, localT);

  if (isBurnoutMood) {
    wallCap = '#3E3A3C';
    wallLeft = '#383436';
    wallRight = '#2C282A';
    wallOuterLeft = '#221F21';
    wallOuterRight = '#191618';
    floorTop = '#4E312F';
    floorPlankAlt = '#422826';
    ambientOverlay = '#CB5654';
    ambientOpacity = 0.14;
    backdropTop = '#18141A';
    backdropMid = '#131015';
    backdropBottom = '#0B090D';
  }

  return {
    backdropTop,
    backdropMid,
    backdropBottom,
    wallCap,
    wallLeft,
    wallRight,
    wallOuterLeft,
    wallOuterRight,
    floorTop,
    floorPlankAlt,
    floorShadow: lerpColor(a.floorShadow, b.floorShadow, localT),
    slabLeft: lerpColor(a.slabLeft, b.slabLeft, localT),
    slabRight: lerpColor(a.slabRight, b.slabRight, localT),
    windowSkyTop: lerpColor(a.windowSkyTop, b.windowSkyTop, localT),
    windowSkyBottom: lerpColor(a.windowSkyBottom, b.windowSkyBottom, localT),
    cityTint: lerpColor(a.cityTint, b.cityTint, localT),
    sunMoonX: lerp(330, 415, t),
    sunMoonY: lerp(215, 165, Math.sin(t * Math.PI)),
    isNight,
    isBurnoutMood,
    isSustainableNight,
    starOpacity: lerp(a.starOpacity, b.starOpacity, localT),
    lightBeamColor: lerpColor(a.lightBeamColor, b.lightBeamColor, localT),
    lightBeamOpacity: lerp(a.lightBeamOpacity, b.lightBeamOpacity, localT),
    ambientOverlay,
    ambientOpacity,
    lampCoreColor: isBurnoutMood ? '#FFCFA0' : '#FFF3CC',
    lampHaloColor: isBurnoutMood ? '#E07A5F' : '#F2C174',
    lampHaloOpacity: isNight ? 0.56 : 0.2,
    phaseLabel,
  };
}
