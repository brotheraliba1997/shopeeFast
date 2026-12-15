"use client";

// Row selection + bulk delete for the dashboard tables (products, orders, bills).
//   1. Delete one: the row's own "Delete" button (unchanged).
//   2. Delete some: tick rows, then "Delete selected".
//   3. Delete all: "Delete all", or tick the header box to select every row shown.

import { useEffect, useRef, useState } from "react";
import { btn } from "./ui";

export function useSelection(visibleKeys: string[]) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  // Only rows still shown count (a search/filter or a deleted row drops out of the selection).
  const selected = visibleKeys.filter((k) => picked.has(k));
  const allSelected = visibleKeys.length > 0 && selected.length === visibleKeys.length;

  return {
    selected,
    allSelected,
    someSelected: selected.length > 0 && !allSelected,
    isSelected: (k: string) => picked.has(k),
    toggle: (k: string) =>
      setPicked((s) => {
        const n = new Set(s);
        if (n.has(k)) n.delete(k);
        else n.add(k);
        return n;
      }),
    toggleAll: () => setPicked(allSelected ? new Set() : new Set(visibleKeys)),
    clear: () => setPicked(new Set()),
  };
}

const boxCls = "h-4 w-4 cursor-pointer accent-blue-800";

export function SelectAllBox({ all, some, onChange }: { all: boolean; some: boolean; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some;
  }, [some]);
  return <input ref={ref} type="checkbox" aria-label="Select all rows" className={boxCls} checked={all} onChange={onChange} />;
}

export function RowBox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <input type="checkbox" aria-label={label} className={boxCls} checked={checked} onChange={onChange} />;
}

// Toolbar above a table: selection count, "Delete selected", "Delete all".
export function BulkBar({
  selected,
  total,
  noun,
  filtered,
  onDeleteSelected,
  onDeleteAll,
  onClear,
}: {
  selected: number;
  total: number; // rows shown in the table
  noun: string; // plural, e.g. "products"
  filtered: boolean; // a search/filter/tab hides some records
  onDeleteSelected: () => void;
  onDeleteAll: () => void;
  onClear: () => void;
}) {
  if (total === 0) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-sm ${selected ? "bg-blue-50" : ""}`}>
      {selected > 0 ? (
        <>
          <span className="font-semibold text-blue-900">{selected} selected</span>
          <button type="button" onClick={onDeleteSelected} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700">
            Delete selected ({selected})
          </button>
          <button type="button" onClick={onClear} className={`${btn.icon} text-slate-600`}>
            Clear selection
          </button>
        </>
      ) : (
        <span className="text-slate-500">Tick the boxes to delete several {noun} at once.</span>
      )}
      <button
        type="button"
        onClick={onDeleteAll}
        className="ml-auto rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
      >
        {filtered ? `Delete all shown (${total})` : `Delete all (${total})`}
      </button>
    </div>
  );
}
