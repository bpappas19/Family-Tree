"use client";

import { useState } from "react";
import TreeCanvas from "@/components/tree/TreeCanvas";

export type Person = {
  id: string;
  name: string;
  parentIds: string[];
  childIds: string[];
  siblingIds: string[];
  lifespan?: string;
  origin?: string;
};

function nextId() {
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const PARENT_1: Person = {
  id: "parent1",
  name: "Arthur",
  parentIds: [],
  childIds: ["root"],
  siblingIds: [],
};
const PARENT_2: Person = {
  id: "parent2",
  name: "Clara",
  parentIds: [],
  childIds: ["root"],
  siblingIds: [],
};
const SIBLING_1: Person = {
  id: "sibling1",
  name: "Martha",
  parentIds: [],
  childIds: [],
  siblingIds: ["root"],
};
const SIBLING_2: Person = {
  id: "sibling2",
  name: "Henry",
  parentIds: [],
  childIds: [],
  siblingIds: ["root"],
};
const ROOT: Person = {
  id: "root",
  name: "Ben Pappas",
  parentIds: ["parent1", "parent2"],
  childIds: [],
  siblingIds: ["sibling1", "sibling2"],
  lifespan: "2000 - Present",
  origin: "Royal Oak, Michigan",
};

const INITIAL_PEOPLE: Record<string, Person> = {
  [ROOT.id]: ROOT,
  [PARENT_1.id]: PARENT_1,
  [PARENT_2.id]: PARENT_2,
  [SIBLING_1.id]: SIBLING_1,
  [SIBLING_2.id]: SIBLING_2,
};

/** Fixed center of the tree; selection does not change layout. */
const TRUNK_ID = ROOT.id;

export type AddType = "parent" | "sibling" | "child";

export default function TreePage() {
  const [people, setPeople] = useState<Record<string, Person>>(() => INITIAL_PEOPLE);
  const [selectedId, setSelectedId] = useState(ROOT.id);
  const [popover, setPopover] = useState<{ type: AddType } | null>(null);
  const [name, setName] = useState("");

  const selected = people[selectedId];

  const addPerson = () => {
    const trimmed = name.trim();
    if (!trimmed || !popover) return;
    const trunk = people[TRUNK_ID];
    if (!trunk) return;
    if (popover.type === "parent" && trunk.parentIds.length >= 2) return;
    const id = nextId();
    const newPerson: Person = {
      id,
      name: trimmed,
      parentIds: [],
      childIds: [],
      siblingIds: [],
    };
    setPeople((prev) => {
      const next = { ...prev, [id]: newPerson };
      const trunkNext = { ...next[TRUNK_ID] };
      switch (popover.type) {
        case "parent":
          if (trunkNext.parentIds.length >= 2) return prev;
          next[id] = { ...newPerson, childIds: [TRUNK_ID] };
          trunkNext.parentIds = [...trunkNext.parentIds, id];
          break;
        case "child":
          next[id] = { ...newPerson, parentIds: [TRUNK_ID] };
          trunkNext.childIds = [...trunkNext.childIds, id];
          break;
        case "sibling":
          next[id] = { ...newPerson, siblingIds: [TRUNK_ID] };
          trunkNext.siblingIds = [...trunkNext.siblingIds, id];
          break;
      }
      next[TRUNK_ID] = trunkNext;
      return next;
    });
    setPopover(null);
    setName("");
  };

  const removeParent = (parentId: string) => {
    const trunk = people[TRUNK_ID];
    if (!trunk) return;
    setPeople((prev) => {
      const next = { ...prev };
      const trunkNext = { ...next[TRUNK_ID], parentIds: trunk.parentIds.filter((id) => id !== parentId) };
      const parent = next[parentId];
      if (parent) {
        next[parentId] = { ...parent, childIds: parent.childIds.filter((id) => id !== TRUNK_ID) };
      }
      next[TRUNK_ID] = trunkNext;
      return next;
    });
  };

  const removeChild = (childId: string) => {
    const trunk = people[TRUNK_ID];
    if (!trunk) return;
    setPeople((prev) => {
      const next = { ...prev };
      const trunkNext = { ...next[TRUNK_ID], childIds: trunk.childIds.filter((id) => id !== childId) };
      const child = next[childId];
      if (child) {
        next[childId] = { ...child, parentIds: child.parentIds.filter((id) => id !== TRUNK_ID) };
      }
      next[TRUNK_ID] = trunkNext;
      return next;
    });
  };

  const removeSibling = (siblingId: string) => {
    const trunk = people[TRUNK_ID];
    if (!trunk) return;
    setPeople((prev) => {
      const next = { ...prev };
      const trunkNext = { ...next[TRUNK_ID], siblingIds: trunk.siblingIds.filter((id) => id !== siblingId) };
      const sibling = next[siblingId];
      if (sibling) {
        next[siblingId] = { ...sibling, siblingIds: sibling.siblingIds.filter((id) => id !== TRUNK_ID) };
      }
      next[TRUNK_ID] = trunkNext;
      return next;
    });
  };

  const openPopover = (type: AddType) => {
    setPopover({ type });
    setName("");
  };

  return (
    <div className="flex h-screen w-full flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <header className="flex items-center justify-between border-b border-white/5 px-6 py-4 bg-zinc-950/80 backdrop-blur-md shrink-0 z-50">
        <div className="flex items-center gap-3 text-blue-500">
          <h2 className="text-xl font-bold tracking-tight">Living Tree</h2>
        </div>
        <a href="/" className="text-sm text-zinc-400 hover:text-white transition-colors">
          ← Home
        </a>
      </header>

      <main className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col p-4">
          <div
            className="flex-1 min-h-0 relative rounded-2xl border border-white/10 overflow-hidden bg-zinc-900/50"
            style={{ boxShadow: "inset 0 0 80px rgba(43, 108, 238, 0.06)" }}
          >
            <TreeCanvas
              people={people}
              trunkId={TRUNK_ID}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onActionClick={openPopover}
              onRemoveParent={removeParent}
              onRemoveChild={removeChild}
              onRemoveSibling={removeSibling}
            />
          </div>
        </div>

        <aside className="w-[400px] shrink-0 border-l border-white/5 bg-zinc-900/60 backdrop-blur-2xl p-8 flex flex-col gap-8 overflow-y-auto">
          {/* 1) Header */}
          <section>
            <div className="flex items-start justify-between mb-2">
              <h1 className="text-3xl font-bold tracking-tight text-white truncate pr-2">
                {selected ? selected.name : "No person selected"}
              </h1>
              <span className="shrink-0 bg-blue-500/20 text-blue-400 text-[10px] font-bold px-2 py-1 rounded">
                ACTIVE
              </span>
            </div>
            <p className="text-blue-500 font-medium tracking-widest uppercase text-xs mb-6">
              Paternal Line • Head of Trunk
            </p>

            {/* 2) Two info pills row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                <p className="text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Lifespan</p>
                <p className="text-sm font-semibold text-white">
                  {selected?.lifespan ?? "—"}
                </p>
              </div>
              <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                <p className="text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Origin</p>
                <p className="text-sm font-semibold text-white">
                  {selected?.origin ?? "—"}
                </p>
              </div>
            </div>
          </section>

          {/* 3) Memory Timeline */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-6">
              Memory Timeline
            </h3>
            <div className="space-y-6 relative before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-white/10">
              <div className="relative pl-8">
                <div className="absolute left-1 top-1.5 w-2 h-2 rounded-full bg-blue-500 ring-4 ring-blue-500/20" />
                <p className="text-xs text-blue-400 font-bold mb-1">1914</p>
                <p className="text-sm font-medium leading-relaxed text-zinc-300">
                  Enlisted in the Royal Artillery during the Great War.
                </p>
              </div>
              <div className="relative pl-8 opacity-70">
                <div className="absolute left-1 top-1.5 w-2 h-2 rounded-full bg-zinc-600 ring-4 ring-zinc-800" />
                <p className="text-xs text-zinc-400 font-bold mb-1">1921</p>
                <p className="text-sm font-medium leading-relaxed text-zinc-400">
                  Married Clara Miller in Greenwich. Established the family estate.
                </p>
              </div>
              <div className="relative pl-8 opacity-70">
                <div className="absolute left-1 top-1.5 w-2 h-2 rounded-full bg-zinc-600 ring-4 ring-zinc-800" />
                <p className="text-xs text-zinc-400 font-bold mb-1">1945</p>
                <p className="text-sm font-medium leading-relaxed text-zinc-400">
                  Retired from civil service. Published &apos;Thorne Mercantile History&apos;.
                </p>
              </div>
            </div>
          </section>

          {/* 4) Locations placeholder */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-4">
              Key Locations
            </h3>
            <div className="aspect-video w-full rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center">
              <p className="text-sm text-zinc-500">Locations coming soon</p>
            </div>
          </section>

          {/* 5) Bottom CTA */}
          <div className="mt-auto pt-8">
            <button
              type="button"
              className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold text-sm tracking-widest uppercase hover:bg-blue-500 active:scale-[0.98] transition-all flex items-center justify-center"
            >
              Edit Records
            </button>
          </div>
        </aside>
      </main>

      {popover && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => { setPopover(null); setName(""); }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-zinc-800 border border-white/10 rounded-xl p-6 w-72 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-medium text-zinc-300 mb-4">
              Add {popover.type === "parent" ? "Parent" : popover.type === "child" ? "Child" : "Sibling"}
            </h3>
            {popover.type === "parent" && people[TRUNK_ID]?.parentIds.length >= 2 && (
              <p className="text-xs text-amber-400/90 mb-3">Max 2 parents.</p>
            )}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              className="w-full bg-zinc-700 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-zinc-400 mb-4 focus:outline-none focus:ring-1 focus:ring-blue-500"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setPopover(null); setName(""); }}
                className="flex-1 py-2.5 rounded-lg border border-white/10 text-sm font-medium hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addPerson}
                disabled={
                  !name.trim() ||
                  (popover.type === "parent" && (people[TRUNK_ID]?.parentIds.length ?? 0) >= 2)
                }
                className="flex-1 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
