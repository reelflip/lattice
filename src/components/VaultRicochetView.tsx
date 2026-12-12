import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Compass,
  Crosshair,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PlayerStats,
  RicochetRelicDef,
  RicochetRelicId,
  RicochetSubMode,
} from '../types/game';
import { getTodayKey } from '../utils/boardEngine';
import {
  buildVaultSector,
  RICOCHET_RELICS,
  rollRicochetRelics,
  VAULT_HEIGHT,
  VAULT_WIDTH,
  VaultPeg,
} from '../utils/ricochetLevels';
import { copyShareText, formatRicochetShareText } from '../utils/shareResults';
import { sound } from '../utils/sound';

interface VaultRicochetViewProps {
  initialSubMode: RicochetSubMode;
  stats: PlayerStats;
  onToggleMute: () => void;
  onReturnMenu: () => void;
  onRecordProgress: (payload: {
    subMode: RicochetSubMode;
    runScore: number;
    shotScore: number;
    sectorReached: number;
    expeditionWon: boolean;
    dailyCompleted: boolean;
  }) => void;
}

interface OrbEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  trail: { x: number; y: number }[];
  stuckTimer: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

const CANNON_X = VAULT_WIDTH / 2;
const CANNON_Y = 54;
const RAIL_LEFT = 28;
const RAIL_RIGHT = VAULT_WIDTH - 28;
const RAIL_TOP = 28;
const GRAVITY = 560;
const LAUNCH_SPEED = 780;

function drawHexBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  // Shadow recess
  ctx.beginPath();
  ctx.arc(0, 1.5, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();

  // Hex head
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#F5CE87');
  g.addColorStop(0.5, '#C4812B');
  g.addColorStop(1, '#5C3810');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#FCE6B4';
  ctx.stroke();

  // Center pin
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#3B250A';
  ctx.fill();
  ctx.restore();
}

function createVaultBackdrop(dpr: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.round(VAULT_WIDTH * dpr);
  off.height = Math.round(VAULT_HEIGHT * dpr);
  const ctx = off.getContext('2d');
  if (!ctx) return off;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Outer brass housing base
  ctx.fillStyle = '#090D14';
  ctx.fillRect(0, 0, VAULT_WIDTH, VAULT_HEIGHT);

  const innerW = RAIL_RIGHT - RAIL_LEFT;
  const innerH = VAULT_HEIGHT - RAIL_TOP - 10;

  // Stepped brushed-brass outer bezel frame
  const brassGrad = ctx.createLinearGradient(0, 0, VAULT_WIDTH, VAULT_HEIGHT);
  brassGrad.addColorStop(0, '#784C18');
  brassGrad.addColorStop(0.28, '#C98A36');
  brassGrad.addColorStop(0.52, '#E9BF74');
  brassGrad.addColorStop(0.76, '#A86E24');
  brassGrad.addColorStop(1, '#58350E');

  ctx.save();
  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.roundRect(6, 6, VAULT_WIDTH - 12, VAULT_HEIGHT - 12, 18);
  ctx.fill();

  // Inner dark recessed lip
  ctx.fillStyle = '#111722';
  ctx.beginPath();
  ctx.roundRect(RAIL_LEFT - 8, RAIL_TOP - 8, innerW + 16, innerH + 10, 12);
  ctx.fill();

  // Dark cleft slate chamber surface
  const slateGrad = ctx.createRadialGradient(
    VAULT_WIDTH / 2,
    270,
    40,
    VAULT_WIDTH / 2,
    VAULT_HEIGHT / 2,
    520
  );
  slateGrad.addColorStop(0, '#1C2536');
  slateGrad.addColorStop(0.55, '#131A26');
  slateGrad.addColorStop(1, '#0B1018');
  ctx.fillStyle = slateGrad;
  ctx.beginPath();
  ctx.roundRect(RAIL_LEFT, RAIL_TOP, innerW, innerH, 8);
  ctx.fill();
  ctx.clip();

  // Deterministic slate mineral grain & stone striations
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const sx = RAIL_LEFT + rand() * innerW;
    const sy = RAIL_TOP + rand() * innerH;
    const sw = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(sx, sy, sw, 1 + rand() * 1.5);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.018)';
  ctx.lineWidth = 1;
  for (let y = 80; y < VAULT_HEIGHT - 40; y += 54) {
    ctx.beginPath();
    ctx.moveTo(RAIL_LEFT, y + rand() * 8);
    ctx.bezierCurveTo(
      VAULT_WIDTH * 0.35,
      y - 10 + rand() * 20,
      VAULT_WIDTH * 0.65,
      y - 10 + rand() * 20,
      RAIL_RIGHT,
      y + rand() * 8
    );
    ctx.stroke();
  }

  // Engraved inlaid gold sacred vault geometry
  ctx.strokeStyle = 'rgba(217, 138, 43, 0.14)';
  ctx.lineWidth = 1.4;
  // Concentric vault rings centered in the arena
  const cx = VAULT_WIDTH / 2;
  const cy = 415;
  [92, 175, 268].forEach((rad) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  });
  // Engraved diamond frame
  ctx.beginPath();
  ctx.moveTo(cx, 120);
  ctx.lineTo(RAIL_RIGHT - 42, cy);
  ctx.lineTo(cx, VAULT_HEIGHT - 108);
  ctx.lineTo(RAIL_LEFT + 42, cy);
  ctx.closePath();
  ctx.stroke();

  // Radiating cannon calibration arcs
  ctx.strokeStyle = 'rgba(217, 138, 43, 0.1)';
  [110, 175].forEach((r) => {
    ctx.beginPath();
    ctx.arc(CANNON_X, CANNON_Y, r, 0.25, Math.PI - 0.25);
    ctx.stroke();
  });

  // Recessed catcher rail groove at bottom
  const bucketY = VAULT_HEIGHT - 36;
  ctx.fillStyle = '#080C12';
  ctx.fillRect(RAIL_LEFT + 18, bucketY - 5, innerW - 36, 10);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(RAIL_LEFT + 18, bucketY - 5, innerW - 36, 10);
  for (let tx = RAIL_LEFT + 42; tx < RAIL_RIGHT - 42; tx += 36) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(tx, bucketY - 2, 2, 4);
  }

  ctx.restore();

  // Angled brass corner chamfer plates (matches top-corner physics bounce)
  const drawCornerPlate = (isRight: boolean) => {
    ctx.save();
    ctx.beginPath();
    if (!isRight) {
      ctx.moveTo(RAIL_LEFT, RAIL_TOP);
      ctx.lineTo(RAIL_LEFT + 70, RAIL_TOP);
      ctx.lineTo(RAIL_LEFT, RAIL_TOP + 70);
    } else {
      ctx.moveTo(RAIL_RIGHT, RAIL_TOP);
      ctx.lineTo(RAIL_RIGHT - 70, RAIL_TOP);
      ctx.lineTo(RAIL_RIGHT, RAIL_TOP + 70);
    }
    ctx.closePath();
    ctx.fillStyle = '#2B2218';
    ctx.fill();
    ctx.strokeStyle = '#D99B38';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  };
  drawCornerPlate(false);
  drawCornerPlate(true);

  // Inner subtle gold chamber rim
  ctx.strokeStyle = 'rgba(233, 191, 116, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(RAIL_LEFT, RAIL_TOP, innerW, innerH, 8);
  ctx.stroke();

  // Machined corner & rail hex rivets
  drawHexBolt(ctx, 18, 18, 6.5);
  drawHexBolt(ctx, VAULT_WIDTH - 18, 18, 6.5);
  drawHexBolt(ctx, 18, VAULT_HEIGHT - 18, 6.5);
  drawHexBolt(ctx, VAULT_WIDTH - 18, VAULT_HEIGHT - 18, 6.5);
  drawHexBolt(ctx, 16, VAULT_HEIGHT / 2, 5.5);
  drawHexBolt(ctx, VAULT_WIDTH - 16, VAULT_HEIGHT / 2, 5.5);

  return off;
}

export const VaultRicochetView: React.FC<VaultRicochetViewProps> = ({
  initialSubMode,
  stats,
  onToggleMute,
  onReturnMenu,
  onRecordProgress,
}) => {
  const [subMode, setSubMode] = useState<RicochetSubMode>(initialSubMode);
  const [sectorNum, setSectorNum] = useState(1);
  const [sectorName, setSectorName] = useState('Brass Entry');
  const [shotsLeft, setShotsLeft] = useState(11);
  const [runScore, setRunScore] = useState(0);
  const [shotScore, setShotScore] = useState(0);
  const [comboHits, setComboHits] = useState(0);
  const [prismsLeft, setPrismsLeft] = useState(6);
  const [totalPrisms, setTotalPrisms] = useState(6);
  const [relics, setRelics] = useState<RicochetRelicId[]>([]);
  const [phase, setPhase] = useState<'AIMING' | 'FIRING' | 'RELIC_DRAFT' | 'VICTORY' | 'GAME_OVER'>('AIMING');
  const [draftChoices, setDraftChoices] = useState<RicochetRelicDef[]>([]);
  const [feverBanner, setFeverBanner] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<{ canvas: HTMLCanvasElement; dpr: number } | null>(null);

  // Mutable simulation ref for 60fps loop without React re-render lag
  const simRef = useRef<{
    pegs: VaultPeg[];
    orbs: OrbEntity[];
    particles: Particle[];
    waves: ShockWave[];
    popups: FloatPopup[];
    aimAngle: number;
    bucketX: number;
    bucketPhase: number;
    shotsLeft: number;
    runScore: number;
    shotScore: number;
    comboHits: number;
    wallHits: number;
    sectorNum: number;
    subMode: RicochetSubMode;
    relics: RicochetRelicId[];
    phase: 'AIMING' | 'FIRING' | 'RELIC_DRAFT' | 'VICTORY' | 'GAME_OVER';
    feverTriggered: boolean;
    firstShotUsed: boolean;
    endlessSeed: number;
    cannonRecoil: number;
    shakePower: number;
    bucketFlash: number;
    keys: { left: boolean; right: boolean };
  }>({
    pegs: [],
    orbs: [],
    particles: [],
    waves: [],
    popups: [],
    aimAngle: Math.PI / 2,
    bucketX: VAULT_WIDTH / 2,
    bucketPhase: 0,
    shotsLeft: 11,
    runScore: 0,
    shotScore: 0,
    comboHits: 0,
    wallHits: 0,
    sectorNum: 1,
    subMode: initialSubMode,
    relics: [],
    phase: 'AIMING',
    feverTriggered: false,
    firstShotUsed: false,
    endlessSeed: Date.now() % 100000,
    cannonRecoil: 0,
    shakePower: 0,
    bucketFlash: 0,
    keys: { left: false, right: false },
  });

  const playRicochetTone = useCallback((freq: number, dur = 0.08, vol = 0.08) => {
    if (stats.soundMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const win = window as unknown as { __latticeAudioCtx?: AudioContext };
      if (!win.__latticeAudioCtx) win.__latticeAudioCtx = new AudioCtx();
      const ctx = win.__latticeAudioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Ignore audio errors
    }
  }, [stats.soundMuted]);

  const loadSector = useCallback(
    (nextSector: number, mode: RicochetSubMode, nextRelics: RicochetRelicId[], nextRunScore: number, seedVal: number) => {
      const dateKey = getTodayKey();
      const def = buildVaultSector(nextSector, mode, dateKey, seedVal);
      const extraShots = nextRelics.includes('extra_ball') ? 2 : 0;
      const startingShots = def.shots + extraShots;
      const prismTotal = def.pegs.filter((p) => p.kind === 'prism').length;

      const s = simRef.current;
      s.pegs = def.pegs.map((p) => ({ ...p }));
      s.orbs = [];
      s.particles = [];
      s.waves = [];
      s.popups = [];
      s.aimAngle = Math.PI / 2;
      s.shotsLeft = startingShots;
      s.runScore = nextRunScore;
      s.shotScore = 0;
      s.comboHits = 0;
      s.wallHits = 0;
      s.sectorNum = nextSector;
      s.subMode = mode;
      s.relics = [...nextRelics];
      s.phase = 'AIMING';
      s.feverTriggered = false;
      s.firstShotUsed = false;
      s.cannonRecoil = 0;
      s.shakePower = 0;
      s.bucketFlash = 0;

      setSectorNum(nextSector);
      setSectorName(def.name);
      setShotsLeft(startingShots);
      setRunScore(nextRunScore);
      setShotScore(0);
      setComboHits(0);
      setPrismsLeft(prismTotal);
      setTotalPrisms(prismTotal);
      setRelics([...nextRelics]);
      setPhase('AIMING');
      setFeverBanner(false);
    },
    []
  );

  const startFreshRun = useCallback(
    (mode: RicochetSubMode) => {
      const seedVal = Math.floor(Math.random() * 900000) + 10000;
      simRef.current.endlessSeed = seedVal;
      let startRelics: RicochetRelicId[] = [];
      if (mode === 'ENDLESS') {
        const picked = rollRicochetRelics([], seedVal)[0];
        if (picked) startRelics = [picked.id];
      }
      setSubMode(mode);
      loadSector(1, mode, startRelics, 0, seedVal);
    },
    [loadSector]
  );

  // Initialize on mount
  useEffect(() => {
    startFreshRun(initialSubMode);
  }, [initialSubMode, startFreshRun]);

  const fireCannon = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'AIMING' || s.shotsLeft <= 0) return;

    s.shotsLeft -= 1;
    s.shotScore = 0;
    s.comboHits = 0;
    s.wallHits = 0;
    s.phase = 'FIRING';
    s.cannonRecoil = 1;
    s.waves.push({
      x: CANNON_X + Math.cos(s.aimAngle) * 32,
      y: CANNON_Y + Math.sin(s.aimAngle) * 32,
      r: 8,
      maxR: 38,
      color: '#FDE68A',
      life: 0.24,
      maxLife: 0.24,
    });

    const spawnOrb = (angleOffset: number) => {
      const a = Math.max(0.18, Math.min(Math.PI - 0.18, s.aimAngle + angleOffset));
      const muzzleDist = 34;
      s.orbs.push({
        x: CANNON_X + Math.cos(a) * muzzleDist,
        y: CANNON_Y + Math.sin(a) * muzzleDist,
        vx: Math.cos(a) * LAUNCH_SPEED,
        vy: Math.sin(a) * LAUNCH_SPEED,
        r: 11,
        trail: [],
        stuckTimer: 0,
      });
    };

    if (!s.firstShotUsed && s.relics.includes('twin_orb')) {
      spawnOrb(-0.08);
      spawnOrb(0.08);
    } else {
      spawnOrb(0);
    }
    s.firstShotUsed = true;

    setShotsLeft(s.shotsLeft);
    setShotScore(0);
    setComboHits(0);
    setPhase('FIRING');
    sound.playPickup();
  }, []);

  const aimAtCanvasClient = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const gx = ((clientX - rect.left) / rect.width) * VAULT_WIDTH;
    const gy = ((clientY - rect.top) / rect.height) * VAULT_HEIGHT;
    const dx = gx - CANNON_X;
    const dy = Math.max(24, gy - CANNON_Y);
    const angle = Math.atan2(dy, dx);
    simRef.current.aimAngle = Math.max(0.18, Math.min(Math.PI - 0.18, angle));
  }, []);

  // Keyboard aim & fire
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = true;
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (simRef.current.phase === 'AIMING') {
          e.preventDefault();
          fireCannon();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [fireCannon]);

  // Physics + 60fps Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count = 10) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 70 + Math.random() * 190;
        s.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.65,
          color,
          size: 2.5 + Math.random() * 2.5,
        });
      }
    };

    const addPopup = (x: number, y: number, text: string, color: string) => {
      simRef.current.popups.push({
        x: Math.max(70, Math.min(VAULT_WIDTH - 70, x)),
        y: Math.max(100, y),
        text,
        color,
        life: 0.9,
        maxLife: 0.9,
      });
    };

    const stepPhysics = (dt: number) => {
      const s = simRef.current;

      // Keyboard smooth aim
      if (s.phase === 'AIMING') {
        if (s.keys.left) s.aimAngle = Math.min(Math.PI - 0.18, s.aimAngle + dt * 1.45);
        if (s.keys.right) s.aimAngle = Math.max(0.18, s.aimAngle - dt * 1.45);
      }

      // Move bottom catcher bucket smoothly
      s.bucketPhase += dt * 1.45;
      const bucketW = s.relics.includes('brass_magnet') ? 148 : 114;
      const bucketRange = (RAIL_RIGHT - RAIL_LEFT - bucketW) / 2 - 14;
      s.bucketX = VAULT_WIDTH / 2 + Math.sin(s.bucketPhase) * bucketRange;

      // Decay visual timers
      if (s.cannonRecoil > 0) s.cannonRecoil = Math.max(0, s.cannonRecoil - dt * 5.2);
      if (s.shakePower > 0) s.shakePower = Math.max(0, s.shakePower - dt * 16);
      if (s.bucketFlash > 0) s.bucketFlash = Math.max(0, s.bucketFlash - dt * 2.8);

      // Decay peg hit flashes
      for (const peg of s.pegs) {
        if (peg.hitFlash > 0) peg.hitFlash = Math.max(0, peg.hitFlash - dt * 3.5);
      }

      // Update particles, waves & popups
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.life -= dt;
        if (w.life <= 0) {
          s.waves.splice(i, 1);
        } else {
          w.r = w.maxR * (1 - w.life / w.maxLife);
        }
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pop = s.popups[i];
        pop.y -= 42 * dt;
        pop.life -= dt;
        if (pop.life <= 0) s.popups.splice(i, 1);
      }

      if (s.phase !== 'FIRING') return;

      const subSteps = 4;
      const subDt = dt / subSteps;

      for (let step = 0; step < subSteps; step++) {
        for (let oi = s.orbs.length - 1; oi >= 0; oi--) {
          const orb = s.orbs[oi];
          orb.vy += GRAVITY * subDt;

          // Subtle bucket magnet curve near bottom
          if (s.relics.includes('brass_magnet') && orb.y > 610 && orb.vy > 0) {
            const pull = Math.max(-180, Math.min(180, (s.bucketX - orb.x) * 2.2));
            orb.vx += pull * subDt;
          }

          orb.x += orb.vx * subDt;
          orb.y += orb.vy * subDt;

          // Wall collisions
          if (orb.x - orb.r < RAIL_LEFT) {
            orb.x = RAIL_LEFT + orb.r;
            orb.vx = Math.abs(orb.vx) * 0.94;
            s.wallHits += 1;
            if (s.relics.includes('wall_bounce')) {
              s.shotScore += 40;
              s.runScore += 40;
            }
            playRicochetTone(260, 0.05, 0.04);
          } else if (orb.x + orb.r > RAIL_RIGHT) {
            orb.x = RAIL_RIGHT - orb.r;
            orb.vx = -Math.abs(orb.vx) * 0.94;
            s.wallHits += 1;
            if (s.relics.includes('wall_bounce')) {
              s.shotScore += 40;
              s.runScore += 40;
            }
            playRicochetTone(260, 0.05, 0.04);
          }

          if (orb.y - orb.r < RAIL_TOP) {
            orb.y = RAIL_TOP + orb.r;
            orb.vy = Math.abs(orb.vy) * 0.9;
          }

          // Top slanted corner chamfers so orbs never hang at top corners
          const cornerSum = (orb.x - RAIL_LEFT) + (orb.y - RAIL_TOP);
          if (cornerSum < 70) {
            orb.vx += 240 * subDt;
            orb.vy += 240 * subDt;
          }
          const rightCornerSum = (RAIL_RIGHT - orb.x) + (orb.y - RAIL_TOP);
          if (rightCornerSum < 70) {
            orb.vx -= 240 * subDt;
            orb.vy += 240 * subDt;
          }

          // Peg collisions
          for (const peg of s.pegs) {
            if (peg.cleared) continue;
            const dx = orb.x - peg.x;
            const dy = orb.y - peg.y;
            const dist = Math.hypot(dx, dy);
            const minDist = orb.r + peg.r;
            if (dist < minDist && dist > 0.0001) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;
              orb.x += nx * overlap;
              orb.y += ny * overlap;

              const vn = orb.vx * nx + orb.vy * ny;
              if (vn < 0) {
                const rest = peg.kind === 'prism' ? 0.88 : 0.85;
                orb.vx -= (1 + rest) * vn * nx;
                orb.vy -= (1 + rest) * vn * ny;
                // Slight anti-vertical micro-nudge
                if (Math.abs(orb.vx) < 12) orb.vx += (Math.random() - 0.5) * 35;

                // Speed cap
                const spd = Math.hypot(orb.vx, orb.vy);
                if (spd > 1050) {
                  orb.vx = (orb.vx / spd) * 1050;
                  orb.vy = (orb.vy / spd) * 1050;
                }

                peg.hitFlash = 1;
                if (!peg.hit) {
                  peg.hit = true;
                  s.comboHits += 1;
                  const mult =
                    1 +
                    Math.min(4, Math.floor(s.comboHits / 3) * 0.5) +
                    (s.relics.includes('wall_bounce') ? s.wallHits * 0.1 : 0);
                  const basePts =
                    peg.kind === 'prism'
                      ? s.relics.includes('fever_spark')
                        ? 280
                        : 100
                      : peg.kind === 'emerald'
                        ? 120
                        : 25;
                  const gained = Math.round(basePts * mult);
                  s.shotScore += gained;
                  s.runScore += gained;

                  const pitch = Math.min(1180, 330 + s.comboHits * 38);
                  playRicochetTone(pitch, peg.kind === 'prism' ? 0.14 : 0.08, 0.085);
                  spawnBurst(
                    peg.x,
                    peg.y,
                    peg.kind === 'prism' ? '#FDE68A' : peg.kind === 'emerald' ? '#34D399' : '#D98A2B',
                    peg.kind === 'prism' ? 16 : 9
                  );
                  s.waves.push({
                    x: peg.x,
                    y: peg.y,
                    r: peg.r * 0.6,
                    maxR: peg.kind === 'prism' ? 62 : 42,
                    color: peg.kind === 'prism' ? '#FDE68A' : peg.kind === 'emerald' ? '#34D399' : '#F59E0B',
                    life: 0.34,
                    maxLife: 0.34,
                  });
                  if (peg.kind === 'prism') s.shakePower = Math.max(s.shakePower, 3.2);
                  addPopup(
                    peg.x,
                    peg.y - 12,
                    `+${gained}`,
                    peg.kind === 'prism' ? '#FDE68A' : '#F4F2ED'
                  );

                  // Heavy Brass relic shockwave every 4th peg hit
                  if (s.relics.includes('heavy_brass') && s.comboHits % 4 === 0) {
                    s.shakePower = Math.max(s.shakePower, 4.5);
                    s.waves.push({
                      x: peg.x,
                      y: peg.y,
                      r: 12,
                      maxR: 125,
                      color: '#FB7185',
                      life: 0.42,
                      maxLife: 0.42,
                    });
                    for (const near of s.pegs) {
                      if (!near.cleared && !near.hit && Math.hypot(near.x - peg.x, near.y - peg.y) < 115) {
                        near.hit = true;
                        near.hitFlash = 1;
                        s.shotScore += 45;
                        s.runScore += 45;
                        spawnBurst(near.x, near.y, '#F59E0B', 6);
                      }
                    }
                    addPopup(peg.x, peg.y - 34, 'SHOCKWAVE!', '#FB7185');
                  }

                  // Check if ALL Prism Cores are hit -> Trigger PRISM FEVER!
                  const remainingPrisms = s.pegs.filter((p) => !p.cleared && !p.hit && p.kind === 'prism').length;
                  setPrismsLeft(remainingPrisms);
                  if (remainingPrisms === 0 && !s.feverTriggered) {
                    s.feverTriggered = true;
                    s.shakePower = 6;
                    s.waves.push({
                      x: VAULT_WIDTH / 2,
                      y: VAULT_HEIGHT / 2,
                      r: 20,
                      maxR: 340,
                      color: '#FDE68A',
                      life: 0.55,
                      maxLife: 0.55,
                    });
                    setFeverBanner(true);
                    sound.playClear(4, 5);
                    addPopup(VAULT_WIDTH / 2, 320, 'PRISM FEVER!', '#FDE68A');
                  }
                } else {
                  playRicochetTone(380, 0.04, 0.03);
                }
              }
            }
          }

          // Anti-stuck safeguard
          if (Math.hypot(orb.vx, orb.vy) < 42) {
            orb.stuckTimer += subDt;
            if (orb.stuckTimer > 0.7) {
              orb.vy -= 180;
              orb.vx += (Math.random() - 0.5) * 160;
              orb.stuckTimer = 0;
            }
          } else {
            orb.stuckTimer = 0;
          }

          // Catcher Bucket check
          const bucketY = VAULT_HEIGHT - 36;
          if (
            orb.y + orb.r >= bucketY - 12 &&
            orb.y - orb.r <= bucketY + 14 &&
            Math.abs(orb.x - s.bucketX) <= bucketW / 2 + 4 &&
            orb.vy > 0
          ) {
            s.shotsLeft += 1;
            const bonus = s.feverTriggered ? 500 : 150;
            s.shotScore += bonus;
            s.runScore += bonus;
            s.bucketFlash = 1;
            setShotsLeft(s.shotsLeft);
            sound.playBlast();
            spawnBurst(orb.x, bucketY, '#34D399', 18);
            s.waves.push({
              x: orb.x,
              y: bucketY,
              r: 10,
              maxR: 85,
              color: '#34D399',
              life: 0.36,
              maxLife: 0.36,
            });
            addPopup(orb.x, bucketY - 24, `FREE ORB! +${bonus}`, '#34D399');
            s.orbs.splice(oi, 1);
            continue;
          }

          // Bottom exit check
          if (orb.y - orb.r > VAULT_HEIGHT + 16) {
            s.orbs.splice(oi, 1);
          }
        }
      }

      // Record orb trails once per frame
      for (const orb of s.orbs) {
        orb.trail.push({ x: orb.x, y: orb.y });
        if (orb.trail.length > 14) orb.trail.shift();
      }

      setRunScore(s.runScore);
      setShotScore(s.shotScore);
      setComboHits(s.comboHits);

      // End of shot resolution when all orbs exit/caught
      if (s.orbs.length === 0) {
        for (const peg of s.pegs) {
          if (peg.hit && !peg.cleared) {
            peg.cleared = true;
            spawnBurst(peg.x, peg.y, peg.kind === 'prism' ? '#FDE68A' : '#D98A2B', 6);
          }
        }

        const remainingPrisms = s.pegs.filter((p) => !p.cleared && p.kind === 'prism').length;
        setPrismsLeft(remainingPrisms);

        if (remainingPrisms === 0) {
          // Sector Cleared! Convert leftover orbs into bonus points
          const perOrb = s.relics.includes('emerald_core') ? 250 : 150;
          const orbBonus = s.shotsLeft * perOrb;
          const finalRunScore = s.runScore + orbBonus;
          s.runScore = finalRunScore;
          setRunScore(finalRunScore);

          const maxSectors = s.subMode === 'EXPEDITION' ? 10 : s.subMode === 'DAILY' ? 5 : 9999;
          const expeditionWon = s.subMode === 'EXPEDITION' && s.sectorNum >= maxSectors;
          const dailyDone = s.subMode === 'DAILY' && s.sectorNum >= maxSectors;

          onRecordProgress({
            subMode: s.subMode,
            runScore: finalRunScore,
            shotScore: s.shotScore,
            sectorReached: s.sectorNum,
            expeditionWon,
            dailyCompleted: dailyDone,
          });

          if (expeditionWon || dailyDone) {
            s.phase = 'VICTORY';
            setPhase('VICTORY');
          } else {
            s.phase = 'RELIC_DRAFT';
            setDraftChoices(rollRicochetRelics(s.relics, s.endlessSeed + s.sectorNum * 41));
            setPhase('RELIC_DRAFT');
          }
        } else if (s.shotsLeft <= 0) {
          onRecordProgress({
            subMode: s.subMode,
            runScore: s.runScore,
            shotScore: s.shotScore,
            sectorReached: s.sectorNum,
            expeditionWon: false,
            dailyCompleted: false,
          });
          s.phase = 'GAME_OVER';
          setPhase('GAME_OVER');
        } else {
          onRecordProgress({
            subMode: s.subMode,
            runScore: s.runScore,
            shotScore: s.shotScore,
            sectorReached: s.sectorNum,
            expeditionWon: false,
            dailyCompleted: false,
          });
          s.phase = 'AIMING';
          setPhase('AIMING');
        }
      }
    };

    const drawCanvas = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(VAULT_WIDTH * dpr);
      const targetH = Math.round(VAULT_HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (!backdropRef.current || backdropRef.current.dpr !== dpr) {
        backdropRef.current = { canvas: createVaultBackdrop(dpr), dpr };
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = simRef.current;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Apply subtle damped screen shake on impact
      if (s.shakePower > 0.1) {
        const sx = (Math.random() - 0.5) * s.shakePower * 2;
        const sy = (Math.random() - 0.5) * s.shakePower * 2;
        ctx.translate(sx, sy);
      }

      // 1. Blit pre-rendered slate stone & brushed brass vault chamber
      ctx.drawImage(backdropRef.current.canvas, 0, 0, VAULT_WIDTH, VAULT_HEIGHT);

      // 2. Fever Mode golden glow & pulsing rim
      if (s.feverTriggered) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
        const feverGrad = ctx.createRadialGradient(
          VAULT_WIDTH / 2,
          415,
          30,
          VAULT_WIDTH / 2,
          415,
          360
        );
        feverGrad.addColorStop(0, `rgba(245, 158, 11, ${0.14 + pulse * 0.07})`);
        feverGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = feverGrad;
        ctx.fillRect(RAIL_LEFT, RAIL_TOP, RAIL_RIGHT - RAIL_LEFT, VAULT_HEIGHT - RAIL_TOP - 10);

        ctx.strokeStyle = `rgba(253, 230, 138, ${0.45 + pulse * 0.35})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(RAIL_LEFT, RAIL_TOP, RAIL_RIGHT - RAIL_LEFT, VAULT_HEIGHT - RAIL_TOP - 10, 8);
        ctx.stroke();
      }

      // 3. Expanding impact shockwaves on the chamber slate
      for (const w of s.waves) {
        const alpha = Math.max(0, w.life / w.maxLife);
        ctx.save();
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = alpha * 0.65;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Precision Dual-Stage Trajectory Laser + Target Reticle
      if (s.phase === 'AIMING') {
        const dx = Math.cos(s.aimAngle);
        const dy = Math.sin(s.aimAngle);
        let rx = CANNON_X + dx * 34;
        let ry = CANNON_Y + dy * 34;
        let vx = dx * LAUNCH_SPEED;
        let vy = dy * LAUNCH_SPEED;
        const maxBounces = s.relics.includes('long_sight') ? 2 : 1;
        let bounces = 0;
        let firstHit: { x: number; y: number } | null = null;

        const pts: { x: number; y: number }[] = [{ x: rx, y: ry }];
        const simStep = 0.012;
        for (let i = 0; i < 68; i++) {
          vy += GRAVITY * simStep;
          rx += vx * simStep;
          ry += vy * simStep;
          pts.push({ x: rx, y: ry });

          if (rx < RAIL_LEFT + 11 || rx > RAIL_RIGHT - 11) {
            vx *= -0.94;
            rx = Math.max(RAIL_LEFT + 11, Math.min(RAIL_RIGHT - 11, rx));
            if (!firstHit) firstHit = { x: rx, y: ry };
            bounces += 1;
            if (bounces >= maxBounces) break;
          }

          let hitPeg = false;
          for (const peg of s.pegs) {
            if (peg.cleared) continue;
            const pdx = rx - peg.x;
            const pdy = ry - peg.y;
            const dist = Math.hypot(pdx, pdy);
            if (dist < peg.r + 11 && dist > 0.001) {
              if (!firstHit) firstHit = { x: rx, y: ry };
              const nx = pdx / dist;
              const ny = pdy / dist;
              const vn = vx * nx + vy * ny;
              if (vn < 0) {
                vx -= 1.85 * vn * nx;
                vy -= 1.85 * vn * ny;
              }
              bounces += 1;
              hitPeg = true;
              break;
            }
          }
          if (hitPeg && bounces >= maxBounces) break;
          if (ry > VAULT_HEIGHT - 60) break;
        }

        ctx.save();
        const aimGrad = ctx.createLinearGradient(
          CANNON_X,
          CANNON_Y,
          pts[pts.length - 1].x,
          pts[pts.length - 1].y
        );
        aimGrad.addColorStop(0, 'rgba(253, 230, 138, 0.9)');
        aimGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.55)');
        aimGrad.addColorStop(1, 'rgba(245, 158, 11, 0.08)');
        ctx.strokeStyle = aimGrad;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -(now * 0.03) % 14;
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        if (firstHit) {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(firstHit.x, firstHit.y, 7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(firstHit.x, firstHit.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FEF3C7';
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. 3D-Shaded Machined Bumpers & Faceted Diamond Prism Cores
      const shimmer = 0.5 + 0.5 * Math.sin(now * 0.005);
      for (const peg of s.pegs) {
        if (peg.cleared) continue;

        ctx.save();
        if (peg.kind === 'prism') {
          // Recessed contact shadow
          ctx.beginPath();
          ctx.arc(peg.x + 1, peg.y + 4, peg.r * 1.15, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.58)';
          ctx.fill();

          // Soft ambient amber halo
          const halo = ctx.createRadialGradient(peg.x, peg.y, 2, peg.x, peg.y, peg.r * 2.1);
          halo.addColorStop(
            0,
            peg.hit ? 'rgba(254, 243, 199, 0.45)' : `rgba(245, 158, 11, ${0.22 + shimmer * 0.14})`
          );
          halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Octagonal bronze bezel socket
          ctx.translate(peg.x, peg.y);
          ctx.beginPath();
          const bezelR = peg.r * 1.18;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            const bx = Math.cos(a) * bezelR;
            const by = Math.sin(a) * bezelR;
            if (i === 0) ctx.moveTo(bx, by);
            else ctx.lineTo(bx, by);
          }
          ctx.closePath();
          ctx.fillStyle = '#312313';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = peg.hit ? '#FFFBEB' : '#B4792B';
          ctx.stroke();

          // 4-Faceted Cut Amber Diamond Crystal
          const h = peg.r * 1.05;
          const w = peg.r * 0.88;
          const facets: [number, number, number, number, string][] = [
            [0, -h, -w, 0, peg.hit ? '#FFFFFF' : '#FDE68A'], // top-left bright
            [0, -h, w, 0, peg.hit ? '#FEF3C7' : '#F59E0B'], // top-right mid
            [0, h, w, 0, peg.hit ? '#FDE68A' : '#B45309'], // bottom-right deep
            [0, h, -w, 0, peg.hit ? '#FCD34D' : '#D97706'], // bottom-left warm
          ];
          for (const [x1, y1, x2, y2, color] of facets) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
          }

          // Crystal outer specular outline & inner table facet
          ctx.beginPath();
          ctx.moveTo(0, -h);
          ctx.lineTo(w, 0);
          ctx.lineTo(0, h);
          ctx.lineTo(-w, 0);
          ctx.closePath();
          ctx.lineWidth = peg.hit ? 2.4 : 1.6;
          ctx.strokeStyle = '#FFFBEB';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(0, -h * 0.45);
          ctx.lineTo(w * 0.45, 0);
          ctx.lineTo(0, h * 0.45);
          ctx.lineTo(-w * 0.45, 0);
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 251, 235, 0.35)';
          ctx.fill();
        } else {
          const isEmerald = peg.kind === 'emerald';
          // Contact shadow on slate
          ctx.beginPath();
          ctx.arc(peg.x + 1.5, peg.y + 4, peg.r + 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.58)';
          ctx.fill();

          if (peg.hit) {
            // Primed plasma glow ring
            const hitGlow = ctx.createRadialGradient(peg.x, peg.y, peg.r * 0.5, peg.x, peg.y, peg.r * 1.9);
            hitGlow.addColorStop(0, isEmerald ? 'rgba(110, 231, 183, 0.5)' : 'rgba(253, 230, 138, 0.55)');
            hitGlow.addColorStop(1, 'rgba(253, 230, 138, 0)');
            ctx.fillStyle = hitGlow;
            ctx.beginPath();
            ctx.arc(peg.x, peg.y, peg.r * 1.9, 0, Math.PI * 2);
            ctx.fill();
          }

          // Outer recessed dark brass collar
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r + 1.5, 0, Math.PI * 2);
          ctx.fillStyle = '#2A1D0D';
          ctx.fill();

          // Dome metallic radial shading
          const dome = ctx.createRadialGradient(
            peg.x - peg.r * 0.32,
            peg.y - peg.r * 0.34,
            peg.r * 0.1,
            peg.x,
            peg.y,
            peg.r
          );
          if (peg.hit) {
            dome.addColorStop(0, '#FFFFFF');
            dome.addColorStop(0.5, isEmerald ? '#6EE7B7' : '#FDE68A');
            dome.addColorStop(1, isEmerald ? '#059669' : '#D97706');
          } else if (isEmerald) {
            dome.addColorStop(0, '#A7F3D0');
            dome.addColorStop(0.45, '#10B981');
            dome.addColorStop(1, '#064E3B');
          } else {
            dome.addColorStop(0, '#FCE6B4');
            dome.addColorStop(0.42, '#D98A2B');
            dome.addColorStop(1, '#6E3F0C');
          }

          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r, 0, Math.PI * 2);
          ctx.fillStyle = dome;
          ctx.fill();
          ctx.lineWidth = peg.hit ? 2.6 : 1.6;
          ctx.strokeStyle = peg.hit ? '#FFFFFF' : isEmerald ? '#6EE7B7' : '#F5BC70';
          ctx.stroke();

          // Concentric machined groove inside bumper
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r * 0.56, 0, Math.PI * 2);
          ctx.strokeStyle = peg.hit ? 'rgba(255,255,255,0.6)' : 'rgba(16, 21, 29, 0.35)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Specular dot
          ctx.beginPath();
          ctx.arc(peg.x - peg.r * 0.3, peg.y - peg.r * 0.32, peg.r * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fill();
        }

        if (peg.hitFlash > 0) {
          ctx.beginPath();
          ctx.arc(peg.x, peg.y, peg.r + (1 - peg.hitFlash) * 16, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(253, 230, 138, ${peg.hitFlash * 0.8})`;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Articulated Upper Brass Prism Cannon + Recoil Animation
      ctx.save();
      ctx.translate(CANNON_X, CANNON_Y);

      // Stepped gear-tooth mounting ring behind turret
      ctx.beginPath();
      const teeth = 16;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? 31 : 27;
        const gx = Math.cos(a) * rad;
        const gy = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.closePath();
      ctx.fillStyle = '#4B3212';
      ctx.fill();
      ctx.strokeStyle = '#B87A2A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rotating barrel with recoil kick
      ctx.save();
      ctx.rotate(s.aimAngle - Math.PI / 2);
      const kickY = -s.cannonRecoil * 7;

      // Barrel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(-14, kickY + 3, 28, 40, 6);
      ctx.fill();

      // Brushed brass tapered barrel
      const barrelGrad = ctx.createLinearGradient(-13, 0, 13, 0);
      barrelGrad.addColorStop(0, '#5C3A12');
      barrelGrad.addColorStop(0.32, '#E5B462');
      barrelGrad.addColorStop(0.65, '#C47F27');
      barrelGrad.addColorStop(1, '#4A2E0D');
      ctx.fillStyle = barrelGrad;
      ctx.strokeStyle = '#FCE6B4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-13, kickY, 26, 38, 6);
      ctx.fill();
      ctx.stroke();

      // Cooling collar & glowing amber muzzle core
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-13, kickY + 24, 26, 5);
      ctx.beginPath();
      ctx.arc(0, kickY + 36, 7, 0, Math.PI * 2);
      ctx.fillStyle = s.phase === 'AIMING' ? '#FDE68A' : '#94A3B8';
      ctx.fill();
      ctx.restore();

      // Turret Dome Cap
      const capGrad = ctx.createRadialGradient(-6, -7, 3, 0, 0, 23);
      capGrad.addColorStop(0, '#364663');
      capGrad.addColorStop(0.7, '#192233');
      capGrad.addColorStop(1, '#0C111B');
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fillStyle = capGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#E0A444';
      ctx.stroke();

      // Loaded indicator gem inside turret center
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fillStyle = s.phase === 'AIMING' ? '#F59E0B' : '#334155';
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // 7. Moving Bottom Brass & Emerald Catcher Bucket
      const bucketW = s.relics.includes('brass_magnet') ? 148 : 114;
      const bucketY = VAULT_HEIGHT - 36;
      ctx.save();
      // Subtle upward emerald energy field cone
      const coneGrad = ctx.createLinearGradient(s.bucketX, bucketY - 46, s.bucketX, bucketY);
      coneGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      coneGrad.addColorStop(1, `rgba(52, 211, 153, ${0.18 + s.bucketFlash * 0.35})`);
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(s.bucketX - bucketW * 0.38, bucketY - 46);
      ctx.lineTo(s.bucketX + bucketW * 0.38, bucketY - 46);
      ctx.lineTo(s.bucketX + bucketW / 2, bucketY - 10);
      ctx.lineTo(s.bucketX - bucketW / 2, bucketY - 10);
      ctx.closePath();
      ctx.fill();

      // Bucket shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.roundRect(s.bucketX - bucketW / 2, bucketY - 7, bucketW, 24, 12);
      ctx.fill();

      // Brass trough body
      const bucketGrad = ctx.createLinearGradient(s.bucketX, bucketY - 12, s.bucketX, bucketY + 12);
      bucketGrad.addColorStop(0, '#273549');
      bucketGrad.addColorStop(1, '#121926');
      ctx.fillStyle = bucketGrad;
      ctx.strokeStyle = s.bucketFlash > 0.1 ? '#A7F3D0' : '#34D399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(s.bucketX - bucketW / 2, bucketY - 11, bucketW, 22, 11);
      ctx.fill();
      ctx.stroke();

      // Brushed brass wing caps
      ctx.fillStyle = '#D99B38';
      ctx.beginPath();
      ctx.roundRect(s.bucketX - bucketW / 2 - 4, bucketY - 9, 10, 18, 4);
      ctx.roundRect(s.bucketX + bucketW / 2 - 6, bucketY - 9, 10, 18, 4);
      ctx.fill();

      ctx.fillStyle = s.bucketFlash > 0.1 ? '#FFFFFF' : '#6EE7B7';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FREE ORB', s.bucketX, bucketY + 4);
      ctx.restore();

      // 8. Luminous Kinetic Brass Orbs + Tapered Glowing Ribbon Trails
      for (const orb of s.orbs) {
        if (orb.trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < orb.trail.length; i++) {
            const p0 = orb.trail[i - 1];
            const p1 = orb.trail[i];
            const ratio = i / orb.trail.length;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(251, 191, 36, ${ratio * 0.55})`;
            ctx.lineWidth = Math.max(2, orb.r * 1.35 * ratio);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Outer amber bloom
        const orbGlow = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.r * 2.1);
        orbGlow.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
        orbGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Metallic champagne-gold sphere
        const sphereGrad = ctx.createRadialGradient(
          orb.x - orb.r * 0.32,
          orb.y - orb.r * 0.35,
          1.5,
          orb.x,
          orb.y,
          orb.r
        );
        sphereGrad.addColorStop(0, '#FFFFFF');
        sphereGrad.addColorStop(0.35, '#FEF3C7');
        sphereGrad.addColorStop(0.8, '#F59E0B');
        sphereGrad.addColorStop(1, '#92400E');
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fillStyle = sphereGrad;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#FFFBEB';
        ctx.stroke();
      }

      // 9. Spark Embers & Glint Particles
      for (const p of s.particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(a * 4);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // 10. Crisp Floating Score Popups
      for (const pop of s.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#090D14';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - lastTs) / 1000);
      lastTs = now;
      stepPhysics(dt);
      drawCanvas(now);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onRecordProgress, playRicochetTone]);

  const handlePickRelic = (relicId: RicochetRelicId) => {
    const nextRelics = relics.includes(relicId) ? relics : [...relics, relicId];
    loadSector(sectorNum + 1, subMode, nextRelics, runScore, simRef.current.endlessSeed);
  };

  const maxSectorsLabel = subMode === 'EXPEDITION' ? ' / 10' : subMode === 'DAILY' ? ' / 5' : '';

  return (
    <div className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      {/* Compact Sticky Top HUD */}
      <header className="sticky top-0 z-30 w-full border-b border-[#222B3D] bg-[#131924]/95 backdrop-blur-sm">
        <div className="max-w-[1120px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onReturnMenu}
              aria-label="Back to Menu"
              className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#171F2E] hover:bg-[#1E283B] flex items-center justify-center text-slate-300 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-bold text-[#F4F2ED] truncate">
                Vault Ricochet
              </div>
              <div className="text-[11px] text-amber-300 font-mono-num truncate">
                Sector {sectorNum}
                {maxSectorsLabel} · {sectorName}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 text-xs shrink-0">
            <div>
              <div className="text-[10px] text-slate-400">Score</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#F4F2ED]">
                {runScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Orbs</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-emerald-300">
                {shotsLeft}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Prisms</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-amber-300">
                {prismsLeft}/{totalPrisms}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={stats.soundMuted ? 'Unmute audio' : 'Mute audio'}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#171F2E] hover:bg-[#1E283B] flex items-center justify-center text-slate-300 shrink-0"
          >
            {stats.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Arena: Stacked on Mobile/Tablet, 2-Column on Laptop */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-6 py-2.5 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-3 sm:gap-5 lg:gap-8">
        {/* Vault Canvas Column */}
        <div className="lg:col-span-7 w-full flex flex-col items-center justify-center">
          <div className="w-full max-w-[min(560px,calc((100dvh-215px)*0.878),94vw)] lg:max-w-[min(580px,calc((100dvh-110px)*0.878))] aspect-[720/820] rounded-2xl overflow-hidden border border-[#473219] bg-[#090D14] shadow-[0_22px_60px_rgba(0,0,0,0.65)] relative">
            <canvas
              ref={canvasRef}
              width={VAULT_WIDTH}
              height={VAULT_HEIGHT}
              onPointerDown={(e) => {
                aimAtCanvasClient(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'mouse') {
                  aimAtCanvasClient(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                aimAtCanvasClient(e.clientX, e.clientY);
                fireCannon();
              }}
              style={{ touchAction: 'none' }}
              className="w-full h-full block cursor-crosshair select-none"
            />
            {feverBanner && phase === 'FIRING' && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-amber-400 text-[#10151D] font-mono-num text-xs font-bold shadow">
                PRISM FEVER ACTIVE!
              </div>
            )}
          </div>
        </div>

        {/* Sub-Modes, Relics & Controls Column */}
        <div className="lg:col-span-5 w-full max-w-[500px] mx-auto flex flex-col gap-3">
          {/* Sub-mode Switcher */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'EXPEDITION', label: 'Expedition', icon: <Compass className="w-3.5 h-3.5 text-amber-400" /> },
                { id: 'DAILY', label: 'Daily', icon: <Calendar className="w-3.5 h-3.5 text-blue-400" /> },
                { id: 'ENDLESS', label: 'Cascade', icon: <InfinityIcon className="w-3.5 h-3.5 text-emerald-400" /> },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => startFreshRun(m.id)}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  subMode === m.id
                    ? 'border-amber-400 bg-[#1B2436] text-[#F4F2ED]'
                    : 'border-[#273348] bg-[#141A26] text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* Mobile Fire / Restart Action Row */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={phase !== 'AIMING'}
              onClick={fireCannon}
              className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#D98A2B] hover:bg-[#E59838] disabled:bg-[#232C3E] disabled:text-slate-500 text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Crosshair className="w-4 h-4" />
              <span>{phase === 'FIRING' ? `Combo ×${comboHits}` : 'Launch Orb (Space)'}</span>
            </button>
            <button
              type="button"
              onClick={() => startFreshRun(subMode)}
              aria-label="Restart run"
              className="min-w-[46px] min-h-[46px] px-3 rounded-xl border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] text-slate-300 flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Shot Metrics */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-lg border border-[#242F44] bg-[#141A26]">
              <div className="text-slate-400 text-[10px]">Shot Score</div>
              <div className="font-mono-num font-bold text-[#F4F2ED] mt-0.5">
                {shotScore.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-lg border border-[#242F44] bg-[#141A26]">
              <div className="text-slate-400 text-[10px]">Best Shot</div>
              <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                {Math.max(stats.ricochet.bestShot, shotScore).toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-lg border border-[#242F44] bg-[#141A26]">
              <div className="text-slate-400 text-[10px]">Best Run</div>
              <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
                {Math.max(
                  subMode === 'EXPEDITION'
                    ? stats.ricochet.expeditionBest
                    : subMode === 'DAILY'
                      ? stats.ricochet.dailyBest
                      : stats.ricochet.endlessBest,
                  runScore
                ).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Equipped Relics */}
          <div className="p-3.5 rounded-xl border border-[#232D41] bg-[#131924] space-y-2">
            <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              <span>Equipped Relics ({relics.length}/5)</span>
              <span className="hidden sm:inline">Drag/Click vault or ←/→ + Space</span>
            </div>
            {relics.length === 0 ? (
              <p className="text-xs text-slate-500">
                Shatter all diamond Prism Cores to draft your first physics Relic.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {relics.map((id) => {
                  const def = RICOCHET_RELICS.find((r) => r.id === id);
                  if (!def) return null;
                  return (
                    <div
                      key={id}
                      title={def.description}
                      className="px-2.5 py-1 rounded-md border border-amber-400/40 bg-[#1A2232] text-[11px] text-amber-200 font-medium"
                    >
                      {def.name} <span className="text-slate-400 font-normal">· {def.shortRule}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Relic Drafting Modal (Between Sectors) */}
      {phase === 'RELIC_DRAFT' && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-2xl rounded-xl border border-[#2C3850] bg-[#141B27] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-400">
                Sector {sectorNum} Shattered · Prism Fever Bonus Applied
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED]">
                Draft a Vault Relic
              </h2>
              <p className="text-xs text-slate-400">
                Choose one tactical upgrade before entering Sector {sectorNum + 1}.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {draftChoices.map((relic) => (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => handlePickRelic(relic.id)}
                  className="text-left p-4 rounded-xl border border-[#2C3850] bg-[#182030] hover:border-amber-400 hover:bg-[#1D273B] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="font-display text-base font-semibold text-[#F4F2ED] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{relic.name}</span>
                    </div>
                    <div className="text-xs font-medium text-amber-300">{relic.shortRule}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{relic.description}</p>
                  </div>
                  <div className="w-full min-h-[40px] rounded-lg bg-[#D98A2B] text-[#10151D] text-xs font-semibold flex items-center justify-center gap-1.5">
                    <span>Equip &amp; Advance</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(phase === 'VICTORY' || phase === 'GAME_OVER') && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md rounded-xl border border-[#2B374D] bg-[#151C28] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto text-center">
            <div className="space-y-1">
              <div className="text-xs font-medium text-amber-300">
                {subMode} · Sector {sectorNum}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F4F2ED] flex items-center justify-center gap-2">
                {phase === 'VICTORY' ? (
                  <>
                    <Trophy className="w-6 h-6 text-amber-400" />
                    <span>Vault Conquered!</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-6 h-6 text-rose-400" />
                    <span>Out of Orbs</span>
                  </>
                )}
              </h2>
            </div>

            <div className="p-4 rounded-xl bg-[#101622] border border-[#232E42] flex items-baseline justify-between">
              <div className="text-left">
                <div className="text-xs text-slate-400">Run Score</div>
                <div className="font-mono-num text-3xl font-bold text-[#F4F2ED]">
                  {runScore.toLocaleString()}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Relics</div>
                <div className="font-mono-num text-lg font-semibold text-amber-300">
                  {relics.length}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const txt = formatRicochetShareText({
                    subMode,
                    dateKey: getTodayKey(),
                    won: phase === 'VICTORY',
                    score: runScore,
                    sector: sectorNum,
                    relicsCount: relics.length,
                    dailyStreak: stats.ricochet.dailyStreak,
                  });
                  if (await copyShareText(txt)) {
                    setCopiedShare(true);
                    window.setTimeout(() => setCopiedShare(false), 2000);
                  }
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-amber-300 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {copiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                <span>{copiedShare ? 'Result Copied!' : 'Share Result Card'}</span>
              </button>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => startFreshRun(subMode)}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnMenu}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-200 font-medium text-sm whitespace-nowrap"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
