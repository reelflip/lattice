import React from 'react';
import {
  ActiveTool,
  BoardGrid,
  ClearingCellFX,
  FloatingCallout,
  PieceShape,
} from '../types/game';
import { BOARD_SIZE } from '../utils/pieces';
import { ClearPreview } from '../utils/boardEngine';
import { TileVisual } from './TileVisual';

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  board: BoardGrid;
  activePiece: PieceShape | null;
  hoverAnchor: { row: number; col: number } | null;
  preview: ClearPreview | null;
  activeTool: ActiveTool;
  overdriveTurns: number;
  boardShaking: boolean;
  clearingFX: ClearingCellFX[];
  floatingCallouts: FloatingCallout[];
  onHoverAnchorChange: (anchor: { row: number; col: number } | null) => void;
  onCellClick: (row: number, col: number) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  boardRef,
  board,
  activePiece,
  hoverAnchor,
  preview,
  activeTool,
  overdriveTurns,
  boardShaking,
  clearingFX,
  floatingCallouts,
  onHoverAnchorChange,
  onCellClick,
}) => {
  const clearingMap = React.useMemo(() => {
    const map = new Map<string, ClearingCellFX>();
    clearingFX.forEach((fx) => map.set(fx.key, fx));
    return map;
  }, [clearingFX]);

  const ghostCells = React.useMemo(() => {
    const set = new Set<string>();
    if (!activePiece || !hoverAnchor || activeTool === 'HAMMER') return set;
    for (let r = 0; r < activePiece.matrix.length; r++) {
      for (let c = 0; c < activePiece.matrix[0].length; c++) {
        if (activePiece.matrix[r][c] === 1) {
          const br = hoverAnchor.row + r;
          const bc = hoverAnchor.col + c;
          if (br >= 0 && br < BOARD_SIZE && bc >= 0 && bc < BOARD_SIZE) {
            set.add(`${br}-${bc}`);
          }
        }
      }
    }
    return set;
  }, [activePiece, activeTool, hoverAnchor]);

  const getAnchorForCell = (r: number, c: number) => {
    if (activeTool === 'HAMMER' || !activePiece) return { row: r, col: c };
    const rows = activePiece.matrix.length;
    const cols = activePiece.matrix[0].length;
    return {
      row: Math.max(0, Math.min(BOARD_SIZE - rows, r - Math.floor(rows / 2))),
      col: Math.max(0, Math.min(BOARD_SIZE - cols, c - Math.floor(cols / 2))),
    };
  };

  return (
    <div className="relative w-full max-w-[min(468px,calc(100dvh-285px),94vw)] lg:max-w-[min(468px,calc(100dvh-128px))] aspect-square mx-auto select-none">
      <div
        ref={boardRef}
        onMouseLeave={() => onHoverAnchorChange(null)}
        className={`relative w-full h-full p-2 rounded-2xl border bg-[#131924] shadow-[0_18px_50px_rgba(0,0,0,0.55)] transition-colors duration-200 ${
          overdriveTurns > 0
            ? 'border-amber-400/80 shadow-[0_0_28px_rgba(217,138,43,0.28)]'
            : 'border-[#273349]'
        } ${boardShaking ? 'animate-board-shake' : ''}`}
      >
        <div className="grid grid-cols-9 grid-rows-9 w-full h-full gap-[3px] rounded-xl overflow-hidden bg-[#0E131C] p-[3px]">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r}-${c}`;
              const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
              const isGhost = ghostCells.has(key);
              const isPreviewClear = Boolean(preview?.valid && preview.clearingKeys.has(key));
              const isHammerTarget =
                activeTool === 'HAMMER' && hoverAnchor?.row === r && hoverAnchor?.col === c;
              const clearFX = clearingMap.get(key);

              // Extra hairline visual separation at 3x3 subgrid edges
              const boxBorderRight = c === 2 || c === 5 ? 'mr-[2px]' : '';
              const boxBorderBottom = r === 2 || r === 5 ? 'mb-[2px]' : '';

              return (
                <button
                  key={key}
                  type="button"
                  data-row={r}
                  data-col={c}
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  onMouseEnter={() => {
                    if (activePiece || activeTool === 'HAMMER') {
                      onHoverAnchorChange(getAnchorForCell(r, c));
                    }
                  }}
                  onClick={() => onCellClick(r, c)}
                  className={`relative w-full h-full rounded-[6px] p-[1px] transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${boxBorderRight} ${boxBorderBottom} ${
                    isPreviewClear
                      ? 'bg-amber-400/20'
                      : isAltBox
                        ? 'bg-[#1B2333]'
                        : 'bg-[#151C29]'
                  } ${
                    activeTool === 'HAMMER' && cell
                      ? 'cursor-crosshair'
                      : activePiece
                        ? 'cursor-pointer'
                        : 'cursor-default'
                  }`}
                >
                  {cell && (
                    <div
                      className={`w-full h-full ${
                        cell.placedAt && Date.now() - cell.placedAt < 350 ? 'animate-tile-pop' : ''
                      } ${isHammerTarget ? 'ring-2 ring-rose-400 rounded-[6px] brightness-125' : ''}`}
                    >
                      <TileVisual
                        color={cell.color}
                        kind={cell.kind}
                        isClearingPreview={isPreviewClear}
                      />
                    </div>
                  )}

                  {!cell && clearFX && (
                    <div className="w-full h-full animate-tile-clear">
                      <TileVisual color={clearFX.color} kind={clearFX.kind} />
                    </div>
                  )}

                  {!cell && !clearFX && isGhost && activePiece && (
                    <TileVisual
                      color={activePiece.color}
                      isGhost
                      ghostInvalid={!preview?.valid}
                    />
                  )}

                  {cell && isGhost && activePiece && (
                    <div className="absolute inset-0 p-[1px] pointer-events-none">
                      <TileVisual color={activePiece.color} isGhost ghostInvalid />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Floating Score & Combo Callouts */}
        <div className="pointer-events-none absolute inset-0 overflow-visible z-20">
          {floatingCallouts.map((callout) => {
            const topPct = Math.max(12, Math.min(88, ((callout.row + 0.5) / BOARD_SIZE) * 100));
            const leftPct = Math.max(16, Math.min(84, ((callout.col + 0.5) / BOARD_SIZE) * 100));
            const colorClass =
              callout.accent === 'amber'
                ? 'text-amber-300'
                : callout.accent === 'emerald'
                  ? 'text-emerald-300'
                  : callout.accent === 'coral'
                    ? 'text-rose-300'
                    : 'text-[#F4F2ED]';

            return (
              <div
                key={callout.id}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className="animate-float-up absolute text-center whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
              >
                <div className={`font-mono-num text-lg sm:text-xl font-bold tracking-tight ${colorClass}`}>
                  {callout.title}
                </div>
                {callout.subtitle && (
                  <div className="text-xs font-semibold text-[#F4F2ED] tracking-wide">
                    {callout.subtitle}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
