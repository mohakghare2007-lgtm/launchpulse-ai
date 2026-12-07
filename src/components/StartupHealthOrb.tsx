"use client";

interface StartupHealthOrbProps {
  readinessScore: number;
  survivalScore?: number;
  label?: string;
  compact?: boolean;
  startupName?: string;
}

export function StartupHealthOrb({
  readinessScore,
  survivalScore,
  label,
  compact = false,
  startupName,
}: StartupHealthOrbProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(readinessScore)));
  const size = compact ? 136 : 184;
  const strokeWidth = compact ? 9 : 11;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const statusText =
    label ??
    (clamped >= 78
      ? "Healthy · Strong Fundamentals"
      : clamped >= 55
        ? "Moderate · Watch Guardrails"
        : "At Risk · Fix Leaks First");

  const ringColor =
    clamped >= 78 ? "#B7F36B" : clamped >= 55 ? "#FFB84D" : "#FF647C";

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div
        className="relative flex items-center justify-center rounded-full"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Startup Health Score ${clamped} out of 100. ${statusText}`}
      >
        {/* Subtle outer ambient halo */}
        <div
          className="pointer-events-none absolute inset-2 rounded-full blur-xl opacity-20"
          style={{ backgroundColor: ringColor }}
          aria-hidden="true"
        />

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          {/* Outer subtle track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(141, 154, 168, 0.16)"
            strokeWidth={strokeWidth}
          />
          {/* Inner telemetry ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - strokeWidth - 6}
            fill="none"
            stroke="rgba(56, 217, 181, 0.14)"
            strokeWidth={1.5}
            strokeDasharray="3 5"
          />
          {/* Main active arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cmd-muted">
            HEALTH ORB
          </span>
          <div className="mt-0.5 flex items-baseline gap-0.5 font-mono">
            <span
              className={`${
                compact ? "text-3xl" : "text-4xl"
              } font-bold tabular-nums text-cmd-text`}
            >
              {clamped}
            </span>
            <span className="text-xs font-medium text-cmd-muted">/100</span>
          </div>
          {survivalScore !== undefined && (
            <span className="mt-1 rounded-full border border-cmd-border bg-cmd-elevated px-2 py-0.5 font-mono text-[10px] font-medium text-cmd-teal">
              Survival {Math.round(survivalScore)}/100
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 text-center">
        {startupName && (
          <p className="text-xs font-semibold text-cmd-text">{startupName}</p>
        )}
        <p className="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-medium text-cmd-muted">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: ringColor }}
            aria-hidden="true"
          />
          {statusText}
        </p>
      </div>
    </div>
  );
}

export function LivePulseWave({ active = true }: { active?: boolean }) {
  const heights = [38, 65, 48, 88, 58, 92, 52, 72];
  return (
    <div
      className="flex h-4 items-end gap-[2.5px]"
      aria-label={active ? "Live telemetry active" : "Idle"}
      title="Real-time deterministic & Gemini intelligence engine active"
    >
      {heights.map((h, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] rounded-full bg-cmd-lime ${active ? "pulse-bar" : "opacity-40"}`}
          style={{
            height: `${h}%`,
            animationDelay: `${idx * 160}ms`,
          }}
        />
      ))}
    </div>
  );
}
