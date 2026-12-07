"use client";

import React from "react";
import { CalendarPanel } from "@/components/CalendarPanel";
import { CopyScorerPanel } from "@/components/CopyScorerPanel";
import { SimulatorUtmPanel } from "@/components/SimulatorUtmPanel";
import type { DecisionReport } from "@/lib/decision-engine";
import type { GeneratedStrategy } from "@/lib/utm";
import type { FounderProfileInput } from "@/lib/validation";

export type WorkspaceSection = "calendar" | "scorer" | "simulator_utm";

interface ExecutionWorkspaceProps {
  section: WorkspaceSection;
  profile: FounderProfileInput;
  report: DecisionReport;
  strategy: GeneratedStrategy;
}

export function ExecutionWorkspace({
  section,
  profile,
  report,
  strategy,
}: ExecutionWorkspaceProps) {
  switch (section) {
    case "calendar":
      return <CalendarPanel profile={profile} report={report} strategy={strategy} />;
    case "scorer":
      return <CopyScorerPanel profile={profile} />;
    case "simulator_utm":
      return <SimulatorUtmPanel profile={profile} report={report} />;
  }
}
