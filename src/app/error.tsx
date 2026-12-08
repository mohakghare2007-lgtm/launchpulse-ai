"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Global error boundary for unexpected client runtime exceptions.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-[#090D12] p-6 text-[#F3F6FA]"
    >
      <div className="max-w-md rounded-2xl border border-white/10 bg-[#141D27] p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FF647C]/15 text-[#FF647C]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold">Command Center Recovery</h1>
        <p className="mt-2 text-xs leading-relaxed text-[#9BA8B7]">
          An unexpected rendering error occurred. Your local calculations and saved scenarios remain intact.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#B7F36B] px-4 py-2 text-xs font-bold text-[#090D12] transition hover:brightness-105"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reload Workspace
        </button>
      </div>
    </main>
  );
}
