"use client";

import { useState } from "react";
import TreeCanvas from "@/components/tree/TreeCanvas";

export type Person = {
  id: string;
  name: string;
  parentIds: string[];
  childIds: string[];
  siblingIds: string[];
};

function nextId() {
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const ROOT: Person = {
  id: "root",
  name: "Elias",
  parentIds: [],
  childIds: [],
  siblingIds: [],
};

export type AddType = "parent" | "sibling" | "child";

export default function TreePage() {
  const [people, setPeople] = useState<Record<string, Person>>(() => ({ [ROOT.id]: ROOT }));
  const [selectedId, setSelectedId] = useState(ROOT.id);
  const [popover, setPopover] = useState<{ type: AddType } | null>(null);
  const [name, setName] = useState("");

  const selected = people[selectedId];
  if (!selected) return null;

  const addPerson = () => {
    const trimmed = name.trim();
    if (!trimmed || !popover) return;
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
      const sel = { ...next[selectedId] };
      switch (popover.type) {
        case "parent":
          next[id] = { ...newPerson, childIds: [selectedId] };
          sel.parentIds = [...sel.parentIds, id];
          break;
        case "child":
          next[id] = { ...newPerson, parentIds: [selectedId] };
          sel.childIds = [...sel.childIds, id];
          break;
        case "sibling":
          next[id] = { ...newPerson, siblingIds: [selectedId] };
          sel.siblingIds = [...sel.siblingIds, id];
          break;
      }
      next[selectedId] = sel;
      return next;
    });
    setPopover(null);
    setName("");
  };

  const openPopover = (type: AddType) => {
    setPopover({ type });
    setName("");
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100">
      <header className="border-b border-zinc-700 px-4 py-3 flex justify-between items-center">
        <h1 className="font-semibold text-lg">Family Tree</h1>
        <a href="/" className="text-sm text-zinc-400 hover:text-white">
          ← Home
        </a>
      </header>

      <main className="relative w-full h-[calc(100vh-52px)]">
        <TreeCanvas
          people={people}
          selectedId={selectedId}
          onActionClick={openPopover}
        />

        {popover && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
            <div className="bg-zinc-800 border border-zinc-600 rounded-lg p-4 w-64">
              <h3 className="text-sm font-medium text-zinc-300 mb-3">
                Add {popover.type === "parent" ? "Parent" : popover.type === "child" ? "Child" : "Sibling"}
              </h3>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                className="w-full bg-zinc-700 border border-zinc-600 rounded px-3 py-2 text-sm text-white placeholder-zinc-400 mb-3 focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setPopover(null); setName(""); }}
                  className="flex-1 py-2 rounded border border-zinc-600 text-sm hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={addPerson}
                  disabled={!name.trim()}
                  className="flex-1 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
