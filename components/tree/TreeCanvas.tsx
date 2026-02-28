"use client";

import type { Person, AddType } from "@/app/tree/page";

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 800;
const CX = 500;
const CY = 400;
const TOP_Y = 120;
const BOTTOM_Y = 680;
const SIBLING_LEFT = 280;
const SIBLING_RIGHT = 720;

type TreeCanvasProps = {
  people: Record<string, Person>;
  selectedId: string;
  onActionClick: (type: AddType) => void;
};

function pct(x: number, y: number) {
  return {
    left: `${(x / VIEW_WIDTH) * 100}%`,
    top: `${(y / VIEW_HEIGHT) * 100}%`,
  };
}

export default function TreeCanvas({ people, selectedId, onActionClick }: TreeCanvasProps) {
  const selected = people[selectedId];
  if (!selected) return null;

  const parents = selected.parentIds.map((id) => people[id]).filter(Boolean);
  const children = selected.childIds.map((id) => people[id]).filter(Boolean);
  const siblings = selected.siblingIds.map((id) => people[id]).filter(Boolean);

  return (
    <>
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {parents.map((_, i) => {
          const px = parents.length === 1 ? CX : 350 + i * 300;
          return (
            <path
              key={i}
              d={`M ${px} ${TOP_Y} Q ${px} ${(TOP_Y + CY) / 2} ${CX} ${CY}`}
              fill="none"
              stroke="rgb(251, 191, 36)"
              strokeWidth="2"
              opacity="0.8"
            />
          );
        })}
        {children.map((_, i) => {
          const cx = children.length === 1 ? CX : 350 + i * 300;
          return (
            <path
              key={i}
              d={`M ${CX} ${CY} Q ${cx} ${(CY + BOTTOM_Y) / 2} ${cx} ${BOTTOM_Y}`}
              fill="none"
              stroke="rgb(59, 130, 246)"
              strokeWidth="2"
              opacity="0.8"
            />
          );
        })}
        {siblings.map((_, i) => {
          const sx = i % 2 === 0 ? SIBLING_LEFT : SIBLING_RIGHT;
          return (
            <path
              key={i}
              d={`M ${sx} ${CY} Q ${(sx + CX) / 2} ${CY - 80} ${CX} ${CY}`}
              fill="none"
              stroke="rgb(59, 130, 246)"
              strokeWidth="2"
              opacity="0.8"
            />
          );
        })}
      </svg>

      {parents.map((p, i) => {
        const x = parents.length === 1 ? CX : 350 + i * 300;
        const { left, top } = pct(x, TOP_Y);
        return (
          <div
            key={p.id}
            className="absolute w-14 h-14 -ml-7 -mt-7 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-xs font-medium"
            style={{ left, top }}
          >
            {p.name}
          </div>
        );
      })}

      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 group w-32 flex flex-col items-center"
        style={pct(CX, CY)}
      >
        <div className="w-24 h-24 rounded-full border-2 border-blue-500 bg-zinc-800 flex items-center justify-center shrink-0">
          <span className="text-sm font-semibold">{selected.name}</span>
        </div>
        <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => onActionClick("parent")}
            className="px-2 py-1 text-[10px] rounded bg-amber-600 hover:bg-amber-500 text-white whitespace-nowrap"
          >
            + Parent
          </button>
          <button
            type="button"
            onClick={() => onActionClick("sibling")}
            className="px-2 py-1 text-[10px] rounded bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap"
          >
            + Sibling
          </button>
          <button
            type="button"
            onClick={() => onActionClick("child")}
            className="px-2 py-1 text-[10px] rounded bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap"
          >
            + Child
          </button>
        </div>
      </div>

      {children.map((c, i) => {
        const x = children.length === 1 ? CX : 350 + i * 300;
        const { left, top } = pct(x, BOTTOM_Y);
        return (
          <div
            key={c.id}
            className="absolute w-14 h-14 -ml-7 -mt-7 rounded-full bg-blue-500/20 border border-blue-400/50 flex items-center justify-center text-xs font-medium"
            style={{ left, top }}
          >
            {c.name}
          </div>
        );
      })}

      {siblings.map((s, i) => {
        const x = i % 2 === 0 ? SIBLING_LEFT : SIBLING_RIGHT;
        const { left, top } = pct(x, CY);
        return (
          <div
            key={s.id}
            className="absolute w-14 h-14 -ml-7 -mt-7 rounded-full bg-blue-500/20 border border-blue-400/50 flex items-center justify-center text-xs font-medium"
            style={{ left, top }}
          >
            {s.name}
          </div>
        );
      })}
    </>
  );
}
