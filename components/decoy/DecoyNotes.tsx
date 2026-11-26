"use client";

import { useEffect, useState } from "react";

const KEY = "notes-todo";
const SEED = ["Buy milk", "Return library book", "Call electrician", "Pay phone bill", "Laundry"];

/**
 * The panic decoy: a deliberately boring to-do list. Plain system font,
 * white background, nothing that hints at a diary. Items stay in this
 * browser only. Double-click the "Notes" heading to go back to the lock.
 */
export function DecoyNotes() {
  const [items, setItems] = useState<{ t: string; done: boolean }[]>(() => SEED.map((t) => ({ t, done: false })));
  const [draft, setDraft] = useState("");

  useEffect(() => {
    document.title = "Notes";
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  const save = (next: typeof items) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <main className="min-h-dvh bg-white font-sans text-[15px] text-neutral-800">
      <div className="mx-auto max-w-md px-4 py-6">
        <h1 className="mb-4 select-none text-xl font-semibold" onDoubleClick={() => window.location.replace("/unlock")}>
          Notes
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) save([...items, { t: draft.trim(), done: false }]);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add item"
            className="mb-3 w-full rounded border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-500"
          />
        </form>
        <ul className="divide-y divide-neutral-200">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-3 py-2">
              <input
                type="checkbox"
                checked={it.done}
                onChange={() => save(items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
              />
              <span className={it.done ? "text-neutral-400 line-through" : ""}>{it.t}</span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
