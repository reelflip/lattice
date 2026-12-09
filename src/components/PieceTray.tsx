import React, { useEffect, useRef, useState } from 'react';
import { ActiveTool, TraySlot } from '../types/game';
import { BOARD_SIZE } from '../utils/pieces';
import { TileVisual } from './TileVisual';

interface PieceTrayProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  tray: TraySlot[];
  selectedUid: string | null;
  placeableMap: Record<string, boolean>;
  activeTool: ActiveTool;
  onSelectSlot: (uid: string) => void;
  onDragPreview: (uid: string | null, anchor: { row: number; col: number } | null) => void;
  onDragDrop: (slot: TraySlot, anchor: { row: number; col: number } | null) => void;
}

interface DragState {
  slot: TraySlot;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  isTouch: boolean;
  moved: boolean;
  anchor: { row: number; col: number } | null;
  dragCellPx: number;
}

export const PieceTray: React.FC<PieceTrayProps> = ({
  boardRef,
  tray,
  selectedUid,
  placeableMap,
  activeTool,
  onSelectSlot,
  onDragPreview,
  onDragDrop,
}) => {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = dragState;

  const callbacksRef = useRef({ onSelectSlot, onDragPreview, onDragDrop });
  callbacksRef.current = { onSelectSlot, onDragPreview, onDragDrop };

  const computeBoardCellPx = (): number => {
    const boardEl = boardRef.current;
    if (!boardEl) return 38;
    const width = boardEl.getBoundingClientRect().width;
    if (!width) return 38;
    return Math.max(24, Math.min(48, Math.round((width - 22 - (BOARD_SIZE - 1) * 3) / BOARD_SIZE)));
  };

  const computeBoardAnchor = (
    clientX: number,
    clientY: number,
    isTouch: boolean,
    slot: TraySlot
  ): { row: number; col: number } | null => {
    const boardEl = boardRef.current;
    if (!boardEl) return null;
    const rect = boardEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const targetY = isTouch ? clientY - 56 : clientY;
    if (
      clientX < rect.left - 18 ||
      clientX > rect.right + 18 ||
      targetY < rect.top - 18 ||
      targetY > rect.bottom + 18
    ) {
      return null;
    }

    const pad = 11;
    const innerSize = rect.width - pad * 2;
    const cellSize = innerSize / BOARD_SIZE;
    const centerC = (clientX - (rect.left + pad)) / cellSize - 0.5;
    const centerR = (targetY - (rect.top + pad)) / cellSize - 0.5;

    const rows = slot.shape.matrix.length;
    const cols = slot.shape.matrix[0].length;
    const row = Math.max(0, Math.min(BOARD_SIZE - rows, Math.round(centerR - (rows - 1) / 2)));
    const col = Math.max(0, Math.min(BOARD_SIZE - cols, Math.round(centerC - (cols - 1) / 2)));
    return { row, col };
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const moved = current.moved || Math.hypot(dx, dy) > 6;

      if (!moved) return;

      const anchor = computeBoardAnchor(e.clientX, e.clientY, current.isTouch, current.slot);
      const next: DragState = {
        ...current,
        clientX: e.clientX,
        clientY: e.clientY,
        moved: true,
        anchor,
      };
      dragRef.current = next;
      setDragState(next);
      callbacksRef.current.onDragPreview(current.slot.uid, anchor);
    };

    const handleUp = () => {
      const current = dragRef.current;
      if (!current) return;

      dragRef.current = null;
      setDragState(null);

      if (current.moved) {
        callbacksRef.current.onDragDrop(current.slot, current.anchor);
      } else {
        callbacksRef.current.onSelectSlot(current.slot.uid);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderPieceGrid = (slot: TraySlot, cellPx: number, sizeMode: 'tray' | 'board') => {
    const rows = slot.shape.matrix.length;
    const cols = slot.shape.matrix[0].length;
    return (
      <div
        className="grid gap-[2px]"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
        }}
      >
        {slot.shape.matrix.map((row, r) =>
          row.map((val, c) => (
            <div key={`${r}-${c}`} className="w-full h-full">
              {val === 1 ? (
                <TileVisual color={slot.shape.color} size={sizeMode} />
              ) : null}
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <>
      <div className="w-full max-w-[468px] grid grid-cols-3 gap-2 sm:gap-2.5 select-none">
        {tray.map((slot, index) => {
          const isSelected = selectedUid === slot.uid;
          const canPlace = placeableMap[slot.uid] !== false;
          const isDraggingThis = dragState?.moved && dragState.slot.uid === slot.uid;
          const maxDim = Math.max(slot.shape.matrix.length, slot.shape.matrix[0].length);
          const cellPx = maxDim >= 5 ? 12 : maxDim === 4 ? 15 : maxDim === 3 ? 18 : 21;

          if (slot.used) {
            return (
              <div
                key={slot.uid}
                className="h-[92px] sm:h-[112px] rounded-xl border border-dashed border-[#222C3E] bg-[#111722]/60 flex items-center justify-center"
              >
                <span className="text-[11px] text-slate-600">Placed</span>
              </div>
            );
          }

          return (
            <button
              key={slot.uid}
              type="button"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                if (activeTool === 'ROTATE') {
                  onSelectSlot(slot.uid);
                  return;
                }
                const next: DragState = {
                  slot,
                  startX: e.clientX,
                  startY: e.clientY,
                  clientX: e.clientX,
                  clientY: e.clientY,
                  isTouch: e.pointerType === 'touch',
                  moved: false,
                  anchor: null,
                  dragCellPx: computeBoardCellPx(),
                };
                dragRef.current = next;
                setDragState(next);
              }}
              aria-label={`Piece ${index + 1}: ${slot.shape.name}`}
              style={{ touchAction: 'none' }}
              className={`relative h-[92px] sm:h-[112px] rounded-xl border transition-all duration-150 flex flex-col items-center justify-center p-1.5 sm:p-2 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isSelected
                  ? 'border-amber-400 bg-[#1B2436] shadow-[0_0_20px_rgba(217,138,43,0.18)] -translate-y-0.5'
                  : canPlace
                    ? 'border-[#273348] bg-[#151C2A] hover:border-[#394A68] hover:bg-[#192233]'
                    : 'border-[#222A3A] bg-[#131924] opacity-45'
              } ${activeTool === 'ROTATE' ? 'ring-1 ring-amber-400/50 cursor-pointer' : ''}`}
            >
              <div className={isDraggingThis ? 'opacity-20' : 'opacity-100'}>
                {renderPieceGrid(slot, cellPx, 'tray')}
              </div>

              <span className="absolute top-1.5 left-2 font-mono-num text-[10px] text-slate-500">
                {index + 1}
              </span>

              {!canPlace && (
                <span className="absolute bottom-1 text-[10px] font-medium text-rose-300/90">
                  No fit
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Floating 2D Piece Follow During Drag */}
      {dragState?.moved && (
        <div
          className="pointer-events-none fixed z-50 drop-shadow-[0_14px_24px_rgba(0,0,0,0.6)]"
          style={{
            left: dragState.clientX,
            top: dragState.isTouch ? dragState.clientY - 56 : dragState.clientY,
            transform: 'translate(-50%, -50%) scale(1.04)',
          }}
        >
          {renderPieceGrid(dragState.slot, dragState.dragCellPx, 'board')}
        </div>
      )}
    </>
  );
};
