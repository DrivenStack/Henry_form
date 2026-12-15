"use client";
import { useEffect, useRef, type ReactNode } from "react";

export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dlg-title" className="m-auto w-[min(92vw,32rem)] rounded-xl p-6 shadow-2xl backdrop:bg-black/40">
      <h2 id="dlg-title" className="text-xl font-bold mb-3">{title}</h2>
      {children}
    </dialog>
  );
}
