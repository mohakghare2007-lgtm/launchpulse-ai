import Link from "next/link";

/**
 * Custom accessible 404 route matching the LaunchPulse Command Center aesthetic.
 */
export default function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-[#090D12] p-6 text-[#F3F6FA]"
    >
      <div className="max-w-md rounded-2xl border border-white/10 bg-[#141D27] p-7 text-center shadow-2xl">
        <p className="font-mono text-xs font-bold tracking-widest text-[#B7F36B]">
          404 · ROUTE NOT FOUND
        </p>
        <h1 className="mt-2 text-xl font-bold">Outside Command Perimeter</h1>
        <p className="mt-2 text-xs leading-relaxed text-[#9BA8B7]">
          The requested LaunchPulse AI route does not exist. Return to the Command Center to run unit economics, survival forecasts, or Digital Twin simulations.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#B7F36B] px-5 py-2.5 text-xs font-bold text-[#090D12] transition hover:brightness-105"
        >
          Return to LaunchPulse AI
        </Link>
      </div>
    </main>
  );
}
