"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { Person, AddType } from "@/app/tree/page";

const ZOOM_MIN = 0.6;
const ZOOM_MAX = 1.6;
const ZOOM_STEP = 0.15;

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 800;
const CX = 500;
const CY = 400;
const TOP_Y = 120;
const BOTTOM_Y = 680;
const TRUNK_TOP = 140;
const TRUNK_BOTTOM = 660;
const PARENT_OFFSET = 140;
/** Fixed spacing step for siblings and children (orthogonal bus layout). */
const SPACING = 140;
/** Gap (px) between bus line and top of node row so labels don't collide. */
const BUS_GAP = 15;

const CHIP_OFFSET = 90;
const SELECTED_NODE_SIZE = 128;
const SMALL_NODE_SIZE = 72;
const CENTER_NODE_RADIUS = SELECTED_NODE_SIZE / 2;
const SMALL_NODE_RADIUS = SMALL_NODE_SIZE / 2;

/** Sibling bus: 12–18px above top of center node in row. */
const SIBLING_BUS_Y = CY - CENTER_NODE_RADIUS - BUS_GAP;
/** Child bus: 12–18px above top of child node row. */
const CHILD_BUS_Y = BOTTOM_Y - SMALL_NODE_RADIUS - BUS_GAP;

const STROKE_TRUNK = "rgb(113, 113, 122)";
const STROKE_PARENT = "rgb(251, 191, 36)";
const STROKE_REL = "rgb(59, 130, 246)";

function placeholderImageUrl(id: string, size = 256) {
  return `https://api.dicebear.com/7.x/avataaars/png?seed=${encodeURIComponent(id)}&size=${size}`;
}

type TreeCanvasProps = {
  people: Record<string, Person>;
  trunkId: string;
  selectedId: string;
  onSelect: (id: string) => void;
  onActionClick: (type: AddType) => void;
  onRemoveParent: (parentId: string) => void;
  onRemoveChild: (childId: string) => void;
  onRemoveSibling: (siblingId: string) => void;
};

function pct(x: number, y: number) {
  return {
    left: `${(x / VIEW_WIDTH) * 100}%`,
    top: `${(y / VIEW_HEIGHT) * 100}%`,
  };
}

/** Sibling index -> x position (alternate left/right from center, step SPACING). */
function siblingX(i: number): number {
  const slot = Math.floor(i / 2) + 1;
  return i % 2 === 0 ? CX - SPACING * slot : CX + SPACING * slot;
}

/** Child index -> x position (centered around CX, step SPACING). */
function childX(i: number, n: number): number {
  return CX + (i - (n - 1) / 2) * SPACING;
}

export default function TreeCanvas({ people, trunkId, selectedId, onSelect, onActionClick, onRemoveParent, onRemoveChild, onRemoveSibling }: TreeCanvasProps) {
  const trunk = people[trunkId];
  if (!trunk) return null;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ clientX: 0, clientY: 0, panX: 0, panY: 0 });

  const handlePanStart = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      setIsDragging(true);
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    },
    [pan.x, pan.y]
  );

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      const { clientX, clientY, panX, panY } = dragStartRef.current;
      setPan({ x: panX + e.clientX - clientX, y: panY + e.clientY - clientY });
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isDragging]);

  const zoomIn = useCallback(() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP)), []);
  const zoomOut = useCallback(() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP)), []);

  const parents = trunk.parentIds.map((id) => people[id]).filter(Boolean);
  const children = trunk.childIds.map((id) => people[id]).filter(Boolean);
  const siblings = trunk.siblingIds.map((id) => people[id]).filter(Boolean);

  const canAddParent = parents.length < 2;

  return (
    <div
      className="absolute inset-0 w-full h-full"
      style={{
        background:
          "radial-gradient(circle at 50% 50%, rgba(43, 108, 238, 0.06) 0%, transparent 70%)",
      }}
    >
      {/* Left-side zoom: two buttons, lower */}
      <div className="absolute left-4 bottom-12 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= ZOOM_MAX}
          className="w-10 h-10 rounded-full bg-zinc-800/90 border border-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-200"
          aria-label="Zoom in"
        >
          <span className="text-lg font-medium leading-none">+</span>
        </button>
        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= ZOOM_MIN}
          className="w-10 h-10 rounded-full bg-zinc-800/90 border border-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-200"
          aria-label="Zoom out"
        >
          <span className="text-lg font-medium leading-none">−</span>
        </button>
      </div>

      {/* Pannable/zoomable viewport: single transform container for SVG + nodes */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`absolute inset-0 w-full h-full ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center",
          }}
          onMouseDown={handlePanStart}
          role="presentation"
        >
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Neutral trunk (vertical spine): gap at center node so line doesn't enter circle */}
        <path
          d={`M ${CX} ${TRUNK_TOP} L ${CX} ${CY - CENTER_NODE_RADIUS} M ${CX} ${CY + CENTER_NODE_RADIUS} L ${CX} ${TRUNK_BOTTOM}`}
          fill="none"
          stroke={STROKE_TRUNK}
          strokeWidth="3"
          strokeOpacity="0.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Parents: lines start at bottom of parent circle(s), end at top of center node */}
        {parents.length === 1 && (
          <path
            d={`M ${CX} ${TOP_Y + SMALL_NODE_RADIUS} L ${CX} ${CY - CENTER_NODE_RADIUS}`}
            fill="none"
            stroke={STROKE_PARENT}
            strokeWidth="2"
            strokeOpacity="0.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {parents.length === 2 && (
          <g stroke={STROKE_PARENT} strokeWidth="2" strokeOpacity="0.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d={`M ${CX - PARENT_OFFSET} ${TOP_Y + SMALL_NODE_RADIUS} H ${CX + PARENT_OFFSET}`} />
            <path d={`M ${CX} ${TOP_Y + SMALL_NODE_RADIUS} L ${CX} ${CY - CENTER_NODE_RADIUS}`} />
          </g>
        )}

        {/* Sibling bus: horizontal line; ticks stop at top edge of each node circle */}
        {siblings.length > 0 && (() => {
          const siblingXs = siblings.map((_, i) => siblingX(i));
          const busLeft = Math.min(CX, ...siblingXs);
          const busRight = Math.max(CX, ...siblingXs);
          return (
            <g fill="none" stroke={STROKE_REL} strokeLinecap="round" strokeLinejoin="round">
              <path d={`M ${busLeft} ${SIBLING_BUS_Y} H ${busRight}`} strokeWidth="2" strokeOpacity="0.8" />
              <path d={`M ${CX} ${SIBLING_BUS_Y} V ${CY - CENTER_NODE_RADIUS}`} strokeWidth="2" strokeOpacity="0.9" />
              {siblings.map((_, i) => (
                <path key={i} d={`M ${siblingX(i)} ${SIBLING_BUS_Y} V ${CY - SMALL_NODE_RADIUS}`} strokeWidth="2" strokeOpacity="0.9" />
              ))}
            </g>
          );
        })()}

        {/* Children bus: vertical from bottom of center node to bus; drops stop at top edge of child circles */}
        {children.length > 0 && (() => {
          const xs = children.map((_, i) => childX(i, children.length));
          const busLeft = Math.min(...xs);
          const busRight = Math.max(...xs);
          const childNodeTop = BOTTOM_Y - SMALL_NODE_RADIUS;
          return (
            <g fill="none" stroke={STROKE_REL} strokeLinecap="round" strokeLinejoin="round">
              <path d={`M ${CX} ${CY + CENTER_NODE_RADIUS} L ${CX} ${CHILD_BUS_Y}`} strokeWidth="2" strokeOpacity="0.8" />
              <path d={`M ${busLeft} ${CHILD_BUS_Y} H ${busRight}`} strokeWidth="2" strokeOpacity="0.8" />
              {children.map((_, i) => (
                <path key={i} d={`M ${childX(i, children.length)} ${CHILD_BUS_Y} V ${childNodeTop}`} strokeWidth="2" strokeOpacity="0.9" />
              ))}
            </g>
          );
        })()}
      </svg>

      {/* Add chips: anchored to center (trunk) node; add to trunk only */}
      {canAddParent && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
          style={pct(CX, CY - CHIP_OFFSET)}
        >
          <button
            type="button"
            onClick={() => onActionClick("parent")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-amber-200 border border-amber-400/50 bg-zinc-900/90 hover:border-amber-400 hover:bg-amber-500/20 transition-colors"
          >
            <span className="text-xs">+</span>
            Add Parent
          </button>
        </div>
      )}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
        style={pct(CX - CHIP_OFFSET, CY)}
      >
        <button
          type="button"
          onClick={() => onActionClick("sibling")}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-blue-200 border border-blue-400/50 bg-zinc-900/90 hover:border-blue-400 hover:bg-blue-500/20 transition-colors"
        >
          <span className="text-xs">+</span>
          Sibling
        </button>
      </div>
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
        style={pct(CX, CY + CHIP_OFFSET)}
      >
        <button
          type="button"
          onClick={() => onActionClick("child")}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-blue-200 border border-blue-400/50 bg-zinc-900/90 hover:border-blue-400 hover:bg-blue-500/20 transition-colors"
        >
          <span className="text-xs">+</span>
          Add Child
        </button>
      </div>

      {parents.map((p, i) => {
        const x =
          parents.length === 1 ? CX : i === 0 ? CX - PARENT_OFFSET : CX + PARENT_OFFSET;
        const { left, top } = pct(x, TOP_Y);
        const isSelected = p.id === selectedId;
        const size = SMALL_NODE_SIZE;
        return (
          <div
            key={p.id}
            className="absolute flex flex-col items-center -translate-x-1/2 -translate-y-1/2 group"
            style={{ left, top }}
          >
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(p.id);
                }}
                className={`rounded-full overflow-hidden cursor-pointer transition-all duration-200 border-2 flex-shrink-0 hover:border-amber-400/80 ${
                  isSelected
                    ? "border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.4)]"
                    : "border-amber-400/50 shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
                }`}
                style={{ width: size, height: size }}
              >
                <img
                  src={placeholderImageUrl(p.id, size * 2)}
                  alt=""
                  className={`w-full h-full object-cover ${isSelected ? "" : "grayscale opacity-70"}`}
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveParent(p.id);
                }}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500/90 border border-red-400/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow"
                aria-label="Remove parent"
              >
                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-amber-200/80 uppercase tracking-widest whitespace-nowrap max-w-[88px] truncate">
              {p.name}
            </span>
          </div>
        );
      })}

      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20"
        style={pct(CX, CY)}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(trunk.id);
          }}
          className={`rounded-full overflow-hidden cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-blue-400/50 flex-shrink-0 ${
            selectedId === trunkId
              ? "border-4 border-blue-500 shadow-[0_0_36px_rgba(59,130,246,0.5)] hover:border-blue-400"
              : "border-2 border-blue-400/60 shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:border-blue-400/80"
          }`}
          style={{ width: SELECTED_NODE_SIZE, height: SELECTED_NODE_SIZE }}
        >
          <img
            src={placeholderImageUrl(trunk.id, SELECTED_NODE_SIZE * 2)}
            alt=""
            className={`w-full h-full object-cover ${selectedId === trunkId ? "" : "grayscale opacity-80"}`}
          />
        </button>
        <span className={`mt-2 text-xs uppercase tracking-widest whitespace-nowrap max-w-[140px] truncate ${selectedId === trunkId ? "font-semibold text-blue-100" : "font-medium text-blue-200/80"}`}>
          {trunk.name}
        </span>
      </div>

      {children.map((c, i) => {
        const x = childX(i, children.length);
        const { left, top } = pct(x, BOTTOM_Y);
        const isSelected = c.id === selectedId;
        const size = SMALL_NODE_SIZE;
        return (
          <div
            key={c.id}
            className="absolute flex flex-col items-center -translate-x-1/2 -translate-y-1/2 group"
            style={{ left, top }}
          >
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(c.id);
                }}
                className={`rounded-full overflow-hidden cursor-pointer transition-all duration-200 border-2 flex-shrink-0 hover:border-blue-400/80 ${
                  isSelected
                    ? "border-blue-400 shadow-[0_0_24px_rgba(59,130,246,0.35)]"
                    : "border-blue-400/40 shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
                }`}
                style={{ width: size, height: size }}
              >
                <img
                  src={placeholderImageUrl(c.id, size * 2)}
                  alt=""
                  className={`w-full h-full object-cover ${isSelected ? "" : "grayscale opacity-60"}`}
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveChild(c.id);
                }}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500/90 border border-red-400/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow"
                aria-label="Remove child"
              >
                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-blue-200/70 uppercase tracking-widest whitespace-nowrap max-w-[88px] truncate">
              {c.name}
            </span>
          </div>
        );
      })}

      {siblings.map((s, i) => {
        const x = siblingX(i);
        const { left, top } = pct(x, CY);
        const isSelected = s.id === selectedId;
        const size = SMALL_NODE_SIZE;
        return (
          <div
            key={s.id}
            className="absolute flex flex-col items-center -translate-x-1/2 -translate-y-1/2 group"
            style={{ left, top }}
          >
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(s.id);
                }}
                className={`rounded-full overflow-hidden cursor-pointer transition-all duration-200 border-2 flex-shrink-0 hover:border-blue-400/80 ${
                  isSelected
                    ? "border-blue-400 shadow-[0_0_24px_rgba(59,130,246,0.35)]"
                    : "border-blue-400/40 shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
                }`}
                style={{ width: size, height: size }}
              >
                <img
                  src={placeholderImageUrl(s.id, size * 2)}
                  alt=""
                  className={`w-full h-full object-cover ${isSelected ? "" : "grayscale opacity-60"}`}
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveSibling(s.id);
                }}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500/90 border border-red-400/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow"
                aria-label="Remove sibling"
              >
                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
            <span className="mt-1.5 text-[10px] font-medium text-blue-200/70 uppercase tracking-widest whitespace-nowrap max-w-[88px] truncate">
              {s.name}
            </span>
          </div>
        );
      })}
        </div>
      </div>
    </div>
  );
}
