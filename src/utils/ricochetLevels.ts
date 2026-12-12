import { RicochetRelicDef, RicochetRelicId, RicochetSubMode } from '../types/game';
import { hashDateString, mulberry32 } from './pieces';

export const VAULT_WIDTH = 720;
export const VAULT_HEIGHT = 820;

export type PegKind = 'brass' | 'prism' | 'emerald';

export interface VaultPeg {
  id: string;
  x: number;
  y: number;
  r: number;
  kind: PegKind;
  hit: boolean;
  hitFlash: number;
  cleared: boolean;
}

export interface VaultSectorDef {
  sector: number;
  name: string;
  shots: number;
  targetScore: number;
  pegs: VaultPeg[];
}

export const RICOCHET_RELICS: RicochetRelicDef[] = [
  {
    id: 'brass_magnet',
    name: 'Bucket Magnet',
    shortRule: '+30% Bucket Width',
    description: 'Widens the bottom catcher bucket by 30% and gently pulls falling orbs toward it.',
    accent: 'emerald',
  },
  {
    id: 'twin_orb',
    name: 'Twin Prism',
    shortRule: '2 Orbs on 1st Shot',
    description: 'Firing your opening shot of every sector launches two kinetic orbs at a slight spread.',
    accent: 'amber',
  },
  {
    id: 'long_sight',
    name: 'Architect Sight',
    shortRule: 'Extended Aim Bounce',
    description: 'Extends the cannon laser guide to show your rebound trajectory after the first impact.',
    accent: 'cobalt',
  },
  {
    id: 'fever_spark',
    name: 'Fever Multiplier',
    shortRule: '+180 per Prism Core',
    description: 'Every shattered diamond Prism Core awards +180 extra points multiplied by your combo.',
    accent: 'amber',
  },
  {
    id: 'heavy_brass',
    name: 'Brass Shockwave',
    shortRule: 'Splash every 4th hit',
    description: 'Every 4th peg struck in a single shot emits a radial shockwave that tags nearby pegs.',
    accent: 'coral',
  },
  {
    id: 'extra_ball',
    name: 'Reserve Magazine',
    shortRule: '+2 Shots per Sector',
    description: 'Begin every new sector with +2 extra kinetic orbs in your prism cannon.',
    accent: 'emerald',
  },
  {
    id: 'wall_bounce',
    name: 'Kinetic Rails',
    shortRule: '+40 & Combo on Wall',
    description: 'Rebounding off the vault side rails adds +40 points and boosts your shot multiplier.',
    accent: 'cobalt',
  },
  {
    id: 'emerald_core',
    name: 'Emerald Salvage',
    shortRule: '+250 per Leftover Orb',
    description: 'Unspent orbs at the end of a cleared sector convert into +250 bonus points each.',
    accent: 'emerald',
  },
];

export function rollRicochetRelics(owned: RicochetRelicId[], seed: number): RicochetRelicDef[] {
  const available = RICOCHET_RELICS.filter((r) => !owned.includes(r.id));
  const pool = available.length > 0 ? [...available] : [...RICOCHET_RELICS];
  const rand = mulberry32(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

const EXPEDITION_NAMES = [
  'Brass Entry',
  'Twin Arcs',
  'Diamond Vault',
  'Pendulum Gate',
  'Crossfire Lattice',
  'Prism Crown',
  'Hourglass Chamber',
  'Sentinel Rings',
  'Solar Core',
  'Grand Architect Vault',
];

function createPegListFromPattern(
  sector: number,
  subMode: RicochetSubMode,
  seed: number
): VaultPeg[] {
  const rand = mulberry32(seed + sector * 7919);
  const pegs: VaultPeg[] = [];
  const patternIdx =
    subMode === 'EXPEDITION' ? (sector - 1) % 10 : Math.floor(rand() * 10);

  const addPeg = (x: number, y: number, r = 16, kind: PegKind = 'brass') => {
    if (x < 68 || x > VAULT_WIDTH - 68 || y < 175 || y > 670) return;
    for (const p of pegs) {
      if (Math.hypot(p.x - x, p.y - y) < p.r + r + 14) return;
    }
    pegs.push({
      id: `peg_${sector}_${pegs.length}`,
      x: Math.round(x),
      y: Math.round(y),
      r,
      kind,
      hit: false,
      hitFlash: 0,
      cleared: false,
    });
  };

  if (patternIdx === 0) {
    // Heart / Arc Chamber (mirrors the iconic double-arc vault)
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.15 + (i / 7) * 0.7);
      addPeg(360 + Math.cos(a) * 230, 290 + Math.sin(a) * 180, 16, 'brass');
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.2 + (i / 5) * 0.6);
      addPeg(360 + Math.cos(a) * 135, 340 + Math.sin(a) * 120, 15, 'brass');
    }
    for (let c = -2; c <= 2; c++) {
      addPeg(360 + c * 92, 560 + Math.abs(c) * 18, 16, c === 0 ? 'emerald' : 'brass');
    }
  } else if (patternIdx === 1) {
    // Twin Circles
    const centers = [
      { cx: 215, cy: 360 },
      { cx: 505, cy: 360 },
    ];
    for (const { cx, cy } of centers) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addPeg(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95, 16, 'brass');
      }
      addPeg(cx, cy, 18, 'emerald');
    }
    for (let c = -2; c <= 2; c++) {
      addPeg(360 + c * 105, 575, 16, 'brass');
    }
  } else if (patternIdx === 2) {
    // Diamond Lattice
    for (let r = 0; r < 5; r++) {
      const cols = r <= 2 ? r + 3 : 7 - r;
      const y = 240 + r * 86;
      for (let c = 0; c < cols; c++) {
        const x = 360 + (c - (cols - 1) / 2) * 86;
        addPeg(x, y, 16, (r + c) % 4 === 0 ? 'emerald' : 'brass');
      }
    }
  } else if (patternIdx === 3) {
    // Staggered Honeycomb
    for (let r = 0; r < 5; r++) {
      const cols = r % 2 === 0 ? 6 : 5;
      const y = 235 + r * 84;
      for (let c = 0; c < cols; c++) {
        const x = 360 + (c - (cols - 1) / 2) * 96;
        addPeg(x, y, 16, 'brass');
      }
    }
  } else if (patternIdx === 4) {
    // X-Crossfire
    for (let i = -3; i <= 3; i++) {
      addPeg(360 + i * 74, 420 + i * 62, 16, 'brass');
      addPeg(360 + i * 74, 420 - i * 62, 16, 'brass');
    }
    addPeg(160, 420, 17, 'emerald');
    addPeg(560, 420, 17, 'emerald');
  } else if (patternIdx === 5) {
    // Prism Crown
    for (let i = 0; i < 9; i++) {
      const x = 120 + i * 60;
      const y = 260 + (i % 2 === 0 ? 0 : 48);
      addPeg(x, y, 16, 'brass');
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.12 + (i / 6) * 0.76);
      addPeg(360 + Math.cos(a) * 210, 460 + Math.sin(a) * 140, 16, i === 3 ? 'emerald' : 'brass');
    }
  } else if (patternIdx === 6) {
    // Hourglass Chamber
    for (let r = 0; r < 5; r++) {
      const half = r === 2 ? 1 : r === 1 || r === 3 ? 2 : 3;
      const y = 240 + r * 86;
      for (let c = -half; c <= half; c++) {
        addPeg(360 + c * 82, y, 16, c === 0 && r === 2 ? 'emerald' : 'brass');
      }
    }
  } else if (patternIdx === 7) {
    // Concentric Sentinel Rings
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addPeg(360 + Math.cos(a) * 195, 415 + Math.sin(a) * 175, 16, 'brass');
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      addPeg(360 + Math.cos(a) * 95, 415 + Math.sin(a) * 85, 16, i % 2 === 0 ? 'emerald' : 'brass');
    }
  } else if (patternIdx === 8) {
    // Twin Columns & Center Cascade
    for (let r = 0; r < 5; r++) {
      addPeg(135, 240 + r * 88, 17, 'brass');
      addPeg(585, 240 + r * 88, 17, 'brass');
      addPeg(235 + (r % 2) * 35, 260 + r * 84, 15, 'brass');
      addPeg(485 - (r % 2) * 35, 260 + r * 84, 15, 'brass');
    }
    addPeg(360, 320, 17, 'emerald');
    addPeg(360, 480, 17, 'emerald');
  } else {
    // Grand Vault Spiral
    for (let i = 0; i < 20; i++) {
      const angle = i * 0.68;
      const dist = 62 + i * 10.5;
      addPeg(360 + Math.cos(angle) * dist, 420 + Math.sin(angle) * (dist * 0.85), 16, 'brass');
    }
  }

  // Assign diamond Prism Cores (must shatter all Prism Cores to clear the sector!)
  const prismCount = Math.min(
    pegs.length - 4,
    Math.min(13, 6 + Math.floor((sector - 1) * 0.8))
  );
  const indices = pegs.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  for (let i = 0; i < prismCount; i++) {
    pegs[indices[i]].kind = 'prism';
    pegs[indices[i]].r = 17;
  }

  return pegs;
}

export function buildVaultSector(
  sector: number,
  subMode: RicochetSubMode,
  dateKey: string,
  endlessSeed: number
): VaultSectorDef {
  const seed =
    subMode === 'EXPEDITION'
      ? 20261209 + sector * 313
      : subMode === 'DAILY'
        ? hashDateString(dateKey) + sector * 997
        : endlessSeed + sector * 1453;

  const pegs = createPegListFromPattern(sector, subMode, seed);
  const shots = subMode === 'EXPEDITION' ? Math.max(8, 11 - Math.floor((sector - 1) / 4)) : 10;
  const targetScore = 900 + (sector - 1) * 350;
  const name =
    subMode === 'EXPEDITION'
      ? EXPEDITION_NAMES[(sector - 1) % EXPEDITION_NAMES.length]
      : subMode === 'DAILY'
        ? `Daily Sector ${sector}`
        : `Cascade Vault ${sector}`;

  return {
    sector,
    name,
    shots,
    targetScore,
    pegs,
  };
}
