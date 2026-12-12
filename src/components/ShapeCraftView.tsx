import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Grid,
  Home,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Share2,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PieceMatrix,
  PlayerStats,
  ShapeLevelDef,
  ShapePackId,
  TileColor,
} from '../types/game';
import { getTodayKey } from '../utils/boardEngine';
import { rotateMatrix } from '../utils/pieces';
import { copyShareText, formatShapeShareText } from '../utils/shareResults';
import { sound } from '../utils/sound';
import { TileVisual } from './TileVisual';

export interface PlacedShapePiece {
  pieceId: number;
  color: TileColor;
  row: number;
  col: number;
  matrix: PieceMatrix;
  hintLocked?: boolean;
}

interface TrayShapePiece {
  pieceId: number;
  color: TileColor;
  matrix: PieceMatrix;
  solutionRow: number;
  solutionCol: number;
  solutionMatrix: PieceMatrix;
}

interface DragState {
  piece: TrayShapePiece;
  fromPlaced: boolean;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  isTouch: boolean;
  moved: boolean;
  anchor: { row: number; col: number } | null;
}

interface ShapeCraftViewProps {
  level: ShapeLevelDef;
  isDailyChallenge: boolean;
  stats: PlayerStats;
  hasNextLevel: boolean;
  onToggleMute: () => void;
  onReturnMenu: () => void;
  onOpenPacks: () => void;
  onUseHint: (coinCost: number) => boolean;
  onLevelComplete: (stars: number, movesUsed: number, coinsEarned: number, hintsUsed: number) => void;
  onNextLevel: () => void;
  onSelectPackLevel?: (packId: ShapePackId) => void;
}

export const ShapeCraftView: React.FC<ShapeCraftViewProps> = ({
  level,
  isDailyChallenge,
  stats,
  hasNextLevel,
  onToggleMute,
  onReturnMenu,
  onOpenPacks,
  onUseHint,
  onLevelComplete,
  onNextLevel,
}) => {
  const [trayPieces, setTrayPieces] = useState<TrayShapePiece[]>([]);
  const [placedPieces, setPlacedPieces] = useState<PlacedShapePiece[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState<number | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wonInfo, setWonInfo] = useState<{ stars: number; coinsEarned: number } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = dragState;

  const initLevel = useCallback((lvl: ShapeLevelDef) => {
    setTrayPieces(
      lvl.pieces.map((p) => ({
        pieceId: p.id,
        color: p.color,
        matrix: p.initialMatrix.map((row) => [...row]),
        solutionRow: p.solutionRow,
        solutionCol: p.solutionCol,
        solutionMatrix: p.solutionMatrix.map((row) => [...row]),
      }))
    );
    setPlacedPieces([]);
    setSelectedPieceId(null);
    setHoverAnchor(null);
    setMoves(0);
    setHintsUsed(0);
    setWonInfo(null);
    setDragState(null);
  }, []);

  useEffect(() => {
    initLevel(level);
  }, [initLevel, level]);

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const cellSizePx = useMemo(() => {
    const isDesktop = viewportSize.w >= 1024;
    const isTablet = viewportSize.w >= 640 && viewportSize.w < 1024;
    const availW = isDesktop
      ? Math.min(500, viewportSize.w * 0.44)
      : Math.min(460, viewportSize.w - (isTablet ? 96 : 56));
    const availH = isDesktop
      ? Math.max(260, viewportSize.h - 230)
      : Math.max(220, viewportSize.h * (isTablet ? 0.46 : 0.39));

    const byW = Math.floor((availW - (level.cols - 1) * 3) / level.cols);
    const byH = Math.floor((availH - (level.rows - 1) * 3) / level.rows);
    return Math.max(36, Math.min(68, byW, byH));
  }, [level.cols, level.rows, viewportSize.h, viewportSize.w]);

  // Build lookup grid of currently placed pieces
  const occupancyGrid = useMemo(() => {
    const grid: (PlacedShapePiece | null)[][] = Array.from({ length: level.rows }, () =>
      Array<PlacedShapePiece | null>(level.cols).fill(null)
    );
    for (const piece of placedPieces) {
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[0].length; c++) {
          if (piece.matrix[r][c] === 1) {
            const br = piece.row + r;
            const bc = piece.col + c;
            if (br >= 0 && br < level.rows && bc >= 0 && bc < level.cols) {
              grid[br][bc] = piece;
            }
          }
        }
      }
    }
    return grid;
  }, [level.cols, level.rows, placedPieces]);

  const canFitOnShape = useCallback(
    (matrix: PieceMatrix, startRow: number, startCol: number, ignorePieceId?: number): boolean => {
      const pRows = matrix.length;
      const pCols = matrix[0].length;
      if (
        startRow < 0 ||
        startCol < 0 ||
        startRow + pRows > level.rows ||
        startCol + pCols > level.cols
      ) {
        return false;
      }
      for (let r = 0; r < pRows; r++) {
        for (let c = 0; c < pCols; c++) {
          if (matrix[r][c] === 1) {
            const br = startRow + r;
            const bc = startCol + c;
            if (!level.targetMask[br][bc]) return false;
            const existing = occupancyGrid[br][bc];
            if (existing && existing.pieceId !== ignorePieceId) return false;
          }
        }
      }
      return true;
    },
    [level.cols, level.rows, level.targetMask, occupancyGrid]
  );

  const selectedPiece = useMemo(() => {
    if (selectedPieceId === null) return null;
    return trayPieces.find((p) => p.pieceId === selectedPieceId) ?? null;
  }, [selectedPieceId, trayPieces]);

  const activePreviewPiece = dragState?.moved ? dragState.piece : selectedPiece;
  const activePreviewAnchor = dragState?.moved ? dragState.anchor : hoverAnchor;

  const previewCells = useMemo(() => {
    const map = new Map<string, { valid: boolean }>();
    if (!activePreviewPiece || !activePreviewAnchor) return map;
    const valid = canFitOnShape(
      activePreviewPiece.matrix,
      activePreviewAnchor.row,
      activePreviewAnchor.col,
      activePreviewPiece.pieceId
    );
    for (let r = 0; r < activePreviewPiece.matrix.length; r++) {
      for (let c = 0; c < activePreviewPiece.matrix[0].length; c++) {
        if (activePreviewPiece.matrix[r][c] === 1) {
          const br = activePreviewAnchor.row + r;
          const bc = activePreviewAnchor.col + c;
          if (br >= 0 && br < level.rows && bc >= 0 && bc < level.cols) {
            map.set(`${br}-${bc}`, { valid });
          }
        }
      }
    }
    return map;
  }, [activePreviewAnchor, activePreviewPiece, canFitOnShape, level.cols, level.rows]);

  const checkVictory = useCallback(
    (nextPlaced: PlacedShapePiece[], nextMoves: number, nextHints: number) => {
      let filledCount = 0;
      let targetCount = 0;
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          if (level.targetMask[r][c]) targetCount++;
        }
      }
      for (const p of nextPlaced) {
        for (let r = 0; r < p.matrix.length; r++) {
          for (let c = 0; c < p.matrix[0].length; c++) {
            if (p.matrix[r][c] === 1) filledCount++;
          }
        }
      }
      if (filledCount === targetCount && nextPlaced.length === level.pieces.length) {
        const stars =
          nextHints === 0 && nextMoves <= level.parMoves
            ? 3
            : nextHints <= 1 && nextMoves <= level.parMoves + 3
              ? 2
              : 1;
        const alreadySolved = Boolean(stats.shapeRecords[level.id]?.solved);
        const baseCoins = isDailyChallenge ? 25 : alreadySolved ? 6 : 14;
        const starBonus = stars === 3 ? 6 : stars === 2 ? 3 : 0;
        const coinsEarned = baseCoins + starBonus;

        sound.playOverdrive();
        setWonInfo({ stars, coinsEarned });
        onLevelComplete(stars, nextMoves, coinsEarned, nextHints);
      }
    },
    [
      isDailyChallenge,
      level.cols,
      level.id,
      level.parMoves,
      level.pieces.length,
      level.rows,
      level.targetMask,
      onLevelComplete,
      stats.shapeRecords,
    ]
  );

  const placePiece = useCallback(
    (piece: TrayShapePiece, startRow: number, startCol: number): boolean => {
      if (wonInfo) return false;
      if (!canFitOnShape(piece.matrix, startRow, startCol, piece.pieceId)) {
        sound.playInvalid();
        return false;
      }

      const nextPlaced: PlacedShapePiece[] = [
        ...placedPieces.filter((p) => p.pieceId !== piece.pieceId),
        {
          pieceId: piece.pieceId,
          color: piece.color,
          row: startRow,
          col: startCol,
          matrix: piece.matrix.map((row) => [...row]),
        },
      ];
      const nextTray = trayPieces.filter((p) => p.pieceId !== piece.pieceId);
      const nextMoves = moves + 1;

      setPlacedPieces(nextPlaced);
      setTrayPieces(nextTray);
      setSelectedPieceId(null);
      setHoverAnchor(null);
      setMoves(nextMoves);
      sound.playPlace();

      checkVictory(nextPlaced, nextMoves, hintsUsed);
      return true;
    },
    [canFitOnShape, checkVictory, hintsUsed, moves, placedPieces, trayPieces, wonInfo]
  );

  const returnPlacedPieceToTray = useCallback(
    (pieceId: number, selectAfter = true) => {
      const placed = placedPieces.find((p) => p.pieceId === pieceId);
      if (!placed || placed.hintLocked || wonInfo) return;
      const spec = level.pieces.find((p) => p.id === pieceId);
      if (!spec) return;

      setPlacedPieces((prev) => prev.filter((p) => p.pieceId !== pieceId));
      setTrayPieces((prev) => [
        ...prev,
        {
          pieceId: spec.id,
          color: spec.color,
          matrix: placed.matrix.map((row) => [...row]),
          solutionRow: spec.solutionRow,
          solutionCol: spec.solutionCol,
          solutionMatrix: spec.solutionMatrix.map((row) => [...row]),
        },
      ]);
      if (selectAfter) {
        setSelectedPieceId(pieceId);
      }
      sound.playPickup();
    },
    [level.pieces, placedPieces, wonInfo]
  );

  const handleRotatePiece = useCallback(
    (pieceId: number) => {
      if (!level.allowRotate || wonInfo) return;
      setTrayPieces((prev) =>
        prev.map((p) =>
          p.pieceId === pieceId ? { ...p, matrix: rotateMatrix(p.matrix) } : p
        )
      );
      sound.playTool();
    },
    [level.allowRotate, wonInfo]
  );

  const handleHintAction = useCallback(() => {
    if (wonInfo) return;

    // Pick first unplaced piece, or first unlocked misplaced piece
    let targetSpec = level.pieces.find((spec) =>
      trayPieces.some((t) => t.pieceId === spec.id)
    );
    if (!targetSpec) {
      targetSpec = level.pieces.find((spec) => {
        const placed = placedPieces.find((p) => p.pieceId === spec.id);
        return (
          placed &&
          !placed.hintLocked &&
          (placed.row !== spec.solutionRow || placed.col !== spec.solutionCol)
        );
      });
    }
    if (!targetSpec) return;

    const hintCost = stats.shapeHints > 0 ? 0 : 25;
    if (!onUseHint(hintCost)) {
      sound.playInvalid();
      return;
    }

    // Find any placed pieces currently occupying targetSpec's solution cells and send them back to tray
    const conflictingIds = new Set<number>();
    for (let r = 0; r < targetSpec.solutionMatrix.length; r++) {
      for (let c = 0; c < targetSpec.solutionMatrix[0].length; c++) {
        if (targetSpec.solutionMatrix[r][c] === 1) {
          const occupant = occupancyGrid[targetSpec.solutionRow + r]?.[targetSpec.solutionCol + c];
          if (occupant && occupant.pieceId !== targetSpec.id) {
            conflictingIds.add(occupant.pieceId);
          }
        }
      }
    }

    const returnedPieces: TrayShapePiece[] = [];
    placedPieces.forEach((p) => {
      if (conflictingIds.has(p.pieceId)) {
        const spec = level.pieces.find((s) => s.id === p.pieceId);
        if (spec) {
          returnedPieces.push({
            pieceId: spec.id,
            color: spec.color,
            matrix: p.matrix.map((row) => [...row]),
            solutionRow: spec.solutionRow,
            solutionCol: spec.solutionCol,
            solutionMatrix: spec.solutionMatrix.map((row) => [...row]),
          });
        }
      }
    });

    const nextPlaced: PlacedShapePiece[] = [
      ...placedPieces.filter(
        (p) => !conflictingIds.has(p.pieceId) && p.pieceId !== targetSpec!.id
      ),
      {
        pieceId: targetSpec.id,
        color: targetSpec.color,
        row: targetSpec.solutionRow,
        col: targetSpec.solutionCol,
        matrix: targetSpec.solutionMatrix.map((row) => [...row]),
        hintLocked: true,
      },
    ];
    const nextTray = [
      ...trayPieces.filter((p) => p.pieceId !== targetSpec!.id),
      ...returnedPieces,
    ];
    const nextHints = hintsUsed + 1;
    const nextMoves = moves + 1;

    setPlacedPieces(nextPlaced);
    setTrayPieces(nextTray);
    setSelectedPieceId(null);
    setHoverAnchor(null);
    setHintsUsed(nextHints);
    setMoves(nextMoves);
    sound.playTool();

    checkVictory(nextPlaced, nextMoves, nextHints);
  }, [
    checkVictory,
    hintsUsed,
    level.pieces,
    moves,
    occupancyGrid,
    onUseHint,
    placedPieces,
    stats.shapeHints,
    trayPieces,
    wonInfo,
  ]);

  const computeAnchorFromPointer = (
    clientX: number,
    clientY: number,
    isTouch: boolean,
    piece: TrayShapePiece
  ): { row: number; col: number } | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const targetY = isTouch ? clientY - 56 : clientY;
    if (
      clientX < rect.left - 24 ||
      clientX > rect.right + 24 ||
      targetY < rect.top - 24 ||
      targetY > rect.bottom + 24
    ) {
      return null;
    }

    const cellW = rect.width / level.cols;
    const cellH = rect.height / level.rows;
    const centerC = (clientX - rect.left) / cellW - 0.5;
    const centerR = (targetY - rect.top) / cellH - 0.5;

    const pRows = piece.matrix.length;
    const pCols = piece.matrix[0].length;
    const row = Math.max(0, Math.min(level.rows - pRows, Math.round(centerR - (pRows - 1) / 2)));
    const col = Math.max(0, Math.min(level.cols - pCols, Math.round(centerC - (pCols - 1) / 2)));
    return { row, col };
  };

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      if (!cur.moved && dist <= 6) return;

      const anchor = computeAnchorFromPointer(e.clientX, e.clientY, cur.isTouch, cur.piece);
      const next: DragState = {
        ...cur,
        clientX: e.clientX,
        clientY: e.clientY,
        moved: true,
        anchor,
      };
      dragRef.current = next;
      setDragState(next);
    };

    const onUp = () => {
      const cur = dragRef.current;
      if (!cur) return;
      dragRef.current = null;
      setDragState(null);

      if (cur.moved) {
        if (cur.anchor) {
          placePiece(cur.piece, cur.anchor.row, cur.anchor.col);
        } else if (cur.fromPlaced) {
          returnPlacedPieceToTray(cur.piece.pieceId, false);
        }
      } else {
        if (cur.fromPlaced) {
          returnPlacedPieceToTray(cur.piece.pieceId, true);
        } else {
          setSelectedPieceId((prev) => (prev === cur.piece.pieceId ? null : cur.piece.pieceId));
          sound.playPickup();
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragState !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'r' || e.key === 'R') && selectedPieceId !== null && level.allowRotate) {
        handleRotatePiece(selectedPieceId);
      } else if (e.key === 'Escape') {
        setSelectedPieceId(null);
        setHoverAnchor(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRotatePiece, level.allowRotate, selectedPieceId]);

  const placedCount = placedPieces.length;
  const totalPieces = level.pieces.length;

  return (
    <div className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      {/* Compact Sticky Header */}
      <header className="w-full border-b border-[#232D41] bg-[#121823]/95 sticky top-0 z-30">
        <div className="max-w-[1120px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onReturnMenu}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F4F2ED] hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
            >
              Lattice
            </button>
            <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap truncate">
              {isDailyChallenge
                ? `Daily Shape · ${level.shapeTag}`
                : `Level ${level.levelNumber}: ${level.title} · ${level.shapeTag}`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="text-left">
              <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Pieces</div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-[#F4F2ED] leading-none">
                {placedCount}/{totalPieces}
              </div>
            </div>

            <div className="text-left hidden sm:block">
              <div className="text-[11px] text-slate-400 leading-none mb-0.5">Moves</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-emerald-300 leading-none">
                {moves}
                <span className="text-slate-500 font-normal">/{level.parMoves}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-amber-300 font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span>{stats.shapeCoins}</span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onOpenPacks}
                aria-label="Open Shape Packs"
                className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Grid className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">Packs</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={stats.soundMuted ? 'Unmute' : 'Mute'}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 flex items-center justify-center"
              >
                {stats.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                aria-label="Home"
                className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 items-center justify-center"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Play Workspace: Stacked on Mobile/Tablet, Balanced 2-Col on Laptop */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-6 py-3 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-3.5 sm:gap-5 lg:gap-8">
        {/* Left / Top: Target Silhouette Mold */}
        <div className="lg:col-span-6 w-full flex flex-col items-center justify-center gap-2.5">
          <div className="text-center space-y-0.5 px-2">
            <div className="text-xs sm:text-sm text-amber-300 font-medium">
              {isDailyChallenge ? 'Daily Shape' : `Level ${level.levelNumber}: ${level.title}`}{' '}
              <span aria-hidden="true">·</span> {level.shapeTag}
              {level.allowRotate ? ' · Rotate (R)' : ''}
            </div>
            <p className="hidden sm:block text-xs text-slate-400">
              Drag pieces into the silhouette or tap to place. Tap any placed piece to adjust it.
            </p>
          </div>

          <div className="p-3 sm:p-5 rounded-2xl border border-[#253045] bg-[#131924] shadow-[0_18px_45px_rgba(0,0,0,0.45)]">
          <div
            ref={gridRef}
            onMouseLeave={() => setHoverAnchor(null)}
            className="grid gap-[3px] select-none"
            style={{
              gridTemplateColumns: `repeat(${level.cols}, ${cellSizePx}px)`,
              gridTemplateRows: `repeat(${level.rows}, ${cellSizePx}px)`,
            }}
          >
            {level.targetMask.map((row, r) =>
              row.map((activeCell, c) => {
                if (!activeCell) {
                  return <div key={`${r}-${c}`} className="w-full h-full pointer-events-none" />;
                }

                const occupant = occupancyGrid[r][c];
                const isDraggedOrigin =
                  dragState?.moved &&
                  dragState.fromPlaced &&
                  occupant?.pieceId === dragState.piece.pieceId;
                const prevInfo = previewCells.get(`${r}-${c}`);

                // Subtle outer edge highlight on silhouette boundary
                const topEdge = r === 0 || !level.targetMask[r - 1][c] ? 'border-t-2 border-t-[#3E5070]' : '';
                const botEdge =
                  r === level.rows - 1 || !level.targetMask[r + 1][c] ? 'border-b-2 border-b-[#3E5070]' : '';
                const leftEdge = c === 0 || !level.targetMask[r][c - 1] ? 'border-l-2 border-l-[#3E5070]' : '';
                const rightEdge =
                  c === level.cols - 1 || !level.targetMask[r][c + 1] ? 'border-r-2 border-r-[#3E5070]' : '';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    aria-label={`Shape cell ${r + 1},${c + 1}`}
                    onMouseEnter={() => {
                      if (selectedPiece) {
                        const pRows = selectedPiece.matrix.length;
                        const pCols = selectedPiece.matrix[0].length;
                        setHoverAnchor({
                          row: Math.max(0, Math.min(level.rows - pRows, r - Math.floor(pRows / 2))),
                          col: Math.max(0, Math.min(level.cols - pCols, c - Math.floor(pCols / 2))),
                        });
                      }
                    }}
                    onPointerDown={(e) => {
                      if (e.button !== 0 || wonInfo) return;
                      if (occupant && !occupant.hintLocked && !selectedPiece) {
                        const spec = level.pieces.find((s) => s.id === occupant.pieceId);
                        if (!spec) return;
                        const pieceObj: TrayShapePiece = {
                          pieceId: spec.id,
                          color: spec.color,
                          matrix: occupant.matrix.map((mr) => [...mr]),
                          solutionRow: spec.solutionRow,
                          solutionCol: spec.solutionCol,
                          solutionMatrix: spec.solutionMatrix.map((mr) => [...mr]),
                        };
                        const next: DragState = {
                          piece: pieceObj,
                          fromPlaced: true,
                          startX: e.clientX,
                          startY: e.clientY,
                          clientX: e.clientX,
                          clientY: e.clientY,
                          isTouch: e.pointerType === 'touch',
                          moved: false,
                          anchor: null,
                        };
                        dragRef.current = next;
                        setDragState(next);
                      }
                    }}
                    onClick={() => {
                      if (selectedPiece) {
                        const pRows = selectedPiece.matrix.length;
                        const pCols = selectedPiece.matrix[0].length;
                        const anchorR = Math.max(
                          0,
                          Math.min(level.rows - pRows, r - Math.floor(pRows / 2))
                        );
                        const anchorC = Math.max(
                          0,
                          Math.min(level.cols - pCols, c - Math.floor(pCols / 2))
                        );
                        placePiece(selectedPiece, anchorR, anchorC);
                      }
                    }}
                    style={{ touchAction: 'none' }}
                    className={`relative w-full h-full rounded-[6px] p-[1px] bg-[#0B1018] border border-[#243045] ${topEdge} ${botEdge} ${leftEdge} ${rightEdge} transition-colors`}
                  >
                    {occupant && !isDraggedOrigin && (
                      <div
                        className={`w-full h-full animate-tile-pop ${
                          occupant.hintLocked ? 'ring-2 ring-amber-300/80 rounded-[6px]' : ''
                        }`}
                      >
                        <TileVisual color={occupant.color} />
                      </div>
                    )}

                    {prevInfo && activePreviewPiece && (!occupant || isDraggedOrigin) && (
                      <div className="absolute inset-0 p-[1px] pointer-events-none">
                        <TileVisual
                          color={activePreviewPiece.color}
                          isGhost
                          ghostInvalid={!prevInfo.valid}
                        />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
          </div>
        </div>

        {/* Right / Bottom: Piece Bank & Action Controls */}
        <div className="lg:col-span-6 w-full flex flex-col items-center gap-3 sm:gap-4">
          {/* Action Strip: Rotate + Hint + Reset */}
          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
            {level.allowRotate && (
              <button
                type="button"
                disabled={selectedPieceId === null}
                onClick={() => selectedPieceId !== null && handleRotatePiece(selectedPieceId)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-amber-200 flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCw className="w-4 h-4 text-amber-400" />
                <span>Rotate (R)</span>
              </button>
            )}

            <button
              type="button"
              disabled={trayPieces.length === 0 || (stats.shapeHints <= 0 && stats.shapeCoins < 25)}
              onClick={handleHintAction}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-emerald-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lightbulb className="w-4 h-4 text-emerald-400" />
              <span>
                {stats.shapeHints > 0 ? `Hint (${stats.shapeHints} Free)` : 'Hint (25c)'}
              </span>
            </button>

            <button
              type="button"
              disabled={placedPieces.length === 0}
              onClick={() => initLevel(level)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          {/* Unplaced Piece Bank */}
          <div className="w-full max-w-[540px] flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 min-h-[96px] p-2.5 sm:p-4 rounded-xl border border-[#222D40] bg-[#121824]">
            {trayPieces.length === 0 ? (
              <span className="text-xs text-emerald-300 font-medium">
                All pieces fitted!
              </span>
            ) : (
              trayPieces.map((piece) => {
                const isSelected = selectedPieceId === piece.pieceId;
                const isDraggingThis =
                  dragState?.moved && !dragState.fromPlaced && dragState.piece.pieceId === piece.pieceId;
                const pRows = piece.matrix.length;
                const pCols = piece.matrix[0].length;
                const maxD = Math.max(pRows, pCols);
                const tilePx = viewportSize.w < 640 ? (maxD >= 4 ? 14 : 18) : maxD >= 4 ? 18 : 22;

                return (
                  <div key={piece.pieceId} className="relative group">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (e.button !== 0 || wonInfo) return;
                        const next: DragState = {
                          piece,
                          fromPlaced: false,
                          startX: e.clientX,
                          startY: e.clientY,
                          clientX: e.clientX,
                          clientY: e.clientY,
                          isTouch: e.pointerType === 'touch',
                          moved: false,
                          anchor: null,
                        };
                        dragRef.current = next;
                        setDragState(next);
                      }}
                      style={{ touchAction: 'none' }}
                      className={`min-w-[74px] sm:min-w-[86px] min-h-[72px] sm:min-h-[84px] p-2 sm:p-2.5 rounded-xl border transition-all flex items-center justify-center cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'border-amber-400 bg-[#1B2436] shadow-[0_0_16px_rgba(217,138,43,0.2)] -translate-y-0.5'
                          : 'border-[#273348] bg-[#161E2C] hover:border-[#3A4C6C]'
                      }`}
                    >
                      <div
                        className={`grid gap-[2px] ${isDraggingThis ? 'opacity-20' : 'opacity-100'}`}
                        style={{
                          gridTemplateColumns: `repeat(${pCols}, ${tilePx}px)`,
                          gridTemplateRows: `repeat(${pRows}, ${tilePx}px)`,
                        }}
                      >
                        {piece.matrix.map((row, pr) =>
                          row.map((val, pc) => (
                            <div key={`${pr}-${pc}`} className="w-full h-full">
                              {val === 1 ? <TileVisual color={piece.color} size="tray" /> : null}
                            </div>
                          ))
                        )}
                      </div>
                    </button>

                    {level.allowRotate && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRotatePiece(piece.pieceId);
                        }}
                        aria-label="Rotate piece 90 degrees"
                        className="absolute -top-2 -right-2 w-7 h-7 sm:w-7 sm:h-7 rounded-full border border-[#32415B] bg-[#1A2334] hover:bg-[#26334B] text-amber-300 flex items-center justify-center shadow"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Floating Piece Under Cursor/Finger */}
      {dragState?.moved && (
        <div
          className="pointer-events-none fixed z-50 drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
          style={{
            left: dragState.clientX,
            top: dragState.isTouch ? dragState.clientY - 56 : dragState.clientY,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            className="grid gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${dragState.piece.matrix[0].length}, ${cellSizePx}px)`,
              gridTemplateRows: `repeat(${dragState.piece.matrix.length}, ${cellSizePx}px)`,
            }}
          >
            {dragState.piece.matrix.map((row, pr) =>
              row.map((val, pc) => (
                <div key={`${pr}-${pc}`} className="w-full h-full">
                  {val === 1 ? <TileVisual color={dragState.piece.color} /> : null}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Level Victory Modal */}
      {wonInfo && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm rounded-xl border border-emerald-500/40 bg-[#151C28] p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl text-center max-h-[90dvh] overflow-y-auto">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-300">
                {level.shapeTag} Assembled
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F4F2ED]">Shape Complete!</h2>
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 transition-transform ${
                    wonInfo.stars >= s
                      ? 'text-amber-400 fill-amber-400 scale-105'
                      : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#101622] border border-[#232E42]">
                <div className="text-slate-400">Moves Used</div>
                <div className="font-mono-num text-base font-bold text-[#F4F2ED] mt-0.5">
                  {moves} <span className="text-slate-500 font-normal">/ {level.parMoves}</span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#101622] border border-[#232E42]">
                <div className="text-slate-400">Coins Earned</div>
                <div className="font-mono-num text-base font-bold text-amber-300 mt-0.5">
                  +{wonInfo.coinsEarned}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const txt = formatShapeShareText({
                    title: level.title,
                    shapeTag: level.shapeTag,
                    isDaily: isDailyChallenge,
                    dateKey: getTodayKey(),
                    stars: wonInfo.stars,
                    moves,
                    parMoves: level.parMoves,
                    pieceCount: level.pieces.length,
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

              {hasNextLevel && !isDailyChallenge ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Next Shape Level</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPacks}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Grid className="w-4 h-4" />
                  <span>Choose Next Pack</span>
                </button>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => initLevel(level)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-200 font-medium text-xs"
                >
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onReturnMenu}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-xs"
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
